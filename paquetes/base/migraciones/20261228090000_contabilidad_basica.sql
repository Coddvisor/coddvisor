-- La contabilidad básica (RF-CON-01, RNF-INT-01 y RNF-INT-03). Plan:
-- arquitectura/funciones/2026-12-11-gastos-y-compras, decisión D3.
--
-- Nace el esquema contabilidad con su rol de puertas, tres catálogos por país y
-- con vigencia (las cuentas, la cuenta de cada clave y las reglas de asiento) y
-- dos libros (el asiento y sus líneas). Un disparador al final de la
-- transacción exige que cada asiento cuadre. Ninguna cuenta se nombra aquí: las
-- de un país las siembra su paquete, con la constancia del contador (05, regla 5).
--
-- Errores propios (el bloque CV150 a CV159 es de contabilidad):
--   CV150  el asiento no cuadra: el debe y el haber no son iguales, o no tiene líneas (detail: el id del asiento)
--   CV151  el país del negocio no tiene regla de asiento para ese hecho en esa fecha (detail: el tipo de hecho)
--   CV152  una clave de la regla no tiene cuenta en esa fecha (detail: la clave)
--   CV153  el asiento que se revierte no existe en este negocio, o ya es un reverso
--   CV154  el mismo hecho llega otra vez con otra moneda u otro importe (detail: el id del asiento que ya está)
--   CV155  la moneda no existe (detail: su código)
--   CV156  el reverso lleva una fecha anterior a la del asiento que revierte
-- Usa también CV001 y CV002, como todo el núcleo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. El esquema y su rol de puertas (BD-14).
-- ---------------------------------------------------------------------------
create schema contabilidad;
comment on schema contabilidad is 'El módulo contabilidad: el asiento de cada hecho, con cuentas y reglas que son datos por país. No llama a ningún módulo: cada uno le entrega su hecho por contabilidad.contabilizar.';
grant usage on schema contabilidad to coddvisor_app, coddvisor_libros;

-- El rol es del clúster: se crea si falta y, si ya existe, se exige que no
-- tenga permisos de más, como en 20261215090000_puertas_con_dueno.sql.
do $$
declare
  v_rol constant text := 'coddvisor_puertas_contabilidad';
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
    execute format('create role %I nologin nosuperuser nobypassrls nocreatedb nocreaterole', v_rol);
  elsif exists (select 1 from pg_catalog.pg_roles r
                where r.rolname = v_rol
                  and (r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreatedb or r.rolcreaterole
                       or r.rolreplication
                       or exists (select 1 from pg_catalog.pg_auth_members a where a.member = r.oid)
                       or exists (select 1 from pg_catalog.pg_auth_members a
                                  where a.roleid = r.oid and a.member <> current_user::regrole)
                       or exists (select 1 from pg_catalog.pg_shdepend d
                                  where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                                    and d.dbid in (0, (select oid from pg_catalog.pg_database
                                                       where datname = pg_catalog.current_database()))))) then
    raise exception 'El rol % ya existe con permisos de más', v_rol using errcode = 'CV028';
  end if;
end
$$;
comment on role coddvisor_puertas_contabilidad is 'Dueño de las puertas de contabilidad (contabilizar y revertir). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';
grant coddvisor_puertas_contabilidad to current_user;

-- reemplaza: nucleo.rol_de_puertas (20261221090000_tesoreria_medios.sql) suma
-- contabilidad y terceros, cuyas puertas llegan con Gastos y compras; lo demás es igual.
create or replace function nucleo.rol_de_puertas(p_esquema name)
returns name
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select case p_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'empleo' then 'coddvisor_puertas_empleo'
    when 'configuracion' then 'coddvisor_puertas_configuracion'
    when 'tesoreria' then 'coddvisor_puertas_tesoreria'
    when 'contabilidad' then 'coddvisor_puertas_contabilidad'
    when 'terceros' then 'coddvisor_puertas_terceros'
  end::name
$$;

