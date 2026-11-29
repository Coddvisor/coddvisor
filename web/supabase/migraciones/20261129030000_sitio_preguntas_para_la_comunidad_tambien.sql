-- Preguntas para la comunidad: lo que viaja liviano trae también su «A mí también me pasa», y la
-- marca no se baja a mano.
--
-- 20261129020000_sitio_preguntas_para_la_comunidad.sql entrega entera solo la pregunta que cambió
-- después de p_cambiadas_desde; de las demás, solo su id y la marca de su último cambio. Pero «A mí
-- también me pasa» no mueve la marca (lo sube cualquiera que lee la guía, y moverla haría viajar
-- entera la pregunta cada vez). Sin esto, la comunidad dejaba ese número congelado en lo que tenía
-- la primera copia. Decisión de la fundadora del 29-nov-2026.
--
-- Qué cambia: cada pregunta que viaja liviana trae id, cambiada_en y tambien. Unos 15 bytes más por
-- pregunta. Lo entero no cambia: ya traía tambien. Lo demás de la función queda igual.
--
-- Antes de aplicarla: lo mismo que la 20261129020000 (el aviso de privacidad primero), y después de
-- ella. Como aquella, no toca nada de lo que tocan la del sello y la del aviso de tope del libro de
-- reclamaciones: se puede aplicar antes que ellas.
-- web/pruebas/preguntas-para-la-comunidad.test.mjs aplica las del libro al final y exige que la
-- estructura quede igual que por nombre.
--
-- Y la marca ya no se puede bajar a mano: el disparador de la 20261129020000 no saltaba con un
-- UPDATE que cambiaba solo cambiada_en, y una migración que la bajara dejaba a la comunidad sin ver
-- las correcciones siguientes. Ahora salta también con esa columna, y la marca nunca baja.
--
-- Solo reemplaza la función y el disparador. No toca ninguna fila.

CREATE OR REPLACE TRIGGER sellar_cambio BEFORE INSERT OR UPDATE OF texto, sin_firma, firma_nombre, firma_rol, rubro, region,
                                                                tamano, respuesta, estado, publicada_en, cambiada_en
  ON sitio.preguntas FOR EACH ROW EXECUTE FUNCTION sitio.sellar_cambio_de_pregunta();

CREATE OR REPLACE FUNCTION public.sitio_preguntas_para_la_comunidad(p_despues uuid, p_cambiadas_desde timestamptz) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH tope AS (
    SELECT least(2000, greatest(100, coalesce(nullif(substring(sitio.ajuste('preguntas_por_pagina_de_la_comunidad', '1000')
                                                               from '^\s*([0-9]{1,4})\s*$'), '')::int, 1000))) AS n
  ), pagina AS (
    -- Una más que el tope: si llega, hay página siguiente.
    SELECT q AS fila, q.id, q.cambiada_en, q.tambien, row_number() OVER (ORDER BY q.id) AS n
      FROM sitio.preguntas q
     WHERE q.estado = 'publicada' AND (p_despues IS NULL OR q.id > p_despues)
     ORDER BY q.id
     LIMIT (SELECT n FROM tope) + 1
  )
  SELECT jsonb_build_object(
    'preguntas', coalesce((
      SELECT jsonb_agg(
               CASE WHEN p_cambiadas_desde IS NULL OR p.cambiada_en > p_cambiadas_desde
                    THEN sitio.pregunta_publica(p.fila) || jsonb_build_object('ruta', (p.fila).ruta, 'cambiada_en', p.cambiada_en)
                    ELSE jsonb_build_object('id', p.id, 'cambiada_en', p.cambiada_en, 'tambien', p.tambien) END
             ORDER BY p.id)
        FROM pagina p, tope WHERE p.n <= tope.n), '[]'),
    'siguiente', (SELECT p.id FROM pagina p, tope
                   WHERE p.n = tope.n AND EXISTS (SELECT 1 FROM pagina y WHERE y.n > tope.n)))
$$;
COMMENT ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) IS 'Todas las preguntas publicadas de las guías, de a páginas por su id, con la marca de su último cambio y su «A mí también me pasa». Las que cambiaron desde p_cambiadas_desde (o todas) traen lo mismo que muestra la página y la ruta de su guía. La lee la comunidad para copiarlas.';

-- CREATE OR REPLACE conserva los permisos de la anterior; se repiten para que esta los diga.
REVOKE ALL ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) TO anon;
