-- Los medios de cobro de cada negocio (RF-CAJ-01, RF-NEG-05, RNF-CFG-01 y
-- RNF-CFG-02). Plan: arquitectura/funciones/2026-12-11-medios-de-cobro.
--
-- Nace el esquema tesoreria con su rol de puertas y seis tablas: los medios
-- de fábrica de cada país y plan, los medios de cada negocio, su versión, el
-- libro de sus cambios, el libro de sus usos y las operaciones hechas. Ningún medio se nombra aquí:
-- los de un país los siembra su paquete (05, regla 5).
--
-- Errores propios:
--   CV120  el nombre del medio no sirve: no se ve o es muy largo (detail: vacio o largo)
--   CV121  otro medio del negocio ya se llama así (detail: su id)
--   CV122  el medio que siempre está no se apaga, no se elimina ni cambia dónde cae su dinero
--   CV123  el medio ya se usó y no se elimina: se apaga
--   CV124  los medios de fábrica de un plan no traen exactamente un medio que dé vuelto y caiga en la caja
--   CV125  el negocio no tiene medios: no se sembraron, o su país no trae ninguno de fábrica
-- Usa también CV001, CV043, CV044, CV051, CV055, CV057 y CV090, como identidad.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. El esquema y su rol de puertas (BD-14).
-- ---------------------------------------------------------------------------
create schema tesoreria;
comment on schema tesoreria is 'El módulo tesorería: hoy, los medios de cobro de cada negocio y dónde cae su dinero. Los gastos, las compras y la caja llegan con sus funciones.';
grant usage on schema tesoreria to coddvisor_app, coddvisor_libros;

-- El rol es del clúster: se crea si falta y, si ya existe, se exige que no
-- tenga permisos de más, como en 20261215090000_puertas_con_dueno.sql.
do $$
declare
  v_rol constant text := 'coddvisor_puertas_tesoreria';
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
comment on role coddvisor_puertas_tesoreria is 'Dueño de las puertas de tesorería (los medios de cobro). No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';
grant coddvisor_puertas_tesoreria to current_user;

-- reemplaza: nucleo.rol_de_puertas (20261221080000_modulos_del_negocio.sql) suma tesoreria; lo demás es igual.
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
    when 'configuracion' then 'coddvisor_puertas_configuracion'
    when 'tesoreria' then 'coddvisor_puertas_tesoreria'
  end::name
$$;

-- ---------------------------------------------------------------------------
-- 2. El nombre de un medio. Gemelas de nombreComparable y de lo que guarda
--    revisarNombre (modulos/tesoreria/dominio/medio.ts): la misma lista de
--    casos las prueba a las dos (nombre-en-la-base.test.ts).
-- ---------------------------------------------------------------------------
-- Los espacios y lo que una persona no ve. Son los mismos rangos del dominio,
-- con los espacios de JavaScript escritos: \s de PostgreSQL depende del idioma.
create function tesoreria.lo_que_no_se_ve() returns text
language sql immutable parallel safe set search_path = '' as $$
  select '\u0001- \u007f- ­؜ᅟᅠ ឴឵᠋-᠏ -‏'
      || ' -  -⁯　ㅤ︀-️﻿ﾠ\U000e0000-\U000e0fff'
$$;
comment on function tesoreria.lo_que_no_se_ve() is 'Los espacios y los caracteres que una persona no ve (controles, marcas de dirección, uniones y rellenos), como rangos para una expresión regular. Los mismos de modulos/tesoreria/dominio/medio.ts.';

