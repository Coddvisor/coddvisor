-- Las cuentas y el negocio, parte del núcleo (ola 5, rebanada R1). Solo agrega.
-- control.cuenta es del núcleo (05, regla 2; 02, BD-03): toda tabla puede
-- apuntarle. Sus tablas de entrada (proveedor, sesión, verificación, alta
-- permitida) las usa Better Auth con su propio rol; la lógica es de identidad
-- (arquitectura/modulos/identidad.md).
-- Errores propios nuevos:
--   CV033  en esta tabla no se borra: eliminar es cambiar el estado
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- El rol con que corre Better Auth: solo sus tablas de control, sin delete.
-- Como los otros, es del clúster: se crea si falta y se exige sin permisos de más.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'coddvisor_autenticacion') then
    create role coddvisor_autenticacion nologin nosuperuser nobypassrls nocreatedb nocreaterole;
  elsif exists (select 1 from pg_catalog.pg_roles
                where rolname = 'coddvisor_autenticacion'
                  and (rolsuper or rolbypassrls or rolcanlogin or rolcreatedb or rolcreaterole)) then
    raise exception 'El rol coddvisor_autenticacion ya existe con permisos de más' using errcode = 'CV028';
  end if;
end
$$;

create schema control;
revoke all on schema control from public;
grant usage on schema control to coddvisor_autenticacion;
comment on schema control is 'El plano de control: cuentas, sesiones y lo que no es de ningún negocio. La aplicación no lo lee; Better Auth lee y escribe solo sus tablas, con coddvisor_autenticacion.';

-- ---------------------------------------------------------------------------
-- Nada se borra (RNF-INT-02, BD-18): un disparador siempre encendido rechaza
-- delete y truncate, también al dueño de la base. Eliminar es cambiar estado.
-- ---------------------------------------------------------------------------
create function nucleo.rechazar_borrado() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  raise exception 'En %.% no se borra: eliminar es cambiar estado a eliminado', tg_table_schema, tg_table_name
    using errcode = 'CV033';
end
$$;
comment on function nucleo.rechazar_borrado() is 'Frena delete y truncate en una tabla que no es un libro (CV033): eliminar es cambiar su estado.';

create function nucleo.prohibir_borrado(p_tabla regclass) returns void
  language plpgsql
  set search_path = ''
  as $$
begin
  execute format('create trigger sin_borrar before delete on %s for each row execute function nucleo.rechazar_borrado()', p_tabla);
  execute format('create trigger sin_vaciar before truncate on %s for each statement execute function nucleo.rechazar_borrado()', p_tabla);
  execute format('alter table %s enable always trigger sin_borrar', p_tabla);
  execute format('alter table %s enable always trigger sin_vaciar', p_tabla);
end
$$;
comment on function nucleo.prohibir_borrado(regclass) is 'Le pone a una tabla los disparadores sin_borrar y sin_vaciar, siempre encendidos. La llama quien migra, después de nucleo.preparar_tabla.';

-- ---------------------------------------------------------------------------
-- Un UUIDv7 (RFC 9562) en la base: PostgreSQL 17 no lo trae. 48 bits de
-- milisegundos, versión 7 y variante 10, sobre gen_random_uuid.
-- ---------------------------------------------------------------------------
create function nucleo.uuid_nuevo() returns uuid
  language sql volatile parallel safe
  set search_path = ''
  as $$
    select pg_catalog.encode(
      pg_catalog.set_bit(pg_catalog.set_bit(
        overlay(pg_catalog.uuid_send(pg_catalog.gen_random_uuid())
          placing pg_catalog.substr(pg_catalog.int8send(
            pg_catalog.floor(pg_catalog.date_part('epoch', pg_catalog.clock_timestamp()) * 1000)::bigint), 3)
          from 1 for 6),
        52, 1), 53, 1),
      'hex')::uuid
  $$;
comment on function nucleo.uuid_nuevo() is 'Un UUIDv7 nuevo: ordenado por tiempo, para que las claves no se dispersen en el índice.';
grant execute on function nucleo.uuid_nuevo() to coddvisor_app, coddvisor_libros;

