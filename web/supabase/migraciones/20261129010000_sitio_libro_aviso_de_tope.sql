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
--   * Un solo aviso por día, contado en la base y no por hoja. El recibo de la hoja dice si es la
--     primera del día cuya copia se retuvo por un tope (aviso_de_tope). Solo por esa hoja avisa la
--     función, con «Tope de copias:» en el asunto; las demás de ese día no mandan nada. El dato sale
--     de sitio.reclamacion_envios, que solo se anexa y cuyo motivo no cambia: no hace falta otra
--     tabla, y la misma hoja responde siempre lo mismo. Dos hojas al mismo tiempo no pueden ser las
--     dos la primera: el candado de la numeración las pone en fila.
--   * El panel cuenta, arriba de la pestaña Reclamaciones, las hojas de los últimos 7 días cuya copia
--     sigue retenida por un tope (tope_pendientes), como ya cuenta las que llegaron sin el sello. El
--     aviso baja a medida que el equipo resuelve cada una: le manda la copia o la marca «No es un
--     reclamo».
-- Lo que no cubre: si el aviso del día se gastó temprano (alguien dejó cuatro hojas para un mismo
-- correo) y más tarde se acaban las copias del día, no llega otro correo. El aviso dice que es el
-- único del día, y el panel cuenta todas.
--
-- Va después de 20261129000000_sitio_libro_sello.sql: reemplaza dos funciones tal como esa las
-- dejó. Si se aplica antes, se detiene sin cambiar nada.
--
-- Solo agrega: dos funciones internas. Nada se borra.
-- reemplaza: sitio.recibo_de, para sumar aviso_de_tope. El resto queda igual.
-- reemplaza: public.sitio_reclamaciones_equipo, para sumar tope_pendientes y contar sin_sello_pendientes
--   con la misma función. El resto queda igual.

DO $$
BEGIN
  IF to_regprocedure('sitio.sello_listo()') IS NULL THEN
    RAISE EXCEPTION 'Falta la migración del sello del libro (20261129000000_sitio_libro_sello.sql). Aplíquela antes que esta.'
      USING ERRCODE = 'P0001';
  END IF;
END
$$;

-- ---------------------------------------------------------------------------------------------
-- Las dos funciones internas.

-- Si la hoja es la primera de su día (en la hora de Lima) cuya copia automática se retuvo por un
-- tope. Es un hecho fijo: los envíos solo se anexan y su motivo no cambia. Los números y las horas
-- van en el mismo orden (se toman en fila), así que «antes» es un número menor del mismo día.
CREATE FUNCTION sitio.abre_el_aviso_de_tope(h sitio.reclamaciones) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM sitio.reclamacion_envios e
                  WHERE e.reclamacion_id = h.id AND e.que = 'copia' AND e.pedido_por IS NULL AND e.motivo = 'tope')
     AND NOT EXISTS (SELECT 1 FROM sitio.reclamaciones r
                       JOIN sitio.reclamacion_envios e ON e.reclamacion_id = r.id
                      WHERE r.recibida_en >= (h.fecha_recibida::timestamp AT TIME ZONE sitio.zona())
                        AND r.correlativo < h.correlativo
                        AND e.que = 'copia' AND e.pedido_por IS NULL AND e.motivo = 'tope')
$$;
COMMENT ON FUNCTION sitio.abre_el_aviso_de_tope(sitio.reclamaciones) IS 'Si la hoja es la primera de su día cuya copia se retuvo por un tope: la única de ese día que avisa al equipo.';

-- Cuántas hojas de los últimos 7 días siguen con la copia retenida por p_motivo: no se olvidaron, no
-- se descartaron, y la última copia que se intentó no salió por ese motivo. Para los avisos del panel.
CREATE FUNCTION sitio.hojas_con_copia_retenida(p_motivo text) RETURNS integer
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT count(*)::integer FROM sitio.reclamaciones r
   WHERE r.olvidada_en IS NULL AND r.recibida_en >= now() - interval '7 days'
     AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = r.id)
     AND (SELECT x.motivo FROM sitio.reclamacion_envios x WHERE x.reclamacion_id = r.id AND x.que = 'copia'
           ORDER BY x.id DESC LIMIT 1) = p_motivo
$$;
COMMENT ON FUNCTION sitio.hojas_con_copia_retenida(text) IS 'Cuántas hojas de los últimos 7 días siguen con la copia retenida por ese motivo (sin_sello, tope), sin descartar.';

REVOKE ALL ON FUNCTION sitio.abre_el_aviso_de_tope(sitio.reclamaciones) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.hojas_con_copia_retenida(text) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Las dos funciones que cambian. Reemplazar una función conserva sus permisos.

-- 1. El recibo de una hoja: lo de antes, más si es la que avisa al equipo del tope de su día.
-- functions/api/libro.js no se lo pasa al navegador.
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
    'aviso_de_tope', sitio.abre_el_aviso_de_tope(h))
$$;

-- 2. La pestaña Reclamaciones del panel: ahora cuenta también las hojas cuya copia retuvo un tope.
CREATE OR REPLACE FUNCTION public.sitio_reclamaciones_equipo() RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('atender_reclamos');
  v_hoy date := (now() AT TIME ZONE sitio.zona())::date;
BEGIN
  PERFORM sitio.revisar_envios(NULL);
  PERFORM sitio.olvidar_reclamaciones_vencidas();
  -- Abrir el panel un día nuevo también reemplaza la clave del día anterior.
  PERFORM sitio.sal_de_hoy(v_hoy);
  RETURN jsonb_build_object(
    'yo', v.correo,
    'hoy', v_hoy,
    'correo_listo', EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'resend_api_key' AND decrypted_secret <> ''),
    -- Sin el sello en la bóveda, o con hojas que llegan sin él, las copias no salen: el panel lo avisa.
    'sello_listo', sitio.sello_listo(),
    -- Las hojas de los últimos 7 días cuya copia sigue sin salir por no traer el sello, o por un tope.
    -- Cada aviso baja cuando el equipo resuelve cada hoja: le manda la copia o la descarta.
    'sin_sello_pendientes', sitio.hojas_con_copia_retenida('sin_sello'),
    'tope_pendientes', sitio.hojas_con_copia_retenida('tope'),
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
