-- El módulo terceros, mínimo (RNF-PRI-01). Plan:
-- arquitectura/funciones/2026-12-11-gastos-y-compras, decisión D7.
--
-- Nace el esquema terceros con su rol de puertas y una tabla: a quién le paga
-- o le vende el negocio, por su nombre. El nombre puede ser de una persona: va
-- aquí, en una fila que se puede olvidar, y nunca dentro de un libro. Hoy lo
-- usan solo las puertas de tesorería; la ficha completa de clientes y
-- proveedores llega con Productos y con el fiado.
--
-- Errores propios (el bloque CV160 a CV169 es de terceros):
--   CV160  el nombre no sirve: no tiene nada que se vea, o pasa de 120 caracteres
-- Usa también CV090.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. El esquema y su rol de puertas (BD-14).
-- ---------------------------------------------------------------------------
create schema terceros;
comment on schema terceros is 'El módulo terceros: a quién le paga o le vende el negocio. Sus nombres pueden ser de una persona y se pueden olvidar. Solo lo usan las puertas de otros módulos.';
-- Ni la aplicación ni el rol de los libros entran: los nombres salen solo por
-- las puertas (02, «Lo que sale solo por una puerta»).

-- El rol es del clúster: se crea si falta y, si ya existe, se exige que no
-- tenga permisos de más, como en 20261215090000_puertas_con_dueno.sql.
do $$
declare
  v_rol constant text := 'coddvisor_puertas_terceros';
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
comment on role coddvisor_puertas_terceros is 'Dueño de las puertas de terceros. No entra, no se salta la seguridad por fila y no borra; tiene solo lo que usan sus puertas, tabla por tabla.';
grant coddvisor_puertas_terceros to current_user;

-- ---------------------------------------------------------------------------
-- 2. El nombre: cómo se guarda y cómo se compara.
-- ---------------------------------------------------------------------------
-- Para guardar: sus tildes en una sola letra y sin espacios de más. Los
-- espacios y lo que no se ve van escritos como rangos, sin \s, que depende del
-- idioma de la base: así da lo mismo en cualquier base (revisión de base, T7).
create function terceros.nombre_limpio(p_nombre text) returns text
language sql immutable parallel safe set search_path = pg_catalog, pg_temp as $$
  select pg_catalog.btrim(pg_catalog.regexp_replace(
           pg_catalog.regexp_replace(
             pg_catalog.regexp_replace(pg_catalog.normalize(p_nombre, 'NFC'),
               '[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]', ' ', 'g'),
             '[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]', '', 'g'),
           ' {2,}', ' ', 'g'), ' ')
$$;
comment on function terceros.nombre_limpio(text) is 'El nombre listo para guardar: sus tildes en una sola letra, todo espacio como un espacio común, sin lo que no se ve (controles, anchos cero, marcas de dirección) y sin espacios a los lados ni repetidos.';

-- Para comparar: sin mayúsculas, tildes (tampoco la de la ñ) ni espacios de
-- más. pg_c_utf8 pasa a minúsculas igual en cualquier máquina.
create function terceros.nombre_comparable(p_nombre text) returns text
language sql immutable parallel safe set search_path = pg_catalog, pg_temp as $$
  select pg_catalog.lower(pg_catalog.regexp_replace(
           pg_catalog.normalize(terceros.nombre_limpio(p_nombre), 'NFD') collate pg_catalog.pg_c_utf8,
           '[̀-ͯ]', '', 'g'))
$$;
comment on function terceros.nombre_comparable(text) is 'El nombre sin mayúsculas, tildes ni espacios de más. Es para comparar y buscar, nunca para mostrar.';
revoke all on function terceros.nombre_limpio(text), terceros.nombre_comparable(text) from public;

-- ---------------------------------------------------------------------------
-- 3. La tabla.
-- ---------------------------------------------------------------------------
create table terceros.tercero (
  tenant_id uuid not null,
  id uuid not null,
  nombre text,
  nombre_comparable text collate "C",
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint tercero_pkey primary key (tenant_id, id),
  constraint tercero_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint tercero_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint tercero_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  -- Mientras no se olvida, tiene su nombre; olvidado, ya no tiene ninguno.
  constraint tercero_nombre_u_olvido check (
    (olvidado_en is null and nombre is not null and nombre_comparable is not null
       and nombre_comparable <> '' and pg_catalog.char_length(nombre) <= 120)
    or (olvidado_en is not null and nombre is null and nombre_comparable is null))
);
comment on table terceros.tercero is 'A quién le paga o le vende el negocio (RNF-PRI-01). El nombre puede ser de una persona: olvidarla vacía su nombre y deja la fila eliminado, y los pagos que la nombraban siguen con su id. La escriben solo sus puertas.';
comment on column terceros.tercero.tenant_id is 'El negocio.';
comment on column terceros.tercero.id is 'UUIDv7.';
comment on column terceros.tercero.nombre is '[personal] El nombre, como se escribió la primera vez. Vacío si se olvidó.';
comment on column terceros.tercero.nombre_comparable is '[personal] El nombre sin mayúsculas, tildes ni espacios de más, para no repetirlo y para sugerirlo. Vacío si se olvidó.';
comment on column terceros.tercero.olvidado_en is 'Cuándo se olvidó a la persona. Vacío mientras no.';
comment on column terceros.tercero.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column terceros.tercero.creado_por is 'Quién lo anotó. Lo pone la base.';
comment on column terceros.tercero.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column terceros.tercero.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column terceros.tercero.version is 'Sube en cada cambio de la fila. La pone la base.';
alter table terceros.tercero alter column nombre set statistics 0;
alter table terceros.tercero alter column nombre_comparable set statistics 0;
select nucleo.preparar_tabla('terceros.tercero', 'custodia');
select nucleo.prohibir_borrado('terceros.tercero');
-- Los nombres salen solo por las puertas: ni la aplicación ni el rol de los
-- libros leen la tabla (CUSTODIA_SIN_LECTURA del verificador).
revoke select on terceros.tercero from coddvisor_app, coddvisor_libros;
-- Lo olvidado queda eliminado y ya no cambia (CLAUDE.md, regla 4).
alter table terceros.tercero
  add constraint tercero_olvidado_eliminado check (olvidado_en is null or estado = 'eliminado');
