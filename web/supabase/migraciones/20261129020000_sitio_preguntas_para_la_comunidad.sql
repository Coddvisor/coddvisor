-- Preguntas de las guías para la comunidad: todas las publicadas, de a páginas, con la marca de su
-- último cambio.
--
-- La comunidad (comunidad.coddvisor.com) copia cada hora las preguntas publicadas de las guías,
-- con su respuesta del equipo (arquitectura/propuestas/comunidad-etapa-2.md, sección 10). La
-- función de hoy, public.sitio_preguntas_publicadas, devuelve como mucho 20 por guía, para la
-- página. Esta las recorre todas, de a páginas: así la copia sabe también cuáles ya no se publican.
--
-- Qué promete:
--   - Cada pregunta publicada sale una sola vez al recorrer las páginas, con su id y la marca de su
--     último cambio (cambiada_en). Las que cambiaron después de p_cambiadas_desde (o todas, si viene
--     vacío) traen además lo mismo que entrega la página (sitio.pregunta_publica: sin firma, nada de
--     quien preguntó; el tamaño, solo si se publica) y la dirección de su guía. Nunca el correo ni
--     quién del equipo respondió.
--   - Las páginas van por el id de la pregunta: se pide la primera con p_despues vacío, y cada
--     siguiente con el «siguiente» que devolvió la anterior. «siguiente» vacío: era la última.
--   - Cuántas trae cada página lo dice el ajuste preguntas_por_pagina_de_la_comunidad (de 100 a
--     2000), y la función lo topa ahí aunque el ajuste diga otra cosa.
--   - La marca la pone la base, no el panel: sitio.preguntas.cambiada_en sube, con la hora del
--     momento en que se escribe la fila (clock_timestamp, después de trabarla), cada vez que cambia
--     algo de lo que se publica o su estado. También cuando cambia si un tamaño se publica
--     (sitio.tamanos). «A mí también me pasa» no la mueve: la comunidad lo copia siempre.
--
-- Lo que no promete: que la lista quede igual mientras se recorre. Una pregunta que se publica o se
-- archiva en medio puede salir o no; la copia de la hora siguiente la ve. Y si una migración cambia
-- la regla de sitio.pregunta_publica, tiene que subir ella misma la marca de las preguntas que
-- cambian: ningún disparador ve el cambio de una función.
--
-- Antes de aplicarla: el aviso de privacidad del sitio tiene que decir que las preguntas de las
-- guías se muestran también en la comunidad (comunidad-etapa-2.md, sección 3, punto 4). Desde que
-- se aplica, cualquiera puede bajar todas las preguntas publicadas, también las que pasan de las 20
-- que muestra cada guía. Ver web/LEEME.md, «Preguntas de las guías», «Para encenderlo», paso 5.
--
-- El orden con las del libro de reclamaciones. En la base del sitio, la del sello
-- (20261129000000_sitio_libro_sello.sql) y la del aviso de tope (20261129010000) esperan los pasos
-- de la fundadora. Esta va después de las dos por su nombre, pero se puede aplicar antes que ellas:
-- no toca ninguna tabla ni función que ellas tocan (agrega una columna y dos disparadores a las
-- preguntas, una función y una fila de sitio.ajustes con otra clave).
-- web/pruebas/preguntas-para-la-comunidad.test.mjs la aplica en los dos órdenes y exige que la
-- estructura quede igual.
--
-- Solo agrega. Llena la marca de las preguntas que ya existen y no toca nada más de sus filas.

-- ---------------------------------------------------------------------------------------------
-- La marca del último cambio, puesta por la base.
ALTER TABLE sitio.preguntas ADD COLUMN cambiada_en timestamptz;
COMMENT ON COLUMN sitio.preguntas.cambiada_en IS 'Cuándo cambió por última vez lo que se publica de la pregunta (texto, firma, respuesta o estado), o si un tamaño se publica. La pone un disparador con la hora de escritura. «A mí también me pasa» no la mueve. La lee la comunidad para que una lista vieja no pise una corrección.';

