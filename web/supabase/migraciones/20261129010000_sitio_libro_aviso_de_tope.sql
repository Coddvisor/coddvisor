-- El aviso al equipo cuando la copia de una hoja del libro se retiene por un tope. Se propone el
-- 29-nov-2026: la revisión independiente de Coddvisor/coddvisor#114 (el sello del libro) señaló el
-- hueco, que es anterior a ella.
--
-- Qué cierra. Pasado un tope de copias (copias_por_dia, copias_por_correo_dia o copias_por_ip_dia),
-- la hoja se guarda y la persona la ve en pantalla, pero su copia no sale. functions/api/libro.js
-- tampoco avisaba al equipo, para que un robot no llenara equipo@ ni gastara la cuota de Resend. Así,
-- si alguien gastaba las copias del día por el formulario, las hojas de las personas de ese día
-- quedaban sin copia y sin aviso: el equipo solo lo veía si abría el panel.
--
-- Cómo, sin abrir una vía de abuso:
--   * La copia retenida sigue diciendo «tope», como antes, y dice aparte cuál fue (columna tope): el
--     ajuste que se pasó. copias_por_dia deja sin copia a todos, también a las personas; los otros
--     dos frenan sobre todo a quien abusa. Lo que ya lee «tope» (la función publicada, el panel y la
--     página del libro) sigue igual: esta migración y la función nueva se pueden publicar en
--     cualquier orden.
--   * Un aviso por día de cada tope, contado en la base y no por hoja: tres como mucho. El recibo de
--     la hoja dice si es la primera del día que retuvo ese tope (aviso_de_tope) y cuál fue (tope);
--     solo por esa avisa la función. Quien gasta temprano el aviso del tope de un correo ya no apaga
--     el de las copias del día. El dato sale de sitio.reclamacion_envios, que solo se anexa: la
--     misma hoja responde siempre lo mismo. Dos hojas al mismo tiempo no pueden ser las dos la
--     primera: el candado de la numeración las pone en fila.
--   * El panel cuenta, arriba de la pestaña Reclamaciones, las hojas recientes cuya copia sigue
--     retenida por un tope (tope_pendientes), como ya cuenta las que llegaron sin el sello, y dice de
--     cuántos días son (dias_de_los_avisos). Cada hoja dice qué tope fue. El aviso baja a medida que
--     el equipo resuelve cada una: le manda la copia o la marca «No es un reclamo».
-- Lo que no cubre: si el aviso del día no sale (Resend no responde, falta RESEND_API_KEY en
-- Cloudflare, o se pierde la respuesta de la base y el reintento ya no es nuevo), ese día no llega
-- otro de ese tope. El panel sigue contando.
--
-- Va después de 20261129000000_sitio_libro_sello.sql: reemplaza funciones tal como esa las dejó. Si
-- se aplica antes, se detiene sin cambiar nada.
--
-- Solo agrega: una columna, que en las filas de antes queda vacía, y una función interna. Nada se
-- borra.
-- reemplaza: sitio.encolar_envio (de 20261128235000), con un dato más al final, p_tope, que por
--   defecto va vacío: las llamadas de antes siguen igual. Para sumar un dato hay que quitarla y
--   volver a crearla, con sus permisos. El resto queda igual.
-- reemplaza: public.sitio_registrar_reclamacion (de 20261129000000), para decir cuál tope retuvo la
--   copia. El resto queda igual.
-- reemplaza: sitio.recibo_de (de 20261128235000), para sumar aviso_de_tope y tope.
-- reemplaza: sitio.hoja_para_equipo (de 20261128235000), para que cada envío diga también su tope.
-- reemplaza: public.sitio_reclamaciones_equipo (de 20261129000000), para sumar tope_pendientes y
--   dias_de_los_avisos. El resto queda igual.

DO $$
BEGIN
  IF to_regprocedure('sitio.sello_listo()') IS NULL THEN
    RAISE EXCEPTION 'Falta la migración del sello del libro (20261129000000_sitio_libro_sello.sql). Aplíquela antes que esta.'
      USING ERRCODE = 'P0001';
  END IF;
END
$$;

-- ---------------------------------------------------------------------------------------------
-- Cuál tope retuvo la copia. Solo en una copia retenida por un tope, y solo uno de los tres. Se
-- compara con IS NOT DISTINCT FROM: en una copia que salió el motivo está vacío, y «motivo = 'tope'»
-- no daría ni sí ni no, así que la regla dejaría pasar un tope ahí.

