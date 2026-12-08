-- Talento R6: integrantes que publican y revisan (RF-TAL-18, RF-NEG-05 en lo
-- de Talento, RF-NEG-04). La dueña invita a su equipo con un rol, le cambia el
-- rol, lo suspende, lo reactiva o lo da de baja, y suma un local. Lo que da
-- acceso (invitar, cambiar el rol, reactivar) pide el segundo paso de la
-- sesión; lo que lo quita (suspender, dar de baja) no, para que se pueda en
-- una emergencia (02-base-de-datos.md, «Lo grave»). Las puertas de empleo
-- revisan la membresía vigente después de cada espera. Solo agrega. Lo explica
-- arquitectura/modulos/identidad.md, «Integrantes (R6)».
-- Errores propios nuevos:
--   CV084  el negocio llegó al tope de integrantes de su plan
--   CV085  la invitación venció, se canceló o ya se usó
--   CV086  la cuenta que acepta no tiene el correo de la invitación
--   CV087  quien actúa no puede dar ese rol (identidad.rol_que_se_da)
--   CV088  falta el segundo paso de esta sesión para lo que da acceso
--   CV089  solo el dueño principal da, quita o toca el rol de dueño (RF-NEG-04)
--   CV090  una puerta de identidad sin una membresía vigente, o lo pedido no es del negocio
--   CV091  la persona ya es integrante del negocio o ya tiene una invitación pendiente
--   CV092  ese cambio de situación no se hace, o es sobre la propia membresía;
--          con «de_baja» en el detalle, a quien está de baja se lo vuelve a invitar
--   CV093  un integrante no lee ni toca su propia postulación
-- Usa además CV043, CV044, CV051, CV055 y CV057 como empleo.
-- Orden de los candados: identidad.integrantes|negocio, después la operación
-- (op_id), la fila de la invitación o de la membresía (for update), la persona
-- (empleo.persona|cuenta, en el disparador que copia la membresía) y al final
-- el principal|negocio. Aceptar prueba antes el de la persona que acepta, sin
-- esperar: si lo tiene otra operación (olvidarla, el trabajo
-- anonimizar_vencidos), responde «intente de nuevo» sin haber trabado el
-- negocio. Olvidar a una persona, con su candado, toma las filas de sus
-- invitaciones pendientes sin pasar por el de los integrantes. Entre una
-- invitación y su alta permitida, todos toman primero la fila de la invitación
-- y después la del alta: olvidar_cuenta y las puertas de invitar, aceptar y
-- cancelar esperando, y el trabajo (vaciar_invitaciones_vencidas) sin esperar
-- nunca (for update skip locked en las dos: lo ocupado queda para la próxima
-- vuelta). Así olvidar y el trabajo no se traban (40P01). Las puertas de
-- empleo no traban la membresía: revisan el permiso otra vez después de cada
-- espera.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Los catálogos de identidad que suman datos.
-- ---------------------------------------------------------------------------
alter table identidad.permiso add column es_grave boolean not null default false;
comment on column identidad.permiso.es_grave is 'Verdadero si las puertas que dan acceso con este permiso piden el segundo paso de la sesión. Lo que quita acceso no lo pide (02, «Lo grave»).';

alter table identidad.rol add column alcance text not null default 'negocio'
  constraint rol_alcance_valido check (alcance in ('negocio', 'local'));
comment on column identidad.rol.alcance is 'negocio: el rol vale en todo el negocio y se da sin local. local: se da en un local, que es obligatorio.';
alter table identidad.rol add column lo_maneja_solo_el_principal boolean not null default false;
comment on column identidad.rol.lo_maneja_solo_el_principal is 'Verdadero si dar, quitar, suspender o dar de baja a alguien con este rol lo hace solo el dueño principal (RF-NEG-04).';

update identidad.rol set alcance = 'local' where codigo in ('encargado', 'vendedor');
update identidad.rol set lo_maneja_solo_el_principal = true where codigo = 'dueno';

create table identidad.rol_que_se_da (
  rol_codigo text not null,
  rol_dado text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint rol_que_se_da_pkey primary key (rol_codigo, rol_dado),
  constraint rol_que_se_da_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict,
  constraint rol_que_se_da_dado_fkey foreign key (rol_dado) references identidad.rol (codigo) on delete restrict
);
comment on table identidad.rol_que_se_da is 'Qué rol puede dar cada rol al invitar o al cambiar el rol de un integrante (RF-NEG-05). Un dato: el código nunca pregunta por el nombre del rol.';
comment on column identidad.rol_que_se_da.rol_codigo is 'El rol de quien da.';
comment on column identidad.rol_que_se_da.rol_dado is 'El rol que puede dar.';
comment on column identidad.rol_que_se_da.creado_en is 'Cuándo entró al catálogo.';
create index rol_que_se_da_dado on identidad.rol_que_se_da (rol_dado);

