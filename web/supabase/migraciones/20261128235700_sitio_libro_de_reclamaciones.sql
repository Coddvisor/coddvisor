-- El libro de reclamaciones virtual de www.coddvisor.com. Lo pidió la fundadora el 28-nov-2026 como
-- una de las tres cosas obligatorias antes de abrir la comunidad (arquitectura/propuestas/
-- comunidad-normas.md, «Antes de abrir: lo mínimo»). Sirve a todo el sitio, no solo a la comunidad.
-- Normas, leídas en su texto oficial el 28-nov-2026: Ley 29571, arts. 24.1, 150, 151 y 152 (con las
-- Leyes 31435 y 32495); D.S. 011-2011-PCM, con los D.S. 006-2014-PCM y 101-2022-PCM (arts. 3.3,
-- 3.4, 4-B, 5, 6, 6-B, 9 y 12, y el Anexo I). Lo que pide cada una está en web/LEEME.md,
-- «Libro de reclamaciones».
-- Solo agrega: tablas, ajustes, un permiso y funciones nuevas. No cambia nada de lo anterior.
--
-- Qué promete:
--   1. Una hoja se guarda entera o no se guarda, con un número correlativo que nunca se repite ni
--      deja huecos, aunque lleguen dos en el mismo instante: el número se toma en la misma
--      transacción que la hoja, y si la hoja falla, el número no se gasta. Se muestra con el año
--      al final (000000001-2026), como el formato del Anexo I, pero la serie no vuelve a 1 cada
--      año: la norma pide «numeración correlativa» y no dice si se reinicia, y una sola serie
--      cumple las dos lecturas.
--   2. Lo que escribió la persona no se cambia ni se borra: un disparador lo impide, también a quien
--      escribe en el SQL Editor por error. Única excepción: pasados los años que fija la ley, se
--      vacían sus datos personales (Ley 29733) y queda el número, la fecha y el tipo. Lo que la base
--      no puede impedir: que el dueño de la tabla apague el disparador a propósito.
--   3. La copia a su correo se encola en la misma transacción que la hoja (pg_net la manda al
--      confirmarse). Si no puede salir, la hoja se guarda igual y queda dicho por qué.
--   4. El plazo se fija al recibirla: los días hábiles que rigen ese día (sitio.parametros_legales),
--      contados desde el día siguiente (Código Civil, art. 183), sin sábados, domingos ni feriados
--      nacionales (sitio.feriados). Vale igual para reclamos y para quejas (art. 6-B).
--   5. La misma hoja enviada dos veces (el id lo genera el navegador) queda una vez, con el mismo
--      número, y no manda otra copia.
--   6. La respuesta se anexa, no se edita, y sale al correo de la persona. Si pidió además una
--      carta (arts. 6 y 6-B: «vía carta y/o correo electrónico, según haya sido solicitado»), el
--      panel lo recuerda.
--   7. El proveedor de cada hoja sale de la base (sitio.libro_proveedor), nunca de lo que llega:
--      nadie puede mandar desde el sitio una hoja a nombre de otra empresa.
-- Qué asume: functions/api/libro.js ya revisó la forma (servidor/libro.js); la base la revisa otra
-- vez con sus CHECK. La clave de Resend vive en la bóveda (resend_api_key), como la de Preguntas.
-- Lo que no cubre: la función pública se puede llamar sin pasar por el sitio, con la llave pública.
-- Por eso los topes de copias, que limitan cuántos correos salen por día y a una misma dirección.
--
-- Igual que el resto del esquema `sitio`: anon y authenticated no tocan las tablas; entran solo por
-- funciones public.sitio_*. Las del panel piden el permiso atender_reclamos. Por qué no llevan
-- tenant_id ni pasan por nucleo.preparar_tabla: viven en el proyecto del sitio (coddvisor-web),
-- que no tiene el núcleo del sistema ni negocios. El libro es de Coddvisor.

-- ---------------------------------------------------------------------------------------------
-- Disparadores comunes del libro.

CREATE FUNCTION sitio.solo_se_anexa() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  RAISE EXCEPTION 'La tabla sitio.% solo se anexa: no se cambia, no se borra y no se vacía.', TG_TABLE_NAME USING ERRCODE = 'P0001';
END
$$;
COMMENT ON FUNCTION sitio.solo_se_anexa() IS 'Disparador de las tablas que solo se anexan: rechaza cambiar, borrar o vaciar.';

-- ---------------------------------------------------------------------------------------------
-- Valores que fija una ley, con su fecha y su norma. Un cambio de ley es una fila nueva con la
-- fecha desde la que rige: lo calculado antes sigue saliendo igual. Solo se anexa.
CREATE TABLE sitio.parametros_legales (
  clave         text NOT NULL CHECK (clave ~ '^[a-z_]{1,60}$'),
  vigente_desde date NOT NULL,
  valor         text NOT NULL CHECK (char_length(valor) BETWEEN 1 AND 200),
  norma         text NOT NULL CHECK (char_length(norma) BETWEEN 1 AND 400),
  PRIMARY KEY (clave, vigente_desde)
);
COMMENT ON TABLE sitio.parametros_legales IS 'Valores que fija una ley (un plazo, unos años), con la fecha desde la que rigen y su norma. Solo se anexa.';
COMMENT ON COLUMN sitio.parametros_legales.clave IS 'Qué valor es, en minúsculas y con guion bajo.';
COMMENT ON COLUMN sitio.parametros_legales.vigente_desde IS 'Desde qué día rige. Se usa el de la fecha del hecho, nunca el de hoy.';
COMMENT ON COLUMN sitio.parametros_legales.valor IS 'El valor, como texto.';
COMMENT ON COLUMN sitio.parametros_legales.norma IS 'La norma y el artículo que lo fijan.';
CREATE TRIGGER parametros_legales_solo_se_anexa BEFORE UPDATE OR DELETE ON sitio.parametros_legales
  FOR EACH ROW EXECUTE FUNCTION sitio.solo_se_anexa();
CREATE TRIGGER parametros_legales_no_se_vacia BEFORE TRUNCATE ON sitio.parametros_legales
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

INSERT INTO sitio.parametros_legales (clave, vigente_desde, valor, norma) VALUES
  ('libro_dias_habiles_respuesta', '2022-03-23', '15',
   'Ley 29571, art. 24.1 (Ley 31435, El Peruano 22-mar-2022): 15 días hábiles improrrogables. D.S. 011-2011-PCM, arts. 6 y 6-B (D.S. 101-2022-PCM): igual para reclamos y quejas.'),
  ('libro_anios_conservacion', '2014-01-24', '2',
   'D.S. 011-2011-PCM, art. 12 (D.S. 006-2014-PCM, El Peruano 23-ene-2014): conservar la hoja y la constancia de la respuesta al menos 2 años desde su presentación.');

-- Los feriados nacionales (D. Leg. 713, art. 6): no cuentan como días hábiles. Se agrega una fila
-- por feriado, cada año (web/LEEME.md, «Calendario de revisión»): si el Gobierno los traslada, es un
-- dato y no un cambio del programa. Si faltan los de un año, el plazo sale más corto, nunca más
-- largo: se equivoca hacia el lado seguro, y el panel avisa que faltan. Los días no laborables y
-- los feriados regionales no se cargan, por lo mismo: contarlos como hábiles nunca hace vencer tarde.
CREATE TABLE sitio.feriados (
  fecha  date PRIMARY KEY,
  nombre text NOT NULL CHECK (char_length(btrim(nombre)) BETWEEN 1 AND 120),
  norma  text NOT NULL CHECK (char_length(btrim(norma)) BETWEEN 1 AND 200)
);
COMMENT ON TABLE sitio.feriados IS 'Feriados nacionales del Perú: no son días hábiles para el plazo del libro de reclamaciones. Una fila por día.';
COMMENT ON COLUMN sitio.feriados.fecha IS 'El día feriado.';
COMMENT ON COLUMN sitio.feriados.nombre IS 'Qué se celebra.';
COMMENT ON COLUMN sitio.feriados.norma IS 'La norma que lo declara feriado.';

