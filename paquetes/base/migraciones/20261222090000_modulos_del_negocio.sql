-- Los módulos que cada negocio enciende o apaga (RF-REG-03, RF-NEG-05,
-- RNF-CFG-02). Plan: arquitectura/funciones/2026-12-11-medios-de-cobro, parte F.
-- Solo agrega.
--
-- Qué módulos existen, cuáles se pueden apagar y cuáles trae encendidos cada
-- plan son datos: aquí no hay el nombre de un módulo fuera de las filas que se
-- siembran. Van en esta migración y no en las semillas de un país porque son de
-- los planes, iguales en todo país, como configuracion.derecho.
--
-- configuracion no usa a identidad (05): su puerta anotar_modulo no revisa el
-- permiso, y por eso la ejecuta solo el rol de puertas de identidad, detrás de
-- identidad.encender_modulo, que sí lo revisa. La aplicación no la ejecuta.
--
-- Errores propios nuevos:
--   CV140  el módulo no existe o el plan del negocio no lo trae
--   CV141  ese módulo no se puede apagar
-- Usa además CV044, CV051, CV055, CV057 y CV090 como identidad, y CV028 al
-- crear el rol.
-- Orden de los candados: configuracion.modulos|negocio y después la operación
-- (op_id). Sembrar toma solo el primero.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- El rol de puertas de configuracion. Los roles son del clúster: se crea solo
-- si falta, y si ya existe se exige que no tenga permisos de más (las mismas
-- preguntas de 20261215090000_puertas_con_dueno.sql).
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'coddvisor_puertas_configuracion') then
    create role coddvisor_puertas_configuracion nologin nosuperuser nobypassrls nocreatedb nocreaterole;
  elsif exists (select 1 from pg_catalog.pg_roles r
                where r.rolname = 'coddvisor_puertas_configuracion'
                  and (r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreatedb or r.rolcreaterole
                       or r.rolreplication
                       or exists (select 1 from pg_catalog.pg_auth_members a where a.member = r.oid)
                       or exists (select 1 from pg_catalog.pg_auth_members a
                                  where a.roleid = r.oid and a.member <> current_user::regrole)
                       or exists (select 1 from pg_catalog.pg_shdepend d
                                  where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                                    and d.dbid in (0, (select oid from pg_catalog.pg_database
                                                       where datname = pg_catalog.current_database()))))) then
    raise exception 'El rol coddvisor_puertas_configuracion ya existe con permisos de más' using errcode = 'CV028';
  end if;
end
$$;
comment on role coddvisor_puertas_configuracion is 'Dueño de las puertas de configuracion (los módulos de cada negocio). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';
grant coddvisor_puertas_configuracion to current_user;

-- reemplaza: nucleo.rol_de_puertas suma el área de configuracion (BD-14). Las
-- demás líneas son las de 20261215090000_puertas_con_dueno.sql.
create or replace function nucleo.rol_de_puertas(p_esquema name)
returns name
language sql
immutable
set search_path = ''
as $$
  select case p_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'empleo' then 'coddvisor_puertas_empleo'
    -- Al juntar con la migración 20261221090000 (T5), aquí va la línea de tesoreria.
    when 'configuracion' then 'coddvisor_puertas_configuracion'
  end::name
$$;

-- ---------------------------------------------------------------------------
-- Las tablas.
-- ---------------------------------------------------------------------------
create table configuracion.modulo (
  codigo text not null constraint modulo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  se_puede_apagar boolean not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint modulo_pkey primary key (codigo)
);
comment on table configuracion.modulo is 'Los módulos que un negocio ve encendidos o apagados en Ajustes (RF-REG-03). Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.';
comment on column configuracion.modulo.codigo is 'El código estable del módulo, el de su esquema.';
comment on column configuracion.modulo.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column configuracion.modulo.se_puede_apagar is 'Falso en un módulo que siempre está encendido: Ajustes no ofrece apagarlo y la base no lo deja.';
comment on column configuracion.modulo.creado_en is 'Cuándo entró al catálogo.';