-- pg_c_utf8 viene dentro de PostgreSQL 17 y pasa a minúsculas igual en
-- cualquier máquina, sin mirar el idioma de la base.
create function tesoreria.nombre_comparable(p_nombre text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select pg_catalog.replace(pg_catalog.lower(pg_catalog.regexp_replace(
           pg_catalog.normalize(p_nombre, 'NFD') collate pg_catalog.pg_c_utf8,
           '[' || tesoreria.lo_que_no_se_ve() || '̀-ͯ]', '', 'g')), 'ς', 'σ')
$$;
comment on function tesoreria.nombre_comparable(text) is 'El nombre de un medio sin mayúsculas, tildes (tampoco la de la ñ), espacios ni lo que no se ve. Es para comparar, nunca para mostrar. Da lo mismo que nombreComparable del dominio de tesorería.';

create function tesoreria.nombre_limpio(p_nombre text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select pg_catalog.regexp_replace(pg_catalog.normalize(p_nombre, 'NFC') collate pg_catalog.pg_c_utf8,
           '^[' || tesoreria.lo_que_no_se_ve() || ']+|[' || tesoreria.lo_que_no_se_ve() || ']+$', '', 'g')
$$;
comment on function tesoreria.nombre_limpio(text) is 'El nombre de un medio listo para guardar: sus tildes en una sola letra, y sin espacios ni lo que no se ve a los lados. Da lo mismo que revisarNombre del dominio de tesorería.';

revoke all on function tesoreria.lo_que_no_se_ve(), tesoreria.nombre_comparable(text), tesoreria.nombre_limpio(text) from public;

-- ---------------------------------------------------------------------------
-- 3. Los medios de fábrica de cada país y plan.
-- ---------------------------------------------------------------------------
create table tesoreria.medio_de_fabrica (
  pais_codigo text not null constraint medio_de_fabrica_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  plan_codigo text not null,
  nombre text not null,
  vigente_desde timestamptz not null,
  orden integer not null constraint medio_de_fabrica_orden_positivo check (orden > 0),
  destino text not null constraint medio_de_fabrica_destino_valido check (destino in ('caja', 'cuenta', 'aplicativo')),
  siempre_esta boolean not null default false,
  da_vuelto boolean not null default false,
  pide_numero_de_operacion boolean not null default false,
  por_confirmar_desde nucleo.importe,
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint medio_de_fabrica_nombre_valido check (
    tesoreria.nombre_comparable(nombre) <> '' and nombre = tesoreria.nombre_limpio(nombre)
    and pg_catalog.char_length(nombre) <= 60),
  constraint medio_de_fabrica_vuelto_de_la_caja check (
    da_vuelto = siempre_esta and (not siempre_esta or destino = 'caja'))
);
comment on table tesoreria.medio_de_fabrica is 'Con qué medios de cobro nace un negocio, por país y por plan. Cambiar lo de un plan es agregar una fila con su fecha: rige la última de cada nombre, y una fila inactiva lo quita. Vale para los negocios que se siembran después; los de antes no cambian. Un plan sin filas vigentes toma las del plan de fábrica.';
comment on column tesoreria.medio_de_fabrica.pais_codigo is 'El país, en ISO 3166-1 de dos letras.';
comment on column tesoreria.medio_de_fabrica.plan_codigo is 'El plan (configuracion.plan). Sin clave foránea, porque es de otro módulo: que exista lo revisa esta tabla al guardar.';
comment on column tesoreria.medio_de_fabrica.nombre is 'El nombre con que nace el medio.';
comment on column tesoreria.medio_de_fabrica.vigente_desde is 'Desde cuándo rige esta fila.';
comment on column tesoreria.medio_de_fabrica.orden is 'Su lugar al cobrar: primero el menor.';
comment on column tesoreria.medio_de_fabrica.destino is 'Dónde cae su dinero: caja, cuenta o aplicativo.';
comment on column tesoreria.medio_de_fabrica.siempre_esta is 'Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Cada plan trae uno.';
comment on column tesoreria.medio_de_fabrica.da_vuelto is 'Verdadero en el medio que da vuelto: solo el que siempre está.';
comment on column tesoreria.medio_de_fabrica.pide_numero_de_operacion is 'Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.';
comment on column tesoreria.medio_de_fabrica.por_confirmar_desde is 'Desde qué monto el cobro queda por confirmar (RF-VEN-06, ola 6). Vacío: nunca.';
comment on column tesoreria.medio_de_fabrica.moneda_codigo is 'La moneda de por_confirmar_desde.';
comment on column tesoreria.medio_de_fabrica.moneda_decimales is 'Los decimales de esa moneda (BD-07).';
comment on column tesoreria.medio_de_fabrica.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('tesoreria.medio_de_fabrica', 'catalogo');
select nucleo.prohibir_borrado('tesoreria.medio_de_fabrica');
create unique index medio_de_fabrica_unico
  on tesoreria.medio_de_fabrica (pais_codigo, plan_codigo, tesoreria.nombre_comparable(nombre), vigente_desde);

-- La lista de un plan en un momento: la última fila de cada nombre, si no lo quita.
create function tesoreria.medios_de_fabrica_de(p_pais text, p_plan text, p_en timestamptz)
returns setof tesoreria.medio_de_fabrica
language sql stable set search_path = '' as $$
  select (u.fila).* from (
    select distinct on (tesoreria.nombre_comparable(f.nombre)) f as fila
      from tesoreria.medio_de_fabrica f
     where f.pais_codigo = p_pais and f.plan_codigo = p_plan and f.vigente_desde <= p_en
     order by tesoreria.nombre_comparable(f.nombre), f.vigente_desde desc) u
   where (u.fila).estado = 'activo'
$$;
comment on function tesoreria.medios_de_fabrica_de(text, text, timestamptz) is 'Los medios de fábrica de un país y un plan que rigen en un momento: la última fila de cada nombre, sin las que lo quitan.';
revoke all on function tesoreria.medios_de_fabrica_de(text, text, timestamptz) from public;

-- Cada plan trae con qué cobrar y dar vuelto, en cada fecha en que cambia.
create function tesoreria.revisar_medios_de_fabrica() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_desde timestamptz;
begin
  if not exists (select 1 from configuracion.plan p where p.codigo = new.plan_codigo) then
    raise exception 'El plan % no existe', new.plan_codigo using errcode = '23503';
  end if;
  for v_desde in
    select distinct f.vigente_desde from tesoreria.medio_de_fabrica f
     where f.pais_codigo = new.pais_codigo and f.plan_codigo = new.plan_codigo
  loop
    if (select count(*) from tesoreria.medios_de_fabrica_de(new.pais_codigo, new.plan_codigo, v_desde) m
         where m.siempre_esta) <> 1 then
      raise exception 'Desde %, el plan % de % no trae exactamente un medio que dé vuelto y caiga en la caja',
        v_desde, new.plan_codigo, new.pais_codigo using errcode = 'CV124';
    end if;
  end loop;
  return null;
end
$$;
comment on function tesoreria.revisar_medios_de_fabrica() is 'Al final de la transacción, frena un plan que en alguna fecha no trae exactamente un medio que dé vuelto y caiga en la caja (CV124), o un plan que no existe (23503).';
revoke all on function tesoreria.revisar_medios_de_fabrica() from public;
create constraint trigger con_que_cobrar after insert or update on tesoreria.medio_de_fabrica
  deferrable initially deferred for each row execute function tesoreria.revisar_medios_de_fabrica();
create trigger identidad before update of pais_codigo, plan_codigo, vigente_desde on tesoreria.medio_de_fabrica
  for each row when (old.pais_codigo is distinct from new.pais_codigo or old.plan_codigo is distinct from new.plan_codigo
                     or old.vigente_desde is distinct from new.vigente_desde)
  execute function nucleo.rechazar_cambio_de_identidad();

-- ---------------------------------------------------------------------------
-- 4. Los medios de cada negocio.
-- ---------------------------------------------------------------------------
create table tesoreria.medio_de_cobro (
  tenant_id uuid not null,
  id uuid not null,
  nombre text not null,
  orden integer not null constraint medio_de_cobro_orden_positivo check (orden > 0),
  destino text not null constraint medio_de_cobro_destino_valido check (destino in ('caja', 'cuenta', 'aplicativo')),
  siempre_esta boolean not null default false,
  da_vuelto boolean not null default false,
  pide_numero_de_operacion boolean not null default false,
  por_confirmar_desde nucleo.importe,
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint medio_de_cobro_pkey primary key (tenant_id, id),
  constraint medio_de_cobro_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint medio_de_cobro_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint medio_de_cobro_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint medio_de_cobro_nombre_valido check (
    tesoreria.nombre_comparable(nombre) <> '' and nombre = tesoreria.nombre_limpio(nombre)
    and pg_catalog.char_length(nombre) <= 60)
);
comment on table tesoreria.medio_de_cobro is 'Los medios de cobro de cada negocio (RF-CAJ-01). Prendido es activo, apagado es inactivo, y eliminado es uno que nunca se usó y ya no se muestra. Cada cobro guarda su copia del nombre y del destino: un reporte nunca filtra los cobros por el estado de su medio. La escriben solo las puertas de tesorería.';
comment on column tesoreria.medio_de_cobro.tenant_id is 'El negocio.';
comment on column tesoreria.medio_de_cobro.id is 'UUIDv7.';
comment on column tesoreria.medio_de_cobro.nombre is 'Cómo lo llama el negocio.';
comment on column tesoreria.medio_de_cobro.orden is 'Su lugar al cobrar: primero el menor. Uno apagado conserva el suyo.';
comment on column tesoreria.medio_de_cobro.destino is 'Dónde cae su dinero: caja, cuenta o aplicativo. Solo lo que cae en la caja suma a su efectivo.';
comment on column tesoreria.medio_de_cobro.siempre_esta is 'Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Uno por negocio; no cambia.';
comment on column tesoreria.medio_de_cobro.da_vuelto is 'Verdadero en el medio que da vuelto: solo el que siempre está.';
comment on column tesoreria.medio_de_cobro.pide_numero_de_operacion is 'Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.';
comment on column tesoreria.medio_de_cobro.por_confirmar_desde is 'Desde qué monto el cobro queda por confirmar (RF-VEN-06, ola 6). Vacío: nunca.';
comment on column tesoreria.medio_de_cobro.moneda_codigo is 'La moneda de por_confirmar_desde.';
comment on column tesoreria.medio_de_cobro.moneda_decimales is 'Los decimales de esa moneda (BD-07).';
comment on column tesoreria.medio_de_cobro.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column tesoreria.medio_de_cobro.creado_por is 'Quién lo creó. Lo pone la base.';
comment on column tesoreria.medio_de_cobro.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column tesoreria.medio_de_cobro.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column tesoreria.medio_de_cobro.version is 'Sube en cada cambio de la fila. La pone la base. La que ve el dueño es la de version_de_medios.';
select nucleo.preparar_tabla('tesoreria.medio_de_cobro', 'custodia');
select nucleo.prohibir_borrado('tesoreria.medio_de_cobro');

alter table tesoreria.medio_de_cobro
  add constraint medio_de_cobro_siempre_esta check (
    da_vuelto = siempre_esta and (not siempre_esta or (destino = 'caja' and estado = 'activo'))),
  -- Dos medios no comparten lugar. Se revisa al final de cada sentencia, para
  -- que ordenar los cambie todos de una vez.
  add constraint medio_de_cobro_un_lugar exclude using btree (tenant_id with =, orden with =)
    where (estado <> 'eliminado') deferrable initially immediate;
create unique index medio_de_cobro_nombre_unico
  on tesoreria.medio_de_cobro (tenant_id, tesoreria.nombre_comparable(nombre)) where estado <> 'eliminado';
create unique index medio_de_cobro_uno_siempre_esta
  on tesoreria.medio_de_cobro (tenant_id) where siempre_esta;

-- Lo que no vuelve atrás: su marca y haberse eliminado.
create trigger lo_que_no_vuelve before update on tesoreria.medio_de_cobro
  for each row when (old.siempre_esta is distinct from new.siempre_esta
                     or (old.estado = 'eliminado' and new.estado <> 'eliminado'))
  execute function nucleo.rechazar_cambio_de_identidad();

-- ---------------------------------------------------------------------------
-- 5. La versión de los medios de un negocio, el libro de cambios y las
--    operaciones hechas.
-- ---------------------------------------------------------------------------
create table tesoreria.version_de_medios (
  tenant_id uuid not null,
  id uuid not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint version_de_medios_pkey primary key (tenant_id, id),
  constraint version_de_medios_una_por_negocio unique (tenant_id),
  constraint version_de_medios_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint version_de_medios_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint version_de_medios_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table tesoreria.version_de_medios is 'Una fila por negocio con sus medios ya sembrados. Cada cambio la traba y sube su versión: quien cambia desde una versión vieja no pisa a nadie (CV057).';
comment on column tesoreria.version_de_medios.tenant_id is 'El negocio.';
comment on column tesoreria.version_de_medios.id is 'UUIDv7.';
comment on column tesoreria.version_de_medios.creado_en is 'Cuándo se sembraron los medios. Lo pone la base.';
comment on column tesoreria.version_de_medios.creado_por is 'Quién tenía abierto el negocio al sembrarlos. Lo pone la base.';
comment on column tesoreria.version_de_medios.actualizado_en is 'Cuándo cambiaron por última vez. Lo pone la base.';
comment on column tesoreria.version_de_medios.actualizado_por is 'Quién los cambió por última vez. Lo pone la base.';
comment on column tesoreria.version_de_medios.version is 'La versión de los medios del negocio: sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('tesoreria.version_de_medios', 'custodia');
select nucleo.prohibir_borrado('tesoreria.version_de_medios');

create table tesoreria.cambio_de_medios (
  tenant_id uuid not null,
  id uuid not null,
  medio_id uuid not null,
  version_de_medios integer not null,
  tipo text not null constraint cambio_de_medios_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  rige_desde timestamptz not null,
  nombre text not null,
  orden integer not null,
  destino text not null,
  situacion text not null constraint cambio_de_medios_situacion_valida check (situacion in ('prendido', 'apagado', 'eliminado')),
  creado_en timestamptz not null,
  creado_por uuid,
  constraint cambio_de_medios_pkey primary key (tenant_id, id),
  constraint cambio_de_medios_uno_por_version unique (tenant_id, medio_id, version_de_medios),
  constraint cambio_de_medios_medio_fkey foreign key (tenant_id, medio_id)
    references tesoreria.medio_de_cobro (tenant_id, id) on delete restrict,
  constraint cambio_de_medios_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint cambio_de_medios_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table tesoreria.cambio_de_medios is 'El libro de los medios: cómo quedó cada medio después de cada cambio y desde cuándo (RNF-CFG-02). En una fecha rige la última fila de cada medio con rige_desde hasta esa fecha.';
comment on column tesoreria.cambio_de_medios.tenant_id is 'El negocio.';
comment on column tesoreria.cambio_de_medios.id is 'UUIDv7.';
comment on column tesoreria.cambio_de_medios.medio_id is 'El medio que cambió.';
comment on column tesoreria.cambio_de_medios.version_de_medios is 'La versión de los medios del negocio que dejó este cambio.';
comment on column tesoreria.cambio_de_medios.tipo is 'Qué se hizo: sembrar, agregar, renombrar, prender, apagar, mover, eliminar u ordenar.';
comment on column tesoreria.cambio_de_medios.rige_desde is 'Desde cuándo rige. Se toma con la versión ya trabada: sigue el orden de las versiones, y creado_en, que es el comienzo de la transacción, no siempre.';
comment on column tesoreria.cambio_de_medios.nombre is 'El nombre que quedó.';
comment on column tesoreria.cambio_de_medios.orden is 'El lugar que quedó.';
comment on column tesoreria.cambio_de_medios.destino is 'Dónde quedó cayendo su dinero.';
comment on column tesoreria.cambio_de_medios.situacion is 'Cómo quedó: prendido, apagado o eliminado.';
comment on column tesoreria.cambio_de_medios.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column tesoreria.cambio_de_medios.creado_por is 'Quién hizo el cambio. Lo pone la base.';
select nucleo.preparar_tabla('tesoreria.cambio_de_medios', 'libro');

-- Qué medios ya se usaron. Va en su propio libro y no en una columna del medio:
-- dos ventas que estrenan el mismo medio a la vez anotan cada una su fila y
-- ninguna espera a la otra.
create table tesoreria.uso_de_medio (
  tenant_id uuid not null,
  id uuid not null,
  medio_id uuid not null,
  creado_en timestamptz not null,
  creado_por uuid,
  constraint uso_de_medio_pkey primary key (tenant_id, id),
  constraint uso_de_medio_medio_fkey foreign key (tenant_id, medio_id)
    references tesoreria.medio_de_cobro (tenant_id, id) on delete restrict,
  constraint uso_de_medio_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint uso_de_medio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table tesoreria.uso_de_medio is 'Que un medio ya se usó, y por eso no se elimina. Se anota solo la primera vez; si varias operaciones lo estrenan a la vez, cada una deja su fila. No cuenta los cobros: eso es de cada módulo que cobra o paga.';
comment on column tesoreria.uso_de_medio.tenant_id is 'El negocio.';
comment on column tesoreria.uso_de_medio.id is 'UUIDv7.';
comment on column tesoreria.uso_de_medio.medio_id is 'El medio que se usó.';
comment on column tesoreria.uso_de_medio.creado_en is 'Cuándo se usó por primera vez. Lo pone la base.';
comment on column tesoreria.uso_de_medio.creado_por is 'Quién lo usó. Lo pone la base.';
select nucleo.preparar_tabla('tesoreria.uso_de_medio', 'libro');
create index uso_de_medio_medio on tesoreria.uso_de_medio (tenant_id, medio_id);

-- Un medio usado no se elimina y uno eliminado no se usa, aunque una puerta se
-- equivoque.
create function tesoreria.frenar_eliminar_usado() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = new.tenant_id and u.medio_id = new.id) then
    raise exception 'Este medio de cobro ya se usó: se apaga, no se elimina' using errcode = 'CV123';
  end if;
  return new;
end
$$;
comment on function tesoreria.frenar_eliminar_usado() is 'Frena eliminar un medio que ya se usó (CV123).';
create trigger usado_no_se_elimina before update of estado on tesoreria.medio_de_cobro
  for each row when (new.estado = 'eliminado' and old.estado <> 'eliminado')
  execute function tesoreria.frenar_eliminar_usado();

create function tesoreria.frenar_usar_eliminado() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from tesoreria.medio_de_cobro m
              where m.tenant_id = new.tenant_id and m.id = new.medio_id and m.estado = 'eliminado') then
    raise exception 'El medio de cobro no existe en este negocio' using errcode = 'CV043';
  end if;
  return new;
end
$$;
comment on function tesoreria.frenar_usar_eliminado() is 'Frena anotar el uso de un medio eliminado (CV043).';
create trigger eliminado_no_se_usa before insert on tesoreria.uso_de_medio
  for each row execute function tesoreria.frenar_usar_eliminado();
revoke all on function tesoreria.frenar_eliminar_usado(), tesoreria.frenar_usar_eliminado() from public;

create table tesoreria.operacion (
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
  constraint operacion_unica unique (tenant_id, op_id),
  constraint operacion_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint operacion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint operacion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table tesoreria.operacion is 'Cada operación de tesorería ya hecha en un negocio, por su op_id: repetirla responde lo mismo y no hace nada (principio 7).';
comment on column tesoreria.operacion.tenant_id is 'El negocio.';
comment on column tesoreria.operacion.id is 'UUIDv7.';
comment on column tesoreria.operacion.op_id is 'El número de la operación, que manda el cliente.';
comment on column tesoreria.operacion.tipo is 'Qué operación, por ejemplo renombrar.';
comment on column tesoreria.operacion.huella is 'El resumen sha256 de lo pedido: el mismo op_id con otro contenido es CV051.';
comment on column tesoreria.operacion.resultado is 'Lo que respondió: identificadores y versiones.';
comment on column tesoreria.operacion.creado_en is 'Cuándo se hizo. Lo pone la base.';
comment on column tesoreria.operacion.creado_por is 'Quién la hizo. Lo pone la base.';
comment on column tesoreria.operacion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column tesoreria.operacion.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column tesoreria.operacion.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('tesoreria.operacion', 'custodia');
select nucleo.prohibir_borrado('tesoreria.operacion');

-- ---------------------------------------------------------------------------
-- 6. El permiso: solo el dueño cambia los medios (RF-NEG-05). Verlos no pide
--    permiso: basta ser integrante.
-- ---------------------------------------------------------------------------
insert into identidad.permiso (codigo, clave_de_texto) values
  ('tesoreria.medios_de_cobro', 'identidad.permisos.tesoreria_medios_de_cobro');
insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, solo_su_local) values
  ('dueno', 'tesoreria.medios_de_cobro', false);

-- reemplaza: identidad.exigir_permiso (20261212090000_integrantes.sql) pasa a
-- ser puerta: así tesorería pregunta por un permiso sin leer las membresías,
-- los roles ni las sesiones. Cambia solo security definer y su dueño; el
-- cuerpo es el mismo, y quienes ya la llamaban son puertas del mismo dueño.
alter function identidad.exigir_permiso(text, uuid, boolean, uuid, boolean) security definer;
select nucleo.preparar_puerta('identidad.exigir_permiso(text, uuid, boolean, uuid, boolean)');
comment on function identidad.exigir_permiso(text, uuid, boolean, uuid, boolean) is 'La pregunta del permiso, para las puertas de identidad y de los módulos que la usan; la aplicación no la ejecuta. Sin membresía vigente, CV090; sin el permiso (o sin él en todo el negocio, si se pide), CV044; con el permiso solo en otro local, CV043; para lo que da acceso con un permiso grave, sin el segundo paso de la sesión, CV088. Devuelve la membresía de quien actúa.';

-- ---------------------------------------------------------------------------
-- 7. Lo que usan las puertas de tesorería, tabla por tabla.
-- ---------------------------------------------------------------------------
grant usage on schema nucleo, identidad, configuracion, tesoreria to coddvisor_puertas_tesoreria;
grant select, insert, update on tesoreria.medio_de_cobro, tesoreria.version_de_medios to coddvisor_puertas_tesoreria;
grant select, insert on tesoreria.cambio_de_medios, tesoreria.uso_de_medio, tesoreria.operacion to coddvisor_puertas_tesoreria;
grant select on tesoreria.medio_de_fabrica to coddvisor_puertas_tesoreria;
grant execute on function
  configuracion.plan_vigente(timestamptz),
  identidad.exigir_permiso(text, uuid, boolean, uuid, boolean),
  identidad.membresia_vigente(),
  nucleo.actor_actual(),
  nucleo.contexto_firmado(),
  nucleo.cuenta_actual(),
  nucleo.tenant_actual(),
  nucleo.uuid_nuevo(),
  tesoreria.lo_que_no_se_ve(),
  tesoreria.medios_de_fabrica_de(text, text, timestamptz),
  tesoreria.nombre_comparable(text),
  tesoreria.nombre_limpio(text)
  to coddvisor_puertas_tesoreria;
-- Del plan del negocio, cuál es, por su puerta. Del negocio, solo su país: la razón social y
-- el identificador tributario no los lee tesorería.
grant select (tenant_id, id, pais_codigo, creado_en, estado) on nucleo.empresa to coddvisor_puertas_tesoreria;

-- ---------------------------------------------------------------------------
-- 8. Sembrar los medios de un negocio.
-- ---------------------------------------------------------------------------
create function tesoreria.revisar_aislamiento() returns void
language plpgsql stable set search_path = '' as $$
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Tesorería corre en read committed' using errcode = 'CV055';
  end if;
end
$$;
comment on function tesoreria.revisar_aislamiento() is 'Frena una puerta que escribe fuera de read committed (CV055): después de esperar un candado tiene que ver lo que dejó el otro.';

create function tesoreria.anotar_en_el_libro(p_tipo text, p_version integer, p_medios uuid[]) returns void
language plpgsql set search_path = '' as $$
declare
  -- La misma hora para todos los medios de un cambio.
  v_ahora timestamptz := pg_catalog.clock_timestamp();
begin
  insert into tesoreria.cambio_de_medios
    (tenant_id, id, medio_id, version_de_medios, tipo, rige_desde, nombre, orden, destino, situacion)
  select m.tenant_id, nucleo.uuid_nuevo(), m.id, p_version, p_tipo, v_ahora, m.nombre, m.orden, m.destino,
         case m.estado when 'activo' then 'prendido' when 'inactivo' then 'apagado' else 'eliminado' end
    from tesoreria.medio_de_cobro m
   where m.tenant_id = nucleo.tenant_actual() and m.id = any (p_medios);
end
$$;
comment on function tesoreria.anotar_en_el_libro(text, integer, uuid[]) is 'Anexa al libro cómo quedaron esos medios del negocio abierto. Se llama con la versión ya trabada y los medios ya cambiados.';
revoke all on function tesoreria.revisar_aislamiento(), tesoreria.anotar_en_el_libro(text, integer, uuid[]) from public;
grant execute on function tesoreria.revisar_aislamiento(), tesoreria.anotar_en_el_libro(text, integer, uuid[])
  to coddvisor_puertas_tesoreria;

create function tesoreria.sembrar_medios() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pais text;
  v_plan text;
  v_de_fabrica text;
  v_version integer;
  v_medios uuid[];
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  -- Se llama cada vez que alguien entra al negocio: si ya tiene sus medios, no
  -- espera a quien los esté cambiando.
  select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant;
  if found then
    return v_version;
  end if;
  perform tesoreria.revisar_aislamiento();
  -- Dos siembras a la vez: la segunda espera aquí, y después no hace nada.
  insert into tesoreria.version_de_medios (tenant_id, id) values (v_tenant, nucleo.uuid_nuevo())
    on conflict (tenant_id) do nothing returning version into v_version;
  if v_version is null then
    select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant;
    return v_version;
  end if;

  select e.pais_codigo into v_pais from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  select p.codigo, p.de_fabrica into v_plan, v_de_fabrica from configuracion.plan_vigente() p;
  if not exists (select 1 from tesoreria.medios_de_fabrica_de(v_pais, v_plan, pg_catalog.now())) then
    v_plan := v_de_fabrica;
  end if;

  with nacidos as (
    insert into tesoreria.medio_de_cobro
      (tenant_id, id, nombre, orden, destino, siempre_esta, da_vuelto, pide_numero_de_operacion,
       por_confirmar_desde, moneda_codigo, moneda_decimales)
    select v_tenant, nucleo.uuid_nuevo(), f.nombre, pg_catalog.row_number() over (order by f.orden, f.nombre),
           f.destino, f.siempre_esta, f.da_vuelto, f.pide_numero_de_operacion, f.por_confirmar_desde,
           f.moneda_codigo, f.moneda_decimales
      from tesoreria.medios_de_fabrica_de(v_pais, v_plan, pg_catalog.now()) f
    returning id
  )
  select pg_catalog.array_agg(n.id) into v_medios from nacidos n;
  if v_medios is null then
    raise exception 'El país % no trae medios de cobro de fábrica', v_pais using errcode = 'CV125';
  end if;
  perform tesoreria.anotar_en_el_libro('sembrar', v_version, v_medios);
  return v_version;
end
$$;
comment on function tesoreria.sembrar_medios() is 'Le da al negocio abierto los medios de fábrica de su país y de su plan, prendidos y en orden, y devuelve la versión de sus medios. Un plan sin medios propios toma los del plan de fábrica. Repetirla no cambia nada. La llama el servidor en la misma transacción que abre el negocio, o la primera vez que se elige uno que ya existía: por eso basta ser integrante (CV090). Sin medios de fábrica en el país, CV125.';
select nucleo.preparar_puerta('tesoreria.sembrar_medios()');
grant execute on function tesoreria.sembrar_medios() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- 9. Leer los medios, y avisar que uno se usó.
-- ---------------------------------------------------------------------------
create function tesoreria.medios()
returns table (id uuid, nombre text, destino text, orden integer, prendido boolean,
               siempre_esta boolean, da_vuelto boolean, version integer)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select m.id, m.nombre, m.destino, m.orden, m.estado = 'activo', m.siempre_esta, m.da_vuelto, v.version
      from tesoreria.medio_de_cobro m
      join tesoreria.version_de_medios v on v.tenant_id = m.tenant_id
     where m.tenant_id = nucleo.tenant_actual() and m.estado <> 'eliminado'
     order by m.orden, m.id;
end
$$;
comment on function tesoreria.medios() is 'Los medios del negocio abierto que no están eliminados, en su orden: su id, su nombre, dónde cae su dinero, si está prendido, si siempre está y si da vuelto, cada uno con la versión de los medios del negocio, que se manda para cambiarlos. Al cobrar salen solo los prendidos. Para todo integrante (CV090).';

create function tesoreria.medio(p_id uuid)
returns table (id uuid, nombre text, destino text, orden integer, prendido boolean,
               siempre_esta boolean, da_vuelto boolean, version integer)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nombre, m.destino, m.orden, m.prendido, m.siempre_esta, m.da_vuelto, m.version
    from tesoreria.medios() m where m.id = p_id
$$;
comment on function tesoreria.medio(uuid) is 'Un medio del negocio abierto por su id, también uno apagado, con lo mismo que tesoreria.medios(). Uno eliminado o de otro negocio no da ninguna fila.';

-- Uno que ya se usó nunca se elimina: se lee sin trabar nada. Al estrenarlo se
-- traba en modo compartido: frena solo a quien lo quiera eliminar, nunca a otra
-- venta ni al dueño que lo renombra, lo apaga o lo ordena.
create function tesoreria.marcar_medio_usado(p_id uuid)
returns table (nombre text, destino text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  perform tesoreria.revisar_aislamiento();
  if not exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = v_tenant and u.medio_id = p_id) then
    perform 1 from tesoreria.medio_de_cobro m
      where m.tenant_id = v_tenant and m.id = p_id and m.estado <> 'eliminado' for key share;
    if not found then
      raise exception 'El medio de cobro no existe en este negocio' using errcode = 'CV043';
    end if;
    insert into tesoreria.uso_de_medio (tenant_id, id, medio_id) values (v_tenant, nucleo.uuid_nuevo(), p_id);
  end if;
  return query select m.nombre, m.destino from tesoreria.medio_de_cobro m
    where m.tenant_id = v_tenant and m.id = p_id;
end
$$;
comment on function tesoreria.marcar_medio_usado(uuid) is 'La llama quien cobra o paga con un medio, en su misma transacción: anota que ya se usó (desde ahí no se elimina) y entrega el nombre y el destino que esa operación guarda como copia. Acepta uno apagado, porque una caja sin red pudo cobrar con él. Uno eliminado o de otro negocio es CV043. No cambia la versión de los medios. No la ejecuta la aplicación: solo las puertas que cobran o pagan, que ya revisaron su propio permiso. Cada una suma aquí su rol.';

select nucleo.preparar_puerta('tesoreria.medios()');
select nucleo.preparar_puerta('tesoreria.medio(uuid)');
select nucleo.preparar_puerta('tesoreria.marcar_medio_usado(uuid)');
grant execute on function tesoreria.medios(), tesoreria.medio(uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- 10. Cambiar los medios. Toda puerta empieza por empezar_cambio y termina por
--     terminar_cambio: el permiso, la operación ya hecha, la versión con su
--     candado y, recién entonces, la regla de cada una.
-- ---------------------------------------------------------------------------
create function tesoreria.huella(p_pedido jsonb) returns text
language sql immutable set search_path = '' as $$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_pedido::text, 'UTF8')), 'hex')
$$;
comment on function tesoreria.huella(jsonb) is 'El resumen de lo pedido en una operación. No guarda datos de personas: no lleva el secreto de la base.';

create function tesoreria.empezar_cambio(p_op_id uuid, p_tipo text, p_version integer, p_pedido jsonb)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_tipo text;
  v_huella text;
  v_resultado jsonb;
  v_version integer;
begin
  -- Los medios son de todo el negocio: no basta tener el permiso en un local.
  -- Se pregunta dos veces: aquí, para que nadie sin permiso trabe nada, y con
  -- los candados ya tomados, por si se lo quitaron mientras esperaba.
  perform identidad.exigir_permiso('tesoreria.medios_de_cobro', null, true, null, false);
  perform tesoreria.revisar_aislamiento();
  if p_op_id is null then
    raise exception 'Cambiar un medio pide su op_id' using errcode = '22004';
  end if;
  -- La misma operación dos veces a la vez: la segunda espera a la primera.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('tesoreria.operacion|' || v_tenant::text || '|' || p_op_id::text, 0));
  select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant for update;
  if not found then
    raise exception 'El negocio todavía no tiene sus medios de cobro' using errcode = 'CV125';
  end if;
  perform identidad.exigir_permiso('tesoreria.medios_de_cobro', null, true, null, false);
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from tesoreria.operacion o
    where o.tenant_id = v_tenant and o.op_id = p_op_id;
  if found then
    if v_tipo <> p_tipo or v_huella <> tesoreria.huella(p_pedido) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_resultado;
  end if;
  if p_version is distinct from v_version then
    raise exception 'Los medios de cobro cambiaron desde que se abrieron' using errcode = 'CV057';
  end if;
  return null;