ALTER TABLE sitio.reclamacion_envios
  ADD COLUMN tope text
    CONSTRAINT reclamacion_envios_tope_check
    CHECK (tope IS NULL OR (motivo IS NOT DISTINCT FROM 'tope' AND tope IN ('copias_por_dia', 'copias_por_correo_dia', 'copias_por_ip_dia')));
COMMENT ON COLUMN sitio.reclamacion_envios.tope IS 'Si un tope retuvo la copia, cuál fue: el ajuste que se pasó (copias_por_dia, copias_por_correo_dia o copias_por_ip_dia). Vacío en lo demás y en las retenidas antes del 29-nov-2026.';

-- ---------------------------------------------------------------------------------------------
-- La función interna nueva.

-- Si la hoja es la primera de su día (en la hora de Lima) cuya copia automática retuvo ese mismo
-- tope. Es un hecho fijo: los envíos solo se anexan, y su motivo y su tope no cambian. Los números y
-- las horas van en el mismo orden (se toman en fila), así que «antes» es un número menor del mismo
-- día. Las retenidas antes de esta migración no dicen cuál tope: no cuentan.
CREATE FUNCTION sitio.abre_el_aviso_de_tope(h sitio.reclamaciones) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  WITH mia AS (
    SELECT e.tope FROM sitio.reclamacion_envios e
     WHERE e.reclamacion_id = h.id AND e.que = 'copia' AND e.pedido_por IS NULL
     ORDER BY e.id LIMIT 1)
  SELECT coalesce((SELECT m.tope IS NOT NULL FROM mia m), false)
     AND NOT EXISTS (SELECT 1 FROM mia m, sitio.reclamaciones r
                       JOIN sitio.reclamacion_envios e ON e.reclamacion_id = r.id
                      WHERE r.recibida_en >= (h.fecha_recibida::timestamp AT TIME ZONE sitio.zona())
                        AND r.correlativo < h.correlativo
                        AND e.que = 'copia' AND e.pedido_por IS NULL AND e.tope = m.tope)
$$;
COMMENT ON FUNCTION sitio.abre_el_aviso_de_tope(sitio.reclamaciones) IS 'Si la hoja es la primera de su día cuya copia retuvo ese tope: la única de ese día que avisa al equipo de ese tope.';
REVOKE ALL ON FUNCTION sitio.abre_el_aviso_de_tope(sitio.reclamaciones) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Las funciones que cambian. Reemplazar una función conserva sus permisos: el registro lo sigue
-- llamando anon, y el panel, solo el equipo. La que se quita y se vuelve a crear los pierde, así
-- que se quitan otra vez.

-- 1. Encolar un correo de una hoja: como en 20261128235000, más cuál tope la retuvo (p_tope).
-- Encola un correo de una hoja (la copia o una respuesta) y anota el envío. Si no puede salir
-- (p_retener, sin clave en la bóveda o pg_net falla), lo anota con su motivo y no rompe nada:
-- la hoja y la respuesta quedan guardadas igual.
DROP FUNCTION sitio.encolar_envio(uuid, text, uuid, text, text);
CREATE FUNCTION sitio.encolar_envio(p_reclamacion uuid, p_que text, p_respuesta uuid, p_quien text, p_retener text, p_tope text DEFAULT NULL)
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
  INSERT INTO sitio.reclamacion_envios (reclamacion_id, respuesta_id, que, pedido_por, solicitud_id, resultado, motivo, detalle, resuelto_en, tope)
  VALUES (p_reclamacion, CASE WHEN p_que = 'respuesta' THEN p_respuesta END, p_que, p_quien, v_solicitud,
          CASE WHEN v_motivo IS NULL THEN 'en_camino' ELSE 'no_salio' END, v_motivo, v_detalle,
          CASE WHEN v_motivo IS NULL THEN NULL ELSE now() END, CASE WHEN v_motivo = 'tope' THEN p_tope END)
  RETURNING * INTO e;
  RETURN e;
END
$$;
COMMENT ON FUNCTION sitio.encolar_envio(uuid, text, uuid, text, text, text) IS 'Encola por pg_net el correo de una hoja (la copia o una respuesta) hacia Resend y anota el envío, o por qué no salió y, si fue un tope, cuál.';
REVOKE ALL ON FUNCTION sitio.encolar_envio(uuid, text, uuid, text, text, text) FROM PUBLIC, anon, authenticated;

