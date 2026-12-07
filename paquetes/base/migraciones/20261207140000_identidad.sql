-- El módulo identidad (ola 5, rebanada R1): los roles y permisos de fábrica,
-- la membresía con un solo dueño principal, el portero y abrir un negocio.
-- Lo explica arquitectura/modulos/identidad.md. Solo agrega.
-- Errores propios nuevos:
--   CV034  un negocio queda sin dueño principal
--   CV035  la llave del portero no es la del servidor
--   CV036  abrir un negocio sin una cuenta abierta por el portero
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';

create schema identidad;
revoke all on schema identidad from public;
grant usage on schema identidad to coddvisor_app, coddvisor_libros;
comment on schema identidad is 'El módulo identidad: quién entra a cada negocio, con qué rol y en qué local. No sabe de Talento ni de ventas.';

create schema portero;
revoke all on schema portero from public;
grant usage on schema portero to coddvisor_app;
comment on schema portero is 'La única puerta que abre un negocio o una persona en una transacción, firmada por el servidor con su llave.';

-- ---------------------------------------------------------------------------
-- Los roles y permisos de fábrica (RF-NEG-05). Catálogo: igual en todo
-- negocio. Su nombre visible va en el catálogo de textos, por su clave.
-- El código pregunta por el permiso, nunca por el rol.
-- ---------------------------------------------------------------------------
create table identidad.rol (
  codigo text not null constraint rol_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint rol_pkey primary key (codigo)
);
comment on table identidad.rol is 'Los roles de fábrica. Un negocio no inventa roles en la ola 5.';
comment on column identidad.rol.codigo is 'El código estable del rol.';
comment on column identidad.rol.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column identidad.rol.orden is 'En qué orden se muestran.';
comment on column identidad.rol.creado_en is 'Cuándo entró al catálogo.';