create table identidad.regla (
  clave text not null constraint regla_clave_valida check (clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'),
  valor integer not null constraint regla_valor_positivo check (valor > 0),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint regla_pkey primary key (clave)
);
comment on table identidad.regla is 'Las reglas de identidad que son iguales en todo negocio, como números: cuántos días vale una invitación, cuántas horas vale el segundo paso. Las cambia una migración que aprueba un administrador.';
comment on column identidad.regla.clave is 'La regla, modulo.concepto.';
comment on column identidad.regla.valor is 'Su valor.';
comment on column identidad.regla.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('identidad.rol_que_se_da', 'catalogo');
select nucleo.preparar_tabla('identidad.regla', 'catalogo');
select nucleo.prohibir_borrado('identidad.rol_que_se_da');
select nucleo.prohibir_borrado('identidad.regla');

-- ---------------------------------------------------------------------------
-- La invitación (custodia): la escriben solo las puertas de identidad. El
-- token se guarda resumido; el correo se vacía al aceptar, cancelar o vencer.
-- ---------------------------------------------------------------------------
create table identidad.invitacion (
  tenant_id uuid not null,
  id uuid not null,
  correo text,
  token_resumen text not null constraint invitacion_token_es_resumen check (token_resumen ~ '^[0-9a-f]{64}$'),
  rol_codigo text not null,
  establecimiento_id uuid,
  vence_en timestamptz not null,
  situacion text not null default 'pendiente'
    constraint invitacion_situacion_valida check (situacion in ('pendiente', 'aceptada', 'cancelada', 'vencida')),
  invito_membresia_id uuid not null,
  cuenta_que_acepto uuid,
  membresia_id uuid,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint invitacion_pkey primary key (tenant_id, id),
  constraint invitacion_correo_solo_pendiente check ((situacion = 'pendiente') = (correo is not null)),
  constraint invitacion_aceptada_con_membresia check ((situacion = 'aceptada') = (membresia_id is not null and cuenta_que_acepto is not null)),
  constraint invitacion_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint invitacion_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict,
  constraint invitacion_establecimiento_fkey foreign key (tenant_id, establecimiento_id) references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint invitacion_invito_fkey foreign key (tenant_id, invito_membresia_id) references identidad.membresia (tenant_id, id) on delete restrict,
  constraint invitacion_membresia_fkey foreign key (tenant_id, membresia_id) references identidad.membresia (tenant_id, id) on delete restrict,
  constraint invitacion_cuenta_fkey foreign key (cuenta_que_acepto) references control.cuenta (id) on delete restrict,
  constraint invitacion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint invitacion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table identidad.invitacion is 'Las invitaciones a sumarse a un negocio con un rol (RF-TAL-18). Es custodia: la escriben y la leen solo las puertas de identidad (la aplicación no la lee directo). Aquí queda el resumen del token del enlace, nunca el token.';
comment on column identidad.invitacion.tenant_id is 'El negocio.';
comment on column identidad.invitacion.id is 'UUIDv7.';
comment on column identidad.invitacion.correo is '[personal] El correo invitado, en minúsculas. Solo mientras está pendiente: se vacía al aceptar, cancelar o vencer, y al olvidar a la persona.';
comment on column identidad.invitacion.token_resumen is 'SHA-256 en hexadecimal del token del enlace, que la base deriva del op_id con su secreto (identidad.token_de_invitacion). Nunca el token en claro.';
comment on column identidad.invitacion.rol_codigo is 'El rol que da al aceptar.';
comment on column identidad.invitacion.establecimiento_id is 'El local donde vale el rol. Vacío: en todo el negocio.';
comment on column identidad.invitacion.vence_en is 'Hasta cuándo se puede aceptar (identidad.dias_de_la_invitacion). El alta permitida del correo vence a la misma hora.';
comment on column identidad.invitacion.situacion is 'pendiente, aceptada, cancelada o vencida.';
comment on column identidad.invitacion.invito_membresia_id is 'La membresía que invitó.';
comment on column identidad.invitacion.cuenta_que_acepto is 'La cuenta que aceptó. Vacía si no se aceptó.';
comment on column identidad.invitacion.membresia_id is 'La membresía que nació o volvió al aceptar. Vacía si no se aceptó.';
comment on column identidad.invitacion.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column identidad.invitacion.creado_por is 'Quién la creó. Lo pone la base.';
comment on column identidad.invitacion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column identidad.invitacion.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column identidad.invitacion.version is 'Sube en cada cambio. La pone la base.';
alter table identidad.invitacion alter column correo set statistics 0;

create table identidad.operacion (
  tenant_id uuid not null,
  id uuid not null,
  op_id uuid not null,
  tipo text not null constraint operacion_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  huella text not null constraint operacion_huella_es_resumen check (huella ~ '^[0-9a-f]{64}$'),
  resultado jsonb not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint operacion_pkey primary key (tenant_id, id),
  constraint operacion_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint operacion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint operacion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table identidad.operacion is 'Cada operación de identidad ya hecha en un negocio, por su op_id: repetirla responde lo mismo (principio 7). Guarda la huella de lo pedido, firmada con el secreto de la base, y lo que respondió, sin datos de personas. La leen solo las puertas de identidad.';
comment on column identidad.operacion.tenant_id is 'El negocio.';
comment on column identidad.operacion.id is 'UUIDv7.';
comment on column identidad.operacion.op_id is 'El número de la operación, que manda el cliente.';
comment on column identidad.operacion.tipo is 'Qué operación: invitar, cancelar_invitacion, cambiar_rol, cambiar_situacion o agregar_local.';
comment on column identidad.operacion.huella is '[personal] La huella de lo pedido, firmada con el secreto de la base (identidad.huella): el mismo op_id con otros datos es CV051. La de invitar lleva el correo mientras la invitación está pendiente; al vaciarla, pasa a la huella sin el correo.';
comment on column identidad.operacion.resultado is 'Lo que respondió: identificadores y versiones, nunca un correo.';
comment on column identidad.operacion.creado_en is 'Cuándo se hizo. Lo pone la base.';
comment on column identidad.operacion.creado_por is 'Quién la hizo. Lo pone la base.';
comment on column identidad.operacion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column identidad.operacion.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column identidad.operacion.version is 'Sube en cada cambio. La pone la base.';

alter table identidad.operacion alter column huella set statistics 0;

select nucleo.preparar_tabla('identidad.invitacion', 'custodia');
select nucleo.preparar_tabla('identidad.operacion', 'custodia');
select nucleo.prohibir_borrado('identidad.invitacion');
select nucleo.prohibir_borrado('identidad.operacion');
-- El correo, el resumen del token y la huella no se leen con un select
-- directo: salen solo por las puertas de identidad, que piden su permiso
-- (invitaciones_pendientes, integrantes). La custodia da lectura a la
-- aplicación; estas dos, no.
revoke select on table identidad.invitacion from coddvisor_app, coddvisor_libros;
revoke select on table identidad.operacion from coddvisor_app, coddvisor_libros;

create unique index invitacion_token on identidad.invitacion (tenant_id, token_resumen);
create index invitacion_pendiente on identidad.invitacion (tenant_id, vence_en) where situacion = 'pendiente' and estado = 'activo';
create index invitacion_establecimiento on identidad.invitacion (tenant_id, establecimiento_id);
create index invitacion_invito on identidad.invitacion (tenant_id, invito_membresia_id);
create index invitacion_membresia on identidad.invitacion (tenant_id, membresia_id);
create index invitacion_cuenta on identidad.invitacion (tenant_id, cuenta_que_acepto);
create index invitacion_rol on identidad.invitacion (tenant_id, rol_codigo);
create unique index operacion_unica on identidad.operacion (tenant_id, op_id) where estado = 'activo';
create index operacion_de_invitar on identidad.operacion (tenant_id, (resultado ->> 'id')) where tipo = 'invitar';

-- El alta permitida que da una invitación vence con ella.
alter table control.alta_permitida add column invitacion_id uuid, add column negocio_id uuid,
  add constraint alta_permitida_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  add constraint alta_permitida_invitacion_con_negocio check ((invitacion_id is null) = (negocio_id is null));
comment on column control.alta_permitida.invitacion_id is 'La invitación que dio esta alta, si la dio una. Sin clave foránea: la invitación es de un negocio y esta tabla no. Al aceptar, cancelar o vencer la invitación, o al olvidar a la persona, el alta se desactiva y su correo pasa a aceptada:<id>, cancelada:<id> o vencida:<id> (identidad.olvidar_correo_de_invitacion).';
comment on column control.alta_permitida.negocio_id is 'El negocio de la invitación que dio esta alta, si la dio una: con él, el trabajo que vacía las vencidas abre ese negocio. No se llama tenant_id: esta tabla es del plano de control.';
create index alta_permitida_invitacion on control.alta_permitida (invitacion_id) where invitacion_id is not null;
-- Las altas de invitación que todavía guardan un correo: el trabajo vacía las
-- que vencieron, activas o no.
create index alta_permitida_invitacion_vencida on control.alta_permitida (vigente_hasta, id)
  where invitacion_id is not null and correo !~ '^(aceptada|cancelada|vencida):';
create index alta_permitida_negocio on control.alta_permitida (negocio_id) where negocio_id is not null;
-- Olvidar busca todas las altas de un correo, activas o no (las de sus
-- invitaciones y la suya): el índice por correo de 20261207130000 deja fuera
-- las eliminadas.
create index alta_permitida_por_correo on control.alta_permitida (correo);

-- ---------------------------------------------------------------------------
-- Los datos de fábrica.
-- ---------------------------------------------------------------------------
insert into identidad.permiso (codigo, clave_de_texto, es_grave) values
  ('identidad.invitar', 'identidad.permisos.identidad_invitar', true),
  ('identidad.administrar', 'identidad.permisos.identidad_administrar', true);
insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, solo_su_local) values
  ('dueno', 'identidad.invitar', false),
  ('dueno', 'identidad.administrar', false);
-- El encargado que invita en su sede llega con su prueba (RF-NEG-05, ola 0).
insert into identidad.rol_que_se_da (rol_codigo, rol_dado) values
  ('dueno', 'dueno'),
  ('dueno', 'encargado'),
  ('dueno', 'vendedor'),
  ('dueno', 'contador');
insert into identidad.regla (clave, valor) values
  ('identidad.dias_de_la_invitacion', 7),
  ('identidad.horas_del_segundo_paso', 1),
  ('identidad.intentos_del_segundo_paso', 5),
  ('identidad.minutos_de_bloqueo', 15);
-- Del prototipo: el plan gratis es solo la dueña; los otros, 3 y 10 personas.
insert into configuracion.derecho (plan_codigo, clave, valor) values
  ('gratis', 'identidad.integrantes_por_negocio', 1),
  ('contrata_seguido', 'identidad.integrantes_por_negocio', 3),
  ('varias_sedes', 'identidad.integrantes_por_negocio', 10);

-- ---------------------------------------------------------------------------
-- Lo que preguntan las puertas.
-- ---------------------------------------------------------------------------
create function identidad.regla_de(p_clave text) returns integer
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_valor integer;
begin
  select r.valor into v_valor from identidad.regla r where r.clave = p_clave and r.estado = 'activo';
  if v_valor is null then
    raise exception 'Falta la regla %', p_clave using errcode = 'CV041';
  end if;
  return v_valor;
end
$$;
comment on function identidad.regla_de(text) is 'El valor de una regla de identidad. Una regla que falta es CV041, nunca un número escondido.';

create function identidad.membresia_vigente() returns uuid
  language sql stable
  set search_path = ''
  as $$
    select m.id from identidad.membresia m
    join nucleo.tenant t on t.id = m.tenant_id and t.estado = 'activo'
    where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
      and m.situacion = 'activa' and m.estado = 'activo'
  $$;
comment on function identidad.membresia_vigente() is 'La membresía activa, en este momento, de la cuenta abierta en el negocio abierto. Vacía si ya no está vigente: la puerta responde como a un negocio ajeno.';
grant execute on function identidad.membresia_vigente() to coddvisor_app;

create function identidad.tiene_permiso_en_todo(p_permiso text) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (not pr.solo_su_local or a.establecimiento_id is null))
  $$;
comment on function identidad.tiene_permiso_en_todo(text) is 'Si la cuenta abierta tiene hoy el permiso en todo el negocio, no solo en un local.';

create function identidad.locales_con_permiso(p_permiso text) returns setof uuid
  language sql stable
  set search_path = ''
  as $$
    select l.id from nucleo.establecimiento l
    where l.tenant_id = nucleo.tenant_actual() and l.estado = 'activo'
      and identidad.tiene_permiso(p_permiso, l.id)
  $$;
comment on function identidad.locales_con_permiso(text) is 'Los locales del negocio abierto donde la cuenta abierta tiene hoy el permiso. Ninguno si no lo tiene. Con ella las listas muestran solo lo de sus locales.';
grant execute on function identidad.locales_con_permiso(text) to coddvisor_app;

create function identidad.segundo_paso_vigente(p_sesion uuid) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    select p_sesion is not null and exists (
      select 1 from control.segundo_paso_dado d
      join control.sesion s on s.id = d.sesion_id and s.cuenta_id = d.cuenta_id and s.estado = 'activo'
        and s.vence_en > pg_catalog.now()
      where d.cuenta_id = nucleo.cuenta_actual() and d.sesion_id = p_sesion and d.estado = 'activo'
        and d.vence_en > pg_catalog.now())
  $$;
comment on function identidad.segundo_paso_vigente(uuid) is 'Si la cuenta abierta dio su segundo paso en esa sesión suya y sigue vigente.';
grant execute on function identidad.segundo_paso_vigente(uuid) to coddvisor_app;

create function identidad.mis_permisos() returns table (permiso text, locales uuid[])
  language plpgsql stable
  set search_path = ''
  as $$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select pr.permiso_codigo,
           case when pg_catalog.bool_or(not pr.solo_su_local or a.establecimiento_id is null) then null
                else pg_catalog.array_agg(distinct a.establecimiento_id order by a.establecimiento_id) end
    from identidad.membresia m
    join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
    join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
    where m.id = identidad.membresia_vigente() and m.tenant_id = nucleo.tenant_actual()
    group by pr.permiso_codigo
    order by pr.permiso_codigo;
end
$$;
comment on function identidad.mis_permisos() is 'Los permisos que tiene hoy la cuenta abierta en el negocio abierto: en todo el negocio (locales vacío) o en sus locales. Para que la pantalla esconda lo que no puede; quien decide sigue siendo cada puerta. Sin membresía vigente, CV090.';
grant execute on function identidad.mis_permisos() to coddvisor_app;

create function identidad.revisar_contexto() returns void
  language plpgsql stable
  set search_path = ''
  as $$
begin
  if nucleo.tenant_actual() is null or nucleo.cuenta_actual() is null then
    raise exception 'Identidad pide una cuenta y un negocio abiertos por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
end
$$;
comment on function identidad.revisar_contexto() is 'Frena (CV090) una puerta de identidad sin una cuenta y un negocio abiertos por el portero, y (CV055) fuera de read committed, donde sus candados no protegen.';

create function identidad.exigir_permiso(p_permiso text, p_local uuid, p_en_todo boolean, p_sesion uuid, p_da_acceso boolean)
  returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_membresia uuid := identidad.membresia_vigente();
begin
  -- Primero la membresía: suspendida o de baja, el negocio ya no es suyo.
  if v_membresia is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not identidad.tiene_permiso(p_permiso, null) or (p_en_todo and not identidad.tiene_permiso_en_todo(p_permiso)) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  if p_local is not null and not identidad.tiene_permiso(p_permiso, p_local) then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if p_da_acceso and exists (select 1 from identidad.permiso p where p.codigo = p_permiso and p.es_grave and p.estado = 'activo')
     and not identidad.segundo_paso_vigente(p_sesion) then
    raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
  end if;
  return v_membresia;
end
$$;
comment on function identidad.exigir_permiso(text, uuid, boolean, uuid, boolean) is 'La pregunta del permiso de las puertas de identidad. Sin membresía vigente, CV090; sin el permiso (o sin él en todo el negocio, si se pide), CV044; con el permiso solo en otro local, CV043; para lo que da acceso con un permiso grave, sin el segundo paso de la sesión, CV088. Devuelve la membresía de quien actúa.';

create function identidad.huella(p_pedido jsonb) returns text
  language sql stable
  set search_path = ''
  as $$ select nucleo.firma_del_contexto('identidad.huella|' || p_pedido::text) $$;
comment on function identidad.huella(jsonb) is 'La huella de lo pedido en una operación, firmada con el secreto de la base: con una lista de correos y sin el secreto no se confirma a quién se invitó.';

create function identidad.token_de_invitacion(p_tenant uuid, p_op_id uuid) returns text
  language sql stable
  set search_path = ''
  as $$ select nucleo.firma_del_contexto('identidad.invitacion|' || p_tenant::text || '|' || p_op_id::text) $$;
comment on function identidad.token_de_invitacion(uuid, uuid) is 'El token del enlace de la invitación con ese op_id en ese negocio, derivado con el secreto de la base: repetir invitar con el mismo op_id da el mismo enlace sin guardarlo en claro. Sin el secreto no se adivina.';

create function identidad.operacion_hecha(p_op_id uuid, p_tipo text, p_huella text, p_huella_vaciada text default null) returns jsonb
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tipo text;
  v_huella text;
  v_resultado jsonb;
begin
  if p_op_id is null then
    raise exception 'Una operación de identidad pide su op_id' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.operacion|' || nucleo.tenant_actual()::text || '|' || p_op_id::text, 0));
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from identidad.operacion o
    where o.tenant_id = nucleo.tenant_actual() and o.op_id = p_op_id and o.estado = 'activo';
  if not found then
    return null;
  end if;
  if v_tipo <> p_tipo or (v_huella <> p_huella and v_huella is distinct from p_huella_vaciada) then
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  return v_resultado;
end
$$;
comment on function identidad.operacion_hecha(uuid, text, text, text) is 'Lo que respondió la operación con ese op_id en el negocio abierto, o vacío si no se hizo. Traba el op_id hasta el final de la transacción. El mismo op_id con otros datos es CV051; vale también la huella sin datos personales que queda al vaciarlos (p_huella_vaciada).';

create function identidad.anotar_operacion(p_op_id uuid, p_tipo text, p_huella text, p_resultado jsonb) returns void
  language sql volatile
  set search_path = ''
  as $$
    insert into identidad.operacion (tenant_id, id, op_id, tipo, huella, resultado)
    values (nucleo.tenant_actual(), nucleo.uuid_nuevo(), p_op_id, p_tipo, p_huella, p_resultado)
  $$;
comment on function identidad.anotar_operacion(uuid, text, text, jsonb) is 'Anota que la operación con ese op_id ya se hizo y lo que respondió.';

create function identidad.trabar_integrantes(p_tenant uuid) returns void
  language sql volatile
  set search_path = ''
  as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.integrantes|' || p_tenant::text, 0)) $$;
comment on function identidad.trabar_integrantes(uuid) is 'El primer candado de toda puerta que suma, quita o cambia integrantes de un negocio: invitar, aceptar, cancelar, cambiar el rol y la situación van en fila.';

create function identidad.olvidar_correo_de_invitacion(p_invitacion uuid, p_marcador text) returns void
  language plpgsql volatile
  set search_path = ''
  as $$
begin
  if p_marcador is null or p_marcador not in ('aceptada', 'cancelada', 'vencida') then
    raise exception 'El marcador % no existe', p_marcador using errcode = '22023';
  end if;
  -- El alta no admite un correo vacío: pasa a un marcador que no es el correo.
  update control.alta_permitida
     set correo = p_marcador || ':' || id::text,
         estado = case when estado = 'activo' then 'inactivo' else estado end
   where invitacion_id = p_invitacion and correo !~ '^(aceptada|cancelada|vencida):';
  -- La huella de invitar deja de llevar el correo: queda la del rol y el local.
  update identidad.operacion o
     set huella = identidad.huella(pg_catalog.jsonb_build_object('rol', i.rol_codigo, 'local', i.establecimiento_id))
    from identidad.invitacion i
   where i.tenant_id = nucleo.tenant_actual() and i.id = p_invitacion
     and o.tenant_id = i.tenant_id and o.tipo = 'invitar' and o.resultado ->> 'id' = p_invitacion::text;
end
$$;
comment on function identidad.olvidar_correo_de_invitacion(uuid, text) is 'Lo que queda del correo de una invitación que dejó de estar pendiente (RF-TAL-20): su alta permitida pasa a <marcador>:<id> y queda inactiva, y la huella de la operación invitar pasa a la que no lleva el correo. La invitación misma la vacía quien llama. Con el negocio de la invitación abierto.';

create function identidad.vencer_invitaciones() returns void
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_id uuid;
begin
  for v_id in
    update identidad.invitacion set situacion = 'vencida', correo = null
    where tenant_id = nucleo.tenant_actual() and situacion = 'pendiente' and estado = 'activo'
      and vence_en <= pg_catalog.clock_timestamp()
    returning id
  loop
    perform identidad.olvidar_correo_de_invitacion(v_id, 'vencida');
  end loop;
end
$$;
comment on function identidad.vencer_invitaciones() is 'Pasa a vencidas las invitaciones del negocio abierto cuyo plazo terminó, vacía su correo y el de su alta (identidad.olvidar_correo_de_invitacion).';

create function identidad.revisar_tope(p_suman integer) returns void
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_tope integer := configuracion.derecho_del_negocio('identidad.integrantes_por_negocio');
  v_hay integer;
begin
  select (select count(*) from identidad.membresia m
          where m.tenant_id = v_tenant and m.situacion = 'activa' and m.estado = 'activo')
       + (select count(*) from identidad.invitacion i
          where i.tenant_id = v_tenant and i.situacion = 'pendiente' and i.estado = 'activo'
            and i.vence_en > pg_catalog.clock_timestamp())
    into v_hay;
  if v_hay + p_suman > v_tope then
    raise exception 'El negocio llegó al tope de integrantes de su plan' using errcode = 'CV084', detail = v_tope::text;
  end if;
end
$$;
comment on function identidad.revisar_tope(integer) is 'Frena (CV084, con el tope en el detalle) si las membresías activas más las invitaciones pendientes del negocio abierto, con las que suman, pasan de identidad.integrantes_por_negocio de su plan. Se llama con el candado de los integrantes tomado, y mira el reloj (clock_timestamp), no la hora en que empezó la transacción.';

create function identidad.es_principal(p_membresia uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_membresia
                     and m.principal and m.situacion = 'activa' and m.estado = 'activo')
  $$;
comment on function identidad.es_principal(uuid) is 'Si la membresía es la del dueño principal activo del negocio abierto.';

create function identidad.puede_dar(p_actor uuid, p_rol text, p_local uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_actor
                     and m.situacion = 'activa' and m.estado = 'activo')
       -- Todavía invita donde va el acceso: en ese local o, sin local, en todo
       -- el negocio (como identidad.exigir_permiso al invitar).
       and exists (select 1 from identidad.asignacion a
                   join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo
                     and pr.permiso_codigo = 'identidad.invitar' and pr.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo'
                     and (not pr.solo_su_local or a.establecimiento_id is null
                          or (p_local is not null and a.establecimiento_id = p_local)))
       and exists (select 1 from identidad.asignacion a
                   join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo')
       and (identidad.es_principal(p_actor)
            or not exists (select 1 from identidad.rol r where r.codigo = p_rol and r.lo_maneja_solo_el_principal))
  $$;
comment on function identidad.puede_dar(uuid, text, uuid) is 'Si la membresía sigue activa y hoy puede dar ese rol en ese local: tiene identidad.invitar en el local (sin local, en todo el negocio), algún rol suyo lo da (identidad.rol_que_se_da) y, si lo maneja solo el principal, lo es. Con ella aceptar revisa que quien invitó todavía pueda dar el acceso.';

create function identidad.revisar_rol_que_doy(p_actor uuid, p_rol text, p_local uuid) returns void
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_rol identidad.rol;
begin
  select * into v_rol from identidad.rol r where r.codigo = p_rol and r.estado = 'activo';
  if not found then
    raise exception 'El rol % no existe', p_rol using errcode = '22023';
  end if;
  -- Un rol de un local pide su local; uno de todo el negocio no lleva local.
  if (v_rol.alcance = 'local') <> (p_local is not null) then
    raise exception 'El rol % % lleva local', p_rol, case when v_rol.alcance = 'local' then 'sí' else 'no' end
      using errcode = '22023';
  end if;
  if p_local is not null and not exists (select 1 from nucleo.establecimiento l
                                         where l.tenant_id = nucleo.tenant_actual() and l.id = p_local and l.estado = 'activo') then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from identidad.asignacion a
                 join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                 where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo') then
    raise exception 'Quien actúa no da el rol %', p_rol using errcode = 'CV087';
  end if;
  if v_rol.lo_maneja_solo_el_principal and not identidad.es_principal(p_actor) then
    raise exception 'Solo el dueño principal da el rol %', p_rol using errcode = 'CV089';
  end if;
end
$$;
comment on function identidad.revisar_rol_que_doy(uuid, text, uuid) is 'Que el rol exista y lleve local solo si es de un local (22023), que el local sea del negocio (CV043), que algún rol de quien actúa lo dé según identidad.rol_que_se_da (CV087) y, si lo maneja solo el principal, que quien actúa lo sea (CV089).';

create function identidad.revisar_sobre(p_actor uuid, p_membresia identidad.membresia) returns void
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_asignacion record;
begin
  if p_membresia.id = p_actor then
    raise exception 'Nadie cambia su propia membresía por esta puerta' using errcode = 'CV092';
  end if;
  -- El principal se cede, no se suspende ni se le quita el rol (RF-NEG-04).
  if p_membresia.principal then
    raise exception 'Al dueño principal no se le toca por esta puerta' using errcode = 'CV089';
  end if;
  for v_asignacion in
    select a.establecimiento_id, r.lo_maneja_solo_el_principal from identidad.asignacion a
    join identidad.rol r on r.codigo = a.rol_codigo
    where a.tenant_id = p_membresia.tenant_id and a.membresia_id = p_membresia.id and a.estado = 'activo'
  loop
    if v_asignacion.lo_maneja_solo_el_principal and not identidad.es_principal(p_actor) then
      raise exception 'Solo el dueño principal toca a otro dueño' using errcode = 'CV089';
    end if;
    if v_asignacion.establecimiento_id is null then
      if not identidad.tiene_permiso_en_todo('identidad.administrar') then
        raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
      end if;
    elsif not identidad.tiene_permiso('identidad.administrar', v_asignacion.establecimiento_id) then
      raise exception 'Ese integrante no existe para esta cuenta' using errcode = 'CV043';
    end if;
  end loop;
end
$$;
comment on function identidad.revisar_sobre(uuid, identidad.membresia) is 'Que quien actúa pueda tocar esa membresía: nunca la propia (CV092) ni la del principal (CV089); la de otro dueño, solo el principal (CV089); y con identidad.administrar en el lugar de cada rol que tiene (CV044 en todo el negocio, CV043 en otro local).';

-- ---------------------------------------------------------------------------
-- Invitar, ver, aceptar y cancelar.
-- ---------------------------------------------------------------------------
create function identidad.invitar(p_op_id uuid, p_sesion uuid, p_correo text, p_rol text, p_local uuid)
  returns table (id uuid, vence_en timestamptz, token text)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_correo text := pg_catalog.lower(pg_catalog.btrim(p_correo));
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_id uuid;
  v_vence timestamptz;
  v_token text;
begin
  perform identidad.revisar_contexto();
  if v_correo is null or v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or pg_catalog.length(v_correo) > 254 then
    raise exception 'El correo no es válido' using errcode = '22023';
  end if;
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('correo', v_correo, 'rol', p_rol, 'local', p_local));
  -- Si la invitación ya se vació, su huella ya no lleva el correo: vale la del rol y el local.
  v_hecha := identidad.operacion_hecha(p_op_id, 'invitar', v_huella,
    identidad.huella(pg_catalog.jsonb_build_object('rol', p_rol, 'local', p_local)));
  v_actor := identidad.exigir_permiso('identidad.invitar', p_local, p_local is null, p_sesion, true);
  -- El token sale del op_id y del secreto de la base: el mismo op_id da el mismo enlace.
  v_token := identidad.token_de_invitacion(v_tenant, p_op_id);
  if v_hecha is not null then
    -- Repetida (a la vez o después, aunque ya se haya aceptado): lo mismo que respondió.
    return query select (v_hecha ->> 'id')::uuid, (v_hecha ->> 'venceEn')::timestamptz, v_token;
    return;
  end if;
  perform identidad.revisar_rol_que_doy(v_actor, p_rol, p_local);
  perform identidad.vencer_invitaciones();
  if exists (select 1 from identidad.membresia m join control.cuenta c on c.id = m.cuenta_id
             where m.tenant_id = v_tenant and c.correo = v_correo and m.estado = 'activo'
               and m.situacion in ('activa', 'suspendida'))
     or exists (select 1 from identidad.invitacion i
                where i.tenant_id = v_tenant and i.correo = v_correo and i.situacion = 'pendiente' and i.estado = 'activo') then
    raise exception 'Esa persona ya es integrante o ya tiene una invitación' using errcode = 'CV091';
  end if;
  perform identidad.revisar_tope(1);

  v_id := nucleo.uuid_nuevo();
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion'));
  insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, establecimiento_id, vence_en, invito_membresia_id)
    values (v_tenant, v_id, v_correo, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_token, 'UTF8')), 'hex'),
            p_rol, p_local, v_vence, v_actor);
  -- Si la persona no tiene cuenta, entra con Google por esta alta, que vence con la invitación.
  insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta, invitacion_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_correo, pg_catalog.now(), v_vence, v_id, v_tenant);
  perform identidad.anotar_operacion(p_op_id, 'invitar', v_huella,
    pg_catalog.jsonb_build_object('id', v_id, 'venceEn', v_vence));
  return query select v_id, v_vence, v_token;
