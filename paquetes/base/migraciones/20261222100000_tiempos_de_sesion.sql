-- Cuánto dura la sesión del sistema, como datos (RF-NEG-13). Plan:
-- arquitectura/funciones/2026-12-12-entrar-con-google, decisiones 2 y 3; T5 de
-- sus tareas. Solo agrega.
--
--   * identidad.sesion_de_rol (catálogo): por rol, el tiempo sin uso de
--     fábrica, que es también el máximo, y el tope total. Dueño, encargado y
--     contador: 12 horas sin uso y 24 en total. Vendedor: 7 días y 30.
--   * identidad.sin_uso_permitido (catálogo): la lista corta de tiempos sin uso
--     que la dueña puede elegir para cada rol.
--   * identidad.sesion_del_negocio (custodia): lo que eligió cada negocio, por
--     tramos con fecha y con clave foránea a la lista. Un tiempo fuera de la
--     lista lo rechaza la clave; uno mayor que el máximo, un disparador
--     (CV144). La escriben solo las puertas de identidad.
--   * La pausa de 15 minutos después del tope y el día de más, en
--     identidad.regla.
--   * identidad.sembrar_tiempos_de_sesion(): le da al negocio abierto lo de
--     fábrica de cada rol; repetirla no cambia nada.
--
-- Ningún rol se nombra fuera de las filas que se siembran: lo que vale para el
-- dueño vale para cualquier rol del catálogo.
--
-- Errores propios nuevos:
--   CV144  un tiempo sin uso mayor que el máximo de su rol
-- Usa además CV090 como identidad. Orden de los candados:
-- identidad.tiempos|negocio y después la operación (op_id).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Los catálogos.
-- ---------------------------------------------------------------------------
create table identidad.sin_uso_permitido (
  rol_codigo text not null,
  minutos integer not null constraint sin_uso_permitido_minutos_positivos check (minutos > 0),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint sin_uso_permitido_pkey primary key (rol_codigo, minutos),
  constraint sin_uso_permitido_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict
);
comment on table identidad.sin_uso_permitido is 'Los tiempos sin uso que la dueña puede elegir para cada rol de su negocio: una lista corta (RF-NEG-13). Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.';
comment on column identidad.sin_uso_permitido.rol_codigo is 'El rol.';
comment on column identidad.sin_uso_permitido.minutos is 'Un tiempo sin uso que se puede elegir, en minutos. Nunca mayor que el de fábrica del rol (identidad.sesion_de_rol), que es el máximo.';
comment on column identidad.sin_uso_permitido.creado_en is 'Cuándo entró al catálogo.';

create table identidad.sesion_de_rol (
  rol_codigo text not null,
  minutos_sin_uso integer not null,
  minutos_de_tope integer not null constraint sesion_de_rol_tope_positivo check (minutos_de_tope > 0),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint sesion_de_rol_pkey primary key (rol_codigo),
  constraint sesion_de_rol_sin_uso_dentro_del_tope check (minutos_sin_uso <= minutos_de_tope),
  constraint sesion_de_rol_rol_fkey foreign key (rol_codigo) references identidad.rol (codigo) on delete restrict,
  constraint sesion_de_rol_sin_uso_fkey foreign key (rol_codigo, minutos_sin_uso)
    references identidad.sin_uso_permitido (rol_codigo, minutos) on delete restrict
);
comment on table identidad.sesion_de_rol is 'Cuánto dura la sesión del sistema de cada rol (RF-NEG-13): el tiempo sin uso de fábrica, que es también el máximo, y el tope total, que no se configura. Un rol sin fila usa los más cortos del catálogo. Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.';
comment on column identidad.sesion_de_rol.rol_codigo is 'El rol.';
comment on column identidad.sesion_de_rol.minutos_sin_uso is 'Cuántos minutos sin uso aguanta la sesión, de fábrica. Es también el máximo: la dueña solo lo acorta, con uno de identidad.sin_uso_permitido.';
comment on column identidad.sesion_de_rol.minutos_de_tope is 'Cuántos minutos puede vivir la sesión en total, aunque se use, para que una robada no viva para siempre. Al llegar espera una pausa (identidad.minutos_de_pausa_al_tope) y nunca pasa de identidad.minutos_de_mas_al_tope más. No lo configura el negocio.';
comment on column identidad.sesion_de_rol.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('identidad.sin_uso_permitido', 'catalogo');
select nucleo.preparar_tabla('identidad.sesion_de_rol', 'catalogo');
select nucleo.prohibir_borrado('identidad.sin_uso_permitido');
select nucleo.prohibir_borrado('identidad.sesion_de_rol');

-- ---------------------------------------------------------------------------
-- Lo que eligió cada negocio.
-- ---------------------------------------------------------------------------
create table identidad.sesion_del_negocio (
  tenant_id uuid not null,
  id uuid not null,
  rol_codigo text not null,
  minutos_sin_uso integer not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint sesion_del_negocio_pkey primary key (tenant_id, id),
  constraint sesion_del_negocio_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde),
  constraint sesion_del_negocio_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint sesion_del_negocio_permitido_fkey foreign key (rol_codigo, minutos_sin_uso)
    references identidad.sin_uso_permitido (rol_codigo, minutos) on delete restrict,
  constraint sesion_del_negocio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint sesion_del_negocio_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table identidad.sesion_del_negocio is 'Cuántos minutos sin uso aguanta la sesión del sistema de cada rol en el negocio, por tramos con fecha (RF-NEG-13, RNF-CFG-02). Cada cambio cierra el tramo abierto y abre otro: lo de antes no se pisa. Es custodia: la escriben solo las puertas de identidad, nunca la aplicación. Solo acepta un tiempo de la lista corta (identidad.sin_uso_permitido) y nunca mayor que el máximo del rol (CV144).';
