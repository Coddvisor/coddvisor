-- El equipo de Coddvisor lee la cola de Talento (ola 5, rebanada R2; RF-TAL-06,
-- decisión D4). Entra con Google y un código de su app de códigos, que es
-- obligatorio (decidido el 7-dic-2026). Cada lectura queda anotada. Solo
-- agrega. Lo explica arquitectura/modulos/identidad.md, «El equipo de Coddvisor».
-- El código lo revisa el servidor, que tiene la llave para descifrar el
-- secreto; la base exige que el paso sea nuevo (no se usa un código dos veces)
-- y que el segundo paso de esa sesión siga vigente.
-- Errores propios nuevos:
--   CV052  la cuenta no es del equipo de Coddvisor, o su segundo paso no está vigente
--   CV053  un código ya usado, o el segundo paso no está anotado
--   CV054  la revisión ya se resolvió de otra forma
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Cuántas horas vale el segundo paso de una sesión, por persona del equipo.
alter table control.equipo_coddvisor add column horas_del_segundo_paso smallint not null default 12
  constraint equipo_coddvisor_horas_validas check (horas_del_segundo_paso between 1 and 24);
comment on column control.equipo_coddvisor.horas_del_segundo_paso is 'Cuántas horas vale el segundo paso dado en una sesión. Después, pide el código otra vez.';

-- ---------------------------------------------------------------------------
-- El segundo paso: el secreto de la app de códigos, cifrado por el servidor.
-- ---------------------------------------------------------------------------
create table control.segundo_paso (
  id uuid not null,
  cuenta_id uuid not null,
  secreto_cifrado text not null constraint segundo_paso_secreto_presente check (pg_catalog.btrim(secreto_cifrado) <> ''),
  situacion text not null default 'pendiente'
    constraint segundo_paso_situacion_valida check (situacion in ('pendiente', 'activo')),
  ultimo_paso bigint not null default 0 constraint segundo_paso_ultimo_paso_valido check (ultimo_paso >= 0),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint segundo_paso_pkey primary key (id),
  constraint segundo_paso_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint segundo_paso_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint segundo_paso_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table control.segundo_paso is 'La app de códigos de cada persona del equipo de Coddvisor. El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos.';
comment on column control.segundo_paso.id is 'UUIDv7.';
comment on column control.segundo_paso.cuenta_id is 'La cuenta de la persona del equipo.';
comment on column control.segundo_paso.secreto_cifrado is '[sensible] El secreto de la app de códigos, cifrado con la llave del servidor (AES-256-GCM). Nunca en claro.';
comment on column control.segundo_paso.situacion is 'pendiente (se anotó y falta confirmarlo con un código) o activo.';
comment on column control.segundo_paso.ultimo_paso is 'El último paso de 30 segundos que se usó: un código no sirve dos veces.';
comment on column control.segundo_paso.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.segundo_paso.creado_por is 'Quién lo anotó. Lo pone la base.';
comment on column control.segundo_paso.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.segundo_paso.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column control.segundo_paso.version is 'Sube en cada cambio. La pone la base.';
alter table control.segundo_paso alter column secreto_cifrado set statistics 0;

create table control.segundo_paso_dado (
  id uuid not null,
  cuenta_id uuid not null,
  sesion_id uuid not null,
  vence_en timestamptz not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint segundo_paso_dado_pkey primary key (id),
  constraint segundo_paso_dado_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint segundo_paso_dado_sesion_fkey foreign key (sesion_id) references control.sesion (id) on delete restrict
);
comment on table control.segundo_paso_dado is 'Cada vez que una persona del equipo dio su código en una sesión, y hasta cuándo vale. Solo se anexa.';
comment on column control.segundo_paso_dado.id is 'UUIDv7.';
comment on column control.segundo_paso_dado.cuenta_id is 'La cuenta.';
comment on column control.segundo_paso_dado.sesion_id is 'La sesión donde lo dio. En otra sesión no vale.';
comment on column control.segundo_paso_dado.vence_en is 'Hasta cuándo vale.';
comment on column control.segundo_paso_dado.creado_en is 'Cuándo lo dio.';

create table control.lectura_del_equipo (
  id uuid not null,
  cuenta_id uuid not null,
  revision_id uuid,
  puerta text not null constraint lectura_del_equipo_puerta_valida check (puerta in ('cola', 'caso')),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint lectura_del_equipo_pkey primary key (id),
  constraint lectura_del_equipo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint lectura_del_equipo_revision_fkey foreign key (revision_id) references control.revision_del_equipo (id) on delete restrict,
  constraint lectura_del_equipo_caso_con_revision check ((puerta = 'caso') = (revision_id is not null))
);
comment on table control.lectura_del_equipo is 'Cada lectura del equipo de Coddvisor: quién, cuándo y por qué puerta (RF-TAL-06). Solo se anexa; la escribe la misma puerta que entrega, antes de entregar.';
comment on column control.lectura_del_equipo.id is 'UUIDv7.';
comment on column control.lectura_del_equipo.cuenta_id is 'Quién leyó.';
comment on column control.lectura_del_equipo.revision_id is 'El caso que leyó. Vacío cuando leyó la cola.';
comment on column control.lectura_del_equipo.puerta is 'Por qué puerta: cola (la lista) o caso (un aviso con su negocio).';
comment on column control.lectura_del_equipo.creado_en is 'Cuándo leyó.';

select nucleo.preparar_tabla('control.segundo_paso', 'control');
select nucleo.preparar_tabla('control.segundo_paso_dado', 'control');
select nucleo.preparar_tabla('control.lectura_del_equipo', 'control');
select nucleo.prohibir_borrado('control.segundo_paso');
select nucleo.prohibir_borrado('control.segundo_paso_dado');
select nucleo.prohibir_borrado('control.lectura_del_equipo');

create trigger sello before insert or update on control.segundo_paso
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.segundo_paso enable always trigger sello;
create trigger inmutable before update on control.segundo_paso_dado
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.segundo_paso_dado enable always trigger inmutable;
create trigger inmutable before update on control.lectura_del_equipo
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.lectura_del_equipo enable always trigger inmutable;

create unique index segundo_paso_uno_por_cuenta on control.segundo_paso (cuenta_id) where estado = 'activo';
create index segundo_paso_dado_sesion on control.segundo_paso_dado (sesion_id, vence_en);
create index segundo_paso_dado_cuenta on control.segundo_paso_dado (cuenta_id);
create index lectura_del_equipo_cuenta on control.lectura_del_equipo (cuenta_id, creado_en);
create index lectura_del_equipo_revision on control.lectura_del_equipo (revision_id);

-- ---------------------------------------------------------------------------
-- El contexto del equipo, firmado como el del portero, en su propio lugar:
-- abrir un negocio no lo abre, y escribirlo a mano no vale.
-- ---------------------------------------------------------------------------
create function nucleo.firmar_equipo(p_cuenta uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.firmar_equipo(uuid) is 'Fija la persona del equipo de Coddvisor de la transacción, firmada. Solo la llama portero.abrir_equipo; la aplicación no la ejecuta.';

create function nucleo.equipo_actual() returns uuid
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return null;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 or v_partes[2] <> 'equipo'
     or v_partes[3] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:3], '|')) is distinct from v_partes[4] then
    return null;
  end if;
  -- La persona del equipo es la misma cuenta que abrió el portero.
  if nullif(v_partes[1], '')::uuid is distinct from nucleo.cuenta_actual() then
    return null;
  end if;
  return nullif(v_partes[1], '')::uuid;
