-- Los cimientos del núcleo en el monorepo (paquetes/base). Solo agrega.
-- Ni una fila de un país vive aquí (05, regla 5): nucleo.moneda nace vacía.
-- Errores propios (clase CV, los mismos números que sistema/ mientras convivan):
--   CV001  la identidad de una fila no cambia
--   CV002  solo se anexa (un libro o el registro)
--   CV003  la tabla ya está registrada
--   CV026  una tabla vive en public
--   CV027  una tabla con importes no tiene moneda_codigo y moneda_decimales
--   CV028  un rol de la aplicación ya existe con permisos de más
--   CV029  una tabla con tenant_id no es catálogo, común ni control
--   CV030  la clave de la tabla no es la de su clase
--   CV031  a la tabla le faltan los sellos de su clase
--   CV032  una tabla particionada todavía no tiene camino
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Roles. Son del clúster: se crean solo si faltan, y si ya existen se exige
-- que no tengan permisos de más. Quien migra no necesita ser superusuario.
-- ---------------------------------------------------------------------------
do $$
declare
  v_rol text;
begin
  foreach v_rol in array array['coddvisor_app', 'coddvisor_libros'] loop
    if not exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      execute format('create role %I nologin nosuperuser nobypassrls nocreatedb nocreaterole', v_rol);
    elsif exists (select 1 from pg_catalog.pg_roles
                  where rolname = v_rol
                    and (rolsuper or rolbypassrls or rolcanlogin or rolcreatedb or rolcreaterole)) then
      raise exception 'El rol % ya existe con permisos de más', v_rol using errcode = 'CV028';
    end if;
  end loop;
end
$$;

-- Toda función nace cerrada; el permiso de ejecutarla se da con nombre.
alter default privileges revoke execute on functions from public;

-- ---------------------------------------------------------------------------
-- El esquema
-- ---------------------------------------------------------------------------
create schema nucleo;
revoke all on schema nucleo from public;
grant usage on schema nucleo to coddvisor_app, coddvisor_libros;
comment on schema nucleo is 'El núcleo: lo que comparten todos los módulos (el dinero, el registro de tablas, los catálogos globales). No conoce módulos, países ni rubros.';

-- ---------------------------------------------------------------------------
-- El importe (BD-07, RNF-INT-03)
-- ---------------------------------------------------------------------------
-- Sobre numeric sin escala fija, a propósito: numeric(20,4) redondea antes de
-- mirar el check ('10.00005' se guarda como 10.0001). Aquí se rechaza. La
-- escala se mira tal cual, también con ceros: lo que la base guarda, el Dinero
-- lo puede leer (un 10 con 41 ceros no).
-- 4 = ESCALA_DE_LA_BASE de @coddvisor/nucleo; el tope es el del Dinero:
-- ±(2^63 - 1) diezmilésimas. Lo prueba paquetes/base/pruebas/importe.test.ts.
-- squawk-ignore ban-create-domain-with-constraint
create domain nucleo.importe as numeric
  constraint importe_exacto check (
    value <> 'NaN'
    and value between -922337203685477.5807 and 922337203685477.5807
    and pg_catalog.scale(value) <= 4
  );
comment on domain nucleo.importe is 'Un monto de dinero exacto, hasta 4 decimales (ESCALA_DE_LA_BASE), dentro del tope del Dinero del núcleo. Rechaza lo que no cabe; nunca redondea. Siempre va con moneda_codigo y moneda_decimales en su tabla.';

-- ---------------------------------------------------------------------------
-- El contexto de la transacción. Firma definitiva; hasta que llegue el portero
-- (02, BD-04) devuelven NULL: sin negocio activo no se ve ninguna fila. El
-- portero les cambia solo el cuerpo, con «-- reemplaza:». Nunca set_config.
-- ---------------------------------------------------------------------------
create function nucleo.tenant_actual() returns uuid
  language sql stable parallel restricted
  set search_path = ''
  as $$ select null::uuid $$;
comment on function nucleo.tenant_actual() is 'El negocio activo de la transacción. Hoy devuelve NULL siempre (falla cerrado); el portero le dará su cuerpo final.';

create function nucleo.actor_actual() returns uuid
  language sql stable parallel restricted
  set search_path = ''
  as $$ select null::uuid $$;