end
$$;
comment on function identidad.invitar(uuid, uuid, text, text, uuid) is 'La cuenta con identidad.invitar en el negocio abierto, con su segundo paso en esta sesión (CV088), invita un correo con un rol que puede dar (CV087, CV089) y su local si lo pide (22023). Frena a quien ya es integrante o ya está invitado (CV091) y el tope de integrantes del plan (CV084). Anota el alta permitida del correo hasta que venza. Devuelve el token del enlace, que la base deriva del op_id con su secreto (identidad.token_de_invitacion) y guarda solo resumido. El mismo op_id, a la vez o después (aunque ya se haya aceptado o cancelado), devuelve lo mismo, con el mismo enlace; con otros datos, CV051 mientras la invitación está pendiente. Ya vaciada (aceptada, cancelada o vencida), su huella no lleva el correo: el mismo op_id con otro correo y el mismo rol y local devuelve la invitación original y no invita a nadie (el precio de no guardar el correo).';
grant execute on function identidad.invitar(uuid, uuid, text, text, uuid) to coddvisor_app;

create function identidad.cancelar_invitacion(p_op_id uuid, p_invitacion uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('invitacion', p_invitacion));
  v_hecha jsonb;
  v_invitacion identidad.invitacion;
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_hecha := identidad.operacion_hecha(p_op_id, 'cancelar_invitacion', v_huella);
  select * into v_invitacion from identidad.invitacion i
    where i.tenant_id = v_tenant and i.id = p_invitacion and i.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.invitar', null, false, null, false);
    raise exception 'La invitación no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.invitar', v_invitacion.establecimiento_id,
                                      v_invitacion.establecimiento_id is null, null, false);
  -- La invitación con un rol que maneja solo el principal la cancela solo él (RF-NEG-04).
  if exists (select 1 from identidad.rol r where r.codigo = v_invitacion.rol_codigo and r.lo_maneja_solo_el_principal)
     and not identidad.es_principal(v_actor) then
    raise exception 'Solo el dueño principal cancela una invitación con el rol %', v_invitacion.rol_codigo using errcode = 'CV089';
  end if;
  if v_hecha is not null then
    return;
  end if;
  if v_invitacion.situacion <> 'pendiente' then
    raise exception 'La invitación ya no está pendiente' using errcode = 'CV085';
  end if;
  update identidad.invitacion set situacion = 'cancelada', correo = null
    where tenant_id = v_tenant and id = p_invitacion;
  perform identidad.olvidar_correo_de_invitacion(p_invitacion, 'cancelada');
  perform identidad.anotar_operacion(p_op_id, 'cancelar_invitacion', v_huella, '{}'::jsonb);