comment on column identidad.sesion_del_negocio.tenant_id is 'El negocio.';
comment on column identidad.sesion_del_negocio.id is 'UUIDv7.';
comment on column identidad.sesion_del_negocio.rol_codigo is 'El rol.';
comment on column identidad.sesion_del_negocio.minutos_sin_uso is 'Cuántos minutos sin uso aguanta la sesión de ese rol en este negocio, de la lista corta.';
comment on column identidad.sesion_del_negocio.vigente_desde is 'Desde cuándo vale.';
comment on column identidad.sesion_del_negocio.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: es como está hoy.';
comment on column identidad.sesion_del_negocio.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column identidad.sesion_del_negocio.creado_por is 'Quién hizo el cambio. Lo pone la base.';
comment on column identidad.sesion_del_negocio.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column identidad.sesion_del_negocio.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column identidad.sesion_del_negocio.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('identidad.sesion_del_negocio', 'custodia');
select nucleo.prohibir_borrado('identidad.sesion_del_negocio');

-- Dos tramos del mismo rol no se cruzan, y por eso hay uno solo abierto.
alter table identidad.sesion_del_negocio
  add constraint sesion_del_negocio_sin_cruces
  exclude using gist (tenant_id with =, rol_codigo with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&)
  where (estado = 'activo');

-- Nunca mayor que el máximo del rol, aunque alguien lo sume a la lista.
create function identidad.revisar_sin_uso_del_negocio() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if not exists (select 1 from identidad.sesion_de_rol r
                  where r.rol_codigo = new.rol_codigo and r.estado = 'activo'
                    and new.minutos_sin_uso <= r.minutos_sin_uso) then
    raise exception 'El tiempo sin uso del rol % es mayor que su máximo', new.rol_codigo using errcode = 'CV144';
  end if;
  return new;
end
$$;
comment on function identidad.revisar_sin_uso_del_negocio() is 'Frena (CV144) un tiempo sin uso mayor que el de fábrica de su rol, que es el máximo, o de un rol sin tiempos en el catálogo.';
create trigger sin_uso_dentro_del_maximo before insert or update of rol_codigo, minutos_sin_uso on identidad.sesion_del_negocio
  for each row execute function identidad.revisar_sin_uso_del_negocio();
alter table identidad.sesion_del_negocio enable always trigger sin_uso_dentro_del_maximo;

-- ---------------------------------------------------------------------------
-- Los datos de fábrica. Los roles son los de identidad.rol.
-- ---------------------------------------------------------------------------
insert into identidad.sin_uso_permitido (rol_codigo, minutos)
  select r.rol, m.minutos
    from (values ('dueno'), ('encargado'), ('contador')) as r(rol),
         (values (15), (30), (60), (240), (720)) as m(minutos)
  union all
  select 'vendedor', m.minutos from (values (60), (1440), (10080)) as m(minutos);
insert into identidad.sesion_de_rol (rol_codigo, minutos_sin_uso, minutos_de_tope) values
  ('dueno', 720, 1440),
  ('encargado', 720, 1440),
  ('contador', 720, 1440),
  ('vendedor', 10080, 43200);
insert into identidad.regla (clave, valor) values
  ('identidad.minutos_de_pausa_al_tope', 15),
  ('identidad.minutos_de_mas_al_tope', 1440);

-- ---------------------------------------------------------------------------
-- Lo que se escribe.
-- ---------------------------------------------------------------------------
create function identidad.trabar_tiempos_de_sesion() returns uuid
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los tiempos de la sesión se cambian con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Los tiempos de la sesión se cambian en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.tiempos|' || v_tenant::text, 0));
  return v_tenant;
end
$$;
comment on function identidad.trabar_tiempos_de_sesion() is 'El primer candado de toda puerta que cambia los tiempos de la sesión de un negocio: van en fila. Devuelve el negocio abierto. Sin él, CV090; fuera de read committed, donde el candado no protege, CV055.';