create table identidad.permiso (
  codigo text not null constraint permiso_codigo_valido check (codigo ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'),
  clave_de_texto text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint permiso_pkey primary key (codigo)
);
comment on table identidad.permiso is 'Lo que se puede hacer, por su código: modulo.accion.';
comment on column identidad.permiso.codigo is 'El código estable del permiso, como talento.publicar_avisos.';
comment on column identidad.permiso.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column identidad.permiso.creado_en is 'Cuándo entró al catálogo.';

create table identidad.permiso_de_rol (
  rol_codigo text not null,
  permiso_codigo text not null,
  solo_su_local boolean not null default false,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint permiso_de_rol_pkey primary key (rol_codigo, permiso_codigo),
  constraint permiso_de_rol_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict,
  constraint permiso_de_rol_permiso_fkey foreign key (permiso_codigo) references identidad.permiso (codigo) on delete restrict
);
comment on table identidad.permiso_de_rol is 'Qué permisos trae cada rol de fábrica.';
comment on column identidad.permiso_de_rol.rol_codigo is 'El rol.';
comment on column identidad.permiso_de_rol.permiso_codigo is 'El permiso.';
comment on column identidad.permiso_de_rol.solo_su_local is 'Verdadero: el permiso vale solo en el local de la asignación (el encargado).';
comment on column identidad.permiso_de_rol.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- La membresía: la cuenta en un negocio (custodia). Su ciclo va en situacion.
-- ---------------------------------------------------------------------------
create table identidad.membresia (
  tenant_id uuid not null,
  id uuid not null,
  cuenta_id uuid not null,
  principal boolean not null default false,
  situacion text not null default 'activa'
    constraint membresia_situacion_valida check (situacion in ('invitada', 'activa', 'suspendida', 'de_baja')),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint membresia_pkey primary key (tenant_id, id),
  constraint membresia_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint membresia_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint membresia_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint membresia_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table identidad.membresia is 'La cuenta en un negocio. Un negocio tiene siempre un solo dueño principal activo (RF-NEG-04).';
comment on column identidad.membresia.tenant_id is 'El negocio.';
comment on column identidad.membresia.id is 'UUIDv7.';
comment on column identidad.membresia.cuenta_id is 'La cuenta.';
comment on column identidad.membresia.principal is 'Verdadero en el dueño principal: uno solo, activo, por negocio.';
comment on column identidad.membresia.situacion is 'invitada, activa, suspendida o de_baja. El portero abre el negocio solo a una membresía activa, en cada pedido.';
comment on column identidad.membresia.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column identidad.membresia.creado_por is 'Quién la creó. Lo pone la base.';
comment on column identidad.membresia.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column identidad.membresia.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column identidad.membresia.version is 'Sube en cada cambio. La pone la base.';

create table identidad.asignacion (
  tenant_id uuid not null,
  id uuid not null,
  membresia_id uuid not null,
  rol_codigo text not null,
  establecimiento_id uuid,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint asignacion_pkey primary key (tenant_id, id),
  constraint asignacion_membresia_fkey foreign key (tenant_id, membresia_id) references identidad.membresia (tenant_id, id) on delete restrict,
  constraint asignacion_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict,
  constraint asignacion_establecimiento_fkey foreign key (tenant_id, establecimiento_id) references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint asignacion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint asignacion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table identidad.asignacion is 'Qué rol tiene cada membresía, en todo el negocio o en un local. Es custodia: la escriben solo las puertas de identidad, nunca la aplicación (RF-NEG-05).';
comment on column identidad.asignacion.tenant_id is 'El negocio.';
comment on column identidad.asignacion.id is 'UUIDv7.';
comment on column identidad.asignacion.membresia_id is 'La membresía.';
comment on column identidad.asignacion.rol_codigo is 'El rol de fábrica.';
comment on column identidad.asignacion.establecimiento_id is 'El local donde vale. Vacío: en todo el negocio.';
comment on column identidad.asignacion.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column identidad.asignacion.creado_por is 'Quién la creó. Lo pone la base.';
comment on column identidad.asignacion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column identidad.asignacion.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column identidad.asignacion.version is 'Sube en cada cambio. La pone la base.';
create index asignacion_membresia on identidad.asignacion (tenant_id, membresia_id);

-- ---------------------------------------------------------------------------
-- Abrir un negocio se hace una vez por operación de la cuenta (op_id). Es del
-- plano de control porque antes de abrirlo todavía no hay negocio.
-- ---------------------------------------------------------------------------
create table control.alta_de_negocio (
  id uuid not null,
  cuenta_id uuid not null,
  op_id uuid not null,
  negocio_id uuid not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint alta_de_negocio_pkey primary key (id),
  constraint alta_de_negocio_unica unique (cuenta_id, op_id),
  constraint alta_de_negocio_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint alta_de_negocio_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict
);
comment on table control.alta_de_negocio is 'Cada negocio abierto, con la operación (op_id) de la cuenta que lo abrió: repetirla devuelve el mismo negocio (RF-TAL-02). Solo guarda identificadores.';
comment on column control.alta_de_negocio.id is 'UUIDv7.';
comment on column control.alta_de_negocio.cuenta_id is 'La cuenta que abrió el negocio.';
comment on column control.alta_de_negocio.op_id is 'El número de la operación, que manda el cliente.';
comment on column control.alta_de_negocio.negocio_id is 'El negocio que nació. No se llama tenant_id: esta tabla no es de un negocio, es del plano de control.';
comment on column control.alta_de_negocio.creado_en is 'Cuándo se abrió.';

-- ---------------------------------------------------------------------------
-- La llave del portero: el servidor la tiene; la base guarda solo su resumen.
-- ---------------------------------------------------------------------------
create table control.llave_del_portero (
  id uuid not null,
  resumen text not null constraint llave_del_portero_es_resumen check (resumen ~ '^[0-9a-f]{64}$'),
  vigente_desde timestamptz not null default pg_catalog.now(),
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint llave_del_portero_pkey primary key (id)
);
comment on table control.llave_del_portero is 'El resumen (SHA-256) de la llave con que el servidor abre el portero. La llave vive en el entorno del servidor, nunca en el repositorio ni en la base.';
comment on column control.llave_del_portero.id is 'UUIDv7.';
comment on column control.llave_del_portero.resumen is 'SHA-256 en hexadecimal de la llave.';
comment on column control.llave_del_portero.vigente_desde is 'Desde cuándo vale.';
comment on column control.llave_del_portero.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: sin fin. Dos vigentes a la vez permiten cambiar la llave sin cortar el servicio.';
comment on column control.llave_del_portero.creado_en is 'Cuándo se anotó.';

select nucleo.preparar_tabla('identidad.rol', 'catalogo');
select nucleo.preparar_tabla('identidad.permiso', 'catalogo');
select nucleo.preparar_tabla('identidad.permiso_de_rol', 'catalogo');
select nucleo.preparar_tabla('identidad.membresia', 'custodia');
select nucleo.preparar_tabla('identidad.asignacion', 'custodia');
select nucleo.preparar_tabla('control.alta_de_negocio', 'control');
select nucleo.preparar_tabla('control.llave_del_portero', 'control');

select nucleo.prohibir_borrado('identidad.membresia');
select nucleo.prohibir_borrado('identidad.asignacion');
select nucleo.prohibir_borrado('control.alta_de_negocio');
select nucleo.prohibir_borrado('control.llave_del_portero');

-- Una cuenta, una membresía viva por negocio; un solo principal activo.
create unique index membresia_cuenta_unica on identidad.membresia (tenant_id, cuenta_id) where estado <> 'eliminado';
create unique index membresia_un_principal on identidad.membresia (tenant_id)
  where principal and situacion = 'activa' and estado = 'activo';
create index membresia_cuenta on identidad.membresia (cuenta_id) where estado <> 'eliminado';

-- ---------------------------------------------------------------------------
-- Cero dueños principales: lo revisa la base al final de la transacción
-- (RF-NEG-04). Así ceder el principal se hace en dos pasos dentro de una.
-- ---------------------------------------------------------------------------
create function identidad.quedan_duenos(p_tenant uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = p_tenant and m.principal and m.situacion = 'activa' and m.estado = 'activo')
  $$;
comment on function identidad.quedan_duenos(uuid) is 'Si el negocio sigue con su dueño principal activo. La usan la revisión del final de la transacción y las puertas que quitan o ceden.';
grant execute on function identidad.quedan_duenos(uuid) to coddvisor_app;

create function identidad.revisar_principal() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_tenant uuid;
begin
  if tg_table_name = 'tenant' then
    v_tenant := new.id;
  else
    v_tenant := new.tenant_id;
  end if;
  if exists (select 1 from nucleo.tenant t where t.id = v_tenant and t.estado = 'activo')
     and not identidad.quedan_duenos(v_tenant) then
    raise exception 'El negocio % queda sin dueño principal', v_tenant using errcode = 'CV034';
  end if;
  return null;
end
$$;
comment on function identidad.revisar_principal() is 'Al final de la transacción, frena un negocio activo sin dueño principal (CV034).';

create constraint trigger sin_principal after insert on nucleo.tenant
  deferrable initially deferred for each row execute function identidad.revisar_principal();
create constraint trigger sin_principal after insert or update on identidad.membresia
  deferrable initially deferred for each row execute function identidad.revisar_principal();
alter table nucleo.tenant enable always trigger sin_principal;
alter table identidad.membresia enable always trigger sin_principal;

-- ---------------------------------------------------------------------------
-- El portero
-- ---------------------------------------------------------------------------
create function portero.poner_llave(p_resumen text) returns void
  language sql
  set search_path = ''
  as $$
    insert into control.llave_del_portero (id, resumen) values (nucleo.uuid_nuevo(), pg_catalog.lower(p_resumen))
  $$;
comment on function portero.poner_llave(text) is 'Anota el resumen de la llave del servidor. Solo la ejecuta quien despliega (HAB-06), nunca la aplicación.';

create function portero.revisar_llave(p_llave text) returns void
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
begin
  if p_llave is null or not exists (
      select 1 from control.llave_del_portero l
      where l.estado = 'activo'
        and l.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_llave, 'UTF8')), 'hex')
        and l.vigente_desde <= pg_catalog.now()
        and (l.vigente_hasta is null or pg_catalog.now() < l.vigente_hasta)) then
    raise exception 'La llave del portero no es la del servidor' using errcode = 'CV035';
  end if;