end
$$;
comment on function tesoreria.empezar_cambio(uuid, text, integer, jsonb) is 'Lo primero de toda puerta que cambia los medios: el permiso en todo el negocio (CV044, CV090), antes y después de trabar la versión (sin medios sembrados, CV125); si la operación ya se hizo (devuelve lo que respondió; con otros datos, CV051), y si la versión es la que se vio (CV057). Devuelve vacío si hay que hacer el cambio.';

-- Sin medios que cambiaron, la versión no sube: dejar algo como estaba no
-- obliga a otro dueño a volver a mirar.
create function tesoreria.terminar_cambio(p_op_id uuid, p_tipo text, p_pedido jsonb, p_medios uuid[])
returns integer
language plpgsql set search_path = '' as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_version integer;
begin
  if pg_catalog.cardinality(p_medios) > 0 then
    -- El disparador de sellos sube la versión y pone quién y cuándo.
    update tesoreria.version_de_medios v set actualizado_en = pg_catalog.now()
      where v.tenant_id = v_tenant returning v.version into v_version;
    perform tesoreria.anotar_en_el_libro(p_tipo, v_version, p_medios);
  else
    select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant;
  end if;
  insert into tesoreria.operacion (tenant_id, id, op_id, tipo, huella, resultado)
    values (v_tenant, nucleo.uuid_nuevo(), p_op_id, p_tipo, tesoreria.huella(p_pedido),
            pg_catalog.jsonb_build_object('version', v_version, 'medios', pg_catalog.to_jsonb(p_medios)));
  return v_version;
