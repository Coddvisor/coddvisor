-- Preguntas de las guías para la comunidad: todas las publicadas, de a páginas.
--
-- La comunidad (comunidad.coddvisor.com) copia cada hora las preguntas publicadas de las guías,
-- con su respuesta del equipo (arquitectura/propuestas/comunidad-etapa-2.md, sección 10). La
-- función de hoy, public.sitio_preguntas_publicadas, devuelve como mucho 20 por guía, para la
-- página. Esta devuelve todas, de a páginas, para que la copia pueda leer la lista entera y saber
-- también cuáles ya no se publican.
--
-- Qué promete:
--   - Cada pregunta publicada sale una sola vez al recorrer las páginas, con lo mismo que entrega
--     la página (sitio.pregunta_publica: sin firma, nada de quien preguntó; el tamaño, solo si se
--     publica) y la dirección de su guía (ruta). Nunca el correo ni quién del equipo respondió.
--   - Las páginas van por el id de la pregunta: se pide la primera con p_despues vacío, y cada
--     siguiente con el «siguiente» que devolvió la anterior. «siguiente» vacío: era la última.
--   - Cuántas trae cada página lo dice el ajuste preguntas_por_pagina_de_la_comunidad, sin rango:
--     no se cambia desde Configuración, sino con una migración.
--   - Cada pregunta trae también «cambiada_en»: el último cambio que el equipo le hizo (responder,
--     editar la respuesta, corregir la pregunta, archivarla o devolverla), del historial
--     sitio.preguntas_cambios, o cuándo se publicó si no tiene ninguno. La comunidad lo usa para que
--     una lista vieja no pise una corrección más nueva. No dice nada de quien preguntó.
--
-- Lo que no promete: que la lista quede igual mientras se recorre. Una pregunta que se publica o se
-- archiva en medio puede salir o no; la copia de la hora siguiente la ve.
--
-- El orden con las del libro de reclamaciones. En la base del sitio, la del sello
-- (20261129000000_sitio_libro_sello.sql) y la del aviso de tope (20261129010000) esperan los pasos
-- de la fundadora. Esta va después de las dos por su nombre, pero se puede aplicar antes que ellas:
-- no toca nada de lo que tocan (solo agrega una función y una fila nueva de sitio.ajustes, con otra
-- clave). web/pruebas/preguntas-para-la-comunidad.test.mjs la aplica en los dos órdenes y exige que
-- la base quede igual.
--
-- Solo agrega. No toca ninguna fila de sitio.preguntas. Nada se borra.

INSERT INTO sitio.ajustes (clave, valor, explicacion) VALUES
  ('preguntas_por_pagina_de_la_comunidad', '200',
   'Cuántas preguntas publicadas trae cada página de la lista que copia la comunidad.');

CREATE FUNCTION public.sitio_preguntas_para_la_comunidad(p_despues uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH tope AS (
    SELECT greatest(sitio.ajuste('preguntas_por_pagina_de_la_comunidad', '200')::int, 1) AS n
  ), pagina AS (
    -- Una más que el tope: si llega, hay página siguiente.
    SELECT q AS fila, q.id, row_number() OVER (ORDER BY q.id) AS n
      FROM sitio.preguntas q
     WHERE q.estado = 'publicada' AND (p_despues IS NULL OR q.id > p_despues)
     ORDER BY q.id
     LIMIT (SELECT n FROM tope) + 1
  )
  SELECT jsonb_build_object(
    'preguntas', coalesce((
      SELECT jsonb_agg(sitio.pregunta_publica(p.fila) || jsonb_build_object(
               'ruta', (p.fila).ruta,
               'cambiada_en', greatest((p.fila).publicada_en,
                                       (SELECT max(c.en) FROM sitio.preguntas_cambios c WHERE c.pregunta_id = p.id)))
             ORDER BY p.id)
        FROM pagina p, tope WHERE p.n <= tope.n), '[]'),
    'siguiente', (SELECT p.id FROM pagina p, tope
                   WHERE p.n = tope.n AND EXISTS (SELECT 1 FROM pagina y WHERE y.n > tope.n)))
$$;
COMMENT ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid) IS 'Todas las preguntas publicadas de las guías, de a páginas por su id, con lo mismo que muestra la página, la ruta de su guía y su último cambio. La lee la comunidad para copiarlas.';

REVOKE ALL ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid) TO anon;