create trigger lo_olvidado_no_cambia before update on terceros.tercero
  for each row when (old.olvidado_en is not null)
  execute function nucleo.rechazar_cambio_de_identidad();
-- Un nombre, un tercero por negocio. En "C" para buscar por cómo empieza.
create unique index tercero_nombre_unico
  on terceros.tercero (tenant_id, nombre_comparable) where estado <> 'eliminado';

-- ---------------------------------------------------------------------------
-- 4. Lo que usan sus puertas, tabla por tabla.
-- ---------------------------------------------------------------------------
grant usage on schema nucleo, terceros to coddvisor_puertas_terceros;
grant select, insert on terceros.tercero to coddvisor_puertas_terceros;
grant execute on function
  nucleo.actor_actual(),
  nucleo.contexto_firmado(),
  nucleo.tenant_actual(),
  nucleo.uuid_nuevo(),
  terceros.nombre_limpio(text),
  terceros.nombre_comparable(text)
  to coddvisor_puertas_terceros;

-- ---------------------------------------------------------------------------
-- 5. Las puertas. No revisan permisos: las llaman las puertas de otros
--    módulos, que ya los revisaron, dentro de su misma transacción.
-- ---------------------------------------------------------------------------
create function terceros.anotar_proveedor(p_nombre text) returns uuid
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text := terceros.nombre_limpio(p_nombre);
  v_comparable text := terceros.nombre_comparable(p_nombre);
  v_id uuid;
begin
  if v_tenant is null then
    raise exception 'Sin un negocio abierto' using errcode = 'CV090';
  end if;
  if coalesce(v_comparable, '') = '' or pg_catalog.char_length(v_nombre) > 120 then
    raise exception 'El nombre del proveedor no sirve' using errcode = 'CV160';
  end if;
  select t.id into v_id from terceros.tercero t
   where t.tenant_id = v_tenant and t.nombre_comparable = v_comparable and t.estado <> 'eliminado';
  if found then
    return v_id;
  end if;
  -- Dos a la vez con el mismo nombre: el segundo espera aquí y toma el del primero.
  insert into terceros.tercero (tenant_id, id, nombre, nombre_comparable)
  values (v_tenant, nucleo.uuid_nuevo(), v_nombre, v_comparable)
  on conflict (tenant_id, nombre_comparable) where estado <> 'eliminado' do nothing
  returning id into v_id;
  if v_id is null then
    select t.id into v_id from terceros.tercero t
     where t.tenant_id = v_tenant and t.nombre_comparable = v_comparable and t.estado <> 'eliminado';
  end if;
  return v_id;
end
$$;
comment on function terceros.anotar_proveedor(text) is 'El id del tercero del negocio abierto con ese nombre, sin contar mayúsculas, tildes ni espacios; si no hay, lo anota. Repetirla no crea otro. Errores: CV090 y CV160.';

create function terceros.sugerir(p_empieza text) returns table (id uuid, nombre text)
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  -- Con «empieza por» (^@) y no con LIKE: un comodín escrito no trae todo, y
  -- en "C" usa el índice.
  select t.id, t.nombre from (select terceros.nombre_comparable(p_empieza) as prefijo) p
    join terceros.tercero t on t.tenant_id = nucleo.tenant_actual() and t.estado = 'activo'
     and t.nombre_comparable ^@ p.prefijo
   where p.prefijo <> ''
   order by t.nombre_comparable
   limit 10
$$;
comment on function terceros.sugerir(text) is 'Hasta 10 terceros del negocio abierto cuyo nombre empieza así, sin contar mayúsculas, tildes ni espacios, en orden.';

create function terceros.nombres(p_ids uuid[]) returns table (id uuid, nombre text)
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select t.id, t.nombre from terceros.tercero t
   where t.tenant_id = nucleo.tenant_actual() and t.id = any (p_ids) and t.estado <> 'eliminado'
$$;
comment on function terceros.nombres(uuid[]) is 'El nombre de cada id, solo del negocio abierto. Uno olvidado no da fila.';

select nucleo.preparar_puerta('terceros.anotar_proveedor(text)');
select nucleo.preparar_puerta('terceros.sugerir(text)');
select nucleo.preparar_puerta('terceros.nombres(uuid[])');
-- Solo las puertas de tesorería las llaman (05: tesorería usa a terceros).
grant usage on schema terceros to coddvisor_puertas_tesoreria;
grant execute on function terceros.anotar_proveedor(text), terceros.sugerir(text), terceros.nombres(uuid[])
  to coddvisor_puertas_tesoreria;