end
$$;
comment on function tesoreria.terminar_cambio(uuid, text, jsonb, uuid[]) is 'Lo último de toda puerta que cambia los medios: sube la versión, anexa al libro cómo quedaron los que cambiaron y anota la operación. Devuelve la versión que quedó. Sin medios que cambiaron, solo anota la operación.';

create function tesoreria.trabar_medio(p_id uuid) returns tesoreria.medio_de_cobro
language plpgsql set search_path = '' as $$
declare
  v_medio tesoreria.medio_de_cobro;
begin
  select m.* into v_medio from tesoreria.medio_de_cobro m
    where m.tenant_id = nucleo.tenant_actual() and m.id = p_id and m.estado <> 'eliminado' for no key update;
  if not found then
    raise exception 'El medio de cobro no existe en este negocio' using errcode = 'CV043';
  end if;
  return v_medio;
end
$$;
comment on function tesoreria.trabar_medio(uuid) is 'Un medio del negocio abierto, trabado para cambiarlo, sin frenar a quien cobra con él. Uno eliminado o de otro negocio es CV043: uno eliminado no vuelve.';

create function tesoreria.revisar_nombre(p_nombre text, p_propio uuid) returns text
language plpgsql stable set search_path = '' as $$
declare
  v_limpio text := tesoreria.nombre_limpio(coalesce(p_nombre, ''));
  v_comparable text := tesoreria.nombre_comparable(v_limpio);
  v_otro uuid;
