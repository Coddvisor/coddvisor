-- La foto del esquema tesoreria: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema tesoreria: El módulo tesorería: hoy, los medios de cobro de cada negocio y dónde cae su dinero. Los gastos, las compras y la caja llegan con sus funciones.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_puertas_tesoreria: USAGE

-- tabla tesoreria.cambio_de_medios (clase libro; seguridad por fila: forzada): El libro de los medios: cómo quedó cada medio después de cada cambio y desde cuándo (RNF-CFG-02). En una fecha rige la última fila de cada medio con rige_desde hasta esa fecha.
create table tesoreria.cambio_de_medios (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  medio_id uuid not null,  -- El medio que cambió.
  version_de_medios integer not null,  -- La versión de los medios del negocio que dejó este cambio.
  tipo text not null,  -- Qué se hizo: sembrar, agregar, renombrar, prender, apagar, mover, eliminar u ordenar.
  rige_desde timestamp with time zone not null,  -- Desde cuándo rige. Se toma con la versión ya trabada: sigue el orden de las versiones, y creado_en, que es el comienzo de la transacción, no siempre.
  nombre text not null,  -- El nombre que quedó.
  orden integer not null,  -- El lugar que quedó.
  destino text not null,  -- Dónde quedó cayendo su dinero.
  situacion text not null,  -- Cómo quedó: prendido, apagado o eliminado.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Quién hizo el cambio. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla cambio_de_medios_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla cambio_de_medios_estado_valido: CHECK ((estado = 'activo'::text))
-- regla cambio_de_medios_medio_fkey: FOREIGN KEY (tenant_id, medio_id) REFERENCES tesoreria.medio_de_cobro(tenant_id, id) ON DELETE RESTRICT
-- regla cambio_de_medios_pkey: PRIMARY KEY (tenant_id, id)
-- regla cambio_de_medios_situacion_valida: CHECK ((situacion = ANY (ARRAY['prendido'::text, 'apagado'::text, 'eliminado'::text])))
-- regla cambio_de_medios_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla cambio_de_medios_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
-- regla cambio_de_medios_uno_por_version: UNIQUE (tenant_id, medio_id, version_de_medios)
CREATE UNIQUE INDEX cambio_de_medios_pkey ON tesoreria.cambio_de_medios USING btree (tenant_id, id);
CREATE UNIQUE INDEX cambio_de_medios_uno_por_version ON tesoreria.cambio_de_medios USING btree (tenant_id, medio_id, version_de_medios);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON tesoreria.cambio_de_medios FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON tesoreria.cambio_de_medios FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON tesoreria.cambio_de_medios FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_tesoreria: INSERT, SELECT

-- tabla tesoreria.medio_de_cobro (clase custodia; seguridad por fila: forzada): Los medios de cobro de cada negocio (RF-CAJ-01). Prendido es activo, apagado es inactivo, y eliminado es uno que nunca se usó y ya no se muestra. Cada cobro guarda su copia del nombre y del destino: un reporte nunca filtra los cobros por el estado de su medio. La escriben solo las puertas de tesorería.
create table tesoreria.medio_de_cobro (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  nombre text not null,  -- Cómo lo llama el negocio.
  orden integer not null,  -- Su lugar al cobrar: primero el menor. Uno apagado conserva el suyo.
  destino text not null,  -- Dónde cae su dinero: caja, cuenta o aplicativo. Solo lo que cae en la caja suma a su efectivo.
  siempre_esta boolean not null default false,  -- Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Uno por negocio; no cambia.
  da_vuelto boolean not null default false,  -- Verdadero en el medio que da vuelto: solo el que siempre está.
  usado_en timestamp with time zone,  -- Cuándo se usó por primera vez. Vacío: nunca, y se puede eliminar.
  pide_numero_de_operacion boolean not null default false,  -- Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.
  por_confirmar_desde nucleo.importe,  -- Desde qué monto el cobro queda por confirmar (RF-VEN-06, ola 6). Vacío: nunca.
  moneda_codigo text not null,  -- La moneda de por_confirmar_desde.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda (BD-07).
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién lo creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio de la fila. La pone la base. La que ve el dueño es la de version_de_medios.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla medio_de_cobro_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla medio_de_cobro_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla medio_de_cobro_destino_valido: CHECK ((destino = ANY (ARRAY['caja'::text, 'cuenta'::text, 'aplicativo'::text])))
-- regla medio_de_cobro_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla medio_de_cobro_moneda_fkey: FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales) ON UPDATE RESTRICT ON DELETE RESTRICT
-- regla medio_de_cobro_nombre_valido: CHECK (((tesoreria.nombre_comparable(nombre) <> ''::text) AND (nombre = tesoreria.nombre_limpio(nombre)) AND (char_length(nombre) <= 60)))
-- regla medio_de_cobro_orden_positivo: CHECK ((orden > 0))
-- regla medio_de_cobro_pkey: PRIMARY KEY (tenant_id, id)
-- regla medio_de_cobro_por_confirmar_desde_en_su_moneda: CHECK (((por_confirmar_desde)::numeric = round((por_confirmar_desde)::numeric, (moneda_decimales)::integer)))
-- regla medio_de_cobro_siempre_esta: CHECK (((da_vuelto = siempre_esta) AND ((NOT siempre_esta) OR ((destino = 'caja'::text) AND (estado = 'activo'::text)))))
-- regla medio_de_cobro_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla medio_de_cobro_un_lugar: EXCLUDE USING btree (tenant_id WITH =, orden WITH =) WHERE ((estado <> 'eliminado'::text)) DEFERRABLE
-- regla medio_de_cobro_usado_no_se_elimina: CHECK (((usado_en IS NULL) OR (estado <> 'eliminado'::text)))
CREATE UNIQUE INDEX medio_de_cobro_nombre_unico ON tesoreria.medio_de_cobro USING btree (tenant_id, tesoreria.nombre_comparable(nombre)) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX medio_de_cobro_pkey ON tesoreria.medio_de_cobro USING btree (tenant_id, id);
CREATE INDEX medio_de_cobro_un_lugar ON tesoreria.medio_de_cobro USING btree (tenant_id, orden) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX medio_de_cobro_uno_siempre_esta ON tesoreria.medio_de_cobro USING btree (tenant_id) WHERE siempre_esta;
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON tesoreria.medio_de_cobro FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER lo_que_no_vuelve BEFORE UPDATE ON tesoreria.medio_de_cobro FOR EACH ROW WHEN (((old.siempre_esta IS DISTINCT FROM new.siempre_esta) OR ((old.usado_en IS NOT NULL) AND (old.usado_en IS DISTINCT FROM new.usado_en)) OR ((old.estado = 'eliminado'::text) AND (new.estado <> 'eliminado'::text)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON tesoreria.medio_de_cobro FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON tesoreria.medio_de_cobro FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON tesoreria.medio_de_cobro FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_tesoreria: INSERT, SELECT, UPDATE

-- tabla tesoreria.medio_de_fabrica (clase catalogo; seguridad por fila: no): Con qué medios de cobro nace un negocio, por país y por plan. Cambiar lo de un plan es agregar una fila con su fecha: rige la última de cada nombre, y una fila inactiva lo quita. Vale para los negocios que se siembran después; los de antes no cambian. Un plan sin filas vigentes toma las del plan de fábrica.
create table tesoreria.medio_de_fabrica (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  plan_codigo text not null,  -- El plan (configuracion.plan). Sin clave foránea, porque es de otro módulo: que exista lo revisa esta tabla al guardar.
  nombre text not null,  -- El nombre con que nace el medio.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo rige esta fila.
  orden integer not null,  -- Su lugar al cobrar: primero el menor.
  destino text not null,  -- Dónde cae su dinero: caja, cuenta o aplicativo.
  siempre_esta boolean not null default false,  -- Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Cada plan trae uno.
  da_vuelto boolean not null default false,  -- Verdadero en el medio que da vuelto: solo el que siempre está.
  pide_numero_de_operacion boolean not null default false,  -- Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.
  por_confirmar_desde nucleo.importe,  -- Desde qué monto el cobro queda por confirmar (RF-VEN-06, ola 6). Vacío: nunca.
  moneda_codigo text not null,  -- La moneda de por_confirmar_desde.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda (BD-07).
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla con_que_cobrar: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla medio_de_fabrica_destino_valido: CHECK ((destino = ANY (ARRAY['caja'::text, 'cuenta'::text, 'aplicativo'::text])))
-- regla medio_de_fabrica_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla medio_de_fabrica_moneda_fkey: FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales) ON UPDATE RESTRICT ON DELETE RESTRICT
-- regla medio_de_fabrica_nombre_valido: CHECK (((tesoreria.nombre_comparable(nombre) <> ''::text) AND (nombre = tesoreria.nombre_limpio(nombre)) AND (char_length(nombre) <= 60)))
-- regla medio_de_fabrica_orden_positivo: CHECK ((orden > 0))
-- regla medio_de_fabrica_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla medio_de_fabrica_por_confirmar_desde_en_su_moneda: CHECK (((por_confirmar_desde)::numeric = round((por_confirmar_desde)::numeric, (moneda_decimales)::integer)))
-- regla medio_de_fabrica_vuelto_de_la_caja: CHECK (((da_vuelto = siempre_esta) AND ((NOT siempre_esta) OR (destino = 'caja'::text))))
CREATE UNIQUE INDEX medio_de_fabrica_unico ON tesoreria.medio_de_fabrica USING btree (pais_codigo, plan_codigo, tesoreria.nombre_comparable(nombre), vigente_desde);
CREATE CONSTRAINT TRIGGER con_que_cobrar AFTER INSERT OR UPDATE ON tesoreria.medio_de_fabrica DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION tesoreria.revisar_medios_de_fabrica();
CREATE TRIGGER identidad BEFORE UPDATE OF pais_codigo, plan_codigo, vigente_desde ON tesoreria.medio_de_fabrica FOR EACH ROW WHEN (((old.pais_codigo IS DISTINCT FROM new.pais_codigo) OR (old.plan_codigo IS DISTINCT FROM new.plan_codigo) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sin_borrar BEFORE DELETE ON tesoreria.medio_de_fabrica FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON tesoreria.medio_de_fabrica FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_tesoreria: SELECT

-- tabla tesoreria.operacion (clase custodia; seguridad por fila: forzada): Cada operación de tesorería ya hecha en un negocio, por su op_id: repetirla responde lo mismo y no hace nada (principio 7).
create table tesoreria.operacion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  op_id uuid not null,  -- El número de la operación, que manda el cliente.
  tipo text not null,  -- Qué operación, por ejemplo renombrar.
  huella text not null,  -- El resumen sha256 de lo pedido: el mismo op_id con otro contenido es CV051.
  resultado jsonb not null,  -- Lo que respondió: identificadores y versiones.
  creado_en timestamp with time zone not null,  -- Cuándo se hizo. Lo pone la base.
  creado_por uuid,  -- Quién la hizo. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla operacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla operacion_huella_es_resumen: CHECK ((huella ~ '^[0-9a-f]{64}$'::text))
-- regla operacion_pkey: PRIMARY KEY (tenant_id, id)
-- regla operacion_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla operacion_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
-- regla operacion_unica: UNIQUE (tenant_id, op_id)
CREATE UNIQUE INDEX operacion_pkey ON tesoreria.operacion USING btree (tenant_id, id);
CREATE UNIQUE INDEX operacion_unica ON tesoreria.operacion USING btree (tenant_id, op_id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON tesoreria.operacion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON tesoreria.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON tesoreria.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON tesoreria.operacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_tesoreria: INSERT, SELECT

-- tabla tesoreria.version_de_medios (clase custodia; seguridad por fila: forzada): Una fila por negocio con sus medios ya sembrados. Cada cambio la traba y sube su versión: quien cambia desde una versión vieja no pisa a nadie (CV057).
create table tesoreria.version_de_medios (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  creado_en timestamp with time zone not null,  -- Cuándo se sembraron los medios. Lo pone la base.
  creado_por uuid,  -- Quién tenía abierto el negocio al sembrarlos. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambiaron por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién los cambió por última vez. Lo pone la base.
  version integer not null,  -- La versión de los medios del negocio: sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla version_de_medios_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla version_de_medios_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla version_de_medios_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla version_de_medios_pkey: PRIMARY KEY (tenant_id, id)
-- regla version_de_medios_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla version_de_medios_una_por_negocio: UNIQUE (tenant_id)
CREATE UNIQUE INDEX version_de_medios_pkey ON tesoreria.version_de_medios USING btree (tenant_id, id);
CREATE UNIQUE INDEX version_de_medios_una_por_negocio ON tesoreria.version_de_medios USING btree (tenant_id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON tesoreria.version_de_medios FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON tesoreria.version_de_medios FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON tesoreria.version_de_medios FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON tesoreria.version_de_medios FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_tesoreria: INSERT, SELECT, UPDATE

-- Anexa al libro cómo quedaron esos medios del negocio abierto. Se llama con la versión ya trabada y los medios ya cambiados.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.anotar_en_el_libro(p_tipo text, p_version integer, p_medios uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$
;

-- Los espacios y los caracteres que una persona no ve (controles, marcas de dirección, uniones y rellenos), como rangos para una expresión regular. Los mismos de modulos/tesoreria/dominio/medio.ts.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.lo_que_no_se_ve()
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select '\u0001- \u007f- ­؜ᅟᅠ ឴឵᠋-᠏ -‏'
      || ' -  -⁯　ㅤ︀-️﻿ﾠ\U000e0000-\U000e0fff'
$function$
;

-- La llama quien cobra o paga con un medio, en su misma transacción: anota que ya se usó (desde ahí no se elimina) y entrega el nombre y el destino que esa operación guarda como copia. Acepta uno apagado, porque una caja sin red pudo cobrar con él. Uno eliminado o de otro negocio es CV043. No cambia la versión de los medios.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.marcar_medio_usado(p_id uuid)
 RETURNS TABLE(nombre text, destino text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  v_medio tesoreria.medio_de_cobro;
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  perform tesoreria.revisar_aislamiento();
  select m.* into v_medio from tesoreria.medio_de_cobro m
    where m.tenant_id = nucleo.tenant_actual() and m.id = p_id;
  if v_medio.usado_en is null then
    select m.* into v_medio from tesoreria.medio_de_cobro m
      where m.tenant_id = nucleo.tenant_actual() and m.id = p_id and m.estado <> 'eliminado' for update;
    if not found then
      raise exception 'El medio de cobro no existe en este negocio' using errcode = 'CV043';
    end if;
    update tesoreria.medio_de_cobro m set usado_en = pg_catalog.now()
      where m.tenant_id = nucleo.tenant_actual() and m.id = p_id and m.usado_en is null;
  end if;
  return query select v_medio.nombre, v_medio.destino;
end
$function$
;

-- Un medio del negocio abierto por su id, también uno apagado, con lo mismo que tesoreria.medios(). Uno eliminado o de otro negocio no da ninguna fila.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.medio(p_id uuid)
 RETURNS TABLE(id uuid, nombre text, destino text, orden integer, prendido boolean, siempre_esta boolean, da_vuelto boolean, version integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select m.id, m.nombre, m.destino, m.orden, m.prendido, m.siempre_esta, m.da_vuelto, m.version
    from tesoreria.medios() m where m.id = p_id
$function$
;

-- Los medios del negocio abierto que no están eliminados, en su orden: su id, su nombre, dónde cae su dinero, si está prendido, si siempre está y si da vuelto, cada uno con la versión de los medios del negocio, que se manda para cambiarlos. Al cobrar salen solo los prendidos. Para todo integrante (CV090).
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.medios()
 RETURNS TABLE(id uuid, nombre text, destino text, orden integer, prendido boolean, siempre_esta boolean, da_vuelto boolean, version integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

-- Los medios de fábrica de un país y un plan que rigen en un momento: la última fila de cada nombre, sin las que lo quitan.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.medios_de_fabrica_de(p_pais text, p_plan text, p_en timestamp with time zone)
 RETURNS SETOF tesoreria.medio_de_fabrica
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select (u.fila).* from (
    select distinct on (tesoreria.nombre_comparable(f.nombre)) f as fila
      from tesoreria.medio_de_fabrica f
     where f.pais_codigo = p_pais and f.plan_codigo = p_plan and f.vigente_desde <= p_en
     order by tesoreria.nombre_comparable(f.nombre), f.vigente_desde desc) u
   where (u.fila).estado = 'activo'
$function$
;

-- El nombre de un medio sin mayúsculas, tildes (tampoco la de la ñ), espacios ni lo que no se ve. Es para comparar, nunca para mostrar. Da lo mismo que nombreComparable del dominio de tesorería.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.nombre_comparable(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select pg_catalog.replace(pg_catalog.lower(pg_catalog.regexp_replace(
           pg_catalog.normalize(p_nombre, 'NFD') collate pg_catalog.pg_c_utf8,
           '[' || tesoreria.lo_que_no_se_ve() || '̀-ͯ]', '', 'g')), 'ς', 'σ')
$function$
;

-- El nombre de un medio listo para guardar: sus tildes en una sola letra, y sin espacios ni lo que no se ve a los lados. Da lo mismo que revisarNombre del dominio de tesorería.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.nombre_limpio(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select pg_catalog.regexp_replace(pg_catalog.normalize(p_nombre, 'NFC') collate pg_catalog.pg_c_utf8,
           '^[' || tesoreria.lo_que_no_se_ve() || ']+|[' || tesoreria.lo_que_no_se_ve() || ']+$', '', 'g')
$function$
;

-- Frena una puerta que escribe fuera de read committed (CV055): después de esperar un candado tiene que ver lo que dejó el otro.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.revisar_aislamiento()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Tesorería corre en read committed' using errcode = 'CV055';
  end if;
end
$function$
;

-- Al final de la transacción, frena un plan que en alguna fecha no trae exactamente un medio que dé vuelto y caiga en la caja (CV124), o un plan que no existe (23503).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION tesoreria.revisar_medios_de_fabrica()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$
;

-- Le da al negocio abierto los medios de fábrica de su país y de su plan, prendidos y en orden, y devuelve la versión de sus medios. Un plan sin medios propios toma los del plan de fábrica. Repetirla no cambia nada. La llama el servidor en la misma transacción que abre el negocio, o la primera vez que se elige uno que ya existía: por eso basta ser integrante (CV090). Sin medios de fábrica en el país, CV125.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.sembrar_medios()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  -- El plan vigente, igual que configuracion.derecho_del_negocio.
  select p.codigo into v_de_fabrica from configuracion.plan p where p.de_fabrica and p.estado = 'activo';
  select p.plan_codigo into v_plan from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
    order by p.vigente_desde desc
    limit 1;
  if v_plan is null or not exists (select 1 from tesoreria.medios_de_fabrica_de(v_pais, v_plan, pg_catalog.now())) then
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
$function$
;