comment on function nucleo.actor_actual() is 'Quién actúa en la transacción. Hoy devuelve NULL siempre; el portero le dará su cuerpo final.';

grant execute on function nucleo.tenant_actual(), nucleo.actor_actual() to coddvisor_app, coddvisor_libros;

-- ---------------------------------------------------------------------------
-- Sellos y candados (BD-09, BD-10)
-- ---------------------------------------------------------------------------
create function nucleo.sellar_fila() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := nucleo.actor_actual();
    new.actualizado_en := new.creado_en;
    new.actualizado_por := new.creado_por;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := old.creado_por;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := nucleo.actor_actual();
    new.version := old.version + 1;
  end if;
  return new;
end
$$;
comment on function nucleo.sellar_fila() is 'Pone quién y cuándo creó y modificó cada fila, y sube version. Lo hace la base: lo que mande la aplicación en esas columnas se pisa.';

create function nucleo.sellar_libro() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  new.creado_en := pg_catalog.now();
  new.creado_por := nucleo.actor_actual();
  return new;
end
$$;
comment on function nucleo.sellar_libro() is 'Pone quién y cuándo anexó cada fila de un libro.';

create function nucleo.rechazar_cambio_de_identidad() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  raise exception 'La identidad de una fila de %.% no cambia', tg_table_schema, tg_table_name
    using errcode = 'CV001';
end
$$;
comment on function nucleo.rechazar_cambio_de_identidad() is 'Frena el cambio de id o de tenant_id de una fila (CV001).';

create function nucleo.rechazar_cambio_en_libro() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  raise exception '%.% solo se anexa: un error se corrige con un movimiento inverso', tg_table_schema, tg_table_name
    using errcode = 'CV002';
end
$$;
comment on function nucleo.rechazar_cambio_en_libro() is 'Frena update, delete y truncate en lo que solo se anexa: los libros y el registro de tablas (CV002).';

-- ---------------------------------------------------------------------------
-- El registro de tablas (BD-01): solo se anexa y acepta las siete clases.
-- ---------------------------------------------------------------------------
create table nucleo.tabla_registrada (
  esquema text not null,
  tabla text not null,
  clase text not null
    constraint tabla_registrada_clase_valida
    check (clase in ('raiz', 'negocio', 'libro', 'custodia', 'catalogo', 'control', 'comun')),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint tabla_registrada_pkey primary key (esquema, tabla)
);
comment on table nucleo.tabla_registrada is 'Cada tabla del sistema con su clase. Solo se anexa. De aquí leen las herramientas; ninguna lista de tablas se escribe a mano.';
comment on column nucleo.tabla_registrada.esquema is 'El esquema de la tabla: el de su módulo.';
comment on column nucleo.tabla_registrada.tabla is 'El nombre de la tabla, único en todo el sistema.';
comment on column nucleo.tabla_registrada.clase is 'raiz, negocio, libro, custodia, catalogo, control o comun (02, «Las siete clases»). Decide aislamiento, permisos, sellos y candados.';
comment on column nucleo.tabla_registrada.creado_en is 'Cuándo se registró.';

create trigger inmutable before update or delete on nucleo.tabla_registrada
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on nucleo.tabla_registrada
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table nucleo.tabla_registrada enable always trigger inmutable;
alter table nucleo.tabla_registrada enable always trigger inmutable_al_vaciar;

-- ---------------------------------------------------------------------------
-- estado (BD-18)
-- ---------------------------------------------------------------------------
create function nucleo.poner_estado(p_tabla regclass, p_clase text) returns void
  language plpgsql
  set search_path = ''
  as $$
declare
  v_nombre text;
begin
  select c.relname into strict v_nombre from pg_catalog.pg_class c where c.oid = p_tabla;
  if p_clase = 'libro' then
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado = %L)',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo');
    execute format('comment on column %s.estado is %L', p_tabla,
      'Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.');
  else
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado in (%L, %L, %L))',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo', 'inactivo', 'eliminado');
    execute format('comment on column %s.estado is %L', p_tabla,
      'activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.');
  end if;