begin
  if v_comparable = '' then
    raise exception 'El medio de cobro necesita un nombre' using errcode = 'CV120', detail = 'vacio';
  end if;
  if pg_catalog.char_length(v_limpio) > 60 then
    raise exception 'El nombre del medio de cobro es muy largo' using errcode = 'CV120', detail = 'largo';
  end if;
  select m.id into v_otro from tesoreria.medio_de_cobro m
    where m.tenant_id = nucleo.tenant_actual() and m.estado <> 'eliminado'
      and tesoreria.nombre_comparable(m.nombre) = v_comparable and m.id is distinct from p_propio;
  if found then
    raise exception 'Otro medio de cobro ya se llama así' using errcode = 'CV121', detail = v_otro::text;
  end if;
  return v_limpio;
end
$$;
comment on function tesoreria.revisar_nombre(text, uuid) is 'El nombre listo para guardar. Si no se ve o pasa de 60 letras, CV120; si otro medio del negocio, también uno apagado, ya se llama así, CV121 con su id. p_propio es el medio que se renombra.';

create function tesoreria.revisar_destino(p_destino text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_destino is null or p_destino not in ('caja', 'cuenta', 'aplicativo') then
    raise exception 'El dinero no cae en %', p_destino using errcode = '22023';
  end if;
end
$$;
comment on function tesoreria.revisar_destino(text) is 'Rechaza (22023) un destino que no es la caja, una cuenta ni un aplicativo.';

revoke all on function
  tesoreria.huella(jsonb),
  tesoreria.empezar_cambio(uuid, text, integer, jsonb),
  tesoreria.terminar_cambio(uuid, text, jsonb, uuid[]),
  tesoreria.trabar_medio(uuid),
  tesoreria.revisar_nombre(text, uuid),
  tesoreria.revisar_destino(text)
  from public;
grant execute on function
  tesoreria.huella(jsonb),
  tesoreria.empezar_cambio(uuid, text, integer, jsonb),
  tesoreria.terminar_cambio(uuid, text, jsonb, uuid[]),
  tesoreria.trabar_medio(uuid),
  tesoreria.revisar_nombre(text, uuid),
  tesoreria.revisar_destino(text)
  to coddvisor_puertas_tesoreria;

create function tesoreria.agregar_medio(p_op_id uuid, p_version integer, p_nombre text, p_destino text)
returns table (id uuid, version integer)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'nombre', p_nombre, 'destino', p_destino);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'agregar', p_version, v_pedido);
  v_id uuid := nucleo.uuid_nuevo();
  v_nombre text;
