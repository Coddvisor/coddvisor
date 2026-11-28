-- Preguntas de las guías: la base publica cada pregunta con la misma regla que la página.
-- La página arma la firma con servidor/firma.js: sin firma, «Alguien de la comunidad»; el tamaño,
-- solo si es de los que se publican y acompaña al negocio descrito («Dueña de una bodega en
-- Arequipa, 2 a 5 personas»). Desde ahora la base aplica esa misma regla al entregar una pregunta
-- publicada.
--
-- Qué promete:
--   - Sin firma, lo publicado no lleva nada de quien preguntó: ni nombre, ni rol, ni rubro, ni
--     región, ni tamaño. Lo guardado no cambia: sin firma nunca se guardaron el nombre ni el rol, y
--     el rubro, la región y el tamaño se siguen guardando como antes.
--   - Un tamaño se publica solo si sitio.tamanos dice que es visible y la firma describe el negocio
--     (rol, rubro o región). Un código que no figura en sitio.tamanos no se publica: si mañana se
--     agrega un tamaño y nadie lo anota aquí, queda escondido, no a la vista.
--   - El panel del equipo recibe exactamente lo mismo que antes.
--
-- Lo que no promete: la base no conoce las listas de roles, rubros y regiones, que viven en
-- servidor/firma.js. Con los códigos de esas listas, los que ofrece el formulario, publica lo mismo
-- que muestra la página. Un código que no está en ellas sale tal como se guardó, y con él puede
-- salir un tamaño de los que se publican; nunca uno que no se publica, y nunca nada de una pregunta
-- sin firma.
--
-- Dónde vive la regla de qué tamaños se publican: en sitio.tamanos, que es la que manda. La página
-- lleva una copia en servidor/firma.js (muestra) porque la vista previa «Se verá así» decide antes
-- de enviar la pregunta, sin consultar la base. web/pruebas/preguntas-lo-que-se-publica.test.mjs
-- exige que las dos digan lo mismo, y que la base publique un dato de la firma solo si la página
-- lo muestra. Si cambia una, cambie la otra en la misma solicitud.
--
-- Solo agrega una tabla y una función, y reemplaza sitio.pregunta_publica y
-- public.sitio_preguntas_equipo. No toca ninguna fila de sitio.preguntas. Nada se borra.

-- ---------------------------------------------------------------------------------------------
-- Qué tamaños se publican.
CREATE TABLE sitio.tamanos (
  codigo     text    PRIMARY KEY CHECK (codigo ~ '^[a-z0-9+-]{1,20}$'),
  es_visible boolean NOT NULL
);
COMMENT ON TABLE sitio.tamanos IS 'Los tamaños con que se presenta quien pregunta en una guía, y si se publican. Manda sobre servidor/firma.js (muestra), que lleva una copia para la vista previa; una prueba exige que digan lo mismo.';
COMMENT ON COLUMN sitio.tamanos.codigo IS 'Código del tamaño, el mismo de servidor/firma.js y de sitio.preguntas.tamano.';
COMMENT ON COLUMN sitio.tamanos.es_visible IS 'Si se publica. Los negocios grandes son pocos y con el rubro y la región se reconocerían: su tamaño se guarda, pero no se publica.';
INSERT INTO sitio.tamanos (codigo, es_visible) VALUES
  ('1', true), ('2-5', true), ('6-15', false), ('16+', false);
ALTER TABLE sitio.tamanos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.tamanos FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lo que el sitio publica de una pregunta: nunca el correo ni quién del equipo respondió; sin
-- firma, nada de quien preguntó; y el tamaño, solo como lo muestra la página.
-- Reemplaza a la de 20261126120000_sitio_preguntas.sql para aplicar la regla de la página.
CREATE OR REPLACE FUNCTION sitio.pregunta_publica(q sitio.preguntas) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
BEGIN
  IF q.sin_firma THEN
    -- Sin firma: nada de quien preguntó. Solo cambia lo que se entrega, no lo guardado.
    q.firma_nombre := NULL;
    q.firma_rol := NULL;
    q.rubro := NULL;
    q.region := NULL;
    q.tamano := NULL;
  ELSIF (q.firma_rol IS NULL AND q.rubro IS NULL AND q.region IS NULL)
        OR NOT EXISTS (SELECT 1 FROM sitio.tamanos t WHERE t.codigo = q.tamano AND t.es_visible) THEN
    -- El tamaño acompaña al negocio descrito, y solo si es de los que se publican.
    q.tamano := NULL;
  END IF;
  RETURN jsonb_build_object(
    'id', q.id, 'texto', q.texto, 'sin_firma', q.sin_firma, 'firma_nombre', q.firma_nombre,
    'firma_rol', q.firma_rol, 'rubro', q.rubro, 'region', q.region, 'tamano', q.tamano,
    'respuesta', q.respuesta, 'respondida_en', q.respondida_en, 'publicada_en', q.publicada_en,
    'tambien', q.tambien);
