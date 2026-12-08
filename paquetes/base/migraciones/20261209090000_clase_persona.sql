-- La octava clase, persona (ola 5, rebanada R3 de Talento). Solo agrega. Lo
-- explican arquitectura/bases/02-base-de-datos.md («La octava clase») y
-- arquitectura/modulos/empleo.md.
-- Una tabla de la persona guarda lo que es de una persona y no de un negocio:
-- su perfil y sus postulaciones. No lleva tenant_id: lleva cuenta_id, y su
-- seguridad por fila, forzada, la deja ver solo a la cuenta que abrió el
-- portero. La aplicación solo la lee; la escriben las puertas definer de su
-- módulo. Lleva creado_en, actualizado_en y version, y no creado_por ni
-- actualizado_por: quien la crea es la misma persona de cuenta_id, y al
-- olvidarla no debe quedar su cuenta en ninguna otra columna (excepción a
-- BD-09, escrita en 02). Su id no cambia; su cuenta solo se vacía. Nada se borra.
-- Una puerta que lee lo de una persona por un negocio (o que olvida a la
-- persona, y su cuenta deja de ser la de la fila) abre «la puerta» firmada
-- mientras corre: con ella, la política deja ver la fila. La aplicación no
-- la abre, y la puerta filtra por su cuenta o su negocio en cada consulta.
-- Errores: los de cimientos (CV001, CV029, CV030 y CV031), con persona.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La puerta firmada, como el contexto del portero y el del equipo: vale solo
-- en la transacción que la abrió, y escrita a mano no vale.
-- ---------------------------------------------------------------------------
create function nucleo.abrir_puerta(p_puerta text) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_texto text := p_puerta || '|puerta|' || nucleo.marca_de_transaccion();
begin
  if p_puerta is null or p_puerta !~ '^[a-z][a-z_]*\.[a-z][a-z_]*$' then
    raise exception 'Una puerta se nombra modulo.puerta' using errcode = '22023';
  end if;
  perform pg_catalog.set_config('coddvisor.puerta', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.abrir_puerta(text) is 'Abre la puerta firmada en la transacción: mientras está abierta, la política de una tabla de la persona deja ver todas sus filas. Solo la abren las puertas definer de los módulos, que filtran por su cuenta o su negocio en cada consulta y la cierran antes de devolver. La aplicación no la ejecuta.';

create function nucleo.cerrar_puerta() returns void
  language sql volatile
  set search_path = ''
  as $$ select pg_catalog.set_config('coddvisor.puerta', '', true); $$;
comment on function nucleo.cerrar_puerta() is 'Cierra la puerta firmada. La llaman las puertas definer antes de devolver; si una falla, la transacción o su punto de guardado deshacen la apertura.';

create function nucleo.puerta_abierta() returns boolean
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.puerta', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return false;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  return pg_catalog.array_length(v_partes, 1) = 4 and v_partes[2] = 'puerta'
    and v_partes[3] is not distinct from nucleo.marca_de_transaccion()
    and nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:3], '|')) is not distinct from v_partes[4];
end
$$;
comment on function nucleo.puerta_abierta() is 'Si una puerta definer abrió la puerta firmada en esta transacción. Copiada de otra transacción o escrita a mano, falso: falla cerrado.';
grant execute on function nucleo.puerta_abierta() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Los sellos de una fila de la persona: cuándo nació, cuándo cambió y su versión.
-- ---------------------------------------------------------------------------
create function nucleo.sellar_fila_de_persona() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.actualizado_en := new.creado_en;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.actualizado_en := pg_catalog.now();
    new.version := old.version + 1;
  end if;
  return new;
end
$$;
comment on function nucleo.sellar_fila_de_persona() is 'Pone cuándo se creó y se modificó una fila de la persona y sube version. Sin creado_por ni actualizado_por: la cuenta de la fila es la de la persona, y al olvidarla se vacía.';

-- ---------------------------------------------------------------------------
-- El registro acepta la octava clase.
-- ---------------------------------------------------------------------------
-- contraer: la regla de las clases se cambia por una más ancha, con persona;
-- toda fila que ya existe la cumple y nada deja de valer.
alter table nucleo.tabla_registrada drop constraint tabla_registrada_clase_valida;
alter table nucleo.tabla_registrada add constraint tabla_registrada_clase_valida
  check (clase in ('raiz', 'negocio', 'libro', 'custodia', 'catalogo', 'control', 'comun', 'persona'));
comment on column nucleo.tabla_registrada.clase is 'raiz, negocio, libro, custodia, catalogo, control, comun o persona (02, «Las siete clases» y «La octava clase»). Decide aislamiento, permisos, sellos y candados.';

-- ---------------------------------------------------------------------------
-- reemplaza: nucleo.preparar_tabla (20261207120000_cimientos.sql). Misma
-- firma; además de las siete clases prepara la clase persona: clave (id), sin
-- tenant_id, con cuenta_id y sus sellos; seguridad por fila forzada por la
-- cuenta (o con la puerta firmada abierta); la aplicación solo lee; su id no
-- cambia, su cuenta solo se vacía, y nada se borra. Las otras clases, igual.
-- ---------------------------------------------------------------------------
create or replace function nucleo.preparar_tabla(p_tabla regclass, p_clase text) returns void
  language plpgsql
  set search_path = ''
  as $$