begin
  if v_hecha is not null then
    return query select (v_hecha -> 'medios' ->> 0)::uuid, (v_hecha ->> 'version')::integer;
    return;
  end if;
  perform tesoreria.revisar_destino(p_destino);
  v_nombre := tesoreria.revisar_nombre(p_nombre, null);
  -- Al final de los que hay, en la moneda del que siempre está.
  insert into tesoreria.medio_de_cobro (tenant_id, id, nombre, orden, destino, moneda_codigo, moneda_decimales)
    select m.tenant_id, v_id, v_nombre,
           (select pg_catalog.max(o.orden) + 1 from tesoreria.medio_de_cobro o
             where o.tenant_id = m.tenant_id and o.estado <> 'eliminado'),
           p_destino, m.moneda_codigo, m.moneda_decimales
      from tesoreria.medio_de_cobro m
     where m.tenant_id = nucleo.tenant_actual() and m.siempre_esta;
  return query select v_id, tesoreria.terminar_cambio(p_op_id, 'agregar', v_pedido, array[v_id]);
end
$$;
comment on function tesoreria.agregar_medio(uuid, integer, text, text) is 'El dueño agrega un medio con su nombre y dónde cae su dinero (caja, cuenta o aplicativo). Nace prendido y al final. Devuelve su id y la versión que quedó. Errores: CV044, CV051, CV057, CV120, CV121 y 22023.';