INSERT INTO sitio.feriados (fecha, nombre, norma) VALUES
  ('2026-01-01', 'Año Nuevo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-04-02', 'Jueves Santo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-04-03', 'Viernes Santo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-05-01', 'Día del Trabajo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-06-07', 'Batalla de Arica y Día de la Bandera', 'Ley 31788'),
  ('2026-06-29', 'San Pedro y San Pablo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-07-23', 'Día de la Fuerza Aérea del Perú', 'Ley 31822'),
  ('2026-07-28', 'Fiestas Patrias', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-07-29', 'Fiestas Patrias', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-08-06', 'Batalla de Junín', 'Ley 31530'),
  ('2026-08-30', 'Santa Rosa de Lima', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-10-08', 'Combate de Angamos', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-11-01', 'Todos los Santos', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-12-08', 'Inmaculada Concepción', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2026-12-09', 'Batalla de Ayacucho', 'Ley 31381'),
  ('2026-12-25', 'Navidad', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-01-01', 'Año Nuevo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-03-25', 'Jueves Santo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-03-26', 'Viernes Santo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-05-01', 'Día del Trabajo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-06-07', 'Batalla de Arica y Día de la Bandera', 'Ley 31788'),
  ('2027-06-29', 'San Pedro y San Pablo', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-07-23', 'Día de la Fuerza Aérea del Perú', 'Ley 31822'),
  ('2027-07-28', 'Fiestas Patrias', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-07-29', 'Fiestas Patrias', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-08-06', 'Batalla de Junín', 'Ley 31530'),
  ('2027-08-30', 'Santa Rosa de Lima', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-10-08', 'Combate de Angamos', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-11-01', 'Todos los Santos', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-12-08', 'Inmaculada Concepción', 'D. Leg. 713, art. 6 (texto de la Ley 31822)'),
  ('2027-12-09', 'Batalla de Ayacucho', 'Ley 31381'),
  ('2027-12-25', 'Navidad', 'D. Leg. 713, art. 6 (texto de la Ley 31822)');

-- ---------------------------------------------------------------------------------------------
-- El proveedor que encabeza cada hoja: quién es Coddvisor ante la ley. Una sola fila, la misma de
-- web/servidor/titular.js (pruebas/libro.test.mjs compara las dos). Se cambia con una migración;
-- cada hoja guarda la copia que vio la persona, así un cambio de domicilio no toca las hojas de antes.
CREATE TABLE sitio.libro_proveedor (
  unica     boolean PRIMARY KEY DEFAULT true CHECK (unica),
  nombre    text NOT NULL CHECK (char_length(btrim(nombre)) BETWEEN 1 AND 200),
  ruc       text CHECK (ruc IS NULL OR ruc ~ '^\d{11}$'),
  domicilio text CHECK (domicilio IS NULL OR char_length(btrim(domicilio)) BETWEEN 1 AND 300),
  correo    text NOT NULL CHECK (correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND char_length(correo) <= 120)
);
COMMENT ON TABLE sitio.libro_proveedor IS 'Quién es el proveedor del libro de reclamaciones: razón social, RUC, domicilio y correo. Una sola fila, igual a web/servidor/titular.js.';
COMMENT ON COLUMN sitio.libro_proveedor.unica IS 'Siempre true: la tabla tiene una sola fila.';
COMMENT ON COLUMN sitio.libro_proveedor.nombre IS 'Razón social, o el nombre mientras no esté.';
COMMENT ON COLUMN sitio.libro_proveedor.ruc IS 'RUC de 11 cifras. Vacío mientras la fundadora no lo complete.';
COMMENT ON COLUMN sitio.libro_proveedor.domicilio IS 'Domicilio del proveedor.';
COMMENT ON COLUMN sitio.libro_proveedor.correo IS 'Correo del proveedor: a él responden las personas.';
-- PENDIENTE de la fundadora: la razón social, el RUC y el domicilio, aquí y en web/servidor/titular.js.
INSERT INTO sitio.libro_proveedor (unica, nombre, ruc, domicilio, correo) VALUES (true, 'Coddvisor', NULL, NULL, 'equipo@coddvisor.com');

-- ---------------------------------------------------------------------------------------------
-- La numeración: el último número dado, en una sola fila. Se toma con un candado de esa fila, en la
-- misma transacción que la hoja: dos hojas a la vez esperan en fila y reciben números seguidos; si
-- una hoja falla, su número vuelve. Una secuencia no sirve: deja huecos al fallar, y un hueco en un
-- libro legal parece una hoja arrancada.
CREATE TABLE sitio.libro_numeracion (
  unica  boolean PRIMARY KEY DEFAULT true CHECK (unica),
  ultimo integer NOT NULL CHECK (ultimo >= 0)
);
COMMENT ON TABLE sitio.libro_numeracion IS 'El último número de hoja dado en el libro. Una sola fila, que solo sube de uno en uno.';
COMMENT ON COLUMN sitio.libro_numeracion.unica IS 'Siempre true: la tabla tiene una sola fila.';
COMMENT ON COLUMN sitio.libro_numeracion.ultimo IS 'El último número dado. 0 si todavía no hay hojas.';
INSERT INTO sitio.libro_numeracion (unica, ultimo) VALUES (true, 0);

CREATE FUNCTION sitio.numeracion_solo_sube() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.unica = OLD.unica AND NEW.ultimo IN (OLD.ultimo, OLD.ultimo + 1) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'La numeración del libro solo sube de uno en uno: no se cambia ni se borra.' USING ERRCODE = 'P0001';
END
$$;
CREATE TRIGGER libro_numeracion_solo_sube BEFORE UPDATE OR DELETE ON sitio.libro_numeracion
  FOR EACH ROW EXECUTE FUNCTION sitio.numeracion_solo_sube();
CREATE TRIGGER libro_numeracion_no_se_vacia BEFORE TRUNCATE ON sitio.libro_numeracion
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

-- ---------------------------------------------------------------------------------------------
-- Las hojas. Una fila es una hoja de reclamación (D.S. 011-2011-PCM, Anexo I), tal como la llenó la
-- persona, con la identificación del proveedor que vio al llenarla.
CREATE TABLE sitio.reclamaciones (
  id                  uuid        PRIMARY KEY,
  correlativo         integer     NOT NULL UNIQUE CHECK (correlativo >= 1),
  anio                integer     NOT NULL CHECK (anio BETWEEN 2026 AND 9999),
  recibida_en         timestamptz NOT NULL DEFAULT now(),
  fecha_recibida      date        NOT NULL,
  proveedor_nombre    text        NOT NULL CHECK (char_length(btrim(proveedor_nombre)) BETWEEN 1 AND 200),
  proveedor_ruc       text        CHECK (proveedor_ruc IS NULL OR proveedor_ruc ~ '^\d{11}$'),
  proveedor_domicilio text        CHECK (proveedor_domicilio IS NULL OR char_length(btrim(proveedor_domicilio)) BETWEEN 1 AND 300),
  proveedor_correo    text        NOT NULL CHECK (proveedor_correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND char_length(proveedor_correo) <= 120),
  nombre              text        CHECK (nombre IS NULL OR char_length(btrim(nombre)) BETWEEN 3 AND 120),
  documento_tipo      text        NOT NULL CHECK (documento_tipo IN ('dni', 'ce', 'pasaporte', 'ruc')),
  documento_numero    text,
  domicilio           text        CHECK (domicilio IS NULL OR char_length(btrim(domicilio)) BETWEEN 5 AND 200),
  correo              text        CHECK (correo IS NULL OR (correo = lower(btrim(correo)) AND correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND char_length(correo) <= 120)),
  telefono            text        CHECK (telefono IS NULL OR telefono ~ '^\+?\d{6,15}$'),
  es_menor_de_edad    boolean     NOT NULL,
  apoderado_nombre    text        CHECK (apoderado_nombre IS NULL OR char_length(btrim(apoderado_nombre)) BETWEEN 3 AND 120),
  pide_carta          boolean     NOT NULL DEFAULT false,
  bien_tipo           text        NOT NULL CHECK (bien_tipo IN ('producto', 'servicio')),
  bien_descripcion    text        CHECK (bien_descripcion IS NULL OR char_length(btrim(bien_descripcion)) BETWEEN 3 AND 300),
  monto               numeric(14, 2) CHECK (monto IS NULL OR monto >= 0),
  moneda_codigo       text        CHECK (moneda_codigo IS NULL OR moneda_codigo ~ '^[A-Z]{3}$'),
  tipo                text        NOT NULL CHECK (tipo IN ('reclamo', 'queja')),
  detalle             text        CHECK (detalle IS NULL OR char_length(btrim(detalle)) BETWEEN 10 AND 3000),
  pedido              text        CHECK (pedido IS NULL OR char_length(btrim(pedido)) BETWEEN 3 AND 1500),
  plazo_dias_habiles  integer     NOT NULL CHECK (plazo_dias_habiles BETWEEN 1 AND 60),
  responder_hasta     date        NOT NULL,
  aviso_version       text        NOT NULL CHECK (char_length(aviso_version) BETWEEN 1 AND 20),
  olvidada_en         timestamptz CHECK (olvidada_en IS NULL OR olvidada_en >= recibida_en),
  -- El año que se muestra con el número es el del día en que llegó.
  CHECK (anio = extract(year FROM fecha_recibida)),
  CHECK (responder_hasta > fecha_recibida),
  -- Un monto va siempre con su moneda.
  CHECK ((monto IS NULL) = (moneda_codigo IS NULL)),
  -- Mientras no se olvide, la hoja tiene todo lo que pide el Anexo I.
  CHECK (olvidada_en IS NOT NULL OR (nombre IS NOT NULL AND documento_numero IS NOT NULL AND domicilio IS NOT NULL
         AND correo IS NOT NULL AND bien_descripcion IS NOT NULL AND detalle IS NOT NULL AND pedido IS NOT NULL)),
  -- Olvidada, no queda ningún dato de la persona ni de lo que contó.
  CHECK (olvidada_en IS NULL OR (nombre IS NULL AND documento_numero IS NULL AND domicilio IS NULL AND correo IS NULL
         AND telefono IS NULL AND apoderado_nombre IS NULL AND bien_descripcion IS NULL AND detalle IS NULL AND pedido IS NULL)),
  -- Quien es menor de edad reclama con el nombre de su padre, su madre o quien le represente.
  CHECK (olvidada_en IS NOT NULL OR es_menor_de_edad = (apoderado_nombre IS NOT NULL)),
  -- El número del documento tiene la forma de su tipo (la misma que revisa servidor/libro.js).
  CHECK (documento_numero IS NULL
         OR (documento_tipo = 'dni' AND documento_numero ~ '^\d{8}$')
         OR (documento_tipo IN ('ce', 'pasaporte') AND documento_numero ~ '^[A-Z0-9]{6,12}$')
         OR (documento_tipo = 'ruc' AND documento_numero ~ '^(10|15|17|20)\d{9}$'))
);
CREATE INDEX reclamaciones_por_dia ON sitio.reclamaciones (recibida_en);
CREATE INDEX reclamaciones_por_plazo ON sitio.reclamaciones (responder_hasta, correlativo) WHERE olvidada_en IS NULL;
CREATE INDEX reclamaciones_por_correo ON sitio.reclamaciones (correo, recibida_en) WHERE correo IS NOT NULL;
COMMENT ON TABLE sitio.reclamaciones IS 'Libro de reclamaciones del sitio: una fila por hoja, tal como la llenó la persona. No se cambia ni se borra; a los años de libro_anios_conservacion se vacían sus datos personales. La escribe solo sitio_registrar_reclamacion.';
COMMENT ON COLUMN sitio.reclamaciones.id IS 'Número único que genera el navegador: la misma hoja enviada dos veces queda una vez.';
COMMENT ON COLUMN sitio.reclamaciones.correlativo IS 'Número de la hoja: 1, 2, 3... sin huecos ni repetidos, en una sola serie que no vuelve a 1 cada año.';
COMMENT ON COLUMN sitio.reclamaciones.anio IS 'Año en que llegó. Se muestra al final del número: 000000001-2026.';
COMMENT ON COLUMN sitio.reclamaciones.recibida_en IS 'Fecha y hora en que llegó. Es la que figura en la hoja.';
COMMENT ON COLUMN sitio.reclamaciones.fecha_recibida IS 'El día en que llegó, en la zona horaria del ajuste zona_horaria. Desde el día siguiente corre el plazo.';
COMMENT ON COLUMN sitio.reclamaciones.proveedor_nombre IS 'Razón social (o nombre) del proveedor que vio la persona en la hoja.';
COMMENT ON COLUMN sitio.reclamaciones.proveedor_ruc IS 'RUC del proveedor que vio la persona en la hoja. Vacío mientras no se haya completado servidor/titular.js.';
COMMENT ON COLUMN sitio.reclamaciones.proveedor_domicilio IS 'Domicilio del proveedor que vio la persona en la hoja.';
COMMENT ON COLUMN sitio.reclamaciones.proveedor_correo IS 'Correo del proveedor: a él llegan las respuestas de la persona.';
COMMENT ON COLUMN sitio.reclamaciones.nombre IS 'Dato personal. Nombre completo de quien reclama.';
COMMENT ON COLUMN sitio.reclamaciones.documento_tipo IS 'Tipo de documento: dni, ce (carné de extranjería), pasaporte o ruc.';
COMMENT ON COLUMN sitio.reclamaciones.documento_numero IS 'Dato personal. Número del documento, sin espacios ni guiones, en mayúsculas.';
COMMENT ON COLUMN sitio.reclamaciones.domicilio IS 'Dato personal. Domicilio de quien reclama.';
COMMENT ON COLUMN sitio.reclamaciones.correo IS 'Dato personal. Correo de quien reclama: ahí le llegan la copia de la hoja y la respuesta.';
COMMENT ON COLUMN sitio.reclamaciones.telefono IS 'Dato personal. Teléfono, si lo dejó. Solo dígitos, con + si trae código de país.';
COMMENT ON COLUMN sitio.reclamaciones.es_menor_de_edad IS 'Si quien reclama dijo ser menor de edad. Entonces el domicilio, el teléfono y el correo son los de su padre, madre o representante (art. 5).';
COMMENT ON COLUMN sitio.reclamaciones.apoderado_nombre IS 'Dato personal. Nombre del padre, la madre o quien represente al menor de edad.';
COMMENT ON COLUMN sitio.reclamaciones.pide_carta IS 'Si pidió la respuesta también por carta a su domicilio, además del correo (arts. 6 y 6-B).';
COMMENT ON COLUMN sitio.reclamaciones.bien_tipo IS 'Lo que contrató: producto o servicio.';
COMMENT ON COLUMN sitio.reclamaciones.bien_descripcion IS 'Qué producto o servicio fue, en sus palabras.';
COMMENT ON COLUMN sitio.reclamaciones.monto IS 'Monto reclamado, si lo indicó.';
COMMENT ON COLUMN sitio.reclamaciones.moneda_codigo IS 'Moneda del monto (ISO 4217, PEN para soles). Vacía si no hay monto.';
COMMENT ON COLUMN sitio.reclamaciones.tipo IS 'reclamo: no está conforme con el producto o el servicio. queja: no está conforme con la atención.';
COMMENT ON COLUMN sitio.reclamaciones.detalle IS 'Lo que pasó, en sus palabras.';
COMMENT ON COLUMN sitio.reclamaciones.pedido IS 'Lo que pide que haga el proveedor.';
COMMENT ON COLUMN sitio.reclamaciones.plazo_dias_habiles IS 'Días hábiles para responder que regían el día en que llegó (sitio.parametros_legales).';
COMMENT ON COLUMN sitio.reclamaciones.responder_hasta IS 'Último día para responder. Se fija al recibirla y no cambia.';
COMMENT ON COLUMN sitio.reclamaciones.aviso_version IS 'Versión del aviso de privacidad que vio la persona.';
COMMENT ON COLUMN sitio.reclamaciones.olvidada_en IS 'Cuándo se vaciaron sus datos personales, al vencer los años de conservación.';

-- Lo único que se le puede hacer a una hoja: olvidar sus datos personales, pasados los años que
-- fija la ley. Todo lo demás de la fila queda igual. Borrarla o vaciar la tabla, nunca.
CREATE FUNCTION sitio.reclamacion_no_se_cambia() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_anios integer;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.olvidada_en IS NULL AND NEW.olvidada_en IS NOT NULL THEN
    v_anios := sitio.parametro_legal('libro_anios_conservacion', OLD.fecha_recibida)::integer;
    IF v_anios IS NOT NULL AND OLD.recibida_en < now() - make_interval(years => v_anios)
       AND (NEW.id, NEW.anio, NEW.correlativo, NEW.recibida_en, NEW.fecha_recibida, NEW.proveedor_nombre,
            NEW.proveedor_ruc, NEW.proveedor_domicilio, NEW.proveedor_correo, NEW.documento_tipo,
            NEW.es_menor_de_edad, NEW.pide_carta, NEW.bien_tipo, NEW.monto, NEW.moneda_codigo, NEW.tipo,
            NEW.plazo_dias_habiles, NEW.responder_hasta, NEW.aviso_version)
           IS NOT DISTINCT FROM
           (OLD.id, OLD.anio, OLD.correlativo, OLD.recibida_en, OLD.fecha_recibida, OLD.proveedor_nombre,
            OLD.proveedor_ruc, OLD.proveedor_domicilio, OLD.proveedor_correo, OLD.documento_tipo,
            OLD.es_menor_de_edad, OLD.pide_carta, OLD.bien_tipo, OLD.monto, OLD.moneda_codigo, OLD.tipo,
            OLD.plazo_dias_habiles, OLD.responder_hasta, OLD.aviso_version) THEN
      RETURN NEW;  -- Que los datos personales queden vacíos lo exige el CHECK de la tabla.
    END IF;
  END IF;
  RAISE EXCEPTION 'Una hoja del libro de reclamaciones no se cambia ni se borra: queda como la escribió quien reclamó.' USING ERRCODE = 'P0001';
END
$$;
CREATE TRIGGER reclamaciones_no_se_cambian BEFORE UPDATE OR DELETE ON sitio.reclamaciones
  FOR EACH ROW EXECUTE FUNCTION sitio.reclamacion_no_se_cambia();

-- Una hoja entra solo con el número que acaba de dar la numeración: nadie anota una hoja a mano
-- con otro número ni deja un hueco.
CREATE FUNCTION sitio.reclamacion_con_su_numero() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.correlativo IS DISTINCT FROM (SELECT n.ultimo FROM sitio.libro_numeracion n WHERE n.unica)
     OR EXISTS (SELECT 1 FROM sitio.reclamaciones r WHERE r.correlativo >= NEW.correlativo) THEN
    RAISE EXCEPTION 'Una hoja entra solo con el número que le da el libro (sitio_registrar_reclamacion).' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER reclamaciones_con_su_numero BEFORE INSERT ON sitio.reclamaciones
  FOR EACH ROW EXECUTE FUNCTION sitio.reclamacion_con_su_numero();
CREATE TRIGGER reclamaciones_no_se_vacian BEFORE TRUNCATE ON sitio.reclamaciones
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

-- Las respuestas del proveedor: «Observaciones y acciones adoptadas por el proveedor» del Anexo I.
-- Se anexan: si hace falta decir algo más, es otra respuesta, y las dos quedan a la vista.
CREATE TABLE sitio.reclamacion_respuestas (
  id             uuid        PRIMARY KEY,
  reclamacion_id uuid        NOT NULL REFERENCES sitio.reclamaciones (id),
  respondida_en  timestamptz NOT NULL DEFAULT now(),
  respondida_por text        NOT NULL CHECK (char_length(respondida_por) BETWEEN 1 AND 120),
  texto          text        CHECK (texto IS NULL OR char_length(btrim(texto)) BETWEEN 10 AND 5000),
  olvidada_en    timestamptz,
  CHECK ((texto IS NULL) = (olvidada_en IS NOT NULL))
);
CREATE INDEX reclamacion_respuestas_por_hoja ON sitio.reclamacion_respuestas (reclamacion_id, respondida_en);
COMMENT ON TABLE sitio.reclamacion_respuestas IS 'Lo que el equipo respondió a cada hoja, y cuándo. Solo se anexa; el texto se vacía junto con los datos de la hoja.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.id IS 'Número único que genera el panel: la misma respuesta enviada dos veces queda una vez.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.reclamacion_id IS 'La hoja que responde.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.respondida_en IS 'Cuándo se respondió. Es la fecha de comunicación de la respuesta que pide la hoja.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.respondida_por IS 'Correo de quien del equipo respondió. No sale en el correo a la persona.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.texto IS 'Dato personal. La respuesta, como le llegó a la persona.';
COMMENT ON COLUMN sitio.reclamacion_respuestas.olvidada_en IS 'Cuándo se vació el texto, junto con los datos de la hoja.';

CREATE FUNCTION sitio.respuesta_no_se_cambia() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.olvidada_en IS NULL AND NEW.olvidada_en IS NOT NULL AND NEW.texto IS NULL
     AND (NEW.id, NEW.reclamacion_id, NEW.respondida_en, NEW.respondida_por)
         IS NOT DISTINCT FROM (OLD.id, OLD.reclamacion_id, OLD.respondida_en, OLD.respondida_por)
     AND EXISTS (SELECT 1 FROM sitio.reclamaciones r WHERE r.id = OLD.reclamacion_id AND r.olvidada_en IS NOT NULL) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Una respuesta del libro de reclamaciones no se cambia ni se borra: si falta algo, se envía otra.' USING ERRCODE = 'P0001';
END
$$;
CREATE TRIGGER reclamacion_respuestas_no_se_cambian BEFORE UPDATE OR DELETE ON sitio.reclamacion_respuestas
  FOR EACH ROW EXECUTE FUNCTION sitio.respuesta_no_se_cambia();
CREATE TRIGGER reclamacion_respuestas_no_se_vacian BEFORE TRUNCATE ON sitio.reclamacion_respuestas
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

-- Las hojas que el equipo marcó como «no es un reclamo»: las llenó un robot o fueron una prueba del
-- equipo. No se borran ni se esconden: salen de «por responder» y quedan en su propia lista, con quién
-- y cuándo. Solo se anexa: una hoja descartada no vuelve, por eso el panel lo pregunta antes.
CREATE TABLE sitio.reclamacion_descartes (
  reclamacion_id uuid        PRIMARY KEY REFERENCES sitio.reclamaciones (id),
  descartada_en  timestamptz NOT NULL DEFAULT now(),
  descartada_por text        NOT NULL CHECK (char_length(descartada_por) BETWEEN 1 AND 120),
  motivo         text        NOT NULL CHECK (motivo IN ('robot', 'prueba'))
);
COMMENT ON TABLE sitio.reclamacion_descartes IS 'Hojas que no son un reclamo: las llenó un robot o fueron una prueba del equipo. Solo se anexa.';
COMMENT ON COLUMN sitio.reclamacion_descartes.reclamacion_id IS 'La hoja.';
COMMENT ON COLUMN sitio.reclamacion_descartes.descartada_en IS 'Cuándo se marcó.';
COMMENT ON COLUMN sitio.reclamacion_descartes.descartada_por IS 'Correo de quien del equipo la marcó.';
COMMENT ON COLUMN sitio.reclamacion_descartes.motivo IS 'robot: la llenó una máquina. prueba: la dejó el equipo para probar el libro.';
CREATE TRIGGER reclamacion_descartes_solo_se_anexan BEFORE UPDATE OR DELETE ON sitio.reclamacion_descartes
  FOR EACH ROW EXECUTE FUNCTION sitio.solo_se_anexa();
CREATE TRIGGER reclamacion_descartes_no_se_vacian BEFORE TRUNCATE ON sitio.reclamacion_descartes
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

-- Cada correo que salió (o no) por una hoja: la copia al recibirla y cada respuesta. Es la bandeja
-- de salida: la base encola el correo y después anota qué contestó Resend. Un reenvío es otra fila.
CREATE TABLE sitio.reclamacion_envios (
  id             bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reclamacion_id uuid        NOT NULL REFERENCES sitio.reclamaciones (id),
  respuesta_id   uuid        REFERENCES sitio.reclamacion_respuestas (id),
  que            text        NOT NULL CHECK (que IN ('copia', 'respuesta')),
  pedido_por     text        CHECK (pedido_por IS NULL OR char_length(pedido_por) BETWEEN 1 AND 120),
  encolado_en    timestamptz NOT NULL DEFAULT now(),
  solicitud_id   bigint,
  resultado      text        NOT NULL CHECK (resultado IN ('en_camino', 'enviado', 'fallo', 'sin_confirmar', 'no_salio')),
  motivo         text        CHECK (motivo IS NULL OR motivo IN ('sin_clave', 'tope', 'sospecha', 'error')),
  detalle        text        CHECK (detalle IS NULL OR char_length(detalle) <= 300),
  resuelto_en    timestamptz,
  -- La respuesta dice cuál; la copia, ninguna.
  CHECK ((que = 'respuesta') = (respuesta_id IS NOT NULL)),
  -- No salió: no hay pedido a pg_net, y se sabe por qué. Salió: hay pedido y no hay motivo.
  CHECK ((resultado = 'no_salio') = (solicitud_id IS NULL)),
  CHECK ((resultado = 'no_salio') = (motivo IS NOT NULL)),
  -- Solo lo que va en camino está sin resolver.
  CHECK ((resultado = 'en_camino') = (resuelto_en IS NULL))
);
CREATE INDEX reclamacion_envios_por_hoja ON sitio.reclamacion_envios (reclamacion_id, encolado_en);
CREATE INDEX reclamacion_envios_por_dia ON sitio.reclamacion_envios (encolado_en) WHERE que = 'copia';
CREATE INDEX reclamacion_envios_en_camino ON sitio.reclamacion_envios (solicitud_id) WHERE resultado = 'en_camino';
COMMENT ON TABLE sitio.reclamacion_envios IS 'Cada correo de una hoja del libro (la copia y cada respuesta) y qué pasó con él. Un reenvío es otra fila; una fila solo cambia de «en camino» a su resultado.';
COMMENT ON COLUMN sitio.reclamacion_envios.id IS 'Orden del envío.';
COMMENT ON COLUMN sitio.reclamacion_envios.reclamacion_id IS 'La hoja.';
COMMENT ON COLUMN sitio.reclamacion_envios.respuesta_id IS 'La respuesta que lleva, si es una respuesta.';
COMMENT ON COLUMN sitio.reclamacion_envios.que IS 'copia: la hoja, al recibirla. respuesta: una respuesta del equipo.';
COMMENT ON COLUMN sitio.reclamacion_envios.pedido_por IS 'Correo de quien del equipo lo mandó. Vacío: la copia automática al recibir la hoja.';
COMMENT ON COLUMN sitio.reclamacion_envios.encolado_en IS 'Cuándo se pidió el envío.';
COMMENT ON COLUMN sitio.reclamacion_envios.solicitud_id IS 'Número del pedido en pg_net (net._http_response.id), para saber qué contestó Resend.';
COMMENT ON COLUMN sitio.reclamacion_envios.resultado IS 'en_camino, enviado (Resend lo aceptó), fallo (Resend lo rechazó o no respondió), sin_confirmar (pg_net ya no guarda la respuesta) o no_salio.';
COMMENT ON COLUMN sitio.reclamacion_envios.motivo IS 'Por qué no salió: sin_clave (falta resend_api_key), tope (muchas copias hoy), sospecha (lo llenó un robot) o error.';
COMMENT ON COLUMN sitio.reclamacion_envios.detalle IS 'Lo que contestó Resend cuando falló, sin datos de la persona.';
COMMENT ON COLUMN sitio.reclamacion_envios.resuelto_en IS 'Cuándo se supo el resultado.';

CREATE FUNCTION sitio.envio_solo_se_resuelve() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.resultado = 'en_camino' AND NEW.resultado IN ('enviado', 'fallo', 'sin_confirmar')
     AND (NEW.id, NEW.reclamacion_id, NEW.respuesta_id, NEW.que, NEW.pedido_por, NEW.encolado_en, NEW.solicitud_id, NEW.motivo)
         IS NOT DISTINCT FROM
         (OLD.id, OLD.reclamacion_id, OLD.respuesta_id, OLD.que, OLD.pedido_por, OLD.encolado_en, OLD.solicitud_id, OLD.motivo) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Un envío del libro solo pasa de «en camino» a su resultado: no se cambia ni se borra.' USING ERRCODE = 'P0001';
END
$$;
CREATE TRIGGER reclamacion_envios_solo_se_resuelven BEFORE UPDATE OR DELETE ON sitio.reclamacion_envios
  FOR EACH ROW EXECUTE FUNCTION sitio.envio_solo_se_resuelve();
CREATE TRIGGER reclamacion_envios_no_se_vacian BEFORE TRUNCATE ON sitio.reclamacion_envios
  FOR EACH STATEMENT EXECUTE FUNCTION sitio.solo_se_anexa();

ALTER TABLE sitio.parametros_legales     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.feriados               ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.libro_numeracion       ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.reclamaciones          ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.reclamacion_respuestas ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.reclamacion_envios     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.reclamacion_descartes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitio.libro_proveedor        ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA sitio FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Ajustes y permiso.
INSERT INTO sitio.ajustes (clave, valor, explicacion, minimo, maximo) VALUES
  ('reclamaciones_por_dia', '1000', 'Cuántas hojas del libro de reclamaciones se aceptan por día en todo el sitio. Solo frena una avalancha a máquina: un libro que no recibe reclamos es una falta.', 100, 100000),
  ('copias_por_dia', '30', 'Cuántas copias de la hoja salen por correo por día. Pasado el tope, la hoja se guarda y la persona la ve en pantalla, pero no sale el correo.', 1, 1000),
  ('copias_por_correo_dia', '3', 'Cuántas copias de la hoja recibe un mismo correo por día. Impide usar el libro para llenarle el correo a alguien.', 1, 20)
ON CONFLICT (clave) DO NOTHING;

INSERT INTO sitio.permisos (codigo, nombre, descripcion, orden) VALUES
  ('atender_reclamos', 'Atender el libro de reclamaciones', 'Ver las hojas del libro de reclamaciones, con los datos de quien reclama, y responderlas.', 37)
ON CONFLICT (codigo) DO NOTHING;
INSERT INTO sitio.rol_permisos (rol, permiso) VALUES
  ('lider', 'atender_reclamos'), ('administrador', 'atender_reclamos')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------------------------
-- Ayudas internas.

-- El valor legal que regía en una fecha. Vacío si ninguno regía.
CREATE FUNCTION sitio.parametro_legal(p_clave text, p_fecha date) RETURNS text
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT p.valor FROM sitio.parametros_legales p
   WHERE p.clave = p_clave AND p.vigente_desde <= p_fecha
   ORDER BY p.vigente_desde DESC LIMIT 1
$$;
COMMENT ON FUNCTION sitio.parametro_legal(text, date) IS 'El valor legal que regía en esa fecha (la del hecho, no la de hoy).';

CREATE FUNCTION sitio.es_dia_habil(p_dia date) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT extract(isodow FROM p_dia) < 6 AND NOT EXISTS (SELECT 1 FROM sitio.feriados f WHERE f.fecha = p_dia)
$$;
COMMENT ON FUNCTION sitio.es_dia_habil(date) IS 'De lunes a viernes, y que no sea feriado nacional.';

-- El día en que vence un plazo de N días hábiles que empieza a contar el día siguiente a p_desde.
CREATE FUNCTION sitio.sumar_dias_habiles(p_desde date, p_dias integer) RETURNS date
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE
  v_dia date := p_desde;
  v_contados integer := 0;
BEGIN
  IF p_dias IS NULL OR p_dias < 1 THEN RAISE EXCEPTION 'El plazo debe ser de al menos un día hábil.'; END IF;
  LOOP
    v_dia := v_dia + 1;
    IF sitio.es_dia_habil(v_dia) THEN
      v_contados := v_contados + 1;
      EXIT WHEN v_contados = p_dias;
    END IF;
  END LOOP;
  RETURN v_dia;
END
$$;
COMMENT ON FUNCTION sitio.sumar_dias_habiles(date, integer) IS 'El último día de un plazo de N días hábiles contados desde el día siguiente.';

-- Cuántos días hábiles quedan desde hoy hasta el último día, sin contar hoy (0: vence hoy). Si ya
-- venció, cuántos días corridos pasaron, en negativo.
CREATE FUNCTION sitio.dias_habiles_hasta(p_hoy date, p_hasta date) RETURNS integer
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT CASE WHEN p_hasta < p_hoy THEN p_hasta - p_hoy
              ELSE (SELECT count(*)::integer FROM generate_series(p_hoy + 1, p_hasta, interval '1 day') d
                     WHERE sitio.es_dia_habil(d::date)) END
$$;
COMMENT ON FUNCTION sitio.dias_habiles_hasta(date, date) IS 'Días hábiles que quedan hasta el último día (0: vence hoy); si ya venció, los días corridos de atraso en negativo.';

-- El buzón al que llega de verdad un correo, para contar el tope por dirección: sin mayúsculas, sin
-- «+etiqueta» y sin puntos antes de la arroba. Algunos servicios entregan nombre.apellido+x@ en el
-- mismo buzón que nombreapellido@. Solo sirve para contar: en otros servicios junta buzones distintos,
-- y eso solo hace el tope más estricto.
CREATE FUNCTION sitio.correo_buzon(p_correo text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT replace(split_part(split_part(lower(p_correo), '@', 1), '+', 1), '.', '') || '@' || split_part(lower(p_correo), '@', 2)
$$;

-- 000000001-2026: nueve cifras y el año.
CREATE FUNCTION sitio.numero_hoja(p_anio integer, p_correlativo integer) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT lpad(p_correlativo::text, 9, '0') || '-' || p_anio
$$;

-- Los nombres que lee la persona. Son los mismos de servidor/libro.js (la prueba los compara).
CREATE FUNCTION sitio.documento_texto(p_codigo text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_codigo WHEN 'dni' THEN 'DNI' WHEN 'ce' THEN 'Carné de extranjería'
                       WHEN 'pasaporte' THEN 'Pasaporte' WHEN 'ruc' THEN 'RUC' END
$$;
CREATE FUNCTION sitio.tipo_texto(p_codigo text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_codigo WHEN 'reclamo' THEN 'Reclamo' WHEN 'queja' THEN 'Queja' END
$$;
CREATE FUNCTION sitio.bien_texto(p_codigo text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_codigo WHEN 'servicio' THEN 'Servicio' WHEN 'producto' THEN 'Producto' END
$$;
-- S/ 1,250.50. En otra moneda, su código delante.
CREATE FUNCTION sitio.importe_texto(p_monto numeric, p_moneda text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN p_monto IS NULL THEN NULL
              ELSE CASE p_moneda WHEN 'PEN' THEN 'S/' ELSE p_moneda END || ' ' || to_char(p_monto, 'FM999,999,999,990.00') END
$$;
CREATE FUNCTION sitio.fecha_texto(p_dia date) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT to_char(p_dia, 'DD/MM/YYYY')
$$;

-- La hoja en texto, para el correo. Lleva todo lo que la persona llenó, como en el Anexo I.
CREATE FUNCTION sitio.hoja_en_texto(h sitio.reclamaciones) RETURNS text
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT 'HOJA DE RECLAMACIÓN N.° ' || sitio.numero_hoja(h.anio, h.correlativo) || E'\n'
      || 'Fecha y hora: ' || to_char(h.recibida_en AT TIME ZONE sitio.zona(), 'DD/MM/YYYY HH24:MI') || E'\n\n'
      || 'PROVEEDOR' || E'\n'
      || h.proveedor_nombre || E'\n'
      || coalesce('RUC: ' || h.proveedor_ruc || E'\n', '')
      || coalesce('Domicilio: ' || h.proveedor_domicilio || E'\n', '')
      || 'Correo: ' || h.proveedor_correo || E'\n\n'
      || '1. QUIEN RECLAMA' || E'\n'
      || 'Nombre: ' || h.nombre || E'\n'
      || 'Documento: ' || sitio.documento_texto(h.documento_tipo) || ' ' || h.documento_numero || E'\n'
      || 'Domicilio: ' || h.domicilio || E'\n'
      || 'Teléfono: ' || coalesce(h.telefono, 'No lo dejó') || E'\n'
      || 'Correo: ' || h.correo || E'\n'
      || CASE WHEN h.es_menor_de_edad THEN 'Es menor de edad. Padre, madre o representante: ' || h.apoderado_nombre || E'\n' ELSE '' END
      || CASE WHEN h.pide_carta THEN 'Pidió la respuesta también por carta a su domicilio.' || E'\n' ELSE '' END
      || E'\n' || '2. LO QUE CONTRATÓ' || E'\n'
      || sitio.bien_texto(h.bien_tipo) || ': ' || h.bien_descripcion || E'\n'
      || 'Monto reclamado: ' || coalesce(sitio.importe_texto(h.monto, h.moneda_codigo), 'No lo indicó') || E'\n\n'
      || '3. SU ' || upper(sitio.tipo_texto(h.tipo)) || E'\n'
      || 'Lo que pasó:' || E'\n' || h.detalle || E'\n\n'
      || 'Lo que pide:' || E'\n' || h.pedido || E'\n\n'
      || '4. LA RESPUESTA' || E'\n'
      || 'Le responderemos a este correo a más tardar el ' || sitio.fecha_texto(h.responder_hasta)
      || ', dentro de los ' || h.plazo_dias_habiles || ' días hábiles que fija la ley, que no se pueden ampliar.' || E'\n\n'
      || 'Reclamo: disconformidad relacionada a los productos o servicios.' || E'\n'
      || 'Queja: disconformidad no relacionada a los productos o servicios; o, malestar o descontento respecto a la atención al público.' || E'\n\n'
      || 'La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el Indecopi.' || E'\n'
      || 'El proveedor debe dar respuesta al reclamo o queja en un plazo no mayor a ' || h.plazo_dias_habiles || ' días hábiles, el cual es improrrogable.'
$$;
COMMENT ON FUNCTION sitio.hoja_en_texto(sitio.reclamaciones) IS 'La hoja de reclamación completa, en texto, para la copia que va al correo de la persona.';

-- Encola un correo de una hoja (la copia o una respuesta) y anota el envío. Si no puede salir
-- (p_retener, sin clave en la bóveda o pg_net falla), lo anota con su motivo y no rompe nada:
-- la hoja y la respuesta quedan guardadas igual.
CREATE FUNCTION sitio.encolar_envio(p_reclamacion uuid, p_que text, p_respuesta uuid, p_quien text, p_retener text)
RETURNS sitio.reclamacion_envios
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  h sitio.reclamaciones;
  r sitio.reclamacion_respuestas;
  e sitio.reclamacion_envios;
  v_clave text;
  v_numero text;
  v_asunto text;
  v_texto text;
  v_solicitud bigint;
  v_motivo text := p_retener;
  v_detalle text;
BEGIN
  SELECT * INTO h FROM sitio.reclamaciones WHERE id = p_reclamacion;
  IF p_que = 'respuesta' THEN SELECT * INTO r FROM sitio.reclamacion_respuestas WHERE id = p_respuesta; END IF;
  IF v_motivo IS NULL THEN
    SELECT decrypted_secret INTO v_clave FROM vault.decrypted_secrets WHERE name = 'resend_api_key' LIMIT 1;
    IF v_clave IS NULL OR v_clave = '' THEN v_motivo := 'sin_clave'; END IF;
  END IF;
  IF v_motivo IS NULL THEN
    v_numero := sitio.numero_hoja(h.anio, h.correlativo);
    IF p_que = 'copia' THEN
      v_asunto := 'Copia de su ' || lower(sitio.tipo_texto(h.tipo)) || ': hoja de reclamación N.° ' || v_numero;
      v_texto := 'Hola, ' || h.nombre || ':' || E'\n\n'
        || 'Recibimos su ' || lower(sitio.tipo_texto(h.tipo)) || ' en el libro de reclamaciones de ' || h.proveedor_nombre
        || '. Esta es la copia de su hoja. Guárdela: es su constancia.' || E'\n\n'
        || sitio.hoja_en_texto(h) || E'\n\n'
        || 'Si quiere agregar algo, responda este correo.';
    ELSE
      v_asunto := 'Respuesta a su ' || lower(sitio.tipo_texto(h.tipo)) || ': hoja de reclamación N.° ' || v_numero;
      v_texto := 'Hola, ' || h.nombre || ':' || E'\n\n'
        || 'Esta es nuestra respuesta a la hoja de reclamación N.° ' || v_numero || ', que nos dejó el '
        || sitio.fecha_texto(h.fecha_recibida) || '.' || E'\n\n'
        || r.texto || E'\n\n'
        || 'Si tiene una duda sobre esta respuesta, responda este correo.' || E'\n\n'
        || 'La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el Indecopi.' || E'\n\n'
        || h.proveedor_nombre || coalesce(', RUC ' || h.proveedor_ruc, '');
    END IF;
    BEGIN
      SELECT net.http_post(
        url := 'https://api.resend.com/emails',
        headers := jsonb_build_object('Authorization', 'Bearer ' || v_clave, 'Content-Type', 'application/json'),
        body := jsonb_build_object(
          'from', sitio.ajuste('correo_remitente', 'Coddvisor <avisos@coddvisor.com>'),
          'to', jsonb_build_array(h.correo),
          'reply_to', h.proveedor_correo,
          'subject', v_asunto,
          'text', v_texto)) INTO v_solicitud;
    EXCEPTION WHEN OTHERS THEN
      v_motivo := 'error';
      v_detalle := left(SQLERRM, 300);
      v_solicitud := NULL;
    END;
  END IF;
  INSERT INTO sitio.reclamacion_envios (reclamacion_id, respuesta_id, que, pedido_por, solicitud_id, resultado, motivo, detalle, resuelto_en)
  VALUES (p_reclamacion, CASE WHEN p_que = 'respuesta' THEN p_respuesta END, p_que, p_quien, v_solicitud,
          CASE WHEN v_motivo IS NULL THEN 'en_camino' ELSE 'no_salio' END, v_motivo, v_detalle,
          CASE WHEN v_motivo IS NULL THEN NULL ELSE now() END)
  RETURNING * INTO e;
  RETURN e;
END
$$;
COMMENT ON FUNCTION sitio.encolar_envio(uuid, text, uuid, text, text) IS 'Encola por pg_net el correo de una hoja (la copia o una respuesta) hacia Resend y anota el envío, o por qué no salió.';

-- Anota qué contestó Resend a cada correo en camino. pg_net guarda la contestación un tiempo
-- (pg_net.ttl, 6 horas si no se cambió): pasado ese tiempo sin verla, queda «sin confirmar».
CREATE FUNCTION sitio.revisar_envios(p_reclamacion uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  v_ttl interval := coalesce(nullif(current_setting('pg_net.ttl', true), ''), '6 hours')::interval;
BEGIN
  -- Si no se puede leer lo que guarda pg_net (otra versión, sin permiso), no rompe el panel: los
  -- correos quedan en camino y, pasado el tiempo, «sin confirmar».
  IF to_regclass('net._http_response') IS NOT NULL THEN
   BEGIN
    UPDATE sitio.reclamacion_envios e
       SET resultado = CASE WHEN x.status_code BETWEEN 200 AND 299 THEN 'enviado' ELSE 'fallo' END,
           detalle = CASE WHEN x.status_code BETWEEN 200 AND 299 THEN NULL
                          ELSE left(concat_ws(': ', 'Resend respondió ' || x.status_code,
                                              CASE WHEN x.timed_out THEN 'no respondió a tiempo' END, x.error_msg), 300) END,
           resuelto_en = now()
      FROM net._http_response x
     WHERE x.id = e.solicitud_id AND e.resultado = 'en_camino'
       AND (p_reclamacion IS NULL OR e.reclamacion_id = p_reclamacion);
   EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'No se pudo leer net._http_response: %', SQLERRM;
   END;
  END IF;
  UPDATE sitio.reclamacion_envios e SET resultado = 'sin_confirmar', resuelto_en = now()
   WHERE e.resultado = 'en_camino' AND e.encolado_en < now() - v_ttl
     AND (p_reclamacion IS NULL OR e.reclamacion_id = p_reclamacion);
END
$$;
COMMENT ON FUNCTION sitio.revisar_envios(uuid) IS 'Pasa los correos en camino a enviado o fallo según lo que contestó Resend (net._http_response).';

-- Pasados los años de conservación, vacía los datos personales de las hojas y de sus respuestas.
-- Queda el número, la fecha, el tipo y cuándo se respondió. Se llama desde el panel, así no hace
-- falta una tarea programada.
CREATE FUNCTION sitio.olvidar_reclamaciones_vencidas() RETURNS integer
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  v_cuantas integer;
BEGIN
  -- Los años que regían el día de cada hoja (la fecha del hecho, no la de hoy).
  UPDATE sitio.reclamaciones
     SET nombre = NULL, documento_numero = NULL, domicilio = NULL, correo = NULL, telefono = NULL,
         apoderado_nombre = NULL, bien_descripcion = NULL, detalle = NULL, pedido = NULL, olvidada_en = now()
   WHERE olvidada_en IS NULL
     AND recibida_en < now() - make_interval(years => sitio.parametro_legal('libro_anios_conservacion', fecha_recibida)::integer);
  GET DIAGNOSTICS v_cuantas = ROW_COUNT;
  UPDATE sitio.reclamacion_respuestas x SET texto = NULL, olvidada_en = now()
    FROM sitio.reclamaciones r
   WHERE r.id = x.reclamacion_id AND r.olvidada_en IS NOT NULL AND x.olvidada_en IS NULL;
  RETURN v_cuantas;
END
$$;
COMMENT ON FUNCTION sitio.olvidar_reclamaciones_vencidas() IS 'Vacía los datos personales de las hojas que pasaron los años de conservación (Ley 29733). Devuelve cuántas.';

-- Lo que la persona recibe al dejar su hoja: el número, la fecha y hora, el plazo y la copia.
CREATE FUNCTION sitio.recibo_de(h sitio.reclamaciones, p_nuevo boolean) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'nuevo', p_nuevo, 'id', h.id, 'numero', sitio.numero_hoja(h.anio, h.correlativo),
    'recibida_en', h.recibida_en,
    'fecha_hora', to_char(h.recibida_en AT TIME ZONE sitio.zona(), 'DD/MM/YYYY HH24:MI'),
    'responder_hasta', h.responder_hasta, 'responder_hasta_texto', sitio.fecha_texto(h.responder_hasta),
    'plazo_dias_habiles', h.plazo_dias_habiles,
    'copia', (SELECT jsonb_build_object('resultado', e.resultado, 'motivo', e.motivo)
                FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = h.id AND e.que = 'copia'
               ORDER BY e.id DESC LIMIT 1))
$$;

-- Lo que ve el equipo de una hoja: todo lo que llenó la persona, el plazo, las respuestas y los correos.
CREATE FUNCTION sitio.hoja_para_equipo(h sitio.reclamaciones, p_hoy date) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT to_jsonb(h) - 'olvidada_en' || jsonb_build_object(
    'numero', sitio.numero_hoja(h.anio, h.correlativo),
    'fecha_hora', to_char(h.recibida_en AT TIME ZONE sitio.zona(), 'DD/MM/YYYY HH24:MI'),
    'documento_texto', sitio.documento_texto(h.documento_tipo),
    'monto_texto', sitio.importe_texto(h.monto, h.moneda_codigo),
    'responder_hasta_texto', sitio.fecha_texto(h.responder_hasta),
    'dias_restantes', sitio.dias_habiles_hasta(p_hoy, h.responder_hasta),
    'respuestas', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'texto', r.texto, 'respondida_en', r.respondida_en,
                                    'respondida_por', r.respondida_por, 'a_tiempo', (r.respondida_en AT TIME ZONE sitio.zona())::date <= h.responder_hasta)
                                    ORDER BY r.respondida_en, r.id), '[]')
                     FROM sitio.reclamacion_respuestas r WHERE r.reclamacion_id = h.id),
    'descarte', (SELECT jsonb_build_object('motivo', d.motivo, 'descartada_en', d.descartada_en, 'descartada_por', d.descartada_por)
                   FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = h.id),
    'envios', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'que', e.que, 'respuesta_id', e.respuesta_id,
                                 'resultado', e.resultado, 'motivo', e.motivo, 'detalle', e.detalle,
                                 'encolado_en', e.encolado_en, 'pedido_por', e.pedido_por) ORDER BY e.id), '[]')
                 FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = h.id))
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA sitio FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lo que puede llamar cualquiera (el sitio). El libro se usa sin cuenta.