end
$$;
comment on function nucleo.equipo_actual() is 'La persona del equipo de Coddvisor que abrió el portero en esta transacción, con su segundo paso vigente. Sin eso, NULL: falla cerrado.';
grant execute on function nucleo.equipo_actual() to coddvisor_app;

create function identidad.es_del_equipo(p_cuenta uuid) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    select exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = p_cuenta and e.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.now()
                     and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta))
  $$;
comment on function identidad.es_del_equipo(uuid) is 'Si la cuenta es hoy del equipo de Coddvisor (control.equipo_coddvisor vigente).';

create function portero.abrir_equipo(p_llave text, p_cuenta uuid, p_sesion uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform portero.revisar_llave(p_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo(p_cuenta)
     or not exists (select 1 from control.segundo_paso_dado d
                    join control.sesion s on s.id = d.sesion_id
                    where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                      and d.vence_en > pg_catalog.now()
                      and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now()) then
    return false;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  return true;
end
$$;
comment on function portero.abrir_equipo(text, uuid, uuid) is 'Abre a la persona del equipo de Coddvisor en la transacción, sin abrir ningún negocio, si hoy es del equipo y dio su segundo paso en esta sesión y sigue vigente. Si no, no abre nada y devuelve falso.';
grant execute on function portero.abrir_equipo(text, uuid, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Anotar, confirmar y dar el segundo paso. Las llama el servidor con la
-- persona abierta (portero.abrir_persona): el código lo revisa él.
-- ---------------------------------------------------------------------------
create function identidad.segundo_paso_de_la_cuenta(out situacion text, out secreto_cifrado text, out ultimo_paso bigint)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  select s.situacion, s.secreto_cifrado, s.ultimo_paso into situacion, secreto_cifrado, ultimo_paso
    from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo';
  if not found then
    situacion := 'sin_anotar';
  end if;
end
$$;
comment on function identidad.segundo_paso_de_la_cuenta() is 'La app de códigos de la persona del equipo abierta: su situación, su secreto cifrado y su último paso usado. Solo para el equipo (CV052).';

create function identidad.anotar_segundo_paso(p_secreto_cifrado text) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  -- Uno activo no se cambia desde la aplicación: se reinicia fuera de ella.
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.situacion = 'activo') then
    raise exception 'La cuenta ya tiene su app de códigos' using errcode = 'CV053';
  end if;
  update control.segundo_paso set estado = 'eliminado' where cuenta_id = v_cuenta and estado = 'activo';
  insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (nucleo.uuid_nuevo(), v_cuenta, p_secreto_cifrado);
end
$$;
comment on function identidad.anotar_segundo_paso(text) is 'Anota el secreto cifrado de la app de códigos de la persona del equipo abierta, pendiente de confirmar. Uno ya activo no se cambia desde la aplicación (CV053).';

create function identidad.dar_segundo_paso(p_sesion uuid, p_paso bigint) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_horas smallint;
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  -- El código vale una vez: el paso tiene que ser posterior al último usado.
  update control.segundo_paso s set situacion = 'activo', ultimo_paso = p_paso
    where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.ultimo_paso < p_paso;
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos anotada' using errcode = 'CV053';
  end if;
  if not exists (select 1 from control.sesion s where s.id = p_sesion and s.cuenta_id = v_cuenta and s.estado = 'activo') then
    raise exception 'La sesión no es de la cuenta' using errcode = 'CV052';
  end if;
  select min(e.horas_del_segundo_paso) into v_horas from control.equipo_coddvisor e
    where e.cuenta_id = v_cuenta and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (nucleo.uuid_nuevo(), v_cuenta, p_sesion, pg_catalog.now() + pg_catalog.make_interval(hours => v_horas));
end
$$;
comment on function identidad.dar_segundo_paso(uuid, bigint) is 'Anota que la persona del equipo dio un código válido en su sesión (el servidor lo revisó): confirma la app si estaba pendiente y abre el segundo paso por las horas de su fila del equipo. Un paso igual o anterior al último usado es CV053.';

grant execute on function identidad.segundo_paso_de_la_cuenta(), identidad.anotar_segundo_paso(text),
  identidad.dar_segundo_paso(uuid, bigint) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- La cola del equipo (RF-TAL-06). Cada puerta anota la lectura antes de entregar.
-- ---------------------------------------------------------------------------
create function empleo.revisar_equipo() returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso, lee la cola' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_equipo() is 'La persona del equipo abierta por portero.abrir_equipo, o CV052.';
grant execute on function empleo.revisar_equipo() to coddvisor_app;

create function empleo.cola_del_equipo(p_limite integer)
  returns table (revision_id uuid, motivo_de_entrada text, puesto text, distrito text, entro_en timestamptz)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
begin
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'cola');
  -- La cola cruza negocios: la lee la puerta, como dueña de las tablas, sin
  -- abrir ninguno. Entrega solo lo que hace falta para elegir un caso.
  perform nucleo.firmar_contexto(null, v_cuenta);
  return query
    select r.id, r.motivo_de_entrada, x.puesto, x.distrito, r.creado_en
    from control.revision_del_equipo r
    cross join lateral empleo.aviso_del_caso(r.negocio_id, r.aviso_id, v_cuenta) x
    where r.situacion = 'pendiente' and r.estado = 'activo'
    order by r.creado_en, r.id
    limit least(greatest(coalesce(p_limite, 50), 1), 100);
end
$$;

-- Lee el puesto y el distrito de un aviso de otro negocio, abriendo ese negocio
-- solo dentro de esta llamada y cerrándolo al salir.
create function empleo.aviso_del_caso(p_negocio uuid, p_aviso uuid, p_cuenta uuid)
  returns table (puesto text, distrito text)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  return query
    select a.puesto, coalesce(l.distrito, l.division_territorial)
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where a.tenant_id = p_negocio and a.id = p_aviso;
  perform nucleo.firmar_contexto(null, p_cuenta);
end
$$;
comment on function empleo.aviso_del_caso(uuid, uuid, uuid) is 'El puesto y el distrito del aviso de un caso de la cola. Abre ese negocio solo dentro de la llamada. La llaman solo las puertas del equipo; la aplicación no la ejecuta.';
comment on function empleo.cola_del_equipo(integer) is 'Los casos pendientes de la cola del equipo de Coddvisor, los más antiguos primero, hasta 100. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';
grant execute on function empleo.cola_del_equipo(integer) to coddvisor_app;

create function empleo.leer_caso(p_revision uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones ni la dirección exacta.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.pide_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones ni la dirección. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';
grant execute on function empleo.leer_caso(uuid) to coddvisor_app;

create function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text := case when p_aprobar then 'aprobada' else 'rechazada' end;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo' for update;
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta, resuelto_en = pg_catalog.now()
    where id = p_revision;

  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- El mismo candado del negocio que publicar y anotar el RUC.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_caso.negocio_id::text, 0));
  -- Solo un aviso que sigue esperando sale al público o vuelve al negocio.
  if exists (select 1 from empleo.aviso a
             where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id and a.situacion = 'en_revision') then
    if p_aprobar then
      perform empleo.exponer_aviso(v_caso.aviso_id);
    else
      update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
        where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    end if;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$$;
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. Aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Solo con el equipo abierto (CV052). Repetir la misma resolución da lo mismo.';
grant execute on function empleo.resolver_revision(uuid, boolean, text) to coddvisor_app;