end
$$;
comment on function identidad.cancelar_invitacion(uuid, uuid) is 'La cuenta con identidad.invitar en el lugar de la invitación la cancela si sigue pendiente (CV085 si no); la de un rol que maneja solo el principal, solo él (CV089). Vacía su correo, el de su alta permitida (que queda inactiva con cancelada:<id>) y la huella de invitar. No da acceso: no pide el segundo paso. El mismo op_id no la cancela dos veces.';
grant execute on function identidad.cancelar_invitacion(uuid, uuid) to coddvisor_app;

create function identidad.ver_invitacion(p_negocio uuid, p_token_resumen text)
  returns table (negocio text, rol_codigo text, rol_clave text, local text, vence_en timestamptz, situacion text)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_negocio text;
  v_rol_clave text;
  v_local text;
  v_situacion text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Ver una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  -- Se abre el negocio de la invitación solo para mirarla, y se cierra antes de entregar.
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo';
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  if v_invitacion.situacion = 'aceptada' and v_invitacion.cuenta_que_acepto = v_cuenta then
    v_situacion := 'aceptada';
  elsif v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.now() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  elsif v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta) then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  else
    v_situacion := 'pendiente';
  end if;
  select t.nombre into v_negocio from nucleo.tenant t where t.id = p_negocio;
  select r.clave_de_texto into v_rol_clave from identidad.rol r where r.codigo = v_invitacion.rol_codigo;
  select l.nombre into v_local from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = v_invitacion.establecimiento_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return query select v_negocio, v_invitacion.rol_codigo, v_rol_clave, v_local, v_invitacion.vence_en, v_situacion;
end
$$;
comment on function identidad.ver_invitacion(uuid, text) is 'La cuenta abierta (sin negocio) mira la invitación de su enlace: el nombre del negocio, el rol, el local y hasta cuándo vale. No existe, CV090; venció, se canceló o la usó otra cuenta, CV085; es para otro correo, CV086. No deja el negocio abierto.';
grant execute on function identidad.ver_invitacion(uuid, text) to coddvisor_app;

create function identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_membresia identidad.membresia;
  v_id uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Primero la persona, sin esperar: si otra operación la tiene (olvidarla, el
  -- trabajo anonimizar_vencidos), «intente de nuevo» antes de trabar el negocio,
  -- para que suspender o invitar en ese negocio no esperen por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo'
    for update of i;
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  -- Repetida por la misma cuenta: la misma membresía, si sigue activa. Si ya no
  -- (suspendida o de baja), el enlace ya no vale y el negocio no queda abierto.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.cuenta_que_acepto = v_cuenta then
    if exists (select 1 from identidad.membresia m
               where m.tenant_id = p_negocio and m.id = v_invitacion.membresia_id
                 and m.situacion = 'activa' and m.estado = 'activo') then
      return v_invitacion.membresia_id;
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  -- Con el candado tomado, el reloj: la invitación pudo vencer mientras se esperaba.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  if v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo') then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  end if;
  -- Quien invitó tiene que poder dar ese acceso todavía: suspendido, de baja o
  -- con otro rol, su enlace ya no vale.
  if not identidad.puede_dar(v_invitacion.invito_membresia_id, v_invitacion.rol_codigo,
                              v_invitacion.establecimiento_id) then
    raise exception 'Quien invitó ya no da ese rol' using errcode = 'CV085';
  end if;
  -- El plan pudo cambiar desde que se invitó: el tope otra vez, con el candado
  -- tomado (esta invitación ya cuenta: pasa de pendiente a membresía).
  perform identidad.revisar_tope(0);

  select m.* into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado <> 'eliminado' for update;
  if found then
    if v_membresia.situacion <> 'de_baja' then
      raise exception 'La cuenta ya es integrante del negocio' using errcode = 'CV091';
    end if;
    -- Quien estuvo de baja vuelve con la misma membresía y el rol nuevo.
    v_id := v_membresia.id;
    update identidad.membresia set situacion = 'activa' where tenant_id = p_negocio and id = v_id;
  else
    v_id := nucleo.uuid_nuevo();
    insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion)
      values (p_negocio, v_id, v_cuenta, false, 'activa');
  end if;
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (p_negocio, nucleo.uuid_nuevo(), v_id, v_invitacion.rol_codigo, v_invitacion.establecimiento_id);
  update identidad.invitacion set situacion = 'aceptada', correo = null, cuenta_que_acepto = v_cuenta, membresia_id = v_id
    where tenant_id = p_negocio and id = v_invitacion.id;
  perform identidad.olvidar_correo_de_invitacion(v_invitacion.id, 'aceptada');
  return v_id;
end
$$;
comment on function identidad.aceptar_invitacion(uuid, text) is 'La cuenta abierta acepta la invitación de su enlace, si sigue pendiente y vigente al reloj (CV085), es para su correo (CV086), quien invitó sigue activo y todavía da ese rol con identidad.invitar en ese local (identidad.puede_dar; si no, CV085) y el plan la admite (CV084): nace su membresía activa con el rol y el local de la invitación, o vuelve la suya si estaba de baja (si está activa o suspendida, CV091). Vacía el correo de la invitación, el de su alta (aceptada:<id>) y la huella de invitar. Repetirla con la misma cuenta devuelve la misma membresía si sigue activa; si no, CV085 sin dejar el negocio abierto. Prueba primero el candado de la persona sin esperar (55P03 si está ocupado: «intente de nuevo»). Deja abierto ese negocio, como abrir_negocio; el portero lo revisa otra vez en cada pedido.';
grant execute on function identidad.aceptar_invitacion(uuid, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Cambiar el rol y la situación de un integrante.
-- ---------------------------------------------------------------------------
create function identidad.cambiar_rol(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_rol text, p_local uuid)
  returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_membresia identidad.membresia;
  v_version integer;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'membresia', p_membresia, 'version', p_version, 'rol', p_rol, 'local', p_local));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_rol', v_huella);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.id = p_membresia and m.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.administrar', null, false, p_sesion, true);
    raise exception 'El integrante no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.administrar', p_local, p_local is null, p_sesion, true);
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform identidad.revisar_sobre(v_actor, v_membresia);
  if v_membresia.situacion = 'de_baja' then
    raise exception 'A quien está de baja se lo vuelve a invitar' using errcode = 'CV092', detail = 'de_baja';
  end if;
  if p_version is distinct from v_membresia.version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  perform identidad.revisar_rol_que_doy(v_actor, p_rol, p_local);
  -- El rol de antes se archiva (con quién y cuándo, en sus sellos) y nace el nuevo.
  update identidad.asignacion set estado = 'eliminado'
    where tenant_id = v_tenant and membresia_id = p_membresia and estado = 'activo';
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), p_membresia, p_rol, p_local);
  -- La membresía sube de versión: quien la vio antes no pisa este cambio.
  update identidad.membresia set situacion = situacion where tenant_id = v_tenant and id = p_membresia
    returning version into v_version;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$$;