-- 1. Guardar una hoja. La llama functions/api/libro.js, que ya revisó la forma.
-- Devuelve el recibo (número, fecha y hora, plazo y cómo va la copia). La misma hoja dos veces
-- devuelve el mismo recibo con nuevo = false. Pasado el tope del día, {lleno: true}.
CREATE FUNCTION public.sitio_registrar_reclamacion(p jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id uuid := (p ->> 'id')::uuid;
  v_ahora timestamptz;
  v_fecha date;
  v_anio integer;
  v_desde timestamptz;
  v_plazo integer;
  v_correlativo integer;
  v_retener text;
  v_prov sitio.libro_proveedor;
  h sitio.reclamaciones;
BEGIN
  SELECT * INTO h FROM sitio.reclamaciones WHERE id = v_id;
  IF h.id IS NOT NULL THEN RETURN sitio.recibo_de(h, false); END IF;

  -- El candado de la numeración pone en fila a quien deja una hoja al mismo tiempo.
  PERFORM 1 FROM sitio.libro_numeracion WHERE unica FOR UPDATE;
  -- Ya en fila: si la misma hoja entró mientras esperaba, se devuelve esa, sin gastar un número.
  SELECT * INTO h FROM sitio.reclamaciones WHERE id = v_id;
  IF h.id IS NOT NULL THEN RETURN sitio.recibo_de(h, false); END IF;

  -- La hora se toma ya en fila: así los números y las horas van en el mismo orden, también en el
  -- cambio de año.
  v_ahora := clock_timestamp();
  v_fecha := (v_ahora AT TIME ZONE sitio.zona())::date;
  v_anio := extract(year FROM v_fecha)::integer;
  v_desde := date_trunc('day', v_ahora AT TIME ZONE sitio.zona()) AT TIME ZONE sitio.zona();
  v_plazo := sitio.parametro_legal('libro_dias_habiles_respuesta', v_fecha)::integer;
  IF v_plazo IS NULL THEN
    RAISE EXCEPTION 'Falta el plazo legal de respuesta del libro (sitio.parametros_legales).' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO v_prov FROM sitio.libro_proveedor WHERE unica;
  IF (SELECT count(*) FROM sitio.reclamaciones WHERE recibida_en >= v_desde) >= sitio.ajuste('reclamaciones_por_dia', '1000')::integer THEN
    RETURN jsonb_build_object('nuevo', false, 'lleno', true);
  END IF;
  UPDATE sitio.libro_numeracion SET ultimo = ultimo + 1 WHERE unica RETURNING ultimo INTO v_correlativo;

  INSERT INTO sitio.reclamaciones (
    id, anio, correlativo, recibida_en, fecha_recibida, proveedor_nombre, proveedor_ruc, proveedor_domicilio, proveedor_correo,
    nombre, documento_tipo, documento_numero, domicilio, correo, telefono, es_menor_de_edad, apoderado_nombre, pide_carta,
    bien_tipo, bien_descripcion, monto, moneda_codigo, tipo, detalle, pedido, plazo_dias_habiles, responder_hasta, aviso_version)
  VALUES (
    v_id, v_anio, v_correlativo, v_ahora, v_fecha,
    v_prov.nombre, v_prov.ruc, v_prov.domicilio, v_prov.correo,
    btrim(p ->> 'nombre'), p ->> 'documento_tipo', upper(btrim(p ->> 'documento_numero')), btrim(p ->> 'domicilio'),
    lower(btrim(p ->> 'correo')), nullif(btrim(coalesce(p ->> 'telefono', '')), ''),
    coalesce((p ->> 'es_menor_de_edad')::boolean, false), nullif(btrim(coalesce(p ->> 'apoderado_nombre', '')), ''),
    coalesce((p ->> 'pide_carta')::boolean, false),
    p ->> 'bien_tipo', btrim(p ->> 'bien_descripcion'), (p ->> 'monto')::numeric, nullif(p ->> 'moneda_codigo', ''),
    p ->> 'tipo', btrim(p ->> 'detalle'), btrim(p ->> 'pedido'),
    v_plazo, sitio.sumar_dias_habiles(v_fecha, v_plazo), p ->> 'aviso_version')
  RETURNING * INTO h;

  -- La copia al correo de la persona. Pasados los topes del día, la hoja se guarda igual y la
  -- persona la ve en pantalla, pero el correo no sale: así nadie usa el libro para mandar correos.
  v_retener := CASE
    WHEN coalesce((p ->> 'sospecha')::boolean, false) THEN 'sospecha'
    WHEN (SELECT count(*) FROM sitio.reclamacion_envios e
           WHERE e.que = 'copia' AND e.pedido_por IS NULL AND e.solicitud_id IS NOT NULL AND e.encolado_en >= v_desde)
         >= sitio.ajuste('copias_por_dia', '30')::integer THEN 'tope'
    WHEN (SELECT count(*) FROM sitio.reclamacion_envios e JOIN sitio.reclamaciones r ON r.id = e.reclamacion_id
           WHERE r.recibida_en >= v_desde AND sitio.correo_buzon(r.correo) = sitio.correo_buzon(h.correo)
             AND e.que = 'copia' AND e.solicitud_id IS NOT NULL AND e.encolado_en >= v_desde)
         >= sitio.ajuste('copias_por_correo_dia', '3')::integer THEN 'tope'
  END;
  PERFORM sitio.encolar_envio(h.id, 'copia', NULL, NULL, v_retener);
  RETURN sitio.recibo_de(h, true);
END
$$;
COMMENT ON FUNCTION public.sitio_registrar_reclamacion(jsonb) IS 'Guarda una hoja del libro de reclamaciones con su número correlativo y su plazo, y encola la copia al correo de quien reclama.';

-- 2. Cómo va la copia de una hoja, para la pantalla de quien acaba de dejarla. Solo con el id que
-- generó su navegador, y solo el resultado: ningún dato de la hoja.
CREATE FUNCTION public.sitio_copia_reclamacion(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM sitio.revisar_envios(p_id);
  RETURN (SELECT jsonb_build_object('resultado', e.resultado, 'motivo', e.motivo)
            FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = p_id AND e.que = 'copia'
           ORDER BY e.id DESC LIMIT 1);
END
$$;
COMMENT ON FUNCTION public.sitio_copia_reclamacion(uuid) IS 'Si la copia de una hoja ya salió hacia el correo de quien reclama. Solo el resultado.';

-- ---------------------------------------------------------------------------------------------
-- Lo que llama el panel /equipo/ (pestaña Reclamaciones). Todas piden atender_reclamos.

-- 3. Las hojas: por responder (lo que vence primero, arriba) y las últimas respondidas.
CREATE FUNCTION public.sitio_reclamaciones_equipo() RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
  v_hoy date := (now() AT TIME ZONE sitio.zona())::date;
BEGIN
  PERFORM sitio.revisar_envios(NULL);
  PERFORM sitio.olvidar_reclamaciones_vencidas();
  RETURN jsonb_build_object(
    'yo', v.correo,
    'hoy', v_hoy,
    'correo_listo', EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'resend_api_key' AND decrypted_secret <> ''),
    -- Si un plazo puede caer en un año sin feriados cargados, el panel lo avisa.
    'faltan_feriados', (SELECT coalesce(jsonb_agg(a ORDER BY a), '[]') FROM (
        SELECT DISTINCT extract(year FROM d)::integer AS a FROM generate_series(v_hoy, v_hoy + 60, interval '1 day') d) y
        WHERE NOT EXISTS (SELECT 1 FROM sitio.feriados f WHERE extract(year FROM f.fecha) = y.a)),
    'por_responder_total', (SELECT count(*) FROM sitio.reclamaciones r WHERE r.olvidada_en IS NULL
        AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_respuestas x WHERE x.reclamacion_id = r.id)
        AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = r.id)),
    'por_responder', (SELECT coalesce(jsonb_agg(sitio.hoja_para_equipo(r, v_hoy) ORDER BY r.responder_hasta, r.correlativo), '[]')
        FROM (SELECT * FROM sitio.reclamaciones r WHERE r.olvidada_en IS NULL
                 AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_respuestas x WHERE x.reclamacion_id = r.id)
                 AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = r.id)
               ORDER BY r.responder_hasta, r.correlativo LIMIT 200) r),
    'respondidas', (SELECT coalesce(jsonb_agg(sitio.hoja_para_equipo(r, v_hoy) ORDER BY z.ultima DESC), '[]')
        FROM (SELECT x.reclamacion_id AS id, max(x.respondida_en) AS ultima FROM sitio.reclamacion_respuestas x
               WHERE x.olvidada_en IS NULL GROUP BY x.reclamacion_id ORDER BY ultima DESC LIMIT 50) z
        JOIN sitio.reclamaciones r ON r.id = z.id),
    'descartadas', (SELECT coalesce(jsonb_agg(sitio.hoja_para_equipo(r, v_hoy) ORDER BY d.descartada_en DESC), '[]')
        FROM (SELECT * FROM sitio.reclamacion_descartes ORDER BY descartada_en DESC LIMIT 50) d
        JOIN sitio.reclamaciones r ON r.id = d.reclamacion_id AND r.olvidada_en IS NULL));
