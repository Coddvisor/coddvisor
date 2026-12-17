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
  nombre text not null,  -- El nombre que quedó. [foto de tesoreria.medio_de_cobro.nombre]
  orden integer not null,  -- El lugar que quedó. [foto de tesoreria.medio_de_cobro.orden]
  destino text not null,  -- Dónde quedó cayendo su dinero. [foto de tesoreria.medio_de_cobro.destino]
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
  nombre text not null,  -- Cómo lo llama el negocio. [propio]
  orden integer not null,  -- Su lugar al cobrar: primero el menor. Uno apagado conserva el suyo.
  destino text not null,  -- Dónde cae su dinero: caja, cuenta o aplicativo. Solo lo que cae en la caja suma a su efectivo.
  esta_siempre boolean not null default false,  -- Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Uno por negocio; no cambia.
  permite_vuelto boolean not null default false,  -- Verdadero en el medio que da vuelto: solo el que siempre está.
  requiere_numero_de_operacion boolean not null default false,  -- Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.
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
-- regla medio_de_cobro_siempre_esta: CHECK (((permite_vuelto = esta_siempre) AND ((NOT esta_siempre) OR ((destino = 'caja'::text) AND (estado = 'activo'::text)))))
-- regla medio_de_cobro_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla medio_de_cobro_un_lugar: EXCLUDE USING btree (tenant_id WITH =, orden WITH =) WHERE ((estado <> 'eliminado'::text)) DEFERRABLE
CREATE UNIQUE INDEX medio_de_cobro_nombre_unico ON tesoreria.medio_de_cobro USING btree (tenant_id, tesoreria.nombre_comparable(nombre)) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX medio_de_cobro_pkey ON tesoreria.medio_de_cobro USING btree (tenant_id, id);
CREATE INDEX medio_de_cobro_un_lugar ON tesoreria.medio_de_cobro USING btree (tenant_id, orden) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX medio_de_cobro_uno_siempre_esta ON tesoreria.medio_de_cobro USING btree (tenant_id) WHERE esta_siempre;
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON tesoreria.medio_de_cobro FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER lo_que_no_vuelve BEFORE UPDATE ON tesoreria.medio_de_cobro FOR EACH ROW WHEN (((old.esta_siempre IS DISTINCT FROM new.esta_siempre) OR ((old.estado = 'eliminado'::text) AND (new.estado <> 'eliminado'::text)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON tesoreria.medio_de_cobro FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON tesoreria.medio_de_cobro FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON tesoreria.medio_de_cobro FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER usado_no_se_elimina BEFORE UPDATE OF estado ON tesoreria.medio_de_cobro FOR EACH ROW WHEN (((new.estado = 'eliminado'::text) AND (old.estado <> 'eliminado'::text))) EXECUTE FUNCTION tesoreria.frenar_eliminar_usado();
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
  esta_siempre boolean not null default false,  -- Verdadero en el medio que no se apaga, no se elimina y cae siempre en la caja. Cada plan trae uno.
  permite_vuelto boolean not null default false,  -- Verdadero en el medio que da vuelto: solo el que siempre está.
  requiere_numero_de_operacion boolean not null default false,  -- Si al cobrar pide el número de operación (RF-VEN-06, ola 6). Hasta entonces, no.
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
-- regla medio_de_fabrica_vuelto_de_la_caja: CHECK (((permite_vuelto = esta_siempre) AND ((NOT esta_siempre) OR (destino = 'caja'::text))))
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

-- tabla tesoreria.uso_de_medio (clase libro; seguridad por fila: forzada): Que un medio ya se usó, y por eso no se elimina. Se anota solo la primera vez; si varias operaciones lo estrenan a la vez, cada una deja su fila. No cuenta los cobros: eso es de cada módulo que cobra o paga.
create table tesoreria.uso_de_medio (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  medio_id uuid not null,  -- El medio que se usó.
  creado_en timestamp with time zone not null,  -- Cuándo se usó por primera vez. Lo pone la base.
  creado_por uuid,  -- Quién lo usó. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla uso_de_medio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla uso_de_medio_estado_valido: CHECK ((estado = 'activo'::text))
-- regla uso_de_medio_medio_fkey: FOREIGN KEY (tenant_id, medio_id) REFERENCES tesoreria.medio_de_cobro(tenant_id, id) ON DELETE RESTRICT
-- regla uso_de_medio_pkey: PRIMARY KEY (tenant_id, id)
-- regla uso_de_medio_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
CREATE INDEX uso_de_medio_medio ON tesoreria.uso_de_medio USING btree (tenant_id, medio_id);
CREATE UNIQUE INDEX uso_de_medio_pkey ON tesoreria.uso_de_medio USING btree (tenant_id, id);
CREATE TRIGGER eliminado_no_se_usa BEFORE INSERT ON tesoreria.uso_de_medio FOR EACH ROW EXECUTE FUNCTION tesoreria.frenar_usar_eliminado();
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON tesoreria.uso_de_medio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON tesoreria.uso_de_medio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON tesoreria.uso_de_medio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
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

-- El dueño agrega un medio con su nombre y dónde cae su dinero (caja, cuenta o aplicativo). Nace prendido y al final. Devuelve su id y la versión que quedó. Errores: CV044, CV051, CV057, CV120, CV121 y 22023.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.agregar_medio(p_op_id uuid, p_version integer, p_nombre text, p_destino text)
 RETURNS TABLE(id uuid, version integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
     where m.tenant_id = nucleo.tenant_actual() and m.esta_siempre;
  return query select v_id, tesoreria.terminar_cambio(p_op_id, 'agregar', v_pedido, array[v_id]);
end
$function$
;

-- Anexa al libro cómo quedaron esos medios del negocio abierto. Se llama con la versión ya trabada y los medios ya cambiados.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.anotar_en_el_libro(p_tipo text, p_version integer, p_medios uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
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

-- El dueño apaga un medio: deja de salir al cobrar y conserva su lugar y su nombre. El que siempre está no se apaga (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057 y CV122.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.apagar_medio(p_op_id uuid, p_version integer, p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'apagar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.esta_siempre then
    raise exception 'Este medio de cobro siempre está: no se apaga' using errcode = 'CV122';
  end if;
  if v_medio.estado = 'inactivo' then
    return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, '{}');
  end if;
  update tesoreria.medio_de_cobro m set estado = 'inactivo' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, array[p_id]);
end
$function$
;

-- El dueño elimina un medio que nunca se usó: la fila queda, deja de mostrarse, suelta su nombre y no vuelve. Uno que ya se usó no se elimina (CV123): la pantalla ofrece apagarlo. El que siempre está, tampoco (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV122 y CV123.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.eliminar_medio(p_op_id uuid, p_version integer, p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'eliminar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.esta_siempre then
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
$function$
;

-- Lo primero de toda puerta que cambia los medios: el permiso en todo el negocio (CV044, CV090), antes y después de trabar la versión (sin medios sembrados, CV125); si la operación ya se hizo (devuelve lo que respondió; con otros datos, CV051), y si la versión es la que se vio (CV057). Devuelve vacío si hay que hacer el cambio.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.empezar_cambio(p_op_id uuid, p_tipo text, p_version integer, p_pedido jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Frena eliminar un medio que ya se usó (CV123).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION tesoreria.frenar_eliminar_usado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = new.tenant_id and u.medio_id = new.id) then
    raise exception 'Este medio de cobro ya se usó: se apaga, no se elimina' using errcode = 'CV123';
  end if;
  return new;
end
$function$
;

-- Frena anotar el uso de un medio eliminado (CV043).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION tesoreria.frenar_usar_eliminado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if exists (select 1 from tesoreria.medio_de_cobro m
              where m.tenant_id = new.tenant_id and m.id = new.medio_id and m.estado = 'eliminado') then
    raise exception 'El medio de cobro no existe en este negocio' using errcode = 'CV043';
  end if;
  return new;
end
$function$
;

-- El resumen de lo pedido en una operación. No guarda datos de personas: no lleva el secreto de la base.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.huella(p_pedido jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_pedido::text, 'UTF8')), 'hex')
$function$
;

-- Los espacios y los caracteres que una persona no ve (controles, marcas de dirección, uniones y rellenos), como rangos para una expresión regular. Los mismos de modulos/tesoreria/dominio/medio.ts.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.lo_que_no_se_ve()
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select '\u0001- \u007f- ­؜ᅟᅠ ឴឵᠋-᠏ -‏'
      || ' -  -⁯　ㅤ︀-️﻿ﾠ\U000e0000-\U000e0fff'
$function$
;

-- La llama quien cobra o paga con un medio, en su misma transacción: anota que ya se usó (desde ahí no se elimina) y entrega el nombre y el destino que esa operación guarda como copia. Acepta uno apagado, porque una caja sin red pudo cobrar con él. Uno eliminado o de otro negocio es CV043. No cambia la versión de los medios. No la ejecuta la aplicación: solo las puertas que cobran o pagan, que ya revisaron su propio permiso. Cada una suma aquí su rol.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION tesoreria.marcar_medio_usado(p_id uuid)
 RETURNS TABLE(nombre text, destino text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Un medio del negocio abierto por su id, también uno apagado, con lo mismo que tesoreria.medios(). Uno eliminado o de otro negocio no da ninguna fila.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.medio(p_id uuid)
 RETURNS TABLE(id uuid, nombre text, destino text, orden integer, prendido boolean, siempre_esta boolean, da_vuelto boolean, version integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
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
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select m.id, m.nombre, m.destino, m.orden, m.estado = 'activo', m.esta_siempre, m.permite_vuelto, v.version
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
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select (u.fila).* from (
    select distinct on (tesoreria.nombre_comparable(f.nombre)) f as fila
      from tesoreria.medio_de_fabrica f
     where f.pais_codigo = p_pais and f.plan_codigo = p_plan and f.vigente_desde <= p_en
     order by tesoreria.nombre_comparable(f.nombre), f.vigente_desde desc) u
   where (u.fila).estado = 'activo'
$function$
;

-- El dueño cambia dónde cae el dinero de un medio. Rige para los cobros que siguen. El que siempre está no sale de la caja (CV122). Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV122 y 22023.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.mover_medio(p_op_id uuid, p_version integer, p_id uuid, p_destino text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  if v_medio.esta_siempre then
    raise exception 'El dinero de este medio de cobro cae siempre en la caja' using errcode = 'CV122';
  end if;
  update tesoreria.medio_de_cobro m set destino = p_destino where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'mover', v_pedido, array[p_id]);
end
$function$
;

-- El nombre de un medio sin mayúsculas, tildes (tampoco la de la ñ), espacios ni lo que no se ve. Es para comparar, nunca para mostrar. Da lo mismo que nombreComparable del dominio de tesorería.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.nombre_comparable(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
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
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.regexp_replace(pg_catalog.normalize(p_nombre, 'NFC') collate pg_catalog.pg_c_utf8,
           '^[' || tesoreria.lo_que_no_se_ve() || ']+|[' || tesoreria.lo_que_no_se_ve() || ']+$', '', 'g')
$function$
;

-- El dueño ordena cómo salen los medios al cobrar: la lista trae todos los que no están eliminados, también los apagados, cada uno una vez (si no, 22023). Devuelve la versión que quedó. Errores: CV044, CV051, CV057 y 22023.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.ordenar_medios(p_op_id uuid, p_version integer, p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- El dueño prende un medio apagado: vuelve a salir al cobrar, en su lugar. Uno eliminado no vuelve (CV043). Devuelve la versión que quedó. Errores: CV043, CV044, CV051 y CV057.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.prender_medio(p_op_id uuid, p_version integer, p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- El dueño cambia el nombre de un medio, también del que siempre está. Rige para los cobros que siguen: los de antes guardan su copia. Devuelve la versión que quedó. Errores: CV043, CV044, CV051, CV057, CV120 y CV121.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.renombrar_medio(p_op_id uuid, p_version integer, p_id uuid, p_nombre text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Frena una puerta que escribe fuera de read committed (CV055): después de esperar un candado tiene que ver lo que dejó el otro.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.revisar_aislamiento()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Tesorería corre en read committed' using errcode = 'CV055';
  end if;
end
$function$
;

-- Rechaza (22023) un destino que no es la caja, una cuenta ni un aplicativo.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.revisar_destino(p_destino text)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_destino is null or p_destino not in ('caja', 'cuenta', 'aplicativo') then
    raise exception 'El dinero no cae en %', p_destino using errcode = '22023';
  end if;
end
$function$
;

-- Al final de la transacción, frena un plan que en alguna fecha no trae exactamente un medio que dé vuelto y caiga en la caja (CV124), o un plan que no existe (23503).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION tesoreria.revisar_medios_de_fabrica()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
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
         where m.esta_siempre) <> 1 then
      raise exception 'Desde %, el plan % de % no trae exactamente un medio que dé vuelto y caiga en la caja',
        v_desde, new.plan_codigo, new.pais_codigo using errcode = 'CV124';
    end if;
  end loop;
  return null;
end
$function$
;

-- El nombre listo para guardar. Si no se ve o pasa de 60 letras, CV120; si otro medio del negocio, también uno apagado, ya se llama así, CV121 con su id. p_propio es el medio que se renombra.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.revisar_nombre(p_nombre text, p_propio uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Le da al negocio abierto los medios de fábrica de su país y de su plan, prendidos y en orden, y devuelve la versión de sus medios. Un plan sin medios propios toma los del plan de fábrica. Repetirla no cambia nada. La llama el servidor en la misma transacción que abre el negocio, o la primera vez que se elige uno que ya existía: por eso basta ser integrante (CV090). Sin medios de fábrica en el país, CV125.
-- dueño: coddvisor_puertas_tesoreria; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION tesoreria.sembrar_medios()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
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
      (tenant_id, id, nombre, orden, destino, esta_siempre, permite_vuelto, requiere_numero_de_operacion,
       por_confirmar_desde, moneda_codigo, moneda_decimales)
    select v_tenant, nucleo.uuid_nuevo(), f.nombre, pg_catalog.row_number() over (order by f.orden, f.nombre),
           f.destino, f.esta_siempre, f.permite_vuelto, f.requiere_numero_de_operacion, f.por_confirmar_desde,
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

-- Lo último de toda puerta que cambia los medios: sube la versión, anexa al libro cómo quedaron los que cambiaron y anota la operación. Devuelve la versión que quedó. Sin medios que cambiaron, solo anota la operación.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.terminar_cambio(p_op_id uuid, p_tipo text, p_pedido jsonb, p_medios uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Un medio del negocio abierto, trabado para cambiarlo, sin frenar a quien cobra con él. Uno eliminado o de otro negocio es CV043: uno eliminado no vuelve.
-- dueño: migrador; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION tesoreria.trabar_medio(p_id uuid)
 RETURNS tesoreria.medio_de_cobro
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;