comment on function identidad.cambiar_rol(uuid, uuid, uuid, integer, text, uuid) is 'La cuenta con identidad.administrar, con su segundo paso en esta sesión (CV088), le da a otro integrante un rol que puede dar (CV087, CV089) en lugar del que tenía, sobre la versión que vio (CV057). Nunca la propia ni la del principal; a otro dueño, solo el principal (revisar_sobre). Devuelve la versión nueva de la membresía. El mismo op_id devuelve lo mismo.';
grant execute on function identidad.cambiar_rol(uuid, uuid, uuid, integer, text, uuid) to coddvisor_app;

create function identidad.cambiar_situacion(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_hacia text)
  returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_membresia identidad.membresia;
  v_version integer;
  v_da_acceso boolean := p_hacia = 'activa';
  v_invitacion uuid;
begin
  perform identidad.revisar_contexto();
  if p_hacia is null or p_hacia not in ('activa', 'suspendida', 'de_baja') then
    raise exception 'La situación % no existe', p_hacia using errcode = '22023';
  end if;
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'membresia', p_membresia, 'version', p_version, 'hacia', p_hacia));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_situacion', v_huella);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.id = p_membresia and m.estado = 'activo' for update;
  -- Suspender y dar de baja quitan acceso: no piden el segundo paso, para que
  -- se pueda en una emergencia. Reactivar lo da: lo pide.
  v_actor := identidad.exigir_permiso('identidad.administrar', null, false, p_sesion, v_da_acceso);
  if v_membresia.id is null then
    raise exception 'El integrante no existe para esta cuenta' using errcode = 'CV090';
  end if;
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform identidad.revisar_sobre(v_actor, v_membresia);
  -- De baja no se vuelve por esta puerta: se le invita otra vez, con su correo
  -- y el rol que se le dé (talento.integrantes.baja_texto).
  if v_membresia.situacion = 'de_baja' then
    raise exception 'A quien está de baja se lo vuelve a invitar' using errcode = 'CV092', detail = 'de_baja';
  end if;
  if p_version is distinct from v_membresia.version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  if (v_membresia.situacion, p_hacia) not in (('activa', 'suspendida'), ('activa', 'de_baja'),
      ('suspendida', 'activa'), ('suspendida', 'de_baja')) then
    raise exception 'De % no se pasa a %', v_membresia.situacion, p_hacia using errcode = 'CV092';
  end if;
  if v_da_acceso then
    perform identidad.revisar_tope(1);
  end if;
  -- Dar de baja archiva sus roles: si vuelve, vuelve sin ellos.
  if p_hacia = 'de_baja' then
    update identidad.asignacion set estado = 'eliminado'
      where tenant_id = v_tenant and membresia_id = p_membresia and estado = 'activo';
  end if;
  update identidad.membresia set situacion = p_hacia where tenant_id = v_tenant and id = p_membresia
    returning version into v_version;
  -- Quien queda suspendido o de baja ya no da acceso: sus invitaciones
  -- pendientes se cancelan, con su correo y el de sus altas.
  if p_hacia in ('suspendida', 'de_baja') then
    for v_invitacion in
      select i.id from identidad.invitacion i
      where i.tenant_id = v_tenant and i.invito_membresia_id = p_membresia
        and i.situacion = 'pendiente' and i.estado = 'activo'
      order by i.id
      for update
    loop
      update identidad.invitacion set situacion = 'cancelada', correo = null
        where tenant_id = v_tenant and id = v_invitacion;
      perform identidad.olvidar_correo_de_invitacion(v_invitacion, 'cancelada');
    end loop;
  end if;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_situacion', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$$;
comment on function identidad.cambiar_situacion(uuid, uuid, uuid, integer, text) is 'La cuenta con identidad.administrar suspende, reactiva (solo a quien está suspendido) o da de baja a otro integrante, sobre la versión que vio (CV057). Suspender y dar de baja no piden el segundo paso y cancelan sus invitaciones pendientes; reactivar pide el segundo paso (CV088) y cuenta en el tope del plan (CV084). Dar de baja archiva sus roles; a quien está de baja no se lo reactiva: se le invita otra vez (CV092 con de_baja en el detalle). Nunca la propia ni la del principal; a otro dueño, solo el principal. Un paso que no está en la lista es CV092. Vale desde el pedido siguiente: el portero revisa la membresía en cada uno. Devuelve la versión nueva.';
grant execute on function identidad.cambiar_situacion(uuid, uuid, uuid, integer, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo que la pantalla del equipo lee.
-- ---------------------------------------------------------------------------
create function identidad.integrantes(p_despues_de timestamptz, p_despues_id uuid, p_limite integer)
  returns table (id uuid, cuenta_id uuid, nombre text, correo text, situacion text, principal boolean,
                 es_usted boolean, version integer, roles jsonb, creado_en timestamptz)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  v_actor := identidad.membresia_vigente();
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not (identidad.tiene_permiso('identidad.administrar', null) or identidad.tiene_permiso('identidad.invitar', null)) then
    raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
  end if;
  if p_limite is null or p_limite < 1 or p_limite > 50 then
    raise exception 'Se leen de 1 a 50 integrantes por vez' using errcode = '22023';
  end if;
  return query
    select m.id, m.cuenta_id, c.nombre, c.correo, m.situacion, m.principal, m.id = v_actor, m.version,
           coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
                       'codigo', a.rol_codigo, 'clave', r.clave_de_texto, 'localId', a.establecimiento_id)
                       order by r.orden, a.establecimiento_id)
                     from identidad.asignacion a join identidad.rol r on r.codigo = a.rol_codigo
                     where a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'), '[]'::jsonb),
           m.creado_en
    from identidad.membresia m
    join control.cuenta c on c.id = m.cuenta_id
    where m.tenant_id = v_tenant and m.estado = 'activo'
      and (p_despues_de is null or (m.creado_en, m.id) > (p_despues_de, p_despues_id))
    order by m.creado_en, m.id
    limit p_limite;
end
$$;
comment on function identidad.integrantes(timestamptz, uuid, integer) is 'Los integrantes del negocio abierto, de a una página por cursor (de 1 a 50): su nombre y correo, su situación, si es el principal o quien pide, su versión y sus roles con su clave de texto y su local. Solo para quien invita o administra (CV044).';
grant execute on function identidad.integrantes(timestamptz, uuid, integer) to coddvisor_app;

create function identidad.invitaciones_pendientes()
  returns table (id uuid, correo text, rol_codigo text, rol_clave text, establecimiento_id uuid, vence_en timestamptz)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
begin
  perform identidad.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not (identidad.tiene_permiso('identidad.administrar', null) or identidad.tiene_permiso('identidad.invitar', null)) then
    raise exception 'La cuenta no tiene el permiso identidad.invitar' using errcode = 'CV044';
  end if;
  -- Son pocas: las limita el tope de integrantes del plan.
  return query
    select i.id, i.correo, i.rol_codigo, r.clave_de_texto, i.establecimiento_id, i.vence_en
    from identidad.invitacion i join identidad.rol r on r.codigo = i.rol_codigo
    where i.tenant_id = nucleo.tenant_actual() and i.situacion = 'pendiente' and i.estado = 'activo'
      and i.vence_en > pg_catalog.now()
    order by i.creado_en, i.id;
end
$$;
comment on function identidad.invitaciones_pendientes() is 'Las invitaciones pendientes y vigentes del negocio abierto, con su correo, su rol y su local. Solo para quien invita o administra (CV044). Pocas: las limita el tope de integrantes.';
grant execute on function identidad.invitaciones_pendientes() to coddvisor_app;

create function identidad.roles_que_doy()
  returns table (codigo text, clave text, alcance text)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_actor uuid := identidad.membresia_vigente();
begin
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select r.codigo, r.clave_de_texto, r.alcance
    from identidad.rol r
    where r.estado = 'activo'
      and (not r.lo_maneja_solo_el_principal or identidad.es_principal(v_actor))
      and exists (select 1 from identidad.asignacion a
                  join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = r.codigo
                    and q.estado = 'activo'
                  where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = v_actor and a.estado = 'activo')
    order by r.orden, r.codigo;