-- ---------------------------------------------------------------------------
-- 2. Los catálogos de cada país, con su vigencia. Cambiar uno es agregar una
--    fila con su fecha: rige la última hasta la fecha del hecho, y una fila
--    inactiva quita lo que había. Lo ya asentado no cambia.
-- ---------------------------------------------------------------------------
create table contabilidad.cuenta (
  pais_codigo text not null constraint cuenta_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  codigo text not null constraint cuenta_codigo_valido check (codigo ~ '^[A-Za-z0-9][A-Za-z0-9._-]*$'),
  vigente_desde date not null,
  nombre text not null constraint cuenta_nombre_presente check (pg_catalog.btrim(nombre) <> ''),
  naturaleza text not null constraint cuenta_naturaleza_valida check (naturaleza in ('deudora', 'acreedora')),
  constancia text not null constraint cuenta_constancia_presente check (pg_catalog.btrim(constancia) <> ''),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint cuenta_pkey primary key (pais_codigo, codigo, vigente_desde)
);
comment on table contabilidad.cuenta is 'Las cuentas mínimas de cada país, con la fecha desde la que rigen. Las siembra el paquete del país, con la constancia del contador asesor (RNF-CFG-02).';
comment on column contabilidad.cuenta.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column contabilidad.cuenta.codigo is 'El código de la cuenta en el plan de cuentas del país.';
comment on column contabilidad.cuenta.vigente_desde is 'Primer día en que rige, en la fecha del país.';
comment on column contabilidad.cuenta.nombre is 'El nombre de la cuenta en el plan del país.';
comment on column contabilidad.cuenta.naturaleza is 'Si su saldo crece por el debe (deudora) o por el haber (acreedora).';
comment on column contabilidad.cuenta.constancia is 'Quién la confirmó y dónde consta: el contador asesor y su documento.';
comment on column contabilidad.cuenta.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('contabilidad.cuenta', 'catalogo');
select nucleo.prohibir_borrado('contabilidad.cuenta');
create trigger identidad before update of pais_codigo, codigo, vigente_desde on contabilidad.cuenta
  for each row when (old.pais_codigo is distinct from new.pais_codigo or old.codigo is distinct from new.codigo
                     or old.vigente_desde is distinct from new.vigente_desde)
  execute function nucleo.rechazar_cambio_de_identidad();