END
$$;
COMMENT ON FUNCTION public.sitio_reclamaciones_equipo() IS 'La pestaña Reclamaciones del panel: las hojas por responder, con su plazo, las últimas respondidas y las descartadas.';

-- 4. Responder una hoja: la respuesta se anexa y sale al correo de la persona. p_ultima es la
-- última respuesta que vio el panel (vacía si no había): si alguien respondió mientras tanto, no
-- se manda otra a ciegas.
CREATE FUNCTION public.sitio_responder_reclamacion(p_id uuid, p_respuesta_id uuid, p_texto text, p_ultima uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
  v_texto text := btrim(coalesce(p_texto, ''));
  h sitio.reclamaciones;
  e sitio.reclamacion_envios;
BEGIN
  IF p_respuesta_id IS NULL THEN RAISE EXCEPTION 'Recargue la página e intente otra vez.' USING ERRCODE = 'P0001'; END IF;
  IF char_length(v_texto) NOT BETWEEN 10 AND 5000 THEN
    RAISE EXCEPTION 'Escriba la respuesta: entre 10 y 5000 letras.' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO h FROM sitio.reclamaciones WHERE id = p_id FOR UPDATE;
  IF h.id IS NULL THEN RAISE EXCEPTION 'Esa hoja no existe.' USING ERRCODE = 'P0001'; END IF;
  IF h.olvidada_en IS NOT NULL THEN
    RAISE EXCEPTION 'Esa hoja ya no tiene los datos de la persona: pasaron los años que se guardan.' USING ERRCODE = 'P0001';
  END IF;
  -- La misma respuesta dos veces (doble clic, red que reintenta): una sola, y un solo correo.
  IF EXISTS (SELECT 1 FROM sitio.reclamacion_respuestas WHERE id = p_respuesta_id) THEN
    SELECT * INTO e FROM sitio.reclamacion_envios WHERE respuesta_id = p_respuesta_id ORDER BY id DESC LIMIT 1;
    RETURN jsonb_build_object('ok', true, 'repetida', true, 'resultado', e.resultado, 'motivo', e.motivo);
  END IF;
  IF (SELECT x.id FROM sitio.reclamacion_respuestas x WHERE x.reclamacion_id = p_id
       ORDER BY x.respondida_en DESC, x.id DESC LIMIT 1) IS DISTINCT FROM p_ultima THEN
    RAISE EXCEPTION 'Alguien del equipo respondió esta hoja mientras usted escribía. Lea esa respuesta antes de enviar otra.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO sitio.reclamacion_respuestas (id, reclamacion_id, respondida_por, texto) VALUES (p_respuesta_id, p_id, v.correo, v_texto);
  e := sitio.encolar_envio(p_id, 'respuesta', p_respuesta_id, v.correo, NULL);
  RETURN jsonb_build_object('ok', true, 'repetida', false, 'resultado', e.resultado, 'motivo', e.motivo);
END
$$;
COMMENT ON FUNCTION public.sitio_responder_reclamacion(uuid, uuid, text, uuid) IS 'Anexa la respuesta a una hoja del libro y la manda al correo de quien reclamó.';

-- 5. Mandar otra vez un correo que no salió o falló (la copia o una respuesta).
CREATE FUNCTION public.sitio_reenviar_reclamacion(p_envio_id bigint) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
  a sitio.reclamacion_envios;
  e sitio.reclamacion_envios;
BEGIN
  PERFORM sitio.revisar_envios(NULL);
  SELECT * INTO a FROM sitio.reclamacion_envios WHERE id = p_envio_id;
  IF a.id IS NULL THEN RAISE EXCEPTION 'Ese envío no existe.' USING ERRCODE = 'P0001'; END IF;
  PERFORM 1 FROM sitio.reclamaciones WHERE id = a.reclamacion_id AND olvidada_en IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Esa hoja ya no tiene los datos de la persona.' USING ERRCODE = 'P0001'; END IF;
  -- Solo el último envío de esa copia o esa respuesta, y solo si no salió bien.
  IF EXISTS (SELECT 1 FROM sitio.reclamacion_envios x WHERE x.reclamacion_id = a.reclamacion_id AND x.que = a.que
              AND x.respuesta_id IS NOT DISTINCT FROM a.respuesta_id AND x.id > a.id)
     OR a.resultado IN ('en_camino', 'enviado') THEN
    RAISE EXCEPTION 'Ese correo ya va en camino o ya salió. Recargue la página para ver cómo va.' USING ERRCODE = 'P0001';
  END IF;
  e := sitio.encolar_envio(a.reclamacion_id, a.que, a.respuesta_id, v.correo, NULL);
  RETURN jsonb_build_object('ok', true, 'resultado', e.resultado, 'motivo', e.motivo);
END
$$;
COMMENT ON FUNCTION public.sitio_reenviar_reclamacion(bigint) IS 'Vuelve a mandar la copia o una respuesta de una hoja cuyo correo no salió o falló.';

-- 6. Marcar una hoja como «no es un reclamo»: la llenó un robot o fue una prueba del equipo. Solo si
-- nadie la respondió. No se borra: sale de «por responder» y queda en «Descartadas».
CREATE FUNCTION public.sitio_descartar_reclamacion(p_id uuid, p_motivo text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
BEGIN
  IF p_motivo IS NULL OR p_motivo NOT IN ('robot', 'prueba') THEN
    RAISE EXCEPTION 'Elija por qué no es un reclamo: lo llenó un robot o fue una prueba del equipo.' USING ERRCODE = 'P0001';
  END IF;
  PERFORM 1 FROM sitio.reclamaciones WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Esa hoja no existe.' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM sitio.reclamacion_respuestas WHERE reclamacion_id = p_id) THEN
    RAISE EXCEPTION 'Esa hoja ya tiene respuesta: no se descarta.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO sitio.reclamacion_descartes (reclamacion_id, descartada_por, motivo) VALUES (p_id, v.correo, p_motivo)
  ON CONFLICT (reclamacion_id) DO NOTHING;
  RETURN jsonb_build_object('ok', true);
END
$$;
COMMENT ON FUNCTION public.sitio_descartar_reclamacion(uuid, text) IS 'Marca una hoja que no es un reclamo (robot o prueba del equipo). Queda a la vista en su lista; no se borra.';

-- ---------------------------------------------------------------------------------------------
-- Permisos de cada función.
REVOKE ALL ON FUNCTION public.sitio_registrar_reclamacion(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_copia_reclamacion(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_reclamaciones_equipo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_responder_reclamacion(uuid, uuid, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_reenviar_reclamacion(bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_descartar_reclamacion(uuid, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.sitio_registrar_reclamacion(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_copia_reclamacion(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_reclamaciones_equipo() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_responder_reclamacion(uuid, uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_reenviar_reclamacion(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_descartar_reclamacion(uuid, text) TO authenticated;