END
$$;
COMMENT ON FUNCTION sitio.pregunta_publica(sitio.preguntas) IS 'Lo que el sitio publica de una pregunta, con la regla de la página (servidor/firma.js): sin firma, nada de quien preguntó; el tamaño, solo si sitio.tamanos lo publica y la firma describe el negocio.';

-- La firma tal como se guardó, también la de una pregunta sin firma y el tamaño que no se publica.
-- Solo para el equipo: la usa public.sitio_preguntas_equipo, que pide responder_preguntas, para que
-- el panel reciba lo mismo que antes. Hoy el panel muestra de ella el tamaño que no se publica, con
-- la marca «no se publica».
CREATE FUNCTION sitio.firma_guardada(q sitio.preguntas) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT jsonb_build_object('firma_nombre', q.firma_nombre, 'firma_rol', q.firma_rol,
                            'rubro', q.rubro, 'region', q.region, 'tamano', q.tamano)
$$;
COMMENT ON FUNCTION sitio.firma_guardada(sitio.preguntas) IS 'La firma de una pregunta tal como se guardó. Solo para el panel del equipo, nunca para lo que se publica.';

REVOKE ALL ON FUNCTION sitio.pregunta_publica(sitio.preguntas) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.firma_guardada(sitio.preguntas) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lo que ve el equipo. Reemplaza a la de 20261126120000_sitio_preguntas.sql: lo público ya no trae
-- la firma entera, así que el equipo la recibe aparte (sitio.firma_guardada). Por lo demás, igual.
CREATE OR REPLACE FUNCTION public.sitio_preguntas_equipo() RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('responder_preguntas');
  v_desde date := (now() AT TIME ZONE sitio.zona())::date - 29;
BEGIN
  PERFORM sitio.vencer_avisos();
  RETURN jsonb_build_object(
    'yo', v.correo,
    'aviso_correo', EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'resend_api_key' AND decrypted_secret <> ''),
    'nuevas', (SELECT coalesce(jsonb_agg(sitio.pregunta_publica(q) || sitio.firma_guardada(q) || jsonb_build_object(
        'ruta', q.ruta, 'recibida_en', q.recibida_en, 'pidio_aviso', q.correo_aviso IS NOT NULL) ORDER BY q.recibida_en), '[]')
        FROM sitio.preguntas q WHERE q.estado = 'nueva'),
    'publicadas', (SELECT coalesce(jsonb_agg(x.f ORDER BY x.en DESC), '[]') FROM (
        SELECT sitio.pregunta_publica(q) || sitio.firma_guardada(q) || jsonb_build_object('ruta', q.ruta, 'recibida_en', q.recibida_en,
               'respondida_por', q.respondida_por, 'pidio_aviso', q.correo_aviso IS NOT NULL,
               'aviso_enviado_en', q.aviso_enviado_en) AS f, q.respondida_en AS en
          FROM sitio.preguntas q WHERE q.estado = 'publicada' ORDER BY q.respondida_en DESC LIMIT 50) x),
    'archivadas', (SELECT coalesce(jsonb_agg(x.f ORDER BY x.en DESC), '[]') FROM (
        SELECT sitio.pregunta_publica(q) || sitio.firma_guardada(q) || jsonb_build_object('ruta', q.ruta, 'recibida_en', q.recibida_en,
               'archivada_en', q.archivada_en, 'archivada_por', q.archivada_por, 'motivo', q.motivo_archivo) AS f, q.archivada_en AS en
          FROM sitio.preguntas q WHERE q.estado = 'archivada' ORDER BY q.archivada_en DESC LIMIT 20) x),
    'opiniones', (SELECT coalesce(jsonb_agg(jsonb_build_object('ruta', o.ruta, 'si', o.si, 'no', o.no) ORDER BY o.si + o.no DESC), '[]')
        FROM (SELECT ruta, coalesce(sum(cuenta) FILTER (WHERE sirvio), 0) AS si, coalesce(sum(cuenta) FILTER (WHERE NOT sirvio), 0) AS no
                FROM sitio.opiniones_dia WHERE dia >= v_desde GROUP BY ruta) o),
    'faltantes', (SELECT coalesce(jsonb_agg(jsonb_build_object('ruta', f.ruta, 'texto', f.texto, 'recibido_en', f.recibido_en) ORDER BY f.recibido_en DESC), '[]')
        FROM (SELECT * FROM sitio.faltantes ORDER BY recibido_en DESC LIMIT 50) f));
END
$$;
COMMENT ON FUNCTION public.sitio_preguntas_equipo() IS 'La pestaña Preguntas del panel: por responder, publicadas, archivadas y lo que dijeron en «¿Le sirvió?». Trae la firma tal como se guardó.';

REVOKE ALL ON FUNCTION public.sitio_preguntas_equipo() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_equipo() TO authenticated;