-- Las que ya existen: su último cambio del historial, o cuándo se publicaron o llegaron.
UPDATE sitio.preguntas q
   SET cambiada_en = greatest(q.recibida_en, q.publicada_en, q.respondida_en, q.archivada_en,
                              (SELECT max(c.en) FROM sitio.preguntas_cambios c WHERE c.pregunta_id = q.id));
ALTER TABLE sitio.preguntas ALTER COLUMN cambiada_en SET NOT NULL;

CREATE FUNCTION sitio.sellar_cambio_de_pregunta() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  -- clock_timestamp y no now(): now() es la hora en que empezó la transacción, y otra que empezó
  -- después pudo escribir antes. La fila ya está trabada aquí: la marca sigue el orden real.
  NEW.cambiada_en := greatest(clock_timestamp(), coalesce(OLD.cambiada_en, clock_timestamp()));
  RETURN NEW;
END
$$;
COMMENT ON FUNCTION sitio.sellar_cambio_de_pregunta() IS 'Sube la marca del último cambio de una pregunta, con la hora en que se escribe la fila. Nunca la baja.';

CREATE TRIGGER sellar_cambio BEFORE INSERT OR UPDATE OF texto, sin_firma, firma_nombre, firma_rol, rubro, region, tamano,
                                                         respuesta, estado, publicada_en
  ON sitio.preguntas FOR EACH ROW EXECUTE FUNCTION sitio.sellar_cambio_de_pregunta();

-- Si un tamaño pasa a publicarse o a no publicarse, cambia lo que se publica de sus preguntas.
CREATE FUNCTION sitio.sellar_cambio_de_tamano() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE sitio.preguntas SET cambiada_en = greatest(clock_timestamp(), cambiada_en)
   WHERE tamano IN (OLD.codigo, NEW.codigo);
  RETURN NULL;
END
$$;
COMMENT ON FUNCTION sitio.sellar_cambio_de_tamano() IS 'Sube la marca del último cambio de las preguntas de un tamaño que cambió si se publica.';

CREATE TRIGGER sellar_cambio AFTER UPDATE ON sitio.tamanos
  FOR EACH ROW WHEN (OLD IS DISTINCT FROM NEW) EXECUTE FUNCTION sitio.sellar_cambio_de_tamano();

REVOKE ALL ON FUNCTION sitio.sellar_cambio_de_pregunta() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.sellar_cambio_de_tamano() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Cuántas trae cada página.
INSERT INTO sitio.ajustes (clave, valor, explicacion, minimo, maximo) VALUES
  ('preguntas_por_pagina_de_la_comunidad', '1000',
   'Cuántas preguntas publicadas trae cada página de la lista que copia la comunidad.', 100, 2000);

-- ---------------------------------------------------------------------------------------------
-- La lista.
CREATE FUNCTION public.sitio_preguntas_para_la_comunidad(p_despues uuid, p_cambiadas_desde timestamptz) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH tope AS (
    SELECT least(2000, greatest(100, coalesce(nullif(substring(sitio.ajuste('preguntas_por_pagina_de_la_comunidad', '1000')
                                                               from '^\s*([0-9]{1,4})\s*$'), '')::int, 1000))) AS n
  ), pagina AS (
    -- Una más que el tope: si llega, hay página siguiente.
    SELECT q AS fila, q.id, q.cambiada_en, row_number() OVER (ORDER BY q.id) AS n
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
                    ELSE jsonb_build_object('id', p.id, 'cambiada_en', p.cambiada_en) END
             ORDER BY p.id)
        FROM pagina p, tope WHERE p.n <= tope.n), '[]'),
    'siguiente', (SELECT p.id FROM pagina p, tope
                   WHERE p.n = tope.n AND EXISTS (SELECT 1 FROM pagina y WHERE y.n > tope.n)))
$$;
COMMENT ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) IS 'Todas las preguntas publicadas de las guías, de a páginas por su id, con la marca de su último cambio. Las que cambiaron desde p_cambiadas_desde (o todas) traen lo mismo que muestra la página y la ruta de su guía. La lee la comunidad para copiarlas.';

REVOKE ALL ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_para_la_comunidad(uuid, timestamptz) TO anon;