-- 2. Guardar una hoja: como en 20261129000000, pero la copia retenida por un tope dice cuál fue.
-- (El resto, igual: con el sello, el cupo del grupo; sin él, se guarda con su número sin copia.)
CREATE OR REPLACE FUNCTION public.sitio_registrar_reclamacion(p jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  -- El sello del sitio: si la hoja pasó por functions/api/libro.js, y desde qué IP.
  v_sello jsonb := sitio.sello_del_pedido();
  v_sellada boolean := (v_sello ->> 'sellado')::boolean;
  v_id uuid := (p ->> 'id')::uuid;
  v_ahora timestamptz;
  v_fecha date;
  v_anio integer;
  v_desde timestamptz;
  v_plazo integer;
  v_correlativo integer;
  v_retener text;
  v_grupo integer;
  v_tope text;
  v_envio sitio.reclamacion_envios;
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
  -- Sin el sello, un tope propio y más bajo: quien llama a la base sin pasar por el sitio no puede
  -- llenar el libro del día. Se cuentan por su copia retenida «sin_sello».
  IF NOT v_sellada AND (SELECT count(*) FROM sitio.reclamacion_envios x
       WHERE x.que = 'copia' AND x.pedido_por IS NULL AND x.motivo = 'sin_sello' AND x.encolado_en >= v_desde)
     >= sitio.ajuste('reclamaciones_sin_sello_por_dia', '10')::integer THEN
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
    WHEN NOT v_sellada THEN 'sin_sello'
    WHEN coalesce((p ->> 'sospecha')::boolean, false) THEN 'sospecha'
    WHEN (SELECT count(*) FROM sitio.reclamacion_envios e
           WHERE e.que = 'copia' AND e.pedido_por IS NULL AND e.solicitud_id IS NOT NULL AND e.encolado_en >= v_desde)
         >= sitio.ajuste('copias_por_dia', '30')::integer THEN 'copias_por_dia'
    WHEN (SELECT count(*) FROM sitio.reclamacion_envios e JOIN sitio.reclamaciones r ON r.id = e.reclamacion_id
           WHERE r.recibida_en >= v_desde AND sitio.correo_buzon(r.correo) = sitio.correo_buzon(h.correo)
             AND e.que = 'copia' AND e.solicitud_id IS NOT NULL AND e.encolado_en >= v_desde)
         >= sitio.ajuste('copias_por_correo_dia', '3')::integer THEN 'copias_por_correo_dia'
  END;
  -- El cupo del grupo de direcciones de internet: se mira antes y se suma solo si la copia salió,
  -- como los otros dos topes. No hay carrera: el candado de la numeración pone en fila a todos.
  IF v_retener IS NULL THEN
    v_grupo := sitio.grupo_de_ip(v_sello ->> 'ip', sitio.sal_de_hoy(v_fecha));
    IF coalesce((SELECT c.copias FROM sitio.copias_por_grupo c WHERE c.dia = v_fecha AND c.grupo = v_grupo), 0)
       >= sitio.ajuste('copias_por_ip_dia', '3')::integer THEN
      v_retener := 'copias_por_ip_dia';
    END IF;
  END IF;
  -- Un tope se guarda como «tope», como antes, y cuál fue aparte: lo que ya lee «tope» sigue igual.
  v_tope := CASE WHEN v_retener IN ('copias_por_dia', 'copias_por_correo_dia', 'copias_por_ip_dia') THEN v_retener END;
  v_envio := sitio.encolar_envio(h.id, 'copia', NULL, NULL, CASE WHEN v_tope IS NULL THEN v_retener ELSE 'tope' END, v_tope);
  IF v_retener IS NULL AND v_envio.solicitud_id IS NOT NULL THEN
    INSERT INTO sitio.copias_por_grupo AS c (dia, grupo, copias) VALUES (v_fecha, v_grupo, 1)
    ON CONFLICT (dia, grupo) DO UPDATE SET copias = c.copias + 1;
  END IF;
  RETURN sitio.recibo_de(h, true);
END
$$;
COMMENT ON FUNCTION public.sitio_registrar_reclamacion(jsonb) IS 'Guarda una hoja del libro de reclamaciones con su número correlativo y su plazo, y encola la copia al correo de quien reclama si la hoja trae el sello del sitio.';

-- 3. El recibo de una hoja: lo de antes, más si es la que avisa al equipo del tope de su día, y cuál
-- tope fue. functions/api/libro.js no se lo pasa al navegador.
CREATE OR REPLACE FUNCTION sitio.recibo_de(h sitio.reclamaciones, p_nuevo boolean) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'nuevo', p_nuevo, 'id', h.id, 'numero', sitio.numero_hoja(h.anio, h.correlativo),
    'recibida_en', h.recibida_en,
    'fecha_hora', to_char(h.recibida_en AT TIME ZONE sitio.zona(), 'DD/MM/YYYY HH24:MI'),
    'responder_hasta', h.responder_hasta, 'responder_hasta_texto', sitio.fecha_texto(h.responder_hasta),
    'plazo_dias_habiles', h.plazo_dias_habiles,
    'copia', (SELECT jsonb_build_object('resultado', e.resultado, 'motivo', e.motivo)
                FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = h.id AND e.que = 'copia'
               ORDER BY e.id DESC LIMIT 1),
    'tope', (SELECT e.tope FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = h.id AND e.que = 'copia'
              ORDER BY e.id DESC LIMIT 1),
    'aviso_de_tope', sitio.abre_el_aviso_de_tope(h))
