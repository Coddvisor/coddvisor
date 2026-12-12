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