end
$$;
comment on function identidad.roles_que_doy() is 'Los roles que la cuenta abierta puede dar hoy en el negocio abierto, con su clave de texto y si llevan local. Para la pantalla; quien decide sigue siendo cada puerta.';
grant execute on function identidad.roles_que_doy() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Sumar un local (el panel «Sumar una sede» del prototipo).
-- ---------------------------------------------------------------------------
create function identidad.agregar_local(
  p_op_id uuid,
  p_nombre text,
  p_direccion text,
  p_distrito text,
  p_division_territorial text,
  p_zona_horaria text
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_empresa uuid;
  v_id uuid;
begin
  perform identidad.revisar_contexto();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('nombre', p_nombre, 'direccion', p_direccion,
    'distrito', p_distrito, 'division', p_division_territorial, 'zona', p_zona_horaria));
  v_hecha := identidad.operacion_hecha(p_op_id, 'agregar_local', v_huella);
  perform identidad.exigir_permiso('identidad.administrar', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select e.id into v_empresa from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_empresa is null then
    raise exception 'El negocio no tiene empresa' using errcode = 'CV090';
  end if;
  v_id := nucleo.uuid_nuevo();
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_id, v_empresa, p_nombre, p_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  perform identidad.anotar_operacion(p_op_id, 'agregar_local', v_huella, pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function identidad.agregar_local(uuid, text, text, text, text, text) is 'La cuenta con identidad.administrar en todo el negocio suma un local a la primera empresa del negocio abierto. La zona horaria la revisa la tabla (CV038). No da acceso: no pide el segundo paso. El mismo op_id devuelve el mismo local.';
grant execute on function identidad.agregar_local(uuid, text, text, text, text, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- El segundo paso de cualquier cuenta: la misma app de códigos del equipo de
-- Coddvisor. Para el equipo valen las horas e intentos de su fila; para los
-- demás, los de identidad.regla.
-- ---------------------------------------------------------------------------
create function identidad.ajuste_del_segundo_paso(p_cuenta uuid, out horas integer, out intentos integer, out minutos integer)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
begin
  select min(e.horas_del_segundo_paso), min(e.intentos_del_segundo_paso), min(e.minutos_de_bloqueo)
    into horas, intentos, minutos
    from control.equipo_coddvisor e
    where e.cuenta_id = p_cuenta and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  horas := coalesce(horas, identidad.regla_de('identidad.horas_del_segundo_paso'));
  intentos := coalesce(intentos, identidad.regla_de('identidad.intentos_del_segundo_paso'));
  minutos := coalesce(minutos, identidad.regla_de('identidad.minutos_de_bloqueo'));
end
$$;
comment on function identidad.ajuste_del_segundo_paso(uuid) is 'Cuántas horas vale el segundo paso, cuántos códigos equivocados aguanta y cuántos minutos se bloquea, para la cuenta: los de su fila del equipo de Coddvisor si es del equipo, o los de identidad.regla.';

create function identidad.mi_segundo_paso(out situacion text, out secreto_cifrado text, out ultimo_paso bigint, out bloqueada boolean)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  select s.situacion, s.secreto_cifrado, s.ultimo_paso, coalesce(s.bloqueado_hasta > pg_catalog.now(), false)
    into situacion, secreto_cifrado, ultimo_paso, bloqueada
    from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo';
  if not found then
    situacion := 'sin_anotar';
    bloqueada := false;
  end if;
end
$$;
comment on function identidad.mi_segundo_paso() is 'La app de códigos de la cuenta abierta: su situación, su secreto cifrado, su último paso usado y si está bloqueada por códigos equivocados.';
grant execute on function identidad.mi_segundo_paso() to coddvisor_app;

create function identidad.anotar_mi_segundo_paso(p_secreto_cifrado text) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo'
               and s.bloqueado_hasta > pg_catalog.now()) then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.situacion = 'activo') then
    raise exception 'La cuenta ya tiene su app de códigos' using errcode = 'CV053';
  end if;
  update control.segundo_paso set estado = 'eliminado' where cuenta_id = v_cuenta and estado = 'activo' and situacion = 'pendiente';
  insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (nucleo.uuid_nuevo(), v_cuenta, p_secreto_cifrado);
end
$$;
comment on function identidad.anotar_mi_segundo_paso(text) is 'Anota el secreto cifrado de la app de códigos de la cuenta abierta, pendiente de confirmar. Una ya activa no se cambia desde la aplicación (CV053); bloqueada, tampoco (CV056).';
grant execute on function identidad.anotar_mi_segundo_paso(text) to coddvisor_app;

create function identidad.dar_mi_segundo_paso(p_sesion uuid, p_paso bigint) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo'
               and s.bloqueado_hasta > pg_catalog.now()) then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  update control.segundo_paso s set situacion = 'activo', ultimo_paso = p_paso, intentos_fallidos = 0, bloqueado_hasta = null
    where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.ultimo_paso < p_paso
      and (s.bloqueado_hasta is null or s.bloqueado_hasta <= pg_catalog.now());
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos anotada' using errcode = 'CV053';
  end if;
  if not exists (select 1 from control.sesion s where s.id = p_sesion and s.cuenta_id = v_cuenta and s.estado = 'activo') then
    raise exception 'La sesión no es de la cuenta' using errcode = 'CV052';
  end if;
  insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (nucleo.uuid_nuevo(), v_cuenta, p_sesion,
            pg_catalog.now() + pg_catalog.make_interval(hours => (identidad.ajuste_del_segundo_paso(v_cuenta)).horas));
end
$$;
comment on function identidad.dar_mi_segundo_paso(uuid, bigint) is 'Anota que la cuenta abierta dio un código válido en su sesión (el servidor lo revisó): confirma la app si estaba pendiente y abre el segundo paso por las horas de su ajuste. Un paso igual o anterior al último usado es CV053.';
grant execute on function identidad.dar_mi_segundo_paso(uuid, bigint) to coddvisor_app;

create function identidad.mi_codigo_equivocado() returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_ajuste record;
  v_bloqueada boolean;
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  v_ajuste := identidad.ajuste_del_segundo_paso(v_cuenta);
  update control.segundo_paso s
     set intentos_fallidos = case when s.intentos_fallidos + 1 >= v_ajuste.intentos then 0 else s.intentos_fallidos + 1 end,
         bloqueado_hasta = case when s.intentos_fallidos + 1 >= v_ajuste.intentos
                                then pg_catalog.now() + pg_catalog.make_interval(mins => v_ajuste.minutos)
                                else s.bloqueado_hasta end
   where s.cuenta_id = v_cuenta and s.estado = 'activo'
  returning coalesce(s.bloqueado_hasta > pg_catalog.now(), false) into v_bloqueada;
  return coalesce(v_bloqueada, false);
end
$$;
comment on function identidad.mi_codigo_equivocado() is 'Cuenta un código equivocado de la cuenta abierta. Al llegar al tope de su ajuste, bloquea la app de códigos por sus minutos. Devuelve si quedó bloqueada.';
grant execute on function identidad.mi_codigo_equivocado() to coddvisor_app;

comment on table control.segundo_paso is 'La app de códigos de cada cuenta que la anotó: obligatoria para el equipo de Coddvisor, y para lo que da acceso en un negocio (invitar, cambiar el rol, reactivar). El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos.';
comment on table control.segundo_paso_dado is 'Cada vez que una cuenta dio su código en una sesión, y hasta cuándo vale. Solo se anexa.';

-- reemplaza: identidad.segundo_paso_de_la_cuenta, identidad.anotar_segundo_paso,
-- identidad.dar_segundo_paso e identidad.codigo_equivocado
-- (20261208110000_equipo_de_coddvisor.sql). Misma firma y lo mismo para el
-- equipo (CV052 a quien no es del equipo); el trabajo lo hacen las de la
-- cuenta, que valen para cualquier cuenta. Antes cada una lo hacía por su lado.
create or replace function identidad.segundo_paso_de_la_cuenta(out situacion text, out secreto_cifrado text, out ultimo_paso bigint, out bloqueada boolean)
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
  select * into situacion, secreto_cifrado, ultimo_paso, bloqueada from identidad.mi_segundo_paso();
end
$$;

create or replace function identidad.anotar_segundo_paso(p_secreto_cifrado text) returns void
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
  perform identidad.anotar_mi_segundo_paso(p_secreto_cifrado);
end
$$;

create or replace function identidad.dar_segundo_paso(p_sesion uuid, p_paso bigint) returns void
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
  perform identidad.dar_mi_segundo_paso(p_sesion, p_paso);
end
$$;

create or replace function identidad.codigo_equivocado() returns boolean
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
  return identidad.mi_codigo_equivocado();
end
$$;

-- ---------------------------------------------------------------------------
-- Empleo: la membresía primero, y el permiso otra vez después de cada espera.
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.revisar_permiso (20261208100000_empleo_avisos.sql). Misma
-- firma. Antes, a un integrante suspendido mientras esperaba un candado le
-- respondía CV044 (403, «sin permiso»); ahora, como a un negocio ajeno, CV042
-- (404), lo mismo que el portero en el pedido siguiente (RF-TAL-18).
create or replace function empleo.revisar_permiso(p_permiso text, p_establecimiento uuid) returns void
  language plpgsql stable
  set search_path = ''
  as $$
begin
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.tiene_permiso(p_permiso, null) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  -- Con el permiso solo en otro local, el aviso de este local no existe para ella.
  if p_establecimiento is not null and not identidad.tiene_permiso(p_permiso, p_establecimiento) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
end
$$;
comment on function empleo.revisar_permiso(text, uuid) is 'Frena a una membresía que ya no está vigente como a un negocio ajeno (CV042, 404), sin el permiso (CV044), y con el permiso solo en otro local como si el aviso no existiera (CV043, 404). Sin local, basta el permiso en algún local. Cada puerta la llama después de su última espera.';

-- reemplaza: empleo.guardar_aviso (20261208100000_empleo_avisos.sql). Misma
-- firma. Antes devolvía el op_id repetido sin revisar el permiso; ahora el
-- permiso va primero.
create or replace function empleo.guardar_aviso(
  p_op_id uuid,
  p_aviso_id uuid,
  p_establecimiento uuid,
  p_oficio text,
  p_puesto text,
  p_tareas text,
  p_pide_experiencia boolean,
  p_opciones jsonb,
  p_version integer
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_pais text;
  v_zona text;
  v_minimo nucleo.parametro_legal;
  v_decimales smallint;
  v_opcion jsonb;
  v_orden smallint := 0;
begin
  perform empleo.revisar_contexto();
  if p_aviso_id is null then
    raise exception 'Guardar un aviso pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if found then
    perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
    -- Uno pausado tampoco: volver a mostrarlo no revisa de nuevo lo que tiene.
    if v_aviso.situacion in ('en_revision', 'publicado', 'pausado') then
      raise exception 'Un aviso % no se cambia: ciérrelo y publique otro', v_aviso.situacion using errcode = 'CV045';
    end if;
    -- Se cambia sobre lo que vio quien guarda: si otro lo guardó antes, no lo pisa.
    if p_version is distinct from v_aviso.version then
      raise exception 'El aviso cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update empleo.aviso set establecimiento_id = p_establecimiento, oficio_codigo = p_oficio,
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), pide_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, pide_experiencia)
      values (v_tenant, p_aviso_id, p_establecimiento, p_oficio, p_puesto, coalesce(p_tareas, ''),
              coalesce(p_pide_experiencia, false));
  end if;

  -- El sueldo va en la moneda del sueldo mínimo del país del local.
  select e.pais_codigo, l.zona_horaria into v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = p_establecimiento and l.estado = 'activo';
  if not found then
    raise exception 'El local no es del negocio' using errcode = 'CV043';
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', (pg_catalog.now() at time zone v_zona)::date);
  select m.decimales into strict v_decimales from nucleo.moneda m where m.codigo = v_minimo.moneda_codigo;

  for v_opcion in select x from pg_catalog.jsonb_array_elements(p_opciones) x loop
    v_orden := v_orden + 1;
    insert into empleo.aviso_opcion (tenant_id, id, aviso_id, orden, sueldo, moneda_codigo, moneda_decimales,
        unidad_codigo, horas_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$$;
comment on function empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer) is 'Crea o cambia un aviso que no está publicado, pausado ni en revisión, con sus opciones, para quien tiene permiso de publicar en ese local; el permiso se revisa antes que el op_id. Cambiarlo pide la versión que se vio (vacía al crear): si otro lo guardó antes, CV057. Es la única puerta que escribe el aviso vivo: la aplicación solo lo lee. El mismo op_id no lo guarda dos veces.';