create function identidad.sembrar_tiempos_de_sesion() returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los tiempos de la sesión se siembran con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  -- Se llama cada vez que alguien entra al negocio: si ya los tiene, no espera
  -- a quien los esté cambiando ni lo hace esperar.
  if exists (select 1 from identidad.sesion_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  v_tenant := identidad.trabar_tiempos_de_sesion();
  if exists (select 1 from identidad.sesion_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde)
    select v_tenant, nucleo.uuid_nuevo(), r.rol_codigo, r.minutos_sin_uso, pg_catalog.now()
      from identidad.sesion_de_rol r where r.estado = 'activo';
  return found;
end
$$;
comment on function identidad.sembrar_tiempos_de_sesion() is 'Le da al negocio abierto el tiempo sin uso de fábrica de cada rol del catálogo, y dice si se lo dio. La llama el servidor del sistema al entrar a un negocio, en la misma transacción. Se puede repetir: si el negocio ya tiene algún tiempo anotado, no hace nada. No pide permiso: solo escribe lo de fábrica. Sin un negocio abierto, CV090.';
grant execute on function identidad.sembrar_tiempos_de_sesion() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo que puede el rol de puertas de identidad (BD-14).
-- ---------------------------------------------------------------------------
grant select on identidad.sin_uso_permitido, identidad.sesion_de_rol to coddvisor_puertas_identidad;
grant select, insert, update on identidad.sesion_del_negocio to coddvisor_puertas_identidad;
grant execute on function identidad.trabar_tiempos_de_sesion() to coddvisor_puertas_identidad;
select nucleo.preparar_puerta('identidad.sembrar_tiempos_de_sesion()');

-- ---------------------------------------------------------------------------
-- Cuándo vence (T6, decisión 2). Es lo más temprano de tres momentos: el
-- último uso más el tiempo sin uso; el tope, o el último uso más la pausa, lo
-- que llegue después; y el tope más el día de más. Los tiempos son los más
-- cortos entre los de sus roles, en todos sus negocios con el sistema.
-- ---------------------------------------------------------------------------
create function identidad.trabar_sesiones_de(p_cuenta uuid) returns void
  language sql volatile
  set search_path = ''
  as $$
    select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.sesion|' || p_cuenta::text, 0))
  $$;
comment on function identidad.trabar_sesiones_de(uuid) is 'El candado de las sesiones de una cuenta: entrar, anotar un uso y acortar sus tiempos van en fila (plan de «Entrar con Google», «Riesgos»). Varias cuentas se traban en orden.';

create function identidad.trabar_gente_del_negocio(p_negocio uuid, p_compartido boolean) returns void
  language sql volatile
  set search_path = ''
  as $$
    select case when p_compartido
      then pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.tiempos|' || p_negocio::text, 0))
      else pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.tiempos|' || p_negocio::text, 0))
    end
  $$;
comment on function identidad.trabar_gente_del_negocio(uuid, boolean) is 'El candado de la gente de un negocio, que se toma antes que el de cada cuenta. Lo que acorta a todo el negocio lo toma sin compartir antes de leer su gente; quien se suma o cambia de rol lo toma compartido. Así ninguno de los dos calcula sin ver el cambio del otro (revisión de base de «Entrar con Google», hallazgo 5).';
grant execute on function identidad.trabar_gente_del_negocio(uuid, boolean) to coddvisor_puertas_identidad;

create function identidad.trabar_negocios_de(p_cuenta uuid) returns void
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_negocio uuid;
begin
  for v_negocio in
    select distinct m.negocio_id from control.membresia_de_cuenta m where m.cuenta_id = p_cuenta order by m.negocio_id
  loop
    perform identidad.trabar_gente_del_negocio(v_negocio, true);
  end loop;
end
$$;
comment on function identidad.trabar_negocios_de(uuid) is 'Toma, compartido y en orden, el candado de la gente de cada negocio de la cuenta. Lo toma quien abre una sesión, antes que el candado de su cuenta: lo que acorta a todo un negocio a la vez la espera, y después ve la sesión nueva.';
grant execute on function identidad.trabar_negocios_de(uuid) to coddvisor_puertas_identidad;

create function identidad.tiempos_de_sesion(p_cuenta uuid, p_sistema text,
    out minutos_sin_uso integer, out minutos_de_tope integer)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_corto_sin_uso integer;
  v_corto_tope integer;
  v_contexto record;
  v_negocio uuid;
  v_ahora timestamptz := pg_catalog.clock_timestamp();
  v_sin_uso integer;
  v_tope integer;
begin
  -- Los más cortos del catálogo: los de un rol sin tiempos, y los de quien no
  -- trabaja en ningún negocio con el sistema.
  select pg_catalog.min(r.minutos_sin_uso), pg_catalog.min(r.minutos_de_tope)
    into v_corto_sin_uso, v_corto_tope
    from identidad.sesion_de_rol r where r.estado = 'activo';
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.estado = 'activo'
       and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and nucleo.negocio_con_el_sistema(m.negocio_id, p_sistema)
     order by m.negocio_id
  loop
    -- Se firma ese negocio solo para leer sus roles y sus tiempos, con su
    -- seguridad por fila; al terminar vuelve el contexto de antes.
    perform nucleo.firmar_contexto(v_negocio, null);
    -- Lo que eligió el negocio nunca pasa el máximo de hoy del rol: si una
    -- migración lo baja, rige también para lo que se eligió o se sembró antes.
    select pg_catalog.min(least(coalesce(n.minutos_sin_uso, r.minutos_sin_uso, v_corto_sin_uso),
                                coalesce(r.minutos_sin_uso, v_corto_sin_uso))),
           pg_catalog.min(coalesce(r.minutos_de_tope, v_corto_tope))
      into v_sin_uso, v_tope
      from identidad.membresia mb
      join nucleo.tenant t on t.id = mb.tenant_id and t.estado = 'activo'
      left join identidad.asignacion a
        on a.tenant_id = mb.tenant_id and a.membresia_id = mb.id and a.estado = 'activo'
      left join identidad.sesion_de_rol r on r.rol_codigo = a.rol_codigo and r.estado = 'activo'
      left join identidad.sesion_del_negocio n
        on n.tenant_id = mb.tenant_id and n.rol_codigo = a.rol_codigo and n.estado = 'activo'
       and n.vigente_desde <= v_ahora and (n.vigente_hasta is null or v_ahora < n.vigente_hasta)
     where mb.tenant_id = v_negocio and mb.cuenta_id = p_cuenta
       and mb.situacion = 'activa' and mb.estado = 'activo';
    minutos_sin_uso := least(minutos_sin_uso, v_sin_uso);
    minutos_de_tope := least(minutos_de_tope, v_tope);
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  minutos_sin_uso := coalesce(minutos_sin_uso, v_corto_sin_uso);
  minutos_de_tope := coalesce(minutos_de_tope, v_corto_tope);
end
$$;
comment on function identidad.tiempos_de_sesion(uuid, text) is 'Cuántos minutos sin uso y cuántos en total aguanta hoy la sesión de la cuenta en ese sistema: los más cortos entre los de sus roles en todos sus negocios con el sistema, con lo que eligió cada negocio o, si no eligió, lo de fábrica. Un rol sin tiempos, o quien no trabaja en ninguno, usa los más cortos del catálogo. Recorre cada negocio con su seguridad por fila y deja el contexto como estaba.';

create function identidad.calcular_vencimiento(p_creada timestamptz, p_ultimo_uso timestamptz,
    p_minutos_sin_uso integer, p_minutos_de_tope integer) returns timestamptz
  language sql stable
  set search_path = ''
  as $$
    select least(
      p_ultimo_uso + pg_catalog.make_interval(mins => p_minutos_sin_uso),
      greatest(p_creada + pg_catalog.make_interval(mins => p_minutos_de_tope),
               p_ultimo_uso + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_pausa_al_tope'))),
      p_creada + pg_catalog.make_interval(mins => p_minutos_de_tope)
        + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_mas_al_tope')))
  $$;
comment on function identidad.calcular_vencimiento(timestamptz, timestamptz, integer, integer) is 'Cuándo vence una sesión que nació y se usó por última vez en esos momentos, con esos tiempos: lo más temprano entre el último uso más el tiempo sin uso; el tope, o el último uso más la pausa, lo que llegue después; y el tope más el día de más (decisión 2).';

create function identidad.vencimiento_de_sesion(p_cuenta uuid, p_sistema text, p_creada timestamptz, p_ultimo_uso timestamptz)
  returns timestamptz
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_t record;
begin
  select t.minutos_sin_uso, t.minutos_de_tope into v_t from identidad.tiempos_de_sesion(p_cuenta, p_sistema) t;
  return identidad.calcular_vencimiento(p_creada, p_ultimo_uso, v_t.minutos_sin_uso, v_t.minutos_de_tope);
end
$$;
comment on function identidad.vencimiento_de_sesion(uuid, text, timestamptz, timestamptz) is 'Cuándo vence la sesión de la cuenta en ese sistema, si nació y se usó por última vez en esos momentos, con sus tiempos de hoy (decisión 2). La llaman las puertas de identidad; la aplicación no la ejecuta.';

-- reemplaza: identidad.revisar_sesion_del_sistema() (20261222090000_acceso_al_sistema.sql). Misma firma; además, la sesión del sistema nace con su vencimiento, con el candado de las sesiones de la cuenta.
create or replace function identidad.revisar_sesion_del_sistema() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
declare
  -- Un sistema que no pide acceso (Talento) abre sesión a toda cuenta, también
  -- a quien no trabaja en ningún negocio, como siempre. Uno que no está en el
  -- catálogo o está inactivo lo pide: falla cerrado.
  v_pide boolean := coalesce((select s.requiere_acceso from control.sistema_del_equipo s
                               where s.codigo = new.sistema_codigo and s.estado = 'activo'), true);
begin
  if tg_op = 'UPDATE' then
    if new.sistema_codigo is distinct from old.sistema_codigo or new.cuenta_id is distinct from old.cuenta_id then
      raise exception 'Una sesión no cambia de sistema ni de cuenta' using errcode = 'CV143';
    end if;
    if v_pide then
      -- Cerrada, no vuelve a abrirse; y no se alarga sin un uso nuevo, que solo
      -- anotan las puertas de identidad.
      if old.estado <> 'activo' and new.estado = 'activo' then
        raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
      end if;
      if new.vence_en > old.vence_en and new.ultimo_uso_en is not distinct from old.ultimo_uso_en then
        raise exception 'Una sesión del sistema no se alarga sin un uso nuevo' using errcode = 'CV143';
      end if;
    end if;
    return new;
  end if;
  if not v_pide then
    new.ultimo_uso_en := null;
    return new;
  end if;
  -- Entrar va en fila con acortar los tiempos y con anotar un uso. Primero
  -- los negocios de la cuenta, después la cuenta: el mismo orden de lo que
  -- acorta a todo un negocio.
  perform identidad.trabar_negocios_de(new.cuenta_id);
  perform identidad.trabar_sesiones_de(new.cuenta_id);
  if not identidad.trabaja_con_el_sistema(new.cuenta_id, new.sistema_codigo) then
    raise exception 'Esa cuenta no trabaja en ningún negocio con el sistema %', new.sistema_codigo using errcode = 'CV142';
  end if;
  new.ultimo_uso_en := pg_catalog.now();
  new.vence_en := least(new.vence_en,
    identidad.vencimiento_de_sesion(new.cuenta_id, new.sistema_codigo, pg_catalog.now(), pg_catalog.now()));
  return new;
end
$$;
comment on function identidad.revisar_sesion_del_sistema() is 'Frena (CV142) una sesión de un sistema que pide acceso, para quien no trabaja en un negocio que lo tiene; y (CV143) una que cambia de sistema o de cuenta, y una del sistema que vuelve a abrirse o se alarga sin un uso nuevo. La del sistema nace con su primer uso y su vencimiento (decisión 2), con el candado de las sesiones de la cuenta; la de Talento nace sin último uso, como siempre y también para quien no tiene negocio.';

grant select (sistema_codigo, ultimo_uso_en) on control.sesion to coddvisor_puertas_identidad;
grant execute on function
  identidad.trabar_sesiones_de(uuid),
  identidad.calcular_vencimiento(timestamptz, timestamptz, integer, integer)
  to coddvisor_puertas_identidad;
select nucleo.preparar_puerta('identidad.tiempos_de_sesion(uuid, text)');
select nucleo.preparar_puerta('identidad.vencimiento_de_sesion(uuid, text, timestamptz, timestamptz)');

-- ---------------------------------------------------------------------------
-- Anotar un uso (T7, decisión 3). Lo llama el servidor con lo que hizo la
-- persona, no con cada pedido.
-- ---------------------------------------------------------------------------
create function identidad.anotar_uso_de_sesion(p_sesion uuid, p_hace_segundos integer,
    out vence_en timestamptz, out minutos_sin_uso integer)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sesion record;
  v_tiempos record;
  v_ahora timestamptz;
  v_uso timestamptz;
  v_vence timestamptz;
begin
  if v_cuenta is null then
    raise exception 'Un uso se anota con la persona abierta por el portero' using errcode = 'CV090';
  end if;
  -- En fila con entrar y con acortar los tiempos de esta cuenta.
  perform identidad.trabar_sesiones_de(v_cuenta);
  select s.cuenta_id, s.sistema_codigo, s.creado_en, s.ultimo_uso_en, s.vence_en, s.estado into v_sesion
    from control.sesion s where s.id = p_sesion
    for update;
  if not found or v_sesion.cuenta_id <> v_cuenta then
    raise exception 'Esa no es una sesión de la persona abierta' using errcode = 'CV090';
  end if;
  vence_en := v_sesion.vence_en;
  -- Una sesión de un sistema sin tiempos (Talento) no cambia; tampoco la de un
  -- sistema que no es el de la llave con que abrió el portero.
  if not exists (select 1 from control.sistema_del_equipo q
                  where q.codigo = v_sesion.sistema_codigo and q.requiere_acceso and q.estado = 'activo')
     or v_sesion.sistema_codigo is distinct from nucleo.sistema_firmado() then
    return;
  end if;
  select t.minutos_sin_uso, t.minutos_de_tope into v_tiempos
    from identidad.tiempos_de_sesion(v_cuenta, v_sesion.sistema_codigo) t;
  minutos_sin_uso := v_tiempos.minutos_sin_uso;
  -- La hora de ahora, no la de now(): pudo esperar el candado.
  v_ahora := pg_catalog.clock_timestamp();
  -- Un uso que llega tarde no revive una sesión vencida o cerrada.
  if v_sesion.estado <> 'activo' or v_sesion.vence_en <= v_ahora then
    return;
  end if;
  -- Quien ya no trabaja en ningún negocio con el sistema no la alarga.
  if not identidad.trabaja_con_el_sistema(v_cuenta, v_sesion.sistema_codigo) then
    return;
  end if;
  -- Uno del futuro cuenta como ahora; uno de antes del último no cambia nada.
  v_uso := v_ahora - pg_catalog.make_interval(secs => greatest(coalesce(p_hace_segundos, 0), 0));
  if v_sesion.ultimo_uso_en is not null and v_uso <= v_sesion.ultimo_uso_en then
    return;
  end if;
  -- Nunca adelanta el cierre.
  v_vence := greatest(v_sesion.vence_en,
    identidad.calcular_vencimiento(v_sesion.creado_en, v_uso, v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope));
  update control.sesion s set ultimo_uso_en = v_uso, vence_en = v_vence where s.id = p_sesion;
  vence_en := v_vence;
end
$$;
comment on function identidad.anotar_uso_de_sesion(uuid, integer) is 'Anota que la persona abierta usó su sesión del sistema hace tantos segundos, y devuelve cuándo vence y cuántos minutos sin uso aguanta hoy (decisiones 2 y 3). Un uso nunca adelanta el cierre; uno del futuro cuenta como ahora; uno de antes del último no cambia nada; y uno que llega tarde no revive una sesión vencida o cerrada. Una sesión de Talento, o de un sistema que no es el de la llave del portero, no cambia y no dice minutos; la de quien ya no trabaja en ningún negocio con el sistema no se alarga. Una sesión que no es de la persona, o sin persona abierta, CV090.';
grant execute on function identidad.anotar_uso_de_sesion(uuid, integer) to coddvisor_app;
grant execute on function nucleo.sistema_firmado() to coddvisor_puertas_identidad;
select nucleo.preparar_puerta('identidad.anotar_uso_de_sesion(uuid, integer)');

-- ---------------------------------------------------------------------------
-- Lo que acorta (T8, decisión 2). Acortar cuenta ese momento como un uso:
-- quien está trabajando tiene todo el tiempo nuevo por delante. Solo acorta;
-- alargar lo hace el próximo uso.
-- ---------------------------------------------------------------------------
insert into identidad.permiso (codigo, clave_de_texto) values
  ('identidad.tiempos_de_sesion', 'identidad.permisos.identidad_tiempos_de_sesion');
insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, solo_su_local) values
  ('dueno', 'identidad.tiempos_de_sesion', false);
comment on column identidad.operacion.tipo is 'Qué operación: invitar, cancelar_invitacion, cambiar_rol, cambiar_situacion, agregar_local, encender_modulo o cambiar_tiempo_de_sesion.';

create function identidad.acortar_sesiones_de(p_cuenta uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_sistema text;
  v_tiempos record;
  v_ahora timestamptz;
begin
  perform identidad.trabar_sesiones_de(p_cuenta);
  v_ahora := pg_catalog.clock_timestamp();
  for v_sistema in
    select distinct s.sistema_codigo from control.sesion s
      join control.sistema_del_equipo q on q.codigo = s.sistema_codigo and q.requiere_acceso
     where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > v_ahora
     order by s.sistema_codigo
  loop
    select t.minutos_sin_uso, t.minutos_de_tope into v_tiempos
      from identidad.tiempos_de_sesion(p_cuenta, v_sistema) t;
    -- Lo que daría un uso en este momento, si es menos que lo que tiene.
    update control.sesion s
       set vence_en = identidad.calcular_vencimiento(s.creado_en, v_ahora,
                        v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope)
     where s.cuenta_id = p_cuenta and s.sistema_codigo = v_sistema and s.estado = 'activo'
       and s.vence_en > v_ahora
       and identidad.calcular_vencimiento(s.creado_en, v_ahora,
             v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope) < s.vence_en;
  end loop;
end
$$;
comment on function identidad.acortar_sesiones_de(uuid) is 'Acorta las sesiones abiertas de la cuenta en cada sistema con tiempos, si con sus tiempos de hoy les toca uno más corto, contando este momento como un uso: quien está trabajando tiene todo el tiempo nuevo por delante (decisión 2). Nunca las alarga. Con el candado de las sesiones de la cuenta.';

create function identidad.acortar_sesiones_del_negocio(p_negocio uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid;
begin
  -- Antes de leer la lista: quien se suma al negocio a la vez espera a que
  -- esto se confirme, y entonces ve el cambio del negocio.
  perform identidad.trabar_gente_del_negocio(p_negocio, false);
  -- Solo quien tiene una sesión abierta de un sistema con tiempos: los demás
  -- no tienen nada que acortar, y no se les toma el candado. En orden, para
  -- que dos que acortan a la vez no se esperen en círculo.
  for v_cuenta in
    select distinct m.cuenta_id from control.membresia_de_cuenta m
     where m.negocio_id = p_negocio
       and exists (select 1 from control.sesion s
                     join control.sistema_del_equipo q on q.codigo = s.sistema_codigo and q.requiere_acceso
                    where s.cuenta_id = m.cuenta_id and s.estado = 'activo'
                      and s.vence_en > pg_catalog.clock_timestamp())
     order by m.cuenta_id
  loop
    perform identidad.acortar_sesiones_de(v_cuenta);
  end loop;
end
$$;
comment on function identidad.acortar_sesiones_del_negocio(uuid) is 'Acorta, si les toca, las sesiones abiertas de cada cuenta que trabaja o trabajó en el negocio y tiene una sesión abierta de un sistema con tiempos, en orden de cuenta. Primero toma, sin compartir, el candado de la gente del negocio.';

-- Lo disparan, al final de la transacción, un cambio de rol, de situación, de
-- tiempos o de acceso: así ve el cambio entero (la membresía con sus roles).
create function identidad.acortar_por_membresia() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  perform identidad.trabar_gente_del_negocio(new.tenant_id, true);
  perform identidad.acortar_sesiones_de(new.cuenta_id);
  return null;
end
$$;
comment on function identidad.acortar_por_membresia() is 'Al final de la transacción en que una membresía nace o cambia de situación o de estado, acorta las sesiones de su cuenta si les toca.';
create constraint trigger acortar_sesiones after insert or update of situacion, estado on identidad.membresia
  deferrable initially deferred for each row execute function identidad.acortar_por_membresia();

create function identidad.acortar_por_asignacion() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid;
begin
  -- El índice del plano de control: sin depender del negocio abierto.
  select m.cuenta_id into v_cuenta from control.membresia_de_cuenta m
   where m.negocio_id = new.tenant_id and m.membresia_id = new.membresia_id;
  if v_cuenta is not null then
    perform identidad.trabar_gente_del_negocio(new.tenant_id, true);
    perform identidad.acortar_sesiones_de(v_cuenta);
  end if;
  return null;
end
$$;
comment on function identidad.acortar_por_asignacion() is 'Al final de la transacción en que una asignación nace o cambia (un rol nuevo, otro rol), acorta las sesiones de su cuenta si les toca.';
create constraint trigger acortar_sesiones after insert or update on identidad.asignacion
  deferrable initially deferred for each row execute function identidad.acortar_por_asignacion();

create function identidad.acortar_por_tiempos() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  perform identidad.acortar_sesiones_del_negocio(new.tenant_id);
  return null;
end
$$;
comment on function identidad.acortar_por_tiempos() is 'Al final de la transacción en que cambian los tiempos de la sesión de un negocio, acorta las sesiones de su gente si les toca.';
create constraint trigger acortar_sesiones after insert or update on identidad.sesion_del_negocio
  deferrable initially deferred for each row execute function identidad.acortar_por_tiempos();

create function identidad.acortar_por_acceso() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
begin
  perform identidad.acortar_sesiones_del_negocio(new.negocio_id);
  return null;
end
$$;
comment on function identidad.acortar_por_acceso() is 'Al final de la transacción en que un negocio recibe o pierde un sistema, acorta las sesiones de su gente si les toca.';
create constraint trigger acortar_sesiones after insert or update on control.sistema_del_negocio
  deferrable initially deferred for each row execute function identidad.acortar_por_acceso();

create function identidad.cambiar_tiempo_de_sesion(p_op_id uuid, p_rol text, p_minutos integer) returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid;
  v_huella text;
  v_hecha jsonb;
  v_hoy integer;
  v_momento timestamptz;
begin
  perform identidad.revisar_contexto();
  -- Antes de mirar el permiso: si hay que esperar a otro dueño, el permiso se
  -- revisa después de la espera.
  v_tenant := identidad.trabar_tiempos_de_sesion();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('rol', p_rol, 'minutos', p_minutos));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_tiempo_de_sesion', v_huella);
  perform identidad.exigir_permiso('identidad.tiempos_de_sesion', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'minutos')::integer;
  end if;
  if p_rol is null or p_minutos is null then
    raise exception 'Falta el rol o el tiempo' using errcode = '22004';
  end if;
  if not exists (select 1 from identidad.sin_uso_permitido p
                   join identidad.sesion_de_rol r on r.rol_codigo = p.rol_codigo and r.estado = 'activo'
                  where p.rol_codigo = p_rol and p.minutos = p_minutos and p.estado = 'activo'
                    and p.minutos <= r.minutos_sin_uso) then
    raise exception 'Ese tiempo no está en la lista del rol %', p_rol using errcode = 'CV145';
  end if;
  perform identidad.sembrar_tiempos_de_sesion();
  select n.minutos_sin_uso into v_hoy from identidad.sesion_del_negocio n
   where n.tenant_id = v_tenant and n.rol_codigo = p_rol and n.estado = 'activo' and n.vigente_hasta is null;
  if v_hoy is distinct from p_minutos then
    -- La hora del momento y no la de now(), que es de antes de esperar el
    -- candado; y siempre después del tramo que se cierra.
    select greatest(pg_catalog.clock_timestamp(), pg_catalog.max(n.vigente_desde) + interval '1 microsecond')
      into v_momento
      from identidad.sesion_del_negocio n where n.tenant_id = v_tenant and n.rol_codigo = p_rol;
    update identidad.sesion_del_negocio set vigente_hasta = v_momento
     where tenant_id = v_tenant and rol_codigo = p_rol and estado = 'activo' and vigente_hasta is null;
    insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde)
      values (v_tenant, nucleo.uuid_nuevo(), p_rol, p_minutos, v_momento);
  end if;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_tiempo_de_sesion', v_huella,
    pg_catalog.jsonb_build_object('minutos', p_minutos));
  return p_minutos;
end
$$;
comment on function identidad.cambiar_tiempo_de_sesion(uuid, text, integer) is 'La cuenta con identidad.tiempos_de_sesion en todo el negocio (hoy, solo el dueño; CV044) elige cuántos minutos sin uso aguanta la sesión del sistema de un rol, de la lista corta de ese rol y nunca más que su máximo (CV145). Rige desde este momento, también en las sesiones abiertas de ese rol en este negocio, al final de la transacción: quien está trabajando tiene todo el tiempo nuevo por delante. Sin una membresía vigente, CV090. Devuelve los minutos. El mismo op_id devuelve lo mismo; con otros datos, CV051.';
grant execute on function identidad.cambiar_tiempo_de_sesion(uuid, text, integer) to coddvisor_app;

select nucleo.preparar_puerta('identidad.acortar_sesiones_de(uuid)');
select nucleo.preparar_puerta('identidad.acortar_sesiones_del_negocio(uuid)');
select nucleo.preparar_puerta('identidad.acortar_por_membresia()');
select nucleo.preparar_puerta('identidad.acortar_por_asignacion()');
select nucleo.preparar_puerta('identidad.acortar_por_tiempos()');
select nucleo.preparar_puerta('identidad.acortar_por_acceso()');
select nucleo.preparar_puerta('identidad.cambiar_tiempo_de_sesion(uuid, text, integer)');

-- ---------------------------------------------------------------------------
-- La entrada al sistema (T10, decisión 4). La pregunta el gancho de Better
-- Auth antes de crear la sesión; la base lo exige otra vez al insertarla
-- (CV142).
-- ---------------------------------------------------------------------------
create function identidad.entrada_al_sistema(p_cuenta uuid, p_sistema text) returns text
  language sql stable
  security definer
  set search_path = ''
  as $$
    select case
      when identidad.trabaja_con_el_sistema(p_cuenta, p_sistema) then 'entra'
      -- Trabajó en un negocio que tiene o tuvo el sistema, y su membresía ya no
      -- está activa: ya no trabaja ahí. Si sigue activa y es el negocio el que
      -- perdió el sistema, no tiene acceso.
      when exists (select 1 from control.membresia_de_cuenta m
                     join control.sistema_del_negocio n
                       on n.negocio_id = m.negocio_id and n.sistema_codigo = p_sistema and n.estado = 'activo'
                      and n.vigente_desde <= pg_catalog.now()
                    where m.cuenta_id = p_cuenta and m.estado = 'activo'
                      and not (m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo')) then 'sin_negocio'
      else 'sin_acceso'
    end
  $$;
comment on function identidad.entrada_al_sistema(uuid, text) is 'Si la cuenta entra hoy al sistema: entra (trabaja en un negocio que lo tiene), sin_negocio (trabajó en uno que lo tiene o tuvo, y su membresía ya no está activa) o sin_acceso (ninguno de sus negocios lo tiene hoy). Solo dice eso, sin datos de nadie. La pregunta Better Auth antes de crear la sesión del sistema.';
-- Better Auth la pregunta con su propio rol: solo esta puerta, nada más de identidad.
grant usage on schema identidad to coddvisor_autenticacion;
grant execute on function identidad.entrada_al_sistema(uuid, text) to coddvisor_autenticacion;
select nucleo.preparar_puerta('identidad.entrada_al_sistema(uuid, text)');

-- ---------------------------------------------------------------------------
-- Lo que leen las rutas de la sesión (T11): los negocios de la cuenta y el
-- plazo de su sesión. Ninguna de las dos cuenta como uso.
-- ---------------------------------------------------------------------------
create function identidad.negocios_de_la_cuenta()
  returns table (negocio_id uuid, nombre text, roles text[], usado_en timestamptz)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  -- El sistema de la llave con que abrió el portero: nunca lo dice el pedido.
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_negocio uuid;
begin
  if v_cuenta is null or v_sistema is null or nucleo.tenant_actual() is not null then
    raise exception 'La lista de negocios se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_cuenta and m.estado = 'activo'
       and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema)
     order by m.negocio_id
  loop
    -- Pudo perder el sistema después de leer la lista (la lista se lee por
    -- tandas y cada vuelta puede esperar): se pregunta de nuevo, y se salta.
    continue when not nucleo.negocio_con_el_sistema(v_negocio, v_sistema);
    -- Se firma ese negocio solo para leer su nombre y los roles de la persona.
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    return query
      select t.id, t.nombre,
             coalesce((select pg_catalog.array_agg(a.rol_codigo order by a.rol_codigo)
                         from identidad.asignacion a
                        where a.tenant_id = t.id and a.membresia_id = mb.id and a.estado = 'activo'),
                      '{}'::text[]),
             (select pg_catalog.max(s.actualizado_en) from control.sesion s
               where s.cuenta_id = v_cuenta and s.sistema_codigo = v_sistema and s.negocio_activo = t.id)
        from nucleo.tenant t
        join identidad.membresia mb
          on mb.tenant_id = t.id and mb.cuenta_id = v_cuenta and mb.situacion = 'activa' and mb.estado = 'activo'
       where t.id = v_negocio and t.estado = 'activo';
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$$;
comment on function identidad.negocios_de_la_cuenta() is 'Los negocios donde la persona abierta trabaja hoy y que tienen el sistema de la llave del portero: su nombre, sus roles y cuándo los usó por última vez en ese sistema (para poner primero el último). Recorre cada uno con su seguridad por fila y deja el contexto como estaba. Sin persona abierta, o con un negocio abierto, CV090.';
grant execute on function identidad.negocios_de_la_cuenta() to coddvisor_app;

create function identidad.plazo_de_sesion(p_sesion uuid, out vence_en timestamptz, out minutos_sin_uso integer)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sesion record;
begin
  if v_cuenta is null then
    raise exception 'El plazo se pide con la persona abierta por el portero' using errcode = 'CV090';
  end if;
  select s.cuenta_id, s.sistema_codigo, s.vence_en into v_sesion from control.sesion s where s.id = p_sesion;
  if not found or v_sesion.cuenta_id <> v_cuenta then
    raise exception 'Esa no es una sesión de la persona abierta' using errcode = 'CV090';
  end if;
  vence_en := v_sesion.vence_en;
  if exists (select 1 from control.sistema_del_equipo q
              where q.codigo = v_sesion.sistema_codigo and q.requiere_acceso and q.estado = 'activo')
     and v_sesion.sistema_codigo is not distinct from nucleo.sistema_firmado() then
    select t.minutos_sin_uso into minutos_sin_uso from identidad.tiempos_de_sesion(v_cuenta, v_sesion.sistema_codigo) t;
  end if;
end
$$;
comment on function identidad.plazo_de_sesion(uuid) is 'Cuándo vence la sesión de la persona abierta y cuántos minutos sin uso aguanta hoy, sin contarlo como uso: la pestaña lo pregunta para enterarse si alguien acortó el tiempo (decisión 3). Una de Talento no dice minutos. Una sesión ajena, o sin persona abierta, CV090.';
grant execute on function identidad.plazo_de_sesion(uuid) to coddvisor_app;

grant select (negocio_activo) on control.sesion to coddvisor_puertas_identidad;
select nucleo.preparar_puerta('identidad.negocios_de_la_cuenta()');
select nucleo.preparar_puerta('identidad.plazo_de_sesion(uuid)');