create function tesoreria.renombrar_medio(p_op_id uuid, p_version integer, p_id uuid, p_nombre text)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id, 'nombre', p_nombre);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'renombrar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
  v_nombre text;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  v_nombre := tesoreria.revisar_nombre(p_nombre, p_id);
  if v_nombre = v_medio.nombre then
    return tesoreria.terminar_cambio(p_op_id, 'renombrar', v_pedido, '{}');
  end if;
  update tesoreria.medio_de_cobro m set nombre = v_nombre where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'renombrar', v_pedido, array[p_id]);
end
$$;
comment on function tesoreria.renombrar_medio(uuid, integer, uuid, text) is 'El dueño cambia el nombre de un medio, también del que siempre está. Rige para los cobros que siguen: los de antes guardan su copia. Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV120 y CV121.';

create function tesoreria.prender_medio(p_op_id uuid, p_version integer, p_id uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'prender', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.estado = 'activo' then
    return tesoreria.terminar_cambio(p_op_id, 'prender', v_pedido, '{}');
  end if;
  update tesoreria.medio_de_cobro m set estado = 'activo' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'prender', v_pedido, array[p_id]);
end
$$;
comment on function tesoreria.prender_medio(uuid, integer, uuid) is 'El dueño prende un medio apagado: vuelve a salir al cobrar, en su lugar. Uno eliminado no vuelve (CV043). Devuelve la versión que quedó. Errores: CV043, CV044, CV051 y CV057.';