-- ---------------------------------------------------------------------------
-- La cuenta (núcleo) y sus tablas de entrada
-- ---------------------------------------------------------------------------
create table control.cuenta (
  id uuid not null,
  nombre text not null,
  correo text not null,
  correo_verificado boolean not null,
  imagen text,
  situacion text not null default 'activa'
    constraint cuenta_situacion_valida check (situacion in ('activa', 'suspendida')),
  creado_en timestamptz not null default pg_catalog.now(),
  actualizado_en timestamptz not null default pg_catalog.now(),
  constraint cuenta_pkey primary key (id)
);
comment on table control.cuenta is 'La persona: una sola cuenta para todo Coddvisor. No guarda su identificador en el proveedor ni sus tokens. Es parte del núcleo: toda tabla puede apuntarle.';
comment on column control.cuenta.id is 'UUIDv7 que crea el servidor.';
comment on column control.cuenta.nombre is '[personal] El nombre que da el proveedor.';
comment on column control.cuenta.correo is '[personal] El correo que da el proveedor, en minúsculas. No identifica a la persona: la identifica control.proveedor_cuenta.';
comment on column control.cuenta.correo_verificado is 'Si el proveedor dice que el correo está verificado. Sin eso no nace la cuenta.';
comment on column control.cuenta.imagen is '[personal] La dirección de la foto que da el proveedor.';
comment on column control.cuenta.situacion is 'activa: puede entrar. suspendida: el portero no le abre nada. Su ciclo de vida, aparte de estado.';
comment on column control.cuenta.creado_en is 'Cuándo nació la cuenta.';
comment on column control.cuenta.actualizado_en is 'Cuándo cambió por última vez.';
alter table control.cuenta alter column nombre set statistics 0;
alter table control.cuenta alter column correo set statistics 0;
alter table control.cuenta alter column imagen set statistics 0;

create table control.proveedor_cuenta (
  id uuid not null,
  cuenta_id uuid not null,
  proveedor text not null,
  id_en_proveedor text not null,
  alcance text,
  creado_en timestamptz not null default pg_catalog.now(),
  actualizado_en timestamptz not null default pg_catalog.now(),
  constraint proveedor_cuenta_pkey primary key (id),
  constraint proveedor_cuenta_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint proveedor_cuenta_unica unique (proveedor, id_en_proveedor)
);
comment on table control.proveedor_cuenta is 'La cuenta en cada proveedor. A la persona se la reconoce por (proveedor, id_en_proveedor), nunca por el correo. No tiene columnas para los tokens del proveedor, a propósito.';
comment on column control.proveedor_cuenta.id is 'UUIDv7 que crea el servidor.';
comment on column control.proveedor_cuenta.cuenta_id is 'La cuenta de Coddvisor.';
comment on column control.proveedor_cuenta.proveedor is 'El proveedor: google.';
comment on column control.proveedor_cuenta.id_en_proveedor is '[personal] El identificador de la persona en el proveedor (el sub de Google).';
comment on column control.proveedor_cuenta.alcance is 'Lo que se pidió al proveedor: openid, email y profile.';
comment on column control.proveedor_cuenta.creado_en is 'Cuándo se unió el proveedor a la cuenta.';
comment on column control.proveedor_cuenta.actualizado_en is 'Cuándo cambió por última vez.';
alter table control.proveedor_cuenta alter column id_en_proveedor set statistics 0;
create index proveedor_cuenta_cuenta on control.proveedor_cuenta (cuenta_id);