$$;

-- 4. Lo que ve el equipo de una hoja: como en 20261128235000, y cada envío dice también su tope.
CREATE OR REPLACE FUNCTION sitio.hoja_para_equipo(h sitio.reclamaciones, p_hoy date) RETURNS jsonb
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
                                 'resultado', e.resultado, 'motivo', e.motivo, 'tope', e.tope, 'detalle', e.detalle,
                                 'encolado_en', e.encolado_en, 'pedido_por', e.pedido_por) ORDER BY e.id), '[]')
                 FROM sitio.reclamacion_envios e WHERE e.reclamacion_id = h.id))
$$;

-- 5. La pestaña Reclamaciones del panel: ahora cuenta también las hojas cuya copia retuvo un tope.
CREATE OR REPLACE FUNCTION public.sitio_reclamaciones_equipo() RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
  v_hoy date := (now() AT TIME ZONE sitio.zona())::date;
  -- Cuántos días miran los avisos de copias retenidas. El panel lo lee de aquí para decirlo.
  v_dias constant integer := 7;
  v_sin_sello integer;
  v_tope integer;
BEGIN
  PERFORM sitio.revisar_envios(NULL);
  PERFORM sitio.olvidar_reclamaciones_vencidas();
  -- Abrir el panel un día nuevo también reemplaza la clave del día anterior.
  PERFORM sitio.sal_de_hoy(v_hoy);
  -- Las hojas de los últimos días cuya copia sigue sin salir por no traer el sello, o por un tope: no
  -- descartadas y sin una copia que haya salido después. Cada aviso baja cuando el equipo resuelve
  -- cada hoja: le manda la copia o la descarta.
  SELECT count(*) FILTER (WHERE y.motivo = 'sin_sello'), count(*) FILTER (WHERE y.motivo = 'tope')
    INTO v_sin_sello, v_tope
    FROM (SELECT (SELECT x.motivo FROM sitio.reclamacion_envios x WHERE x.reclamacion_id = r.id AND x.que = 'copia'
                   ORDER BY x.id DESC LIMIT 1) AS motivo
            FROM sitio.reclamaciones r
           WHERE r.olvidada_en IS NULL AND r.recibida_en >= now() - make_interval(days => v_dias)
             AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = r.id)) y;
  RETURN jsonb_build_object(
    'yo', v.correo,
    'hoy', v_hoy,
    'correo_listo', EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'resend_api_key' AND decrypted_secret <> ''),
    -- Sin el sello en la bóveda, o con hojas que llegan sin él, las copias no salen: el panel lo avisa.
    'sello_listo', sitio.sello_listo(),
    'dias_de_los_avisos', v_dias,
    'sin_sello_pendientes', v_sin_sello,
    'tope_pendientes', v_tope,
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
COMMENT ON FUNCTION public.sitio_reclamaciones_equipo() IS 'La pestaña Reclamaciones del panel: las hojas por responder, con su plazo, las últimas respondidas y las descartadas, si falta la clave de correo o el sello, y cuántas copias siguen retenidas sin sello o por un tope.';