-- reemplaza: empleo.leer_postulaciones (20261209100000_empleo_postulaciones.sql).
-- Misma firma. Antes revisaba el permiso antes del candado de las lecturas: una
-- suspensión durante la espera no se notaba, y sin membresía vigente fallaba
-- sin código. Ahora lo revisa otra vez con el candado tomado, antes de anotar
-- la vista, y no entrega su propia postulación a quien postuló y después se
-- sumó al negocio (CV093; decisión 6 de R6).
create or replace function empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text,
                 copia jsonb, cumple_la_edad boolean, enviada_en timestamptz, respondida_en timestamptz, version integer,
                 pasos jsonb, motivos jsonb)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
  v_huella text;
  v_repetida boolean;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null order by x);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  -- El mismo op_id repetido no gasta ni anota otra lectura: vuelve a entregar
  -- lo que sigue a la vista. Con otras postulaciones, CV051.
  v_huella := empleo.huella(pg_catalog.to_jsonb(v_ids));
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'leer_postulaciones', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;
  -- Quien postuló y después se sumó al negocio no lee su propia postulación.
  if exists (select 1 from empleo.postulacion p where p.id = any(v_ids) and p.cuenta_id = nucleo.cuenta_actual()) then
    raise exception 'Un integrante no lee su propia postulación' using errcode = 'CV093';
  end if;

  if not v_repetida then
    -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
    -- Mientras esperaba, la membresía pudo cambiar: se revisa otra vez antes de anotar.
    for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
      perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
    end loop;
    v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
    for v_dia in
      select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
      where not exists (select 1 from control.postulacion_vista v
                        where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                          and v.fecha_local = x.fecha and v.gasta_cupo)
      group by x.fecha
    loop
      if (select count(*) from control.postulacion_vista v
          where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.gasta_cupo) + v_dia.nuevas > v_tope then
        raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
      end if;
    end loop;

    -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
    -- La membresía es la vigente de quien lee (sin clave foránea hacia
    -- identidad: otro módulo).
    v_membresia := identidad.membresia_vigente();
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, gasta_cupo, puerta)
      select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
             not exists (select 1 from control.postulacion_vista v
                         where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                           and v.fecha_local = x.fecha and v.gasta_cupo),
             'leer_postulaciones'
      from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
    update empleo.postulacion p set vista_primera_en = pg_catalog.now()
      where p.id = any(v_ids) and p.vista_primera_en is null
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'leer_postulaciones', v_ids[1], v_huella, '{}'::jsonb);
  end if;

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de
  -- nacimiento. Con los toques que puede dar y los motivos que respalda la
  -- versión del aviso que aceptó la persona.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.cumple_la_edad,
           p.enviada_en, p.respondida_en, p.version,
           empleo.pasos_del_negocio(p.situacion),
           empleo.motivos_respaldados(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso)
    from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.leer_postulaciones(uuid, uuid[]) is 'Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa la membresía y el permiso de revisar en el local de cada aviso (CV042, CV044, CV043), que todas sean de sus avisos y sigan a la vista (CV064) y que ninguna sea de quien lee (CV093), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), revisa otra vez la membresía y el permiso con el candado tomado, anota cada vista y recién entrega la copia, si cumple la edad, los toques que el negocio puede dar (empleo.transicion) y los motivos que respalda la versión del aviso que aceptó la persona. Releer la misma el mismo día no gasta otra lectura, y el mismo op_id repetido no gasta ni anota (con otras postulaciones, CV051). Nunca la cuenta, el celular ni la fecha de nacimiento.';

-- reemplaza: empleo.cancelar_entrevista_del_negocio
-- (20261210120000_correcciones_de_la_revision_r4.sql). Misma firma. Antes, al
-- cancelar una aceptada, esperaba el candado de las cancelaciones después de su
-- última revisión del permiso; ahora lo revisa otra vez después de esa espera.
create or replace function empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_postulacion_id uuid;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_del_negocio');
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e where e.id = p_entrevista and e.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, v_postulacion_id);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.postulacion_id = v_postulacion.id for update;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: no se cancela ni cuenta para la cola.
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio. Tras
  -- esa espera se revisa otra vez el permiso.
  if v_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_tenant::text, 0));
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  end if;
  update empleo.entrevista set situacion = 'cancelada', cancelada_por = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_postulacion.id, v_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista);
  if v_entrevista.situacion = 'aceptada' then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista, v_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(v_tenant, v_postulacion.aviso_publicado_id, v_local.pais_codigo);
  end if;
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;
comment on function empleo.cancelar_entrevista_del_negocio(uuid, uuid, integer) is 'El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo (CV064), con su membresía vigente y el permiso de revisar en el local (CV042, CV044, CV043), revisados después de cada espera, y la versión que vio (CV076 si cambió o ya no está vigente). Una aceptada cuya hora ya pasó ya se hizo: CV077 con ya_paso en el detalle, y no se anota nada. Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. Si la persona ya la había aceptado, con el candado empleo.cancelaciones del negocio la anota en control.cancelacion_del_negocio con la hora del reloj y, con talento.cancelaciones_para_revisar en talento.dias_de_cancelaciones días, deja al negocio en la cola del equipo (empleo.revisar_cancelaciones). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.';

-- ---------------------------------------------------------------------------
-- La postulación propia: quien postuló y después se sumó al negocio no la toca
-- por ninguna puerta del negocio, y la lista se la marca (CV093; decisión 6 de
-- R6, RF-TAL-18).
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.trabar_postulacion_del_negocio
-- (20261210090000_empleo_entrevista_y_conversacion.sql). Misma firma. Antes
-- trababa cualquier postulación a la vista de un aviso del negocio; ahora
-- frena con CV093 la de quien actúa. La usan proponer_entrevista,
-- cancelar_entrevista_del_negocio, contacto_de_postulacion,
-- escribir_mensaje_del_negocio y mensajes_del_negocio.
create or replace function empleo.trabar_postulacion_del_negocio(p_tenant uuid, p_postulacion uuid) returns empleo.postulacion
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_postulacion empleo.postulacion;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  return v_postulacion;
end
$$;
comment on function empleo.trabar_postulacion_del_negocio(uuid, uuid) is 'Traba con «for update» una postulación a un aviso del negocio que sigue a la vista (ni retirada ni olvidada), o CV064; si es de quien actúa (postuló y después se sumó al negocio), CV093. Se llama con la puerta firmada abierta; la usan solo las puertas del negocio.';

-- reemplaza: empleo.responder (20261209100000_empleo_postulaciones.sql). Misma
-- firma. Antes respondía también la postulación de quien actúa; ahora, CV093.
create or replace function empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_huella text;
  v_hecha jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida, responde el toque que dio la primera vez: nunca la situación de
  -- hoy, que diría si la persona se retiró o pidió que la olviden. La versión
  -- no entra en la huella: un reenvío manda la misma.
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('id', p_id, 'toque', p_toque, 'motivo', p_motivo));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'responder', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_id);
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Se responde sobre lo que se leyó: si otra persona del equipo respondió antes, no lo pisa.
  if p_version is distinct from v_postulacion.version then
    raise exception 'Otra persona de su equipo ya respondió' using errcode = 'CV067';
  end if;
  select * into v_transicion from empleo.transicion t
    where t.desde = v_postulacion.situacion and t.hacia = p_toque and t.quien = 'negocio' and t.estado = 'activo';
  if not found then
    raise exception 'Ese paso no está en el catálogo' using errcode = 'CV065';
  end if;
  if v_transicion.requiere_motivo then
    -- El motivo vale si está en la lista y lo respalda la versión del aviso que
    -- aceptó la persona: la misma lista que entrega leer_postulaciones.
    if p_motivo is null or not empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                 v_postulacion.numero_de_version_del_aviso)
                             @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('codigo', p_motivo)) then
      raise exception 'Ese paso pide un motivo de la lista que el aviso respalde' using errcode = 'CV066';
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'responder', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', p_toque));
  return p_toque;
end
$$;
comment on function empleo.responder(uuid, uuid, text, text, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064) con un toque: me_interesa, para_la_proxima o esta_vez_no. Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.';

-- reemplaza: empleo.seguimiento_de_postulacion (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma. Antes lo entregaba también a quien postuló y después se sumó
-- al negocio; ahora, CV093.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'version', v_postulacion.version,
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', v_local.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en)
                     from empleo.entrevista e
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (CV064) que no es de quien mira (CV093), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona) y sin gastar lecturas.';

-- reemplaza: empleo.postulaciones_del_aviso (20261210120000_correcciones_de_la_revision_r4.sql).
-- Suma la columna es_suya: la postulación de quien mira, que no puede tocar
-- (CV093). Antes no la marcaba.
-- contraer: empleo.postulaciones_del_aviso se elimina y se crea en la misma
-- transacción porque cambia lo que devuelve (suma es_suya); la aplicación
-- nunca la ve faltar.
drop function empleo.postulaciones_del_aviso(uuid, uuid, integer);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz, es_suya boolean)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
  end if;
  -- Sin datos personales: sin la copia, sin el celular y sin la cuenta. No gasta
  -- lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           coalesce(p.cuenta_id = v_cuenta, false)
    from empleo.postulacion p
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where p.aviso_publicado_id = p_aviso and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, con la situación (realizada si era aceptada y su hora ya pasó), el momento de su última entrevista y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093), sin datos personales (ni el celular ni la dirección) y sin gastar lecturas. No muestra las retiradas ni las olvidadas.';
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- La invitación vencida no guarda el correo (RF-TAL-20): la vacía el trabajo
-- anonimizar_vencidos, por la puerta de identidad.
-- ---------------------------------------------------------------------------
create function identidad.vaciar_invitaciones_vencidas(p_lote integer) returns integer
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_alta record;
  v_hechas integer := 0;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  -- Las altas de invitación que ya vencieron y todavía guardan un correo, las
  -- más viejas primero, activas o no: la de una invitación pendiente que nadie
  -- aceptó, la de una que vencer_invitaciones dio por vencida, o una que quedó
  -- inactiva con su invitación todavía pendiente.
  for v_alta in
    select a.id, a.invitacion_id, a.negocio_id from control.alta_permitida a
      where a.invitacion_id is not null and a.correo !~ '^(aceptada|cancelada|vencida):'
        and a.vigente_hasta <= pg_catalog.now()
      order by a.vigente_hasta, a.id
      limit p_lote
  loop
    -- Primero el candado de los integrantes del negocio, sin esperar (el de
    -- invitar, aceptar y cancelar); después la fila de la invitación y al
    -- final la del alta, las dos sin esperar: el mismo orden que olvidar_cuenta
    -- y las puertas, que toman la invitación y después el alta. Lo ocupado
    -- queda para la próxima vuelta; el trabajo nunca espera.
    continue when not pg_catalog.pg_try_advisory_xact_lock(
      pg_catalog.hashtextextended('identidad.integrantes|' || v_alta.negocio_id::text, 0));
    -- La invitación es del negocio: se abre solo ese, sin cuenta (sella el sistema).
    perform nucleo.firmar_contexto(v_alta.negocio_id, null);
    perform 1 from identidad.invitacion i
      where i.tenant_id = v_alta.negocio_id and i.id = v_alta.invitacion_id for update skip locked;
    if not found then
      -- Ocupada ahora; si la fila no existe, no hay nada que esperar.
      if exists (select 1 from identidad.invitacion i
                 where i.tenant_id = v_alta.negocio_id and i.id = v_alta.invitacion_id) then
        perform nucleo.firmar_contexto(null, null);
        continue;
      end if;
    end if;
    perform 1 from control.alta_permitida a where a.id = v_alta.id for update skip locked;
    if not found then
      perform nucleo.firmar_contexto(null, null);
      continue;
    end if;
    update identidad.invitacion set situacion = 'vencida', correo = null
      where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
        and situacion = 'pendiente' and estado = 'activo' and vence_en <= pg_catalog.now();
    -- El alta no vale desde que venció: pierde el correo y queda inactiva, y la
    -- huella de invitar deja de llevarlo.
    perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    perform nucleo.firmar_contexto(null, null);
    v_hechas := v_hechas + 1;
  end loop;
  return v_hechas;
