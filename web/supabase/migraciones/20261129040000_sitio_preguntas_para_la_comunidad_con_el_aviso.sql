-- Preguntas para la comunidad: solo las de quien leyó un aviso de privacidad que lo decía.
--
-- Cada pregunta guarda la versión del aviso de privacidad que vio la persona al enviarla
-- (sitio.preguntas.aviso_version, de web/servidor/privacidad.js). Hasta la versión 2026-11-29.2, el
-- aviso decía que la pregunta se publica debajo de la guía, y nada de la comunidad. Desde la
-- 2026-11-29.3 dice que se publica también en comunidad.coddvisor.com y que se copia de la base del
-- sitio a la de la comunidad.
--
-- Por qué: lo que se publica en la comunidad lo puede guardar un buscador, y eso no se deshace. A
-- quien preguntó antes se le dijo «debajo de la guía»; el reglamento de la Ley 29733 (D.S.
-- 016-2024-JUS, art. 6.1) pide decirle antes dónde y para qué se usan sus datos. Sus preguntas
-- siguen en su guía, como se le dijo, y no viajan a la comunidad. Decisión de la sesión a la que la
-- fundadora le encargó la ley de datos personales, del 29-nov-2026.
--
-- Qué promete: public.sitio_preguntas_para_la_comunidad entrega, entera o liviana, solo las preguntas
-- publicadas cuya versión del aviso es la 2026-11-29.3 o una posterior. Una versión con otra forma
-- que AAAA-MM-DD o AAAA-MM-DD.N no viaja. Lo demás de la función queda como en la 20261129030000.
--
-- Cómo se comparan las versiones: por la fecha y después por el número de detrás del punto, como
-- números (la 2026-11-29.10 va después de la 2026-11-29.9). Sin número, es la primera del día.
--
-- Antes de aplicarla: lo mismo que la 20261129020000 (el aviso de privacidad primero) y después de
-- la 20261129030000. Como ellas, no toca nada de lo que tocan la del sello y la del aviso de tope del
-- libro de reclamaciones: se puede aplicar antes que ellas.
--
-- Solo agrega una función y reemplaza la de la lista. No toca ninguna fila.

CREATE FUNCTION sitio.aviso_dice_la_comunidad(p_version text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  -- El CASE asegura el orden: la parte del número se convierte solo si la forma es la esperada.
  SELECT CASE WHEN p_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}([.][0-9]{1,4})?$'
              THEN (left(p_version, 10), coalesce(nullif(split_part(p_version, '.', 2), ''), '1')::int)
                   >= ('2026-11-29'::text, 3)
              ELSE false END
$$;
COMMENT ON FUNCTION sitio.aviso_dice_la_comunidad(text) IS 'Si la versión del aviso de privacidad que vio quien preguntó ya decía que las preguntas se publican también en la comunidad: la 2026-11-29.3 o una posterior.';
REVOKE ALL ON FUNCTION sitio.aviso_dice_la_comunidad(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sitio_preguntas_para_la_comunidad(p_despues uuid, p_cambiadas_desde timestamptz) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH tope AS (
    SELECT least(2000, greatest(100, coalesce(nullif(substring(sitio.ajuste('preguntas_por_pagina_de_la_comunidad', '1000')
                                                               from '^\s*([0-9]{1,4})\s*$'), '')::int, 1000))) AS n
  ), pagina AS (
    -- Una más que el tope: si llega, hay página siguiente.
    SELECT q AS fila, q.id, q.cambiada_en, q.tambien, row_number() OVER (ORDER BY q.id) AS n
      FROM sitio.preguntas q
     WHERE q.estado = 'publicada' AND sitio.aviso_dice_la_comunidad(q.aviso_version)
       AND (p_despues IS NULL OR q.id > p_despues)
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
COMMENT ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) IS 'Las preguntas publicadas de las guías cuya persona leyó un aviso de privacidad que dice que se publican también en la comunidad, de a páginas por su id, con la marca de su último cambio y su «A mí también me pasa». Las que cambiaron desde p_cambiadas_desde (o todas) traen lo mismo que muestra la página y la ruta de su guía. La lee la comunidad para copiarlas.';

-- CREATE OR REPLACE conserva los permisos de la anterior; se repiten para que esta los diga.
REVOKE ALL ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) TO anon;
