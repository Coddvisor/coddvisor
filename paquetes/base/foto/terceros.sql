-- La foto del esquema terceros: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema terceros: El módulo terceros: a quién le paga o le vende el negocio. Sus nombres pueden ser de una persona y se pueden olvidar. Solo lo usan las puertas de otros módulos.
-- permisos del esquema: coddvisor_puertas_terceros: USAGE, coddvisor_puertas_tesoreria: USAGE

-- tabla terceros.tercero (clase custodia; seguridad por fila: forzada): A quién le paga o le vende el negocio (RNF-PRI-01). El nombre puede ser de una persona: olvidarla vacía su nombre y deja la fila eliminado, y los pagos que la nombraban siguen con su id. La escriben solo sus puertas.
create table terceros.tercero (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  nombre text (estadísticas 0),  -- [personal] El nombre, como se escribió la primera vez. Vacío si se olvidó.
  nombre_comparable text (estadísticas 0),  -- [personal] El nombre sin mayúsculas, tildes ni espacios de más, para no repetirlo y para sugerirlo. Vacío si se olvidó.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona. Vacío mientras no.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Quién lo anotó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio de la fila. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla tercero_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla tercero_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla tercero_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla tercero_nombre_u_olvido: CHECK ((((olvidado_en IS NULL) AND (nombre IS NOT NULL) AND (nombre_comparable IS NOT NULL) AND (nombre_comparable <> ''::text) AND (char_length(nombre) <= 120)) OR ((olvidado_en IS NOT NULL) AND (nombre IS NULL) AND (nombre_comparable IS NULL))))
-- regla tercero_olvidado_eliminado: CHECK (((olvidado_en IS NULL) OR (estado = 'eliminado'::text)))
-- regla tercero_pkey: PRIMARY KEY (tenant_id, id)
-- regla tercero_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
CREATE UNIQUE INDEX tercero_nombre_unico ON terceros.tercero USING btree (tenant_id, nombre_comparable) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX tercero_pkey ON terceros.tercero USING btree (tenant_id, id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON terceros.tercero FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER lo_olvidado_no_cambia BEFORE UPDATE ON terceros.tercero FOR EACH ROW WHEN ((old.olvidado_en IS NOT NULL)) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON terceros.tercero FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON terceros.tercero FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON terceros.tercero FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_puertas_terceros: INSERT, SELECT

-- El id del tercero del negocio abierto con ese nombre, sin contar mayúsculas, tildes ni espacios; si no hay, lo anota. Repetirla no crea otro. Errores: CV090 y CV160.
-- dueño: coddvisor_puertas_terceros; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION terceros.anotar_proveedor(p_nombre text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- El nombre sin mayúsculas, tildes ni espacios de más. Es para comparar y buscar, nunca para mostrar.
-- dueño: migrador; la ejecutan: coddvisor_puertas_terceros
CREATE OR REPLACE FUNCTION terceros.nombre_comparable(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.lower(pg_catalog.regexp_replace(
           pg_catalog.normalize(terceros.nombre_limpio(p_nombre), 'NFD') collate pg_catalog.pg_c_utf8,
           '[̀-ͯ]', '', 'g'))
$function$
;

-- El nombre listo para guardar: sus tildes en una sola letra, todo espacio como un espacio común, sin lo que no se ve (controles, anchos cero, marcas de dirección) y sin espacios a los lados ni repetidos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_terceros
CREATE OR REPLACE FUNCTION terceros.nombre_limpio(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.btrim(pg_catalog.regexp_replace(
           pg_catalog.regexp_replace(
             pg_catalog.regexp_replace(pg_catalog.normalize(p_nombre, 'NFC'),
               '[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]', ' ', 'g'),
             '[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]', '', 'g'),
           ' {2,}', ' ', 'g'), ' ')
$function$
;

-- El nombre de cada id, solo del negocio abierto. Uno olvidado no da fila.
-- dueño: coddvisor_puertas_terceros; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION terceros.nombres(p_ids uuid[])
 RETURNS TABLE(id uuid, nombre text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select t.id, t.nombre from terceros.tercero t
   where t.tenant_id = nucleo.tenant_actual() and t.id = any (p_ids) and t.estado <> 'eliminado'
$function$
;

-- Hasta 10 terceros del negocio abierto cuyo nombre empieza así, sin contar mayúsculas, tildes ni espacios, en orden.
-- dueño: coddvisor_puertas_terceros; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION terceros.sugerir(p_empieza text)
 RETURNS TABLE(id uuid, nombre text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- Con «empieza por» (^@) y no con LIKE: un comodín escrito no trae todo, y
  -- en "C" usa el índice.
  select t.id, t.nombre from (select terceros.nombre_comparable(p_empieza) as prefijo) p
    join terceros.tercero t on t.tenant_id = nucleo.tenant_actual() and t.estado = 'activo'
     and t.nombre_comparable ^@ p.prefijo
   where p.prefijo <> ''
   order by t.nombre_comparable
   limit 10
$function$
;