declare
  v_esquema text;
  v_nombre text;
  v_filtro text;
  v_tiene_negocio boolean;
  v_esperada text[];
  v_sellos text[];
begin
  select n.nspname, c.relname into strict v_esquema, v_nombre
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where c.oid = p_tabla;

  if v_esquema = 'public' then
    raise exception '% vive en public: cada tabla va en el esquema de su módulo', p_tabla
      using errcode = 'CV026';
  end if;
  if exists (select 1 from nucleo.tabla_registrada where esquema = v_esquema and tabla = v_nombre) then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end if;
  -- Una partición no hereda el disparador de truncate de su madre: hasta que
  -- la primera tabla particionada traiga su camino, no se prepara ninguna.
  if exists (select 1 from pg_catalog.pg_class c where c.oid = p_tabla and (c.relkind = 'p' or c.relispartition)) then
    raise exception '% es particionada: todavía no tiene camino', p_tabla using errcode = 'CV032';
  end if;

  v_tiene_negocio := exists (select 1 from pg_catalog.pg_attribute a
    where a.attrelid = p_tabla and a.attname = 'tenant_id' and not a.attisdropped);
  if v_tiene_negocio and p_clase in ('catalogo', 'comun', 'control', 'persona') then
    raise exception '% tiene tenant_id: es de un negocio, no de la clase %', p_tabla, p_clase using errcode = 'CV029';
  end if;
  -- La clave de cada clase: (tenant_id, id) en las de un negocio, (id) en la raíz y en la persona.
  v_esperada := case when p_clase in ('negocio', 'libro', 'custodia') then array['tenant_id', 'id']
                     when p_clase in ('raiz', 'persona') then array['id'] end;
  if v_esperada is not null and v_esperada is distinct from (
      select array_agg(a.attname::text order by k.n)
      from pg_catalog.pg_constraint c
      cross join lateral unnest(c.conkey) with ordinality as k(attnum, n)
      join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      where c.conrelid = p_tabla and c.contype = 'p') then
    raise exception 'La clave de % no es (%): es la de la clase %', p_tabla, array_to_string(v_esperada, ', '), p_clase
      using errcode = 'CV030';
  end if;
  -- Los sellos que la base va a llenar (y, en la persona, su cuenta).
  v_sellos := case when p_clase = 'libro' then array['creado_en', 'creado_por']
                   when p_clase in ('raiz', 'negocio', 'custodia', 'comun')
                     then array['creado_en', 'creado_por', 'actualizado_en', 'actualizado_por', 'version']
                   when p_clase = 'persona' then array['cuenta_id', 'creado_en', 'actualizado_en', 'version'] end;
  if v_sellos is not null and exists (
      select 1 from unnest(v_sellos) s(nombre)
      where not exists (select 1 from pg_catalog.pg_attribute a
                        where a.attrelid = p_tabla and a.attname = s.nombre and not a.attisdropped)) then
    raise exception 'A % le faltan sellos: lleva %', p_tabla, array_to_string(v_sellos, ', ') using errcode = 'CV031';
  end if;

  -- El check del registro rechaza una clase desconocida (23514). Dos llamadas a
  -- la vez chocan en la clave del registro: la segunda sale con CV003.
  begin
    insert into nucleo.tabla_registrada (esquema, tabla, clase) values (v_esquema, v_nombre, p_clase);
  exception when unique_violation then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end;
  execute format('revoke all on table %s from public', p_tabla);

  if p_clase in ('raiz', 'negocio', 'libro', 'custodia') then
    v_filtro := case when p_clase = 'raiz' then 'id' else 'tenant_id' end
      || ' = (select nucleo.tenant_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
  elsif p_clase = 'persona' then
    v_filtro := 'cuenta_id = (select nucleo.cuenta_actual()) or (select nucleo.puerta_abierta())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
  end if;

  case p_clase
    when 'raiz' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'negocio' then
      execute format('grant select, insert, update on table %s to coddvisor_app', p_tabla);
      execute format('grant select on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'custodia' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'comun' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'persona' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila_de_persona()', p_tabla);
      execute format('create trigger identidad before update of id, cuenta_id on %s for each row when (old.id is distinct from new.id or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
      perform nucleo.prohibir_borrado(p_tabla);
    when 'libro' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('grant select, insert on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert on %s for each row execute function nucleo.sellar_libro()', p_tabla);
      execute format('create trigger inmutable before update or delete on %s for each row execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('create trigger inmutable_al_vaciar before truncate on %s for each statement execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('alter table %s enable always trigger inmutable', p_tabla);
      execute format('alter table %s enable always trigger inmutable_al_vaciar', p_tabla);
    when 'catalogo' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
    when 'control' then
      null; -- la aplicación no tiene nada en el plano de control
  end case;

  perform nucleo.poner_moneda(p_tabla);
  perform nucleo.poner_estado(p_tabla, p_clase);
end
$$;
comment on function nucleo.preparar_tabla(regclass, text) is 'Registra una tabla con su clase y le aplica lo que le toca: seguridad por fila, permisos, sellos, candados, la regla del dinero y su columna estado. Una de la clase persona, además, no se borra. Se llama una vez, en la migración que crea la tabla. Solo la ejecuta quien migra.';