create table contabilidad.cuenta_por_clave (
  pais_codigo text not null constraint cuenta_por_clave_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  clave text not null constraint cuenta_por_clave_clave_valida check (clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'),
  vigente_desde date not null,
  cuenta_codigo text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint cuenta_por_clave_pkey primary key (pais_codigo, clave, vigente_desde)
);
comment on table contabilidad.cuenta_por_clave is 'Qué cuenta corresponde a cada clave en un país, desde una fecha. Una clave junta una parte del hecho y su valor: concepto.gasto, concepto.compra, destino.caja. Así una regla de asiento no nombra cuentas.';
comment on column contabilidad.cuenta_por_clave.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column contabilidad.cuenta_por_clave.clave is 'La parte del hecho y su valor, separadas por un punto (concepto.gasto, destino.caja).';
comment on column contabilidad.cuenta_por_clave.vigente_desde is 'Primer día en que rige, en la fecha del país.';
comment on column contabilidad.cuenta_por_clave.cuenta_codigo is 'La cuenta del país (contabilidad.cuenta) que rige ese día.';
comment on column contabilidad.cuenta_por_clave.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('contabilidad.cuenta_por_clave', 'catalogo');
select nucleo.prohibir_borrado('contabilidad.cuenta_por_clave');
create trigger identidad before update of pais_codigo, clave, vigente_desde on contabilidad.cuenta_por_clave
  for each row when (old.pais_codigo is distinct from new.pais_codigo or old.clave is distinct from new.clave
                     or old.vigente_desde is distinct from new.vigente_desde)
  execute function nucleo.rechazar_cambio_de_identidad();

create table contabilidad.regla_de_asiento (
  pais_codigo text not null constraint regla_de_asiento_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  tipo_de_hecho text not null constraint regla_de_asiento_tipo_valido check (tipo_de_hecho ~ '^[a-z][a-z_]*$'),
  vigente_desde date not null,
  orden integer not null constraint regla_de_asiento_orden_positivo check (orden > 0),
  lado text not null constraint regla_de_asiento_lado_valido check (lado in ('debe', 'haber')),
  parte text not null constraint regla_de_asiento_parte_valida check (parte ~ '^[a-z][a-z_]*$'),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint regla_de_asiento_pkey primary key (pais_codigo, tipo_de_hecho, vigente_desde, orden)
);
comment on table contabilidad.regla_de_asiento is 'Las líneas que lleva cada tipo de hecho en un país, desde una fecha. Cada línea dice su lado y de qué parte del hecho sale su cuenta: con la parte concepto y un gasto, la cuenta de concepto.gasto. Una regla con fecha nueva rige desde ese día, entera.';
comment on column contabilidad.regla_de_asiento.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column contabilidad.regla_de_asiento.tipo_de_hecho is 'El hecho que asienta: pago, anulacion_de_pago y los que vengan.';
comment on column contabilidad.regla_de_asiento.vigente_desde is 'Primer día en que rige, en la fecha del país. Rigen juntas todas las líneas de esa fecha.';
comment on column contabilidad.regla_de_asiento.orden is 'El lugar de la línea en el asiento.';
comment on column contabilidad.regla_de_asiento.lado is 'Debe o haber.';
comment on column contabilidad.regla_de_asiento.parte is 'De qué parte del hecho sale la cuenta (concepto, destino): su valor arma la clave de cuenta_por_clave.';
comment on column contabilidad.regla_de_asiento.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('contabilidad.regla_de_asiento', 'catalogo');
select nucleo.prohibir_borrado('contabilidad.regla_de_asiento');
create trigger identidad before update of pais_codigo, tipo_de_hecho, vigente_desde, orden on contabilidad.regla_de_asiento
  for each row when (old.pais_codigo is distinct from new.pais_codigo or old.tipo_de_hecho is distinct from new.tipo_de_hecho
                     or old.vigente_desde is distinct from new.vigente_desde or old.orden is distinct from new.orden)
  execute function nucleo.rechazar_cambio_de_identidad();

-- Si una cuenta rige en un país un día: su última fila hasta ese día está
-- activa. Una fila inactiva con fecha la da de baja desde entonces.
create function contabilidad.cuenta_rige(p_pais text, p_codigo text, p_fecha date) returns boolean
language sql stable set search_path = pg_catalog, pg_temp as $$
  select coalesce((
    select c.estado = 'activo' from contabilidad.cuenta c
     where c.pais_codigo = p_pais and c.codigo = p_codigo and c.vigente_desde <= p_fecha
     order by c.vigente_desde desc limit 1), false)
$$;
comment on function contabilidad.cuenta_rige(text, text, date) is 'Si la cuenta rige en el país ese día: su última fila hasta ese día está activa.';
revoke all on function contabilidad.cuenta_rige(text, text, date) from public;

-- Una clave apunta a una cuenta que rige en su país el día que empieza a regir.
create function contabilidad.revisar_cuenta_por_clave() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if not contabilidad.cuenta_rige(new.pais_codigo, new.cuenta_codigo, new.vigente_desde) then
    raise exception 'La cuenta % no rige en % el %', new.cuenta_codigo, new.pais_codigo, new.vigente_desde
      using errcode = '23503';
  end if;
  return null;
end
$$;
comment on function contabilidad.revisar_cuenta_por_clave() is 'Al final de la transacción, frena una clave cuya cuenta no rige en su país el día que la clave empieza a regir (23503).';
revoke all on function contabilidad.revisar_cuenta_por_clave() from public;
create constraint trigger con_su_cuenta after insert or update on contabilidad.cuenta_por_clave
  deferrable initially deferred for each row execute function contabilidad.revisar_cuenta_por_clave();

-- ---------------------------------------------------------------------------
-- 3. Los libros: el asiento y sus líneas. Solo se anexan (BD-10) y no guardan
--    ningún dato de una persona (RNF-PRI-01): nombran el hecho por su id.
-- ---------------------------------------------------------------------------
create table contabilidad.asiento (
  tenant_id uuid not null,
  id uuid not null,
  tipo_de_hecho text not null constraint asiento_tipo_valido check (tipo_de_hecho ~ '^[a-z][a-z_]*$'),
  hecho_id uuid not null,
  fecha date not null,
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  revierte_a_id uuid,
  creado_en timestamptz not null,
  creado_por uuid,
  constraint asiento_pkey primary key (tenant_id, id),
  -- Un hecho da un solo asiento: repetirlo devuelve el que ya está.
  constraint asiento_un_hecho_un_asiento unique (tenant_id, tipo_de_hecho, hecho_id),
  -- Un asiento se revierte una sola vez.
  constraint asiento_un_solo_reverso unique (tenant_id, revierte_a_id),
  -- Para que cada línea copie la moneda de su asiento con una clave.
  constraint asiento_con_su_moneda unique (tenant_id, id, moneda_codigo, moneda_decimales),
  constraint asiento_revierte_fkey foreign key (tenant_id, revierte_a_id)
    references contabilidad.asiento (tenant_id, id) on delete restrict,
  constraint asiento_no_se_revierte_a_si_mismo check (revierte_a_id is distinct from id),
  constraint asiento_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint asiento_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table contabilidad.asiento is 'El libro de los asientos (RF-CON-01): uno por hecho, en la misma transacción que el hecho. Anular deja otro asiento, inverso y enlazado; ninguno se edita. Lo escriben solo las puertas de contabilidad.';
comment on column contabilidad.asiento.tenant_id is 'El negocio.';
comment on column contabilidad.asiento.id is 'UUIDv7.';
comment on column contabilidad.asiento.tipo_de_hecho is 'Qué hecho asienta: pago, anulacion_de_pago y los que vengan.';
comment on column contabilidad.asiento.hecho_id is 'El id del hecho en su módulo. Sin clave foránea: es de otro módulo (05, regla 2).';
comment on column contabilidad.asiento.fecha is 'El día del asiento, en la fecha del país: la del pago, o la de la anulación en un reverso.';
comment on column contabilidad.asiento.moneda_codigo is 'La moneda de sus líneas.';
comment on column contabilidad.asiento.moneda_decimales is 'Los decimales de esa moneda (BD-07).';
comment on column contabilidad.asiento.revierte_a_id is 'Si es un reverso, el asiento que revierte. Uno solo por asiento.';
comment on column contabilidad.asiento.creado_en is 'Cuándo se asentó. Lo pone la base.';
comment on column contabilidad.asiento.creado_por is 'Quién hizo el hecho. Lo pone la base.';
select nucleo.preparar_tabla('contabilidad.asiento', 'libro');

create table contabilidad.linea_de_asiento (
  tenant_id uuid not null,
  id uuid not null,
  asiento_id uuid not null,
  cuenta_codigo text not null,
  debe nucleo.importe not null,
  haber nucleo.importe not null,
  categoria_id uuid,
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  creado_en timestamptz not null,
  creado_por uuid,
  constraint linea_de_asiento_pkey primary key (tenant_id, id),
  constraint linea_de_asiento_asiento_fkey foreign key (tenant_id, asiento_id, moneda_codigo, moneda_decimales)
    references contabilidad.asiento (tenant_id, id, moneda_codigo, moneda_decimales) on delete restrict,
  -- Una línea va a un solo lado, y con algo.
  constraint linea_de_asiento_un_lado check (
    (debe > 0 and haber = 0) or (debe = 0 and haber > 0)),
  constraint linea_de_asiento_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint linea_de_asiento_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table contabilidad.linea_de_asiento is 'Las líneas de cada asiento: una cuenta y un importe, en el debe o en el haber. Al final de la transacción, el debe y el haber de cada asiento son iguales (CV150).';
comment on column contabilidad.linea_de_asiento.tenant_id is 'El negocio.';
comment on column contabilidad.linea_de_asiento.id is 'UUIDv7.';
comment on column contabilidad.linea_de_asiento.asiento_id is 'El asiento de la línea.';
comment on column contabilidad.linea_de_asiento.cuenta_codigo is 'La cuenta del país que regía el día del asiento (contabilidad.cuenta). Se guarda el código: una cuenta nueva con fecha no cambia lo asentado.';
comment on column contabilidad.linea_de_asiento.debe is 'El importe en el debe, o 0.';
comment on column contabilidad.linea_de_asiento.haber is 'El importe en el haber, o 0.';
comment on column contabilidad.linea_de_asiento.categoria_id is 'La categoría del hecho en su módulo, si tiene: así una cuenta por categoría llega después como dato. Sin clave foránea: es de otro módulo.';
comment on column contabilidad.linea_de_asiento.moneda_codigo is 'La moneda del asiento: la copia la base.';
comment on column contabilidad.linea_de_asiento.moneda_decimales is 'Los decimales de esa moneda (BD-07): los copia la base.';
comment on column contabilidad.linea_de_asiento.creado_en is 'Cuándo se asentó. Lo pone la base.';
comment on column contabilidad.linea_de_asiento.creado_por is 'Quién hizo el hecho. Lo pone la base.';

-- La línea toma la moneda de su asiento: quien la anota no la elige. Lee sin
-- trabar: el asiento es un libro y no cambia, y la clave foránea ya lo traba
-- («for share» pediría permiso de cambiarlo, que un libro no da).
create function contabilidad.moneda_del_asiento() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  select a.moneda_codigo, a.moneda_decimales into new.moneda_codigo, new.moneda_decimales
    from contabilidad.asiento a
   where a.tenant_id = new.tenant_id and a.id = new.asiento_id;
  return new;
end
$$;
comment on function contabilidad.moneda_del_asiento() is 'Copia en la línea la moneda de su asiento antes de guardarla.';
revoke all on function contabilidad.moneda_del_asiento() from public;
create trigger con_la_moneda_del_asiento before insert on contabilidad.linea_de_asiento
  for each row execute function contabilidad.moneda_del_asiento();

select nucleo.preparar_tabla('contabilidad.linea_de_asiento', 'libro');

-- La cuenta de una línea rige en el país del negocio el día del asiento, la
-- anote quien la anote: la clase libro deja anotar al rol de los libros, y así
-- tampoco él asienta una cuenta inventada o dada de baja (revisión de base, H1).
-- Corre como el rol de puertas de contabilidad, que lee el país del negocio.
create function contabilidad.revisar_cuenta_de_la_linea() returns trigger
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  v_pais text;
  v_fecha date;
begin
  -- Sin un negocio abierto solo escribe aquí quien se salta la seguridad por
  -- fila (el dueño de la base): los roles del sistema siempre tienen uno.
  if nucleo.tenant_actual() is null then
    return new;
  end if;
  select a.fecha into v_fecha from contabilidad.asiento a
   where a.tenant_id = new.tenant_id and a.id = new.asiento_id;
  select e.pais_codigo into v_pais from nucleo.empresa e
   where e.tenant_id = new.tenant_id and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_fecha is null or not contabilidad.cuenta_rige(v_pais, new.cuenta_codigo, v_fecha) then
    raise exception 'La cuenta % no rige en % el %', new.cuenta_codigo, v_pais, v_fecha
      using errcode = 'CV152', detail = new.cuenta_codigo;
  end if;
  return new;
end
$$;
comment on function contabilidad.revisar_cuenta_de_la_linea() is 'Frena una línea cuya cuenta no rige en el país del negocio el día de su asiento (CV152).';
create index linea_de_asiento_asiento
  on contabilidad.linea_de_asiento (tenant_id, asiento_id, moneda_codigo, moneda_decimales);

-- ---------------------------------------------------------------------------
-- 4. Cada asiento cuadra: al final de la transacción, su debe y su haber son
--    iguales y tiene líneas. Así una línea suelta no queda, aunque una puerta
--    se equivoque.
-- ---------------------------------------------------------------------------
create function contabilidad.revisar_cuadre() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
declare
  v_asiento uuid;
  v_debe numeric;
  v_haber numeric;
  v_lineas integer;
begin
  -- Cada tabla tiene su columna: plpgsql no deja nombrar la de la otra.
  if tg_table_name = 'asiento' then
    v_asiento := new.id;
  else
    v_asiento := new.asiento_id;
  end if;
  select coalesce(pg_catalog.sum(l.debe), 0), coalesce(pg_catalog.sum(l.haber), 0), pg_catalog.count(*)
    into v_debe, v_haber, v_lineas
    from contabilidad.linea_de_asiento l
   where l.tenant_id = new.tenant_id and l.asiento_id = v_asiento;
  if v_lineas = 0 or v_debe <> v_haber then
    raise exception 'El asiento no cuadra: debe %, haber %', v_debe, v_haber
      using errcode = 'CV150', detail = v_asiento::text;
  end if;
  return null;
end
$$;
comment on function contabilidad.revisar_cuadre() is 'Al final de la transacción, frena un asiento sin líneas o cuyo debe y haber no son iguales (CV150).';
revoke all on function contabilidad.revisar_cuadre() from public;
create constraint trigger cuadra after insert on contabilidad.asiento
  deferrable initially deferred for each row execute function contabilidad.revisar_cuadre();
create constraint trigger cuadra after insert on contabilidad.linea_de_asiento
  deferrable initially deferred for each row execute function contabilidad.revisar_cuadre();

-- ---------------------------------------------------------------------------
-- 5. Las puertas: contabilizar y revertir. Corren dentro de la transacción de
--    quien las llama y se pueden repetir sin daño. Solo las ejecuta el rol de
--    puertas de tesorería: la aplicación nunca (RF-CON-01).
-- ---------------------------------------------------------------------------
grant usage on schema nucleo, contabilidad to coddvisor_puertas_contabilidad;
grant select on contabilidad.cuenta, contabilidad.cuenta_por_clave, contabilidad.regla_de_asiento
  to coddvisor_puertas_contabilidad;
grant select, insert on contabilidad.asiento, contabilidad.linea_de_asiento to coddvisor_puertas_contabilidad;
grant select (codigo, decimales) on nucleo.moneda to coddvisor_puertas_contabilidad;
-- Del negocio, solo su país: la razón social y el identificador tributario no los lee.
grant select (tenant_id, id, pais_codigo, creado_en, estado) on nucleo.empresa to coddvisor_puertas_contabilidad;
-- actor_actual la usan los sellos de quién asentó.
grant execute on function nucleo.actor_actual(), nucleo.contexto_firmado(), nucleo.tenant_actual(), nucleo.uuid_nuevo()
  to coddvisor_puertas_contabilidad;

-- Repetir un hecho devuelve su asiento solo si llega igual: con otra moneda u
-- otro importe es un error de quien llama, y no se esconde (CV154).
create function contabilidad.el_mismo_asiento(p_asiento uuid, p_moneda text, p_importe nucleo.importe)
returns uuid
language plpgsql stable set search_path = pg_catalog, pg_temp as $$
begin
  if not exists (
       select 1 from contabilidad.asiento a
        where a.tenant_id = nucleo.tenant_actual() and a.id = p_asiento and a.moneda_codigo = p_moneda
          and (select pg_catalog.sum(l.debe) from contabilidad.linea_de_asiento l
                where l.tenant_id = a.tenant_id and l.asiento_id = a.id) = p_importe) then
    raise exception 'El hecho ya tiene su asiento, con otra moneda u otro importe'
      using errcode = 'CV154', detail = p_asiento::text;
  end if;
  return p_asiento;
end
$$;
comment on function contabilidad.el_mismo_asiento(uuid, text, nucleo.importe) is 'Devuelve el asiento ya hecho si tiene esa moneda y ese importe en su debe; si no, CV154.';
revoke all on function contabilidad.el_mismo_asiento(uuid, text, nucleo.importe) from public;
grant execute on function contabilidad.el_mismo_asiento(uuid, text, nucleo.importe) to coddvisor_puertas_contabilidad;

create function contabilidad.contabilizar(
  p_tipo_de_hecho text,
  p_hecho_id uuid,
  p_fecha date,
  p_moneda text,
  p_importe nucleo.importe,
  p_partes jsonb,
  p_categoria_id uuid
) returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pais text;
  v_desde date;
  v_asiento uuid;
  v_decimales smallint;
  v_regla record;
  v_clave text;
  v_cuenta text;
begin
  if v_tenant is null then
    raise exception 'Sin un negocio abierto' using errcode = 'CV090';
  end if;
  -- El mismo hecho, el mismo asiento, si llega con lo mismo.
  select a.id into v_asiento from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.tipo_de_hecho = p_tipo_de_hecho and a.hecho_id = p_hecho_id;
  if found then
    return contabilidad.el_mismo_asiento(v_asiento, p_moneda, p_importe);
  end if;

  select e.pais_codigo into v_pais from nucleo.empresa e
   where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  -- Rige entera la regla de la última fecha que no pasa del hecho.
  select pg_catalog.max(r.vigente_desde) into v_desde from contabilidad.regla_de_asiento r
   where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde <= p_fecha;
  if v_desde is null or not exists (
       select 1 from contabilidad.regla_de_asiento r
        where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde = v_desde
          and r.estado = 'activo') then
    raise exception 'El país % no tiene regla de asiento para % el %', v_pais, p_tipo_de_hecho, p_fecha
      using errcode = 'CV151', detail = p_tipo_de_hecho;
  end if;
  select m.decimales into v_decimales from nucleo.moneda m where m.codigo = p_moneda;
  if not found then
    raise exception 'La moneda % no existe', p_moneda using errcode = 'CV155', detail = p_moneda;
  end if;

  v_asiento := nucleo.uuid_nuevo();
  insert into contabilidad.asiento (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales)
  values (v_tenant, v_asiento, p_tipo_de_hecho, p_hecho_id, p_fecha, p_moneda, v_decimales)
  on conflict (tenant_id, tipo_de_hecho, hecho_id) do nothing;
  if not found then
    -- Otro lo asentó mientras tanto: se devuelve el suyo, si es lo mismo.
    select a.id into v_asiento from contabilidad.asiento a
     where a.tenant_id = v_tenant and a.tipo_de_hecho = p_tipo_de_hecho and a.hecho_id = p_hecho_id;
    return contabilidad.el_mismo_asiento(v_asiento, p_moneda, p_importe);
  end if;

  for v_regla in
    select r.orden, r.lado, r.parte from contabilidad.regla_de_asiento r
     where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde = v_desde
       and r.estado = 'activo'
     order by r.orden
  loop
    v_clave := v_regla.parte || '.' || coalesce(p_partes ->> v_regla.parte, '');
    select c.cuenta_codigo into v_cuenta from contabilidad.cuenta_por_clave c
     where c.pais_codigo = v_pais and c.clave = v_clave and c.vigente_desde <= p_fecha
       and c.estado = 'activo'
       and c.vigente_desde = (select pg_catalog.max(c2.vigente_desde) from contabilidad.cuenta_por_clave c2
                               where c2.pais_codigo = v_pais and c2.clave = v_clave and c2.vigente_desde <= p_fecha);
    if v_cuenta is null or not contabilidad.cuenta_rige(v_pais, v_cuenta, p_fecha) then
      raise exception 'La clave % no tiene una cuenta que rija en % el %', v_clave, v_pais, p_fecha
        using errcode = 'CV152', detail = v_clave;
    end if;
    insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber, categoria_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_asiento, v_cuenta,
            case v_regla.lado when 'debe' then p_importe else 0 end,
            case v_regla.lado when 'haber' then p_importe else 0 end,
            p_categoria_id);
  end loop;
  return v_asiento;
end
$$;
comment on function contabilidad.contabilizar(text, uuid, date, text, nucleo.importe, jsonb, uuid) is 'Asienta un hecho del negocio abierto con la regla de su país que rige en la fecha del hecho: cada línea toma la cuenta de la clave parte.valor (p_partes: {"concepto": "gasto", "destino": "caja"}). Repetirla con el mismo hecho, la misma moneda y el mismo importe devuelve el mismo asiento. Errores: CV090, CV151 (sin regla), CV152 (una clave sin una cuenta que rija), CV154 (el mismo hecho con otra moneda u otro importe), CV155 (moneda que no existe) y, al confirmar, CV150.';

create function contabilidad.revertir(p_asiento_id uuid, p_tipo_de_hecho text, p_hecho_id uuid, p_fecha date)
returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_original contabilidad.asiento;
  v_inverso uuid;
begin
  if v_tenant is null then
    raise exception 'Sin un negocio abierto' using errcode = 'CV090';
  end if;
  select a.* into v_original from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.id = p_asiento_id;
  if not found or v_original.revierte_a_id is not null then
    raise exception 'El asiento no existe en este negocio o ya es un reverso' using errcode = 'CV153';
  end if;
  if p_fecha < v_original.fecha then
    raise exception 'El reverso no puede ser anterior al asiento que revierte' using errcode = 'CV156';
  end if;
  -- Un asiento, un solo reverso: repetirlo devuelve el que ya está.
  select a.id into v_inverso from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.revierte_a_id = p_asiento_id;
  if found then
    return v_inverso;
  end if;

  v_inverso := nucleo.uuid_nuevo();
  insert into contabilidad.asiento
    (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales, revierte_a_id)
  values (v_tenant, v_inverso, p_tipo_de_hecho, p_hecho_id, p_fecha,
          v_original.moneda_codigo, v_original.moneda_decimales, p_asiento_id)
  on conflict (tenant_id, revierte_a_id) do nothing;
  if not found then
    select a.id into v_inverso from contabilidad.asiento a
     where a.tenant_id = v_tenant and a.revierte_a_id = p_asiento_id;
    return v_inverso;
  end if;
  insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber, categoria_id)
  select v_tenant, nucleo.uuid_nuevo(), v_inverso, l.cuenta_codigo, l.haber, l.debe, l.categoria_id
    from contabilidad.linea_de_asiento l
   where l.tenant_id = v_tenant and l.asiento_id = p_asiento_id;
  return v_inverso;
end
$$;
comment on function contabilidad.revertir(uuid, text, uuid, date) is 'Guarda el asiento inverso de uno del negocio abierto, enlazado a él y con la fecha del hecho que lo revierte (la anulación): las mismas cuentas, con el debe y el haber cambiados. Repetirla devuelve el mismo reverso. Errores: CV090, CV153 y CV156 (fecha anterior a la del asiento). Si el hecho que revierte ya tiene otro asiento, la base responde 23505: un hecho, un asiento.';

select nucleo.preparar_puerta('contabilidad.contabilizar(text, uuid, date, text, nucleo.importe, jsonb, uuid)');
select nucleo.preparar_puerta('contabilidad.revertir(uuid, text, uuid, date)');
-- Solo las puertas de tesorería las llaman (05: tesorería usa a contabilidad).
grant usage on schema contabilidad to coddvisor_puertas_tesoreria;
grant execute on function
  contabilidad.contabilizar(text, uuid, date, text, nucleo.importe, jsonb, uuid),
  contabilidad.revertir(uuid, text, uuid, date)
  to coddvisor_puertas_tesoreria;

-- La revisión de la cuenta de cada línea (sección 3) corre como el rol de
-- puertas de contabilidad.
select nucleo.preparar_puerta('contabilidad.revisar_cuenta_de_la_linea()');
grant execute on function contabilidad.cuenta_rige(text, text, date) to coddvisor_puertas_contabilidad;
create trigger con_una_cuenta_que_rige before insert on contabilidad.linea_de_asiento
  for each row execute function contabilidad.revisar_cuenta_de_la_linea();