-- ---------------------------------------------------------------------------
-- El negocio: la raíz, su empresa y su local (RF-NEG-03)
-- ---------------------------------------------------------------------------
create table nucleo.tenant (
  id uuid not null,
  nombre text not null constraint tenant_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint tenant_pkey primary key (id),
  constraint tenant_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint tenant_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table nucleo.tenant is 'El negocio: la raíz de todo lo que es de un cliente. Nace con su empresa, su local y su dueño principal (identidad.abrir_negocio).';
comment on column nucleo.tenant.id is 'UUIDv7. Es el tenant_id de todas las tablas del negocio.';
comment on column nucleo.tenant.nombre is 'El nombre con que el dueño reconoce su negocio.';
comment on column nucleo.tenant.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column nucleo.tenant.creado_por is 'La cuenta que lo abrió. Lo pone la base.';
comment on column nucleo.tenant.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column nucleo.tenant.actualizado_por is 'La cuenta que lo cambió por última vez. Lo pone la base.';
comment on column nucleo.tenant.version is 'Sube en cada cambio. La pone la base.';

create table nucleo.empresa (
  tenant_id uuid not null,
  id uuid not null,
  identificador_tributario text not null
    constraint empresa_identificador_presente check (pg_catalog.btrim(identificador_tributario) <> ''),
  pais_codigo text not null constraint empresa_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  razon_social text,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint empresa_pkey primary key (tenant_id, id),
  constraint empresa_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint empresa_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint empresa_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table nucleo.empresa is 'La empresa del negocio, con su identificador tributario y su país. Cómo se valida el identificador lo dice el paquete del país, no el núcleo.';
comment on column nucleo.empresa.tenant_id is 'El negocio.';
comment on column nucleo.empresa.id is 'UUIDv7.';
comment on column nucleo.empresa.identificador_tributario is 'El identificador tributario (el RUC en el Perú), tal como lo valida el paquete del país.';
comment on column nucleo.empresa.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column nucleo.empresa.razon_social is 'La razón social que da la consulta del identificador. Vacía hasta consultarla.';
comment on column nucleo.empresa.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column nucleo.empresa.creado_por is 'La cuenta que la creó. Lo pone la base.';
comment on column nucleo.empresa.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column nucleo.empresa.actualizado_por is 'La cuenta que la cambió por última vez. Lo pone la base.';
comment on column nucleo.empresa.version is 'Sube en cada cambio. La pone la base.';

create table nucleo.establecimiento (
  tenant_id uuid not null,
  id uuid not null,
  empresa_id uuid not null,
  nombre text not null constraint establecimiento_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  direccion text not null,
  division_territorial text not null,
  zona_horaria text not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint establecimiento_pkey primary key (tenant_id, id),
  constraint establecimiento_empresa_fkey foreign key (tenant_id, empresa_id) references nucleo.empresa (tenant_id, id) on delete restrict,
  constraint establecimiento_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint establecimiento_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table nucleo.establecimiento is 'Cada local (sede) del negocio: su dirección, su división territorial y su zona horaria. En Talento se llama «local».';
comment on column nucleo.establecimiento.tenant_id is 'El negocio.';
comment on column nucleo.establecimiento.id is 'UUIDv7.';
comment on column nucleo.establecimiento.empresa_id is 'La empresa a la que pertenece.';
comment on column nucleo.establecimiento.nombre is 'El nombre con que el dueño reconoce el local.';
comment on column nucleo.establecimiento.direccion is 'La dirección exacta. Nunca sale en lo público.';
comment on column nucleo.establecimiento.division_territorial is 'El código de su división territorial (el ubigeo en el Perú). El catálogo llega con el paquete del país.';
comment on column nucleo.establecimiento.zona_horaria is 'La zona horaria IANA del local: de ella sale el día de cada hecho.';
comment on column nucleo.establecimiento.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column nucleo.establecimiento.creado_por is 'La cuenta que lo creó. Lo pone la base.';
comment on column nucleo.establecimiento.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column nucleo.establecimiento.actualizado_por is 'La cuenta que lo cambió por última vez. Lo pone la base.';
comment on column nucleo.establecimiento.version is 'Sube en cada cambio. La pone la base.';
create index establecimiento_empresa on nucleo.establecimiento (tenant_id, empresa_id);

-- ---------------------------------------------------------------------------
-- La sesión, la verificación de entrada y el alta permitida
-- ---------------------------------------------------------------------------
create table control.sesion (
  id uuid not null,
  cuenta_id uuid not null,
  token_resumido text not null,
  vence_en timestamptz not null,
  negocio_activo uuid,
  direccion_ip text,
  agente text,
  creado_en timestamptz not null default pg_catalog.now(),
  actualizado_en timestamptz not null default pg_catalog.now(),
  constraint sesion_pkey primary key (id),
  constraint sesion_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint sesion_negocio_activo_fkey foreign key (negocio_activo) references nucleo.tenant (id) on delete restrict,
  constraint sesion_token_resumido_key unique (token_resumido),
  constraint sesion_token_es_resumen check (token_resumido ~ '^[0-9a-f]{64}$'),
  constraint sesion_sin_ip check (direccion_ip is null)
);
comment on table control.sesion is 'Las sesiones. El token se guarda resumido (SHA-256): con la base en la mano no se abre una sesión. Cerrar una sesión es cambiar su estado.';
comment on column control.sesion.id is 'UUIDv7 que crea el servidor.';
comment on column control.sesion.cuenta_id is 'La cuenta de la sesión.';
comment on column control.sesion.token_resumido is 'SHA-256 en hexadecimal del token de la cookie. Nunca el token en claro.';
comment on column control.sesion.vence_en is 'Cuándo vence.';
comment on column control.sesion.negocio_activo is 'El negocio que la persona eligió. El portero revisa en cada pedido que su membresía siga vigente; esto solo dice cuál pidió.';
comment on column control.sesion.direccion_ip is 'Siempre vacía: la IP va en identidad.entrada_red, con plazo y fuera de esta tabla.';
comment on column control.sesion.agente is 'El navegador que abrió la sesión.';
comment on column control.sesion.creado_en is 'Cuándo se abrió.';
comment on column control.sesion.actualizado_en is 'Cuándo se renovó por última vez.';

create table control.verificacion (
  id uuid not null,
  identificador text not null,
  valor text not null,
  vence_en timestamptz not null,
  creado_en timestamptz not null default pg_catalog.now(),
  actualizado_en timestamptz not null default pg_catalog.now(),
  constraint verificacion_pkey primary key (id)
);
comment on table control.verificacion is 'Las verificaciones de entrada con Google: una fila de un solo uso que vence a los 10 minutos. Usarla la deja eliminada.';
comment on column control.verificacion.id is 'UUIDv7 que crea el servidor.';
comment on column control.verificacion.identificador is 'El state de la entrada, resumido.';
comment on column control.verificacion.valor is 'Lo que Better Auth guarda con el state, en claro: incluye el code_verifier de PKCE. Aceptado (identidad.md): sin el code del regreso de Google no sirve, se usa una vez y vence a los 10 minutos.';
comment on column control.verificacion.vence_en is 'Cuándo vence.';
comment on column control.verificacion.creado_en is 'Cuándo se creó.';
comment on column control.verificacion.actualizado_en is 'Cuándo cambió.';

create table control.alta_permitida (
  id uuid not null,
  correo text not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint alta_permitida_pkey primary key (id),
  constraint alta_permitida_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.alta_permitida is 'Quién puede crear una cuenta, con vigencia. Sin un alta vigente a la fecha y con el correo verificado, no nace la cuenta (RF-TAL-01).';
comment on column control.alta_permitida.id is 'UUIDv7.';
comment on column control.alta_permitida.correo is '[personal] El correo permitido, en minúsculas.';
comment on column control.alta_permitida.vigente_desde is 'Desde cuándo vale.';
comment on column control.alta_permitida.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: sin fin.';
comment on column control.alta_permitida.creado_en is 'Cuándo se anotó.';
alter table control.alta_permitida alter column correo set statistics 0;

create table control.equipo_coddvisor (
  id uuid not null,
  cuenta_id uuid not null,
  rol_del_equipo text not null constraint equipo_coddvisor_rol_valido check (rol_del_equipo in ('revisor')),
  exige_segundo_paso boolean not null default true
    constraint equipo_coddvisor_con_segundo_paso check (exige_segundo_paso),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint equipo_coddvisor_pkey primary key (id),
  constraint equipo_coddvisor_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint equipo_coddvisor_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.equipo_coddvisor is 'Las personas del equipo de Coddvisor que leen la cola de Talento (decisión D4). No son de ningún negocio y siempre con segundo paso. Se llama así para no confundirla con un integrante de un negocio.';
comment on column control.equipo_coddvisor.id is 'UUIDv7.';
comment on column control.equipo_coddvisor.cuenta_id is 'La cuenta de la persona del equipo.';
comment on column control.equipo_coddvisor.rol_del_equipo is 'Qué hace en el equipo. Hoy solo revisor.';
comment on column control.equipo_coddvisor.exige_segundo_paso is 'Siempre verdadero: nadie del equipo entra sin segundo paso.';
comment on column control.equipo_coddvisor.vigente_desde is 'Desde cuándo vale.';
comment on column control.equipo_coddvisor.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: sin fin.';
comment on column control.equipo_coddvisor.creado_en is 'Cuándo se anotó.';
create index equipo_coddvisor_cuenta on control.equipo_coddvisor (cuenta_id);

-- ---------------------------------------------------------------------------
-- El contexto de la transacción, firmado (02, BD-04). El portero
-- (migración de identidad) lo abre con su llave; aquí solo se lee y se
-- comprueba. Un contexto escrito a mano con set_config, o copiado de otra
-- transacción, no abre nada: su firma no cuadra.
-- ---------------------------------------------------------------------------
create table control.secreto_del_portero (
  id uuid not null,
  valor text not null constraint secreto_del_portero_valor_largo check (pg_catalog.length(valor) >= 64),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint secreto_del_portero_pkey primary key (id)
);
comment on table control.secreto_del_portero is 'El secreto con que la base firma el contexto de cada transacción. Lo crea la base al migrar, nunca sale de ella y nadie lo lee: solo las funciones del contexto.';
comment on column control.secreto_del_portero.id is 'UUIDv7.';
comment on column control.secreto_del_portero.valor is 'El secreto, al azar. Una sola fila activa.';
comment on column control.secreto_del_portero.creado_en is 'Cuándo se creó.';
select nucleo.preparar_tabla('control.secreto_del_portero', 'control');

create function nucleo.marca_de_transaccion() returns text
  language sql stable
  set search_path = ''
  as $$
    select pg_catalog.pg_backend_pid()::text || ':'
      || coalesce((select l.virtualxid from pg_catalog.pg_locks l
                   where l.locktype = 'virtualxid' and l.pid = pg_catalog.pg_backend_pid() and l.granted
                   limit 1), '') || ':'
      || pg_catalog.date_part('epoch', pg_catalog.transaction_timestamp())::text
  $$;
comment on function nucleo.marca_de_transaccion() is 'Qué transacción es esta: la conexión, su identificador virtual (que no se repite dentro de la conexión) y cuándo empezó. Un contexto firmado vale solo en la transacción que lo firmó.';

create function nucleo.firma_del_contexto(p_texto text) returns text
  language sql stable
  security definer
  set search_path = ''
  as $$
    select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(s.valor || '|' || p_texto, 'UTF8')), 'hex')
    from control.secreto_del_portero s
    where s.estado = 'activo'
  $$;
comment on function nucleo.firma_del_contexto(text) is 'La firma de un contexto con el secreto de la base. Solo la usan las funciones del contexto; la aplicación no la ejecuta.';

create function nucleo.firmar_contexto(p_tenant uuid, p_cuenta uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_texto text;
begin
  v_texto := coalesce(p_tenant::text, '') || '|' || coalesce(p_cuenta::text, '') || '|'
    || nucleo.marca_de_transaccion();
  perform pg_catalog.set_config('coddvisor.contexto', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.firmar_contexto(uuid, uuid) is 'Fija el negocio y la cuenta de la transacción en curso, firmados. Solo la llama el portero, después de revisar su llave y la membresía; la aplicación no la ejecuta.';

create function nucleo.contexto_firmado(out tenant uuid, out cuenta uuid)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_contexto text := pg_catalog.current_setting('coddvisor.contexto', true);
  v_partes text[];
  v_texto text;
begin
  if v_contexto is null or v_contexto = '' then
    return;
  end if;
  v_partes := pg_catalog.string_to_array(v_contexto, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 then
    return;
  end if;
  -- De esta conexión y de esta transacción: copiado de otra, no vale.
  if v_partes[3] is distinct from nucleo.marca_de_transaccion() then
    return;
  end if;
  v_texto := pg_catalog.array_to_string(v_partes[1:3], '|');
  if nucleo.firma_del_contexto(v_texto) is distinct from v_partes[4] then
    return;
  end if;
  tenant := nullif(v_partes[1], '')::uuid;
  cuenta := nullif(v_partes[2], '')::uuid;
end
$$;
comment on function nucleo.contexto_firmado() is 'El negocio y la cuenta de la transacción, si su firma cuadra con esta conexión y esta transacción. Si no, los dos vacíos: falla cerrado.';
grant execute on function nucleo.contexto_firmado() to coddvisor_app, coddvisor_libros;

-- reemplaza: nucleo.tenant_actual() y nucleo.actor_actual() devolvían NULL
-- hasta que llegara el portero (cimientos). Ahora leen el contexto firmado.
-- Misma firma; solo cambia el cuerpo.
create or replace function nucleo.tenant_actual() returns uuid
  language sql stable parallel restricted
  set search_path = ''
  as $$ select (nucleo.contexto_firmado()).tenant $$;
comment on function nucleo.tenant_actual() is 'El negocio activo de la transacción, que abrió el portero con su firma. Sin negocio abierto, NULL: no se ve ninguna fila de un negocio.';

-- reemplaza: ver la línea de arriba.
create or replace function nucleo.actor_actual() returns uuid
  language sql stable parallel restricted
  set search_path = ''
  as $$ select (nucleo.contexto_firmado()).cuenta $$;
comment on function nucleo.actor_actual() is 'Quién actúa en la transacción: la cuenta que abrió el portero. De aquí salen creado_por y actualizado_por.';

create function nucleo.cuenta_actual() returns uuid
  language sql stable parallel restricted
  set search_path = ''
  as $$ select (nucleo.contexto_firmado()).cuenta $$;
comment on function nucleo.cuenta_actual() is 'La cuenta de la transacción, que abrió el portero (abrir_persona o abrir_negocio). Sin cuenta abierta, NULL.';
grant execute on function nucleo.cuenta_actual() to coddvisor_app, coddvisor_libros;

-- ---------------------------------------------------------------------------
-- El registro, los permisos y los candados de cada tabla
-- ---------------------------------------------------------------------------
select nucleo.preparar_tabla('control.cuenta', 'control');
select nucleo.preparar_tabla('control.proveedor_cuenta', 'control');
select nucleo.preparar_tabla('control.sesion', 'control');
select nucleo.preparar_tabla('control.verificacion', 'control');
select nucleo.preparar_tabla('control.alta_permitida', 'control');
select nucleo.preparar_tabla('control.equipo_coddvisor', 'control');
select nucleo.preparar_tabla('nucleo.tenant', 'raiz');
select nucleo.preparar_tabla('nucleo.empresa', 'negocio');
select nucleo.preparar_tabla('nucleo.establecimiento', 'negocio');

-- Los índices que miran el estado van después: estado lo pone preparar_tabla.
-- Un correo no se repite entre cuentas vivas (Better Auth busca por correo
-- para no crear una segunda cuenta; ver identidad.md, «Entrar»).
create unique index cuenta_correo_vivo on control.cuenta (correo) where estado <> 'eliminado';
create index sesion_vigente on control.sesion (cuenta_id, vence_en) where estado <> 'eliminado';
create unique index secreto_del_portero_uno on control.secreto_del_portero ((true)) where estado = 'activo';
create index verificacion_identificador on control.verificacion (identificador) where estado <> 'eliminado';
create index alta_permitida_correo on control.alta_permitida (correo) where estado <> 'eliminado';

select nucleo.prohibir_borrado('control.cuenta');
select nucleo.prohibir_borrado('control.proveedor_cuenta');
select nucleo.prohibir_borrado('control.sesion');
select nucleo.prohibir_borrado('control.verificacion');
select nucleo.prohibir_borrado('control.alta_permitida');
select nucleo.prohibir_borrado('control.equipo_coddvisor');
select nucleo.prohibir_borrado('control.secreto_del_portero');
select nucleo.prohibir_borrado('nucleo.tenant');
select nucleo.prohibir_borrado('nucleo.empresa');
select nucleo.prohibir_borrado('nucleo.establecimiento');

-- El secreto del contexto nace aquí, al azar, y nunca sale de la base.
insert into control.secreto_del_portero (id, valor)
  values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
    pg_catalog.gen_random_uuid()::text || pg_catalog.gen_random_uuid()::text || pg_catalog.gen_random_uuid()::text
    || pg_catalog.clock_timestamp()::text, 'UTF8')), 'hex'));

-- Better Auth: lee y escribe sus tablas, sin delete; lee las altas permitidas.
grant select, insert, update on control.cuenta, control.proveedor_cuenta, control.sesion, control.verificacion
  to coddvisor_autenticacion;
grant select on control.alta_permitida to coddvisor_autenticacion;