create table configuracion.modulo_de_fabrica (
  plan_codigo text not null,
  modulo_codigo text not null,
  vigente_desde timestamptz not null,
  encendido boolean not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint modulo_de_fabrica_pkey primary key (plan_codigo, modulo_codigo, vigente_desde),
  constraint modulo_de_fabrica_plan_fkey foreign key (plan_codigo) references configuracion.plan (codigo) on delete restrict,
  constraint modulo_de_fabrica_modulo_fkey foreign key (modulo_codigo) references configuracion.modulo (codigo) on delete restrict
);
comment on table configuracion.modulo_de_fabrica is 'Los módulos que trae cada plan y si nacen encendidos, con su fecha. Cambiarlo es agregar una fila: rige para los negocios que se abren después. Un plan sin ninguna fila vigente toma las del plan de fábrica; si tiene alguna, lo que no nombra no lo trae.';
comment on column configuracion.modulo_de_fabrica.plan_codigo is 'El plan.';
comment on column configuracion.modulo_de_fabrica.modulo_codigo is 'El módulo que trae.';
comment on column configuracion.modulo_de_fabrica.vigente_desde is 'Desde cuándo rige, hasta la fila siguiente del mismo plan y módulo.';
comment on column configuracion.modulo_de_fabrica.encendido is 'Verdadero si el negocio nace con el módulo encendido. Falso: lo trae apagado, y el dueño lo puede encender.';
comment on column configuracion.modulo_de_fabrica.creado_en is 'Cuándo entró al catálogo.';
create index modulo_de_fabrica_modulo on configuracion.modulo_de_fabrica (modulo_codigo);

create table configuracion.modulo_del_negocio (
  tenant_id uuid not null,
  id uuid not null,
  modulo_codigo text not null,
  numero integer not null constraint modulo_del_negocio_numero_positivo check (numero > 0),
  encendido boolean not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint modulo_del_negocio_pkey primary key (tenant_id, id),
  constraint modulo_del_negocio_numero_unico unique (tenant_id, modulo_codigo, numero),
  constraint modulo_del_negocio_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde),
  constraint modulo_del_negocio_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint modulo_del_negocio_modulo_fkey foreign key (modulo_codigo) references configuracion.modulo (codigo) on delete restrict,
  constraint modulo_del_negocio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint modulo_del_negocio_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table configuracion.modulo_del_negocio is 'Si cada módulo está encendido en el negocio, por tramos con fecha (RF-REG-03, RNF-CFG-02). Cada cambio cierra el tramo abierto y abre otro: lo de antes no se pisa. Es custodia: la escriben solo las puertas de configuracion, nunca la aplicación. Encendido no es el estado de la fila.';
comment on column configuracion.modulo_del_negocio.tenant_id is 'El negocio.';
comment on column configuracion.modulo_del_negocio.id is 'UUIDv7.';
comment on column configuracion.modulo_del_negocio.modulo_codigo is 'El módulo.';
comment on column configuracion.modulo_del_negocio.numero is 'El número del tramo en ese módulo: 1 al nacer y uno más en cada cambio. Es la versión que ve la pantalla; version, en cambio, cuenta los cambios de la fila.';
comment on column configuracion.modulo_del_negocio.encendido is 'Verdadero si el módulo está encendido en ese tramo.';
comment on column configuracion.modulo_del_negocio.vigente_desde is 'Desde cuándo vale.';
comment on column configuracion.modulo_del_negocio.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: es como está hoy.';
comment on column configuracion.modulo_del_negocio.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column configuracion.modulo_del_negocio.creado_por is 'Quién hizo el cambio. Lo pone la base.';
comment on column configuracion.modulo_del_negocio.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column configuracion.modulo_del_negocio.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column configuracion.modulo_del_negocio.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('configuracion.modulo', 'catalogo');
select nucleo.preparar_tabla('configuracion.modulo_de_fabrica', 'catalogo');
select nucleo.preparar_tabla('configuracion.modulo_del_negocio', 'custodia');
select nucleo.prohibir_borrado('configuracion.modulo');
select nucleo.prohibir_borrado('configuracion.modulo_de_fabrica');
select nucleo.prohibir_borrado('configuracion.modulo_del_negocio');