end
$$;
comment on function nucleo.poner_estado(regclass, text) is 'Le pone a una tabla su columna estado (BD-18). La llama solo nucleo.preparar_tabla; nadie la escribe a mano.';

-- ---------------------------------------------------------------------------
-- ¿Un tipo lleva un importe adentro? Un dominio, un arreglo o un tipo compuesto.
-- ---------------------------------------------------------------------------
create function nucleo.contiene_importe(p_tipo oid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    with recursive tipos(oid) as (
      select p_tipo
      union
      select x.siguiente
      from tipos
      join pg_catalog.pg_type t on t.oid = tipos.oid
      cross join lateral (
        select t.typbasetype as siguiente where t.typbasetype <> 0
        union all select t.typelem where t.typelem <> 0 and t.typlen = -1
        union all select a.atttypid from pg_catalog.pg_attribute a
          where t.typrelid <> 0 and a.attrelid = t.typrelid and a.attnum > 0 and not a.attisdropped
      ) x
    )
    select exists (select 1 from tipos where oid = 'nucleo.importe'::pg_catalog.regtype)
  $$;
comment on function nucleo.contiene_importe(oid) is 'Dice si un tipo es nucleo.importe o lo lleva dentro (dominio, arreglo o tipo compuesto). La usan poner_moneda y el verificador.';

-- ---------------------------------------------------------------------------
-- El dinero con su moneda (BD-07, RNF-INT-03)
-- ---------------------------------------------------------------------------
-- Toda tabla con una columna nucleo.importe lleva moneda_codigo y
-- moneda_decimales. La clave compuesta hacia nucleo.moneda (codigo, decimales)
-- impide mentir los decimales y, con on update restrict, impide cambiar los
-- decimales de una moneda en uso. El check rechaza la fracción que la moneda
-- no tiene. Una moneda por tabla; dos monedas piden otra convención.
create function nucleo.poner_moneda(p_tabla regclass) returns void
  language plpgsql
  set search_path = ''
  as $$
declare
  v_nombre text;
  v_columna name;
  v_restriccion text;
begin
  select c.relname into strict v_nombre from pg_catalog.pg_class c where c.oid = p_tabla;
  -- Un importe va en su propia columna: dentro de un dominio, un arreglo o un
  -- tipo compuesto esquivaría su check y su moneda.
  if exists (select 1 from pg_catalog.pg_attribute a
             where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
               and a.atttypid <> 'nucleo.importe'::pg_catalog.regtype
               and nucleo.contiene_importe(a.atttypid)) then
    raise exception '% guarda un importe dentro de otro tipo: va en una columna nucleo.importe', p_tabla
      using errcode = 'CV027';
  end if;
  if not exists (select 1 from pg_catalog.pg_attribute a
                 where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
                   and a.atttypid = 'nucleo.importe'::pg_catalog.regtype) then
    return;
  end if;
  if (select count(*) from pg_catalog.pg_attribute a
      where a.attrelid = p_tabla and a.attnotnull and not a.attisdropped
        and ((a.attname = 'moneda_codigo' and a.atttypid = 'pg_catalog.text'::pg_catalog.regtype)
          or (a.attname = 'moneda_decimales' and a.atttypid = 'pg_catalog.int2'::pg_catalog.regtype))) <> 2 then
    raise exception '% tiene importes sin moneda_codigo text not null y moneda_decimales smallint not null', p_tabla
      using errcode = 'CV027';
  end if;
  -- Se puede volver a llamar al agregar un importe a una tabla ya preparada:
  -- pone solo lo que falta.
  for v_columna in
    select a.attname from pg_catalog.pg_attribute a
    where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
      and a.atttypid = 'nucleo.importe'::pg_catalog.regtype
    order by a.attnum
  loop
    v_restriccion := v_nombre || '_' || v_columna || '_en_su_moneda';
    if pg_catalog.octet_length(v_restriccion) > 63 then
      raise exception 'El nombre % pasa de 63 bytes: acorte el de la tabla o el de la columna', v_restriccion
        using errcode = 'CV027';
    end if;
    if not exists (select 1 from pg_catalog.pg_constraint k where k.conrelid = p_tabla and k.conname = v_restriccion) then
      execute format('alter table %s add constraint %I check (%I = pg_catalog.round(%I, moneda_decimales))',
        p_tabla, v_restriccion, v_columna, v_columna);
    end if;
  end loop;
  if not exists (select 1 from pg_catalog.pg_constraint k where k.conrelid = p_tabla and k.conname = v_nombre || '_moneda_fkey') then
    execute format('alter table %s add constraint %I foreign key (moneda_codigo, moneda_decimales) references nucleo.moneda (codigo, decimales) on update restrict on delete restrict',
      p_tabla, v_nombre || '_moneda_fkey');
  end if;
end
$$;
comment on function nucleo.poner_moneda(regclass) is 'Ata cada columna nucleo.importe de una tabla a su moneda: el check de la fracción y la clave hacia nucleo.moneda (codigo, decimales). La llama nucleo.preparar_tabla, y quien migra la vuelve a llamar al agregar un importe a una tabla ya preparada.';

-- ---------------------------------------------------------------------------
-- La única puerta para que una tabla exista. Nace con las siete clases.
-- ---------------------------------------------------------------------------
create function nucleo.preparar_tabla(p_tabla regclass, p_clase text) returns void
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
  if v_tiene_negocio and p_clase in ('catalogo', 'comun', 'control') then
    raise exception '% tiene tenant_id: es de un negocio, no de la clase %', p_tabla, p_clase using errcode = 'CV029';
  end if;
  -- La clave de cada clase: (tenant_id, id) en las de un negocio, (id) en la raíz.
  v_esperada := case when p_clase in ('negocio', 'libro', 'custodia') then array['tenant_id', 'id']
                     when p_clase = 'raiz' then array['id'] end;
  if v_esperada is not null and v_esperada is distinct from (
      select array_agg(a.attname::text order by k.n)
      from pg_catalog.pg_constraint c
      cross join lateral unnest(c.conkey) with ordinality as k(attnum, n)
      join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      where c.conrelid = p_tabla and c.contype = 'p') then
    raise exception 'La clave de % no es (%): es la de la clase %', p_tabla, array_to_string(v_esperada, ', '), p_clase
      using errcode = 'CV030';
  end if;
  -- Los sellos que la base va a llenar.
  v_sellos := case when p_clase = 'libro' then array['creado_en', 'creado_por']
                   when p_clase in ('raiz', 'negocio', 'custodia', 'comun')
                     then array['creado_en', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'] end;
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
comment on function nucleo.preparar_tabla(regclass, text) is 'Registra una tabla con su clase y le aplica lo que le toca: seguridad por fila, permisos, sellos, candados, la regla del dinero y su columna estado. Se llama una vez, en la migración que crea la tabla. Solo la ejecuta quien migra.';

-- ---------------------------------------------------------------------------
-- El catálogo de monedas. Nace vacío: las filas llegan con el paquete de cada país.
-- ---------------------------------------------------------------------------
create table nucleo.moneda (
  codigo text not null constraint moneda_codigo_valido check (codigo ~ '^[A-Z]{3}$'),
  simbolo text not null constraint moneda_simbolo_presente check (pg_catalog.btrim(simbolo) <> ''),
  decimales smallint not null constraint moneda_decimales_validos check (decimales between 0 and 4),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint moneda_pkey primary key (codigo),
  constraint moneda_codigo_decimales_key unique (codigo, decimales)
);
comment on table nucleo.moneda is 'Las monedas con sus decimales. Igual para todos los negocios; solo la cambia una migración. Los decimales de una moneda en uso no cambian: lo impide la clave de cada tabla con importes.';
comment on column nucleo.moneda.codigo is 'Código ISO 4217 de tres letras.';
comment on column nucleo.moneda.simbolo is 'El símbolo con que se muestra un monto.';
comment on column nucleo.moneda.decimales is 'Cuántos decimales tiene la moneda, de 0 a 4 (el 4 es ESCALA_DE_LA_BASE). Mientras ninguna fila la usa se puede corregir; desde el primer uso, no.';
comment on column nucleo.moneda.creado_en is 'Cuándo entró la moneda al catálogo.';

select nucleo.preparar_tabla('nucleo.tabla_registrada', 'control');
select nucleo.preparar_tabla('nucleo.moneda', 'catalogo');