create function tesoreria.apagar_medio(p_op_id uuid, p_version integer, p_id uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'apagar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.siempre_esta then
    raise exception 'Este medio de cobro siempre está: no se apaga' using errcode = 'CV122';
  end if;
  if v_medio.estado = 'inactivo' then
    return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, '{}');
  end if;
  update tesoreria.medio_de_cobro m set estado = 'inactivo' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, array[p_id]);
end
$$;
comment on function tesoreria.apagar_medio(uuid, integer, uuid) is 'El dueño apaga un medio: deja de salir al cobrar y conserva su lugar y su nombre. El que siempre está no se apaga (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057 y CV122.';

create function tesoreria.mover_medio(p_op_id uuid, p_version integer, p_id uuid, p_destino text)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id, 'destino', p_destino);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'mover', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform tesoreria.revisar_destino(p_destino);
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.destino = p_destino then
    return tesoreria.terminar_cambio(p_op_id, 'mover', v_pedido, '{}');
  end if;
  if v_medio.siempre_esta then
    raise exception 'El dinero de este medio de cobro cae siempre en la caja' using errcode = 'CV122';
  end if;
  update tesoreria.medio_de_cobro m set destino = p_destino where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'mover', v_pedido, array[p_id]);
end
$$;
comment on function tesoreria.mover_medio(uuid, integer, uuid, text) is 'El dueño cambia dónde cae el dinero de un medio. Rige para los cobros que siguen. El que siempre está no sale de la caja (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV122 y 22023.';

select nucleo.preparar_puerta('tesoreria.agregar_medio(uuid, integer, text, text)');
select nucleo.preparar_puerta('tesoreria.renombrar_medio(uuid, integer, uuid, text)');
select nucleo.preparar_puerta('tesoreria.prender_medio(uuid, integer, uuid)');
select nucleo.preparar_puerta('tesoreria.apagar_medio(uuid, integer, uuid)');
select nucleo.preparar_puerta('tesoreria.mover_medio(uuid, integer, uuid, text)');
grant execute on function
  tesoreria.agregar_medio(uuid, integer, text, text),
  tesoreria.renombrar_medio(uuid, integer, uuid, text),
  tesoreria.prender_medio(uuid, integer, uuid),
  tesoreria.apagar_medio(uuid, integer, uuid),
  tesoreria.mover_medio(uuid, integer, uuid, text)
  to coddvisor_app;

create function tesoreria.eliminar_medio(p_op_id uuid, p_version integer, p_id uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'eliminar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.siempre_esta then
    raise exception 'Este medio de cobro siempre está: no se elimina' using errcode = 'CV122';
  end if;
  -- Si alguien lo está estrenando, aquí se espera a que termine; y quien llegue
  -- después a usarlo espera a este cambio (marcar_medio_usado).
  perform 1 from tesoreria.medio_de_cobro m
    where m.tenant_id = v_medio.tenant_id and m.id = p_id for update;
  if exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = v_medio.tenant_id and u.medio_id = p_id) then
    raise exception 'Este medio de cobro ya se usó: se apaga, no se elimina' using errcode = 'CV123';
  end if;
  update tesoreria.medio_de_cobro m set estado = 'eliminado' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'eliminar', v_pedido, array[p_id]);
end
$$;
comment on function tesoreria.eliminar_medio(uuid, integer, uuid) is 'El dueño elimina un medio que nunca se usó: la fila queda, deja de mostrarse, suelta su nombre y no vuelve. Uno que ya se usó no se elimina (CV123): la pantalla ofrece apagarlo. El que siempre está, tampoco (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV122 y CV123.';

create function tesoreria.ordenar_medios(p_op_id uuid, p_version integer, p_ids uuid[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medios', pg_catalog.to_jsonb(p_ids));
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'ordenar', p_version, v_pedido);
  v_medios uuid[];
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  -- Todos los que no están eliminados, cada uno una vez: así uno apagado
  -- también tiene su lugar para cuando vuelva.
  if (select pg_catalog.array_agg(m.id order by m.id) from tesoreria.medio_de_cobro m
       where m.tenant_id = v_tenant and m.estado <> 'eliminado')
     is distinct from (select pg_catalog.array_agg(x.id order by x.id) from pg_catalog.unnest(p_ids) x(id)) then
    raise exception 'El orden nuevo nombra cada medio de cobro del negocio una sola vez' using errcode = '22023';
  end if;
  with ordenados as (
    update tesoreria.medio_de_cobro m set orden = x.lugar
      from pg_catalog.unnest(p_ids) with ordinality x(id, lugar)
     where m.tenant_id = v_tenant and m.id = x.id and m.orden <> x.lugar
    returning m.id
  )
  select coalesce(pg_catalog.array_agg(o.id), '{}') into v_medios from ordenados o;
  return tesoreria.terminar_cambio(p_op_id, 'ordenar', v_pedido, v_medios);
end
$$;
comment on function tesoreria.ordenar_medios(uuid, integer, uuid[]) is 'El dueño ordena cómo salen los medios al cobrar: la lista trae todos los que no están eliminados, también los apagados, cada uno una vez (si no, 22023). Devuelve la versión que quedó. Errores: CV044, CV051, CV057 y 22023.';

select nucleo.preparar_puerta('tesoreria.eliminar_medio(uuid, integer, uuid)');
select nucleo.preparar_puerta('tesoreria.ordenar_medios(uuid, integer, uuid[])');
grant execute on function
  tesoreria.eliminar_medio(uuid, integer, uuid),
  tesoreria.ordenar_medios(uuid, integer, uuid[])
  to coddvisor_app;