-- Dos tramos del mismo módulo no se cruzan, y por eso hay uno solo abierto.
alter table configuracion.modulo_del_negocio
  add constraint modulo_del_negocio_sin_cruces
  exclude using gist (tenant_id with =, modulo_codigo with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&)
  where (estado = 'activo');

-- ---------------------------------------------------------------------------
-- Los datos de fábrica. Hoy se puede apagar un solo módulo, el que nace con
-- esta función; cada módulo nuevo suma sus filas en su migración. «gratis» es
-- el plan de fábrica, el Básico. El permiso es de todo el negocio y no es
-- grave: encender un módulo no le da acceso a nadie.
-- ---------------------------------------------------------------------------
insert into configuracion.modulo (codigo, clave_de_texto, se_puede_apagar) values
  ('tesoreria', 'configuracion.modulos.tesoreria', true);
insert into configuracion.modulo_de_fabrica (plan_codigo, modulo_codigo, vigente_desde, encendido) values
  ('gratis', 'tesoreria', '2026-12-11 00:00:00-05', true);
insert into identidad.permiso (codigo, clave_de_texto) values
  ('configuracion.modulos', 'identidad.permisos.configuracion_modulos');
insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, solo_su_local) values
  ('dueno', 'configuracion.modulos', false);

-- ---------------------------------------------------------------------------
-- Lo que se lee.
-- ---------------------------------------------------------------------------
create function configuracion.modulos_del_plan(p_en timestamptz)
  returns table (codigo text, clave text, se_puede_apagar boolean, encendido boolean)
  language sql stable
  set search_path = ''
  as $$
    with candidato as (
      -- Primero el plan del negocio; después, el de fábrica.
      (select p.plan_codigo, 1 as orden from configuracion.plan_del_negocio p
        where p.tenant_id = nucleo.tenant_actual() and p.estado = 'activo'
          and p.vigente_desde <= p_en and (p.vigente_hasta is null or p_en < p.vigente_hasta))
      union all
      (select p.codigo, 2 from configuracion.plan p where p.de_fabrica and p.estado = 'activo')
    ), elegido as (
      select c.plan_codigo from candidato c
       where exists (select 1 from configuracion.modulo_de_fabrica f
                     where f.plan_codigo = c.plan_codigo and f.estado = 'activo' and f.vigente_desde <= p_en)
       order by c.orden
       limit 1
    )
    select distinct on (m.codigo) m.codigo, m.clave_de_texto, m.se_puede_apagar, f.encendido or not m.se_puede_apagar
      from elegido e
      join configuracion.modulo_de_fabrica f on f.plan_codigo = e.plan_codigo and f.estado = 'activo'
        and f.vigente_desde <= p_en
      join configuracion.modulo m on m.codigo = f.modulo_codigo and m.estado = 'activo'
     order by m.codigo, f.vigente_desde desc
  $$;
comment on function configuracion.modulos_del_plan(timestamptz) is 'Los módulos que en esa fecha trae el plan del negocio abierto, y si nacen encendidos. Un plan sin módulos propios trae los del plan de fábrica.';

create function configuracion.modulos_del_negocio(p_en timestamptz default null)
  returns table (codigo text, clave text, se_puede_apagar boolean, encendido boolean, version integer)
  language plpgsql stable
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los módulos se leen con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  return query
    select p.codigo, p.clave, p.se_puede_apagar,
           not p.se_puede_apagar or coalesce(n.encendido, false),
           coalesce(n.numero, 0)
      from configuracion.modulos_del_plan(coalesce(p_en, pg_catalog.now())) p
      -- Sin fecha, el tramo abierto y no el de now(): un cambio de esta misma
      -- transacción empieza después de now().
      left join configuracion.modulo_del_negocio n
        on n.tenant_id = v_tenant and n.modulo_codigo = p.codigo and n.estado = 'activo'
       and case when p_en is null then n.vigente_hasta is null
                else n.vigente_desde <= p_en and (n.vigente_hasta is null or p_en < n.vigente_hasta) end
     order by p.codigo;