end
$$;
comment on function identidad.vaciar_invitaciones_vencidas(integer) is 'Hasta p_lote altas permitidas de invitaciones que vencieron y todavía guardan un correo, activas o no, las más viejas primero: pasa su invitación a vencida y le vacía el correo si seguía pendiente, cambia el correo del alta por vencida:<id> y la deja inactiva, y quita el correo de la huella de invitar (RF-TAL-20). Prueba el candado de los integrantes del negocio, la fila de la invitación y la del alta, en ese orden y sin esperar (el de olvidar_cuenta y las puertas: la invitación antes que el alta): lo que está ocupado queda para la próxima vuelta. Abre cada negocio sin cuenta y lo cierra. Devuelve cuántas vació. La llama solo empleo.trabajo_anonimizar_vencidos, sin contexto abierto; la aplicación no la ejecuta.';

-- reemplaza: identidad.olvidar_cuenta (20261209100000_empleo_postulaciones.sql,
-- su comentario en 20261211110000_empleo_trabajos.sql). Misma firma. Antes, el
-- correo de una invitación pendiente a la persona quedaba en la invitación, y
-- su alta pasaba a eliminada, donde el trabajo ya no la encontraba; ahora sus
-- invitaciones pendientes, en cualquier negocio, pasan a vencidas sin correo,
-- sea o no integrante de algún negocio.
create or replace function identidad.olvidar_cuenta(p_cuenta uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_correo text;
  v_contexto record;
  v_alta record;
begin
  if p_cuenta is null then
    raise exception 'Olvidar pide la cuenta' using errcode = '22004';
  end if;
  -- Sus sesiones no guardan el navegador ni el aparato, sea o no integrante.
  -- La IP ya nunca se guarda en la sesión (sesion_sin_ip).
  update control.sesion set agente = null where cuenta_id = p_cuenta and agente is not null;
  select c.correo into v_correo from control.cuenta c where c.id = p_cuenta and c.estado <> 'eliminado';
  -- Sus invitaciones pendientes no la nombran en ningún libro: se vencen y se
  -- vacían, en cada negocio (abierto solo para eso, sin cuenta). Se encuentran
  -- por sus altas, que son del plano de control. Con el candado de la persona
  -- tomado: aceptar lo prueba antes de trabar la invitación.
  if v_correo is not null then
    select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
    for v_alta in
      select a.invitacion_id, a.negocio_id from control.alta_permitida a
        where a.correo = pg_catalog.lower(v_correo) and a.invitacion_id is not null
        order by a.negocio_id, a.invitacion_id
    loop
      perform nucleo.firmar_contexto(v_alta.negocio_id, null);
      update identidad.invitacion set situacion = 'vencida', correo = null
        where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
          and situacion = 'pendiente' and estado = 'activo';
      perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    end loop;
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- Quien es o fue integrante de un negocio (activa, suspendida o de baja)
  -- sigue con su nombre y su correo: los libros del negocio lo nombran. Una
  -- invitación que no aceptó no la nombra en ningún libro. Se lee con el
  -- candado de la persona tomado: una membresía que nace a la vez espera, y al
  -- seguir ve la cuenta olvidada (CV073).
  if exists (select 1 from control.membresia_de_cuenta m
             where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then
    return false;
  end if;
  if v_correo is null then
    return true;
  end if;
  -- El alta permitida de su correo tampoco lo guarda: su correo no admite
  -- vacío, así que se cambia por un marcador que no es el correo, y el alta
  -- queda eliminada (volver a entrar pide un alta nueva).
  update control.alta_permitida set correo = 'olvidado:' || id::text, estado = 'eliminado' where correo = v_correo;
  update control.cuenta set nombre = '', correo = 'olvidado:' || id::text, imagen = null, estado = 'eliminado'
    where id = p_cuenta;
  update control.proveedor_cuenta set id_en_proveedor = 'olvidado:' || id::text, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update control.sesion set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  return true;
end
$$;
comment on function identidad.olvidar_cuenta(uuid) is 'Vacía el navegador de las sesiones de la cuenta, vence y vacía sus invitaciones pendientes en todo negocio (con su alta y la huella de invitar, identidad.olvidar_correo_de_invitacion) y, si nunca fue integrante de un negocio (activa, suspendida o de baja; una invitación sin aceptar no cuenta), olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor y el correo de su alta permitida por olvidado:<id>, y cierra sus sesiones. Con una membresía, conserva su nombre y su correo, que los libros del negocio nombran. Devuelve si la cuenta quedó olvidada. La llama solo empleo.olvidar_persona_de (olvidarme y el trabajo anonimizar_vencidos), con el candado de la persona; la aplicación no la ejecuta.';

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20261211110000_empleo_trabajos.sql).
-- Misma firma. Suma la quinta fase: las invitaciones que vencieron sin
-- aceptarse pierden su correo y el de su alta permitida
-- (identidad.vaciar_invitaciones_vencidas), y lo devuelve en «invitaciones».
-- Antes el correo de una invitación vencida quedaba en su alta para siempre.
create or replace function empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean default true)
  returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_invitaciones integer := 0;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
  v_sin_uso_desde timestamptz;
  v_leidas_reportes integer;
  v_cuentas uuid[];
  v_espera text;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_vence y aviso_publicado_cerrado); después rige el de cada país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
        and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      order by p.id
      limit p_lote
  loop
    -- Primero el candado de la persona, sin esperar; después la fila, sin
    -- esperar. Si la persona hace algo ahora (postular, retirar, olvidarse),
    -- queda para la próxima vuelta y su fila no queda trabada por esta.
    if v_fila.cuenta_id is not null and not pg_catalog.pg_try_advisory_xact_lock(
         pg_catalog.hashtextextended('empleo.persona|' || v_fila.cuenta_id::text, 0)) then
      continue;
    end if;
    perform 1 from empleo.postulacion p where p.id = v_fila.id and p.situacion <> 'olvidada'
      for update skip locked;
    continue when not found;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 2. Las vistas más viejas que el plazo pierden su postulación: la lectura sigue contada.
  update control.postulacion_vista v set postulacion_id = null
    where v.id in (
      select x.id from control.postulacion_vista x
        join empleo.postulacion p on p.id = x.postulacion_id
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where x.postulacion_id is not null
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_vistas'))
        order by x.leido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_vistas = row_count;

  -- 3. El perfil sin uso: olvido completo, por el camino de olvidar_persona
  -- (D8), salvo si es integrante activo de un negocio o del equipo de
  -- Coddvisor (RF-TAL-20). Una persona no es de un país: rige el plazo de
  -- todo país. Recorre los perfiles (no todas las cuentas) en orden de
  -- cuenta, desde el cursor. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez. Con p_perfiles en falso
  -- (la corrida ya recorrió todos), no la hace.
  if p_perfiles then
    v_sin_uso_desde := v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso'));
    v_cuentas := array(select f.cuenta_id from empleo.perfil_postulante f
                         where f.cuenta_id is not null and (p_cursor is null or f.cuenta_id > p_cursor)
                         order by f.cuenta_id
                         limit p_lote);
    v_leidas := coalesce(pg_catalog.cardinality(v_cuentas), 0);
    v_cursor := v_cuentas[v_leidas];
    -- Olvidar a una persona no espera a nadie: si otra operación tiene una
    -- fila suya (una lectura, una sesión, un reporte en revisión), la espera
    -- se corta enseguida y la persona queda para la próxima vuelta. Sin esto,
    -- cada persona así esperaba el lock_timeout del proceso (5 s). Solo en
    -- esta fase; al terminarla vuelve el de antes.
    v_espera := pg_catalog.current_setting('lock_timeout');
    perform pg_catalog.set_config('lock_timeout', '50ms', true);
    for v_cuenta in select u from identidad.ultima_entrada_antes_de(v_sin_uso_desde, v_cuentas) u loop
      continue when not pg_catalog.pg_try_advisory_xact_lock(
        pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
      -- Con su candado (el que toma también la membresía que nace): si se
      -- volvió integrante de un negocio o entró mientras corría la vuelta, ya
      -- no se olvida.
      continue when identidad.es_integrante(v_cuenta);
      continue when not exists (select 1 from identidad.ultima_entrada_antes_de(v_sin_uso_desde, array[v_cuenta]));
      -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
      continue when exists (select 1 from control.equipo_coddvisor e
                            where e.cuenta_id = v_cuenta and e.estado = 'activo'
                              and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
      begin
        -- Sus postulaciones, sin esperar a nadie: si otra operación tiene una
        -- (retirar un aviso, una lectura), la persona queda para la próxima vuelta.
        perform 1 from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update nowait;
        perform empleo.olvidar_persona_de(v_cuenta, false);
        v_perfiles := v_perfiles + 1;
      exception when lock_not_available or deadlock_detected then
        -- El punto de guardado se deshizo: nada de esta persona cambió.
        null;
      end;
      -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
      perform nucleo.abrir_puerta('empleo.anonimizar_vencidos');
    end loop;
    perform pg_catalog.set_config('lock_timeout', v_espera, true);
  end if;

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and c.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
        order by x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_reportes = row_count;
  -- Lo que solo se contó con una cuenta: pasado el día, ya no cuenta para su tope.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '1 day'
        order by x.reportado_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_leidas_reportes = row_count;
  v_reportes := v_reportes + v_leidas_reportes;

  -- 5. Las invitaciones que vencieron sin aceptarse: identidad vacía su correo
  -- y el de su alta permitida, sin esperar a nadie (RF-TAL-20). Empleo no
  -- escribe las tablas de identidad: llama su puerta.
  v_invitaciones := identidad.vaciar_invitaciones_vencidas(p_lote);

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$$;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes y la de lo que solo se contó hace más de un día; y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. Nunca toca los libros. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