end
$$;
comment on function portero.revisar_llave(text) is 'Frena (CV035) si la llave no es una vigente del servidor. La usan solo las puertas del portero.';

create function portero.abrir_persona(p_llave text, p_cuenta uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform portero.revisar_llave(p_llave);
  if not exists (select 1 from control.cuenta c
                 where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  return true;
end
$$;
comment on function portero.abrir_persona(text, uuid) is 'Abre la cuenta en la transacción, sin abrir ningún negocio: para lo propio de una persona. Falso si la cuenta no está activa.';

create function portero.abrir_negocio(p_llave text, p_cuenta uuid, p_tenant uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform portero.revisar_llave(p_llave);
  if p_tenant is null or not exists (select 1 from control.cuenta c
                 where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  -- Se abre para mirar, con la seguridad por fila de ese negocio, y se cierra
  -- si la membresía no está vigente en este momento.
  perform nucleo.firmar_contexto(p_tenant, p_cuenta);
  if not exists (select 1 from identidad.membresia m
                 join nucleo.tenant t on t.id = m.tenant_id
                 where m.tenant_id = p_tenant and m.cuenta_id = p_cuenta
                   and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  return true;
end
$$;
comment on function portero.abrir_negocio(text, uuid, uuid) is 'Abre el negocio en la transacción si la cuenta tiene en este momento una membresía activa en él. Si no, no abre nada y devuelve falso: el pedido responde 404.';
grant execute on function portero.abrir_persona(text, uuid), portero.abrir_negocio(text, uuid, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Abrir un negocio (RF-TAL-02): el negocio, su empresa, su local y su dueño
-- principal, enteros o nada, y una vez por op_id.
-- ---------------------------------------------------------------------------
create function identidad.abrir_negocio(
  p_op_id uuid,
  p_nombre text,
  p_identificador_tributario text,
  p_pais_codigo text,
  p_local_nombre text,
  p_local_direccion text,
  p_division_territorial text,
  p_zona_horaria text
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- Dos pedidos con el mismo op_id a la vez: el segundo espera al primero.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_cuenta::text || '|' || p_op_id::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    return v_tenant;
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
    values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_division_territorial, p_zona_horaria);
  insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$$;
comment on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text) is 'Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local y su membresía de dueño principal, enteros o nada. El mismo op_id devuelve el mismo negocio. Deja abierto el negocio nuevo en la transacción.';
grant execute on function identidad.abrir_negocio(uuid, text, text, text, text, text, text, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Los roles y permisos de fábrica. Solo los de Talento en la ola 5; los
-- demás permisos llegan con su ola (RF-NEG-05).
-- ---------------------------------------------------------------------------
insert into identidad.rol (codigo, clave_de_texto, orden) values
  ('dueno', 'identidad.roles.dueno', 1),
  ('encargado', 'identidad.roles.encargado', 2),
  ('vendedor', 'identidad.roles.vendedor', 3),
  ('contador', 'identidad.roles.contador', 4);
insert into identidad.permiso (codigo, clave_de_texto) values
  ('talento.publicar_avisos', 'identidad.permisos.talento_publicar_avisos'),
  ('talento.revisar_postulantes', 'identidad.permisos.talento_revisar_postulantes');
insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, solo_su_local) values
  ('dueno', 'talento.publicar_avisos', false),
  ('dueno', 'talento.revisar_postulantes', false),
  ('encargado', 'talento.publicar_avisos', true),
  ('encargado', 'talento.revisar_postulantes', true);