end
$$;
comment on function configuracion.modulos_del_negocio(timestamptz) is 'Los módulos del negocio abierto: si cada uno está encendido, si se puede apagar y la versión que pide identidad.encender_modulo. Sin fecha, como están hoy; con fecha, como estaban entonces (RNF-CFG-02). Lo que el plan no trae no sale (RF-PLA-02). Lo que se puede apagar y nunca se sembró sale apagado, con la versión 0. La lee todo integrante: de aquí sale el menú. Sin un negocio abierto, CV090.';

grant execute on function configuracion.modulos_del_plan(timestamptz), configuracion.modulos_del_negocio(timestamptz)
  to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo que se escribe.
-- ---------------------------------------------------------------------------
create function configuracion.trabar_modulos() returns uuid
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los módulos se cambian con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Los módulos se cambian en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('configuracion.modulos|' || v_tenant::text, 0));
  return v_tenant;
end
$$;
comment on function configuracion.trabar_modulos() is 'El primer candado de toda puerta que cambia los módulos de un negocio: van en fila. Devuelve el negocio abierto. Sin él, CV090; fuera de read committed, donde el candado no protege, CV055.';

create function configuracion.sembrar_modulos() returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := configuracion.trabar_modulos();
begin
  -- Todo o nada: con un solo módulo anotado, el negocio ya nació. Completar lo
  -- que falta le cambiaría a uno de antes lo que su plan trae desde después.
  if exists (select 1 from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant) then
    return;
  end if;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, encendido, vigente_desde)
    select v_tenant, nucleo.uuid_nuevo(), p.codigo, 1, p.encendido, pg_catalog.now()
      from configuracion.modulos_del_plan(pg_catalog.now()) p;
end
$$;
comment on function configuracion.sembrar_modulos() is 'Le da al negocio abierto los módulos que trae hoy su plan, encendidos o apagados como nacen. La llama el servidor al abrir un negocio, en la misma transacción. Se puede repetir: si el negocio ya tiene algún módulo anotado, no hace nada. No pide permiso: solo escribe lo que dice el plan.';
grant execute on function configuracion.sembrar_modulos() to coddvisor_app;

create function configuracion.anotar_modulo(p_modulo text, p_encendido boolean, p_version integer) returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := configuracion.trabar_modulos();
  v_hoy record;
  v_momento timestamptz;
  v_numero integer;
begin
  if p_modulo is null or p_encendido is null then
    raise exception 'Falta el módulo o si se enciende' using errcode = '22004';
  end if;
  select m.se_puede_apagar, m.encendido, m.version into v_hoy
    from configuracion.modulos_del_negocio() m where m.codigo = p_modulo;
  if not found then
    raise exception 'El módulo % no existe para este negocio', p_modulo using errcode = 'CV140';
  end if;
  if not p_encendido and not v_hoy.se_puede_apagar then
    raise exception 'El módulo % no se puede apagar', p_modulo using errcode = 'CV141';
  end if;
  if p_version is distinct from v_hoy.version then
    raise exception 'El módulo % cambió desde que se abrió', p_modulo using errcode = 'CV057';
  end if;
  if p_encendido = v_hoy.encendido then
    return v_hoy.version;
  end if;
  -- La hora del momento y no la de now(), que es de antes de esperar el
  -- candado; y siempre después del tramo que se cierra.
  select greatest(pg_catalog.clock_timestamp(), pg_catalog.max(n.vigente_desde) + interval '1 microsecond'),
         coalesce(pg_catalog.max(n.numero), 0) + 1
    into v_momento, v_numero
    from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant and n.modulo_codigo = p_modulo;
  update configuracion.modulo_del_negocio set vigente_hasta = v_momento
    where tenant_id = v_tenant and modulo_codigo = p_modulo and estado = 'activo' and vigente_hasta is null;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, encendido, vigente_desde)
    values (v_tenant, nucleo.uuid_nuevo(), p_modulo, v_numero, p_encendido, v_momento);
  return v_numero;
end
$$;
comment on function configuracion.anotar_modulo(text, boolean, integer) is 'Enciende o apaga un módulo del negocio abierto desde este momento, sobre la versión que se vio (CV057), y devuelve la nueva. Si ya está así, no escribe nada. Un módulo que no existe o que el plan no trae es CV140; uno que no se puede apagar, CV141. No revisa el permiso: la ejecuta solo el rol de puertas de identidad, detrás de identidad.encender_modulo.';

create function identidad.encender_modulo(p_op_id uuid, p_modulo text, p_encendido boolean, p_version integer)
  returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_huella text;
  v_hecha jsonb;
  v_version integer;
begin
  perform identidad.revisar_contexto();
  -- Antes de mirar el permiso: si hay que esperar a otro dueño, el permiso se
  -- revisa después de la espera.
  perform configuracion.trabar_modulos();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'modulo', p_modulo, 'encendido', p_encendido, 'version', p_version));
  v_hecha := identidad.operacion_hecha(p_op_id, 'encender_modulo', v_huella);
  perform identidad.exigir_permiso('configuracion.modulos', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_version := configuracion.anotar_modulo(p_modulo, p_encendido, p_version);
  perform identidad.anotar_operacion(p_op_id, 'encender_modulo', v_huella,
    pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$$;
comment on function identidad.encender_modulo(uuid, text, boolean, integer) is 'La cuenta con configuracion.modulos en todo el negocio (hoy, solo el dueño; CV044) enciende o apaga un módulo, sobre la versión que vio (CV057). Un módulo que no existe o que el plan no trae es CV140; uno que no se puede apagar, CV141. Sin una membresía vigente, CV090. Apagarlo no borra nada. Devuelve la versión nueva, o la misma si ya estaba así. El mismo op_id devuelve lo mismo; con otros datos, CV051.';
grant execute on function identidad.encender_modulo(uuid, text, boolean, integer) to coddvisor_app;
comment on column identidad.operacion.tipo is 'Qué operación: invitar, cancelar_invitacion, cambiar_rol, cambiar_situacion, agregar_local o encender_modulo.';

-- ---------------------------------------------------------------------------
-- Lo que puede cada rol de puertas (BD-14), y el dueño de cada puerta.
-- ---------------------------------------------------------------------------
grant usage on schema nucleo, configuracion to coddvisor_puertas_configuracion;
grant select on
  configuracion.modulo,
  configuracion.modulo_de_fabrica,
  configuracion.plan,
  configuracion.plan_del_negocio
  to coddvisor_puertas_configuracion;
grant select, insert, update on configuracion.modulo_del_negocio to coddvisor_puertas_configuracion;
grant execute on function
  configuracion.modulos_del_negocio(timestamptz),
  configuracion.modulos_del_plan(timestamptz),
  configuracion.trabar_modulos(),
  nucleo.actor_actual(),
  nucleo.contexto_firmado(),
  nucleo.cuenta_actual(),
  nucleo.tenant_actual(),
  nucleo.uuid_nuevo()
  to coddvisor_puertas_configuracion;
grant execute on function
  configuracion.anotar_modulo(text, boolean, integer),
  configuracion.trabar_modulos()
  to coddvisor_puertas_identidad;

select nucleo.preparar_puerta('configuracion.sembrar_modulos()');
select nucleo.preparar_puerta('configuracion.anotar_modulo(text, boolean, integer)');
select nucleo.preparar_puerta('identidad.encender_modulo(uuid, text, boolean, integer)');
