-- Preguntas de las guías: lo que se quita a pedido de quien preguntó se guarda bloqueado y, a los
-- dos años, se borran su texto, su firma y su respuesta.
--
-- Cumple lo que promete el aviso de privacidad (src/pages/privacidad.astro, «Cuánto tiempo los
-- guardamos»): «Si quiere que quitemos la suya, escríbanos: deja de verse en los dos lugares. Desde
-- entonces la guardamos sin publicarla [...]. A los dos años de quitarla [...] borramos su texto y su
-- firma». La sesión del aviso tomó esa decisión el 29-nov-2026, con la delegación de la fundadora:
-- Código Civil, art. 2001 inc. 4 (el plazo para reclamar un daño), y reglamento de la Ley 29733,
-- D.S. 016-2024-JUS, arts. III.2 y 82.3 (lo que se suprime se bloquea ese plazo).
--
-- Qué promete:
--   - «Quitar a pedido» es distinto de archivar por spam o por tema: un motivo propio (a_pedido) y su
--     propia función, public.sitio_quitar_pregunta_a_pedido. Archivar con otro motivo sigue igual.
--   - Bloqueada de verdad: no se publica, el panel no la lista, nadie la devuelve, la responde ni la
--     corrige, y el enlace propio de la persona dice que se quitó, sin el texto. Lo impide la base
--     (sitio.pregunta_quitada_no_cambia), no el panel. Para un reclamo, la ve el dueño del proyecto
--     en el editor de Supabase, como las hojas del libro.
--   - A los años del parámetro legal preguntas_quitadas_anios_bloqueo (2), contados desde que se
--     quitó y con el valor que regía ese día, se vacían su texto, su firma (nombre, rol, rubro, región
--     y tamaño) y la respuesta del equipo, y queda olvidada_en. Quedan el id, la guía, las fechas y la
--     huella del enlace, que ya no llevan a ningún dato. Lo hace sitio.olvidar_preguntas_quitadas, al
--     abrir la pestaña Preguntas del panel, como el libro al abrir la suya.
--   - La comunidad la deja de mostrar en su copia siguiente: la lista que lee
--     (public.sitio_preguntas_para_la_comunidad) entrega solo las publicadas, y lo quitado no vuelve.
--
-- Lo que no promete: la pregunta sigue en el HTML de la guía hasta que se vuelve a publicar el sitio
-- (el navegador la saca al leer la base, pero el HTML y los buscadores la tienen). El panel lo dice al
-- quitarla. Tampoco la encuentra si no está entre las 50 publicadas o las 20 archivadas más nuevas.
--
-- Estados que no pueden existir, y la regla que los impide:
--   - una quitada a pedido publicada, por responder o con otro motivo   -> pregunta_quitada_no_cambia
--   - una quitada a pedido con su texto, su firma o su respuesta cambiados -> pregunta_quitada_no_cambia
--   - una quitada a pedido vaciada antes de los años del parámetro       -> pregunta_quitada_no_cambia
--   - una quitada a pedido con correo de aviso                           -> preguntas_quitada_sin_correo
--   - una pregunta sin texto que no se olvidó, o al revés                -> preguntas_sin_texto_solo_olvidada
--   - una olvidada que no se quitó a pedido                              -> preguntas_olvidada_a_pedido
--   - una olvidada con firma o con respuesta                             -> preguntas_olvidada_sin_firma
--
-- Solo agrega: una columna, reglas, un parámetro legal, un índice, dos funciones y un disparador.
-- reemplaza: la regla de motivos de sitio.preguntas (preguntas_motivo_archivo_check), para sumar a_pedido.
-- reemplaza: que el texto de sitio.preguntas no pueda faltar, para vaciarlo a los años; ahora falta
--            solo en una olvidada (preguntas_sin_texto_solo_olvidada).
-- reemplaza: public.sitio_preguntas_equipo (de 20261129003000), para olvidar lo vencido y no listar lo
--            quitado a pedido. Por lo demás, igual.
-- reemplaza: public.sitio_mis_preguntas (de 20261126120000), para que el enlace propio de una quitada
--            diga «quitada» sin el texto. Por lo demás, igual.
-- No toca ninguna función ni tabla del libro de reclamaciones: se puede aplicar antes que la del sello
-- y la del aviso de tope (web/pruebas/preguntas-para-la-comunidad.test.mjs lo exige).

-- ---------------------------------------------------------------------------------------------
-- El plazo, con su fecha y su norma, como los años del libro.
INSERT INTO sitio.parametros_legales (clave, vigente_desde, valor, norma) VALUES
  ('preguntas_quitadas_anios_bloqueo', '1984-11-14', '2',
   'Código Civil, art. 2001 inc. 4: la acción por un daño (responsabilidad extracontractual) prescribe a los dos años. Reglamento de la Ley 29733 (D.S. 016-2024-JUS), arts. III.2 y 82.3: lo que se suprime se guarda bloqueado ese plazo y después se borra.');

-- ---------------------------------------------------------------------------------------------
-- La pregunta quitada a pedido y su olvido.
ALTER TABLE sitio.preguntas
  DROP CONSTRAINT preguntas_motivo_archivo_check,
  ADD CONSTRAINT preguntas_motivo_archivo_check CHECK (motivo_archivo IS NULL OR motivo_archivo IN (
    'spam', 'ofensiva', 'fuera_de_tema', 'datos_personales', 'repetida', 'otro', 'a_pedido'));

ALTER TABLE sitio.preguntas ADD COLUMN olvidada_en timestamptz;
ALTER TABLE sitio.preguntas ALTER COLUMN texto DROP NOT NULL;
ALTER TABLE sitio.preguntas
  ADD CONSTRAINT preguntas_sin_texto_solo_olvidada CHECK ((texto IS NULL) = (olvidada_en IS NOT NULL)),
  ADD CONSTRAINT preguntas_olvidada_a_pedido CHECK (olvidada_en IS NULL OR motivo_archivo = 'a_pedido'),
  ADD CONSTRAINT preguntas_olvidada_sin_firma CHECK (olvidada_en IS NULL OR (
    firma_nombre IS NULL AND firma_rol IS NULL AND rubro IS NULL AND region IS NULL AND tamano IS NULL AND respuesta IS NULL)),
  ADD CONSTRAINT preguntas_quitada_sin_correo CHECK (motivo_archivo IS DISTINCT FROM 'a_pedido' OR correo_aviso IS NULL);

-- Lo que falta olvidar: pocas filas, aunque la tabla tenga millones.
CREATE INDEX preguntas_quitadas_por_olvidar ON sitio.preguntas (archivada_en)
  WHERE motivo_archivo = 'a_pedido' AND olvidada_en IS NULL;

COMMENT ON COLUMN sitio.preguntas.texto IS 'Lo que preguntó. Se publica: el equipo lo corrige si trae un dato personal. Vacío solo si se olvidó, a los años de quitarla a pedido.';
COMMENT ON COLUMN sitio.preguntas.estado IS 'nueva: espera respuesta. publicada: respondida y a la vista. archivada: no se muestra (con motivo a_pedido, quitada a pedido de quien preguntó: no vuelve).';
COMMENT ON COLUMN sitio.preguntas.motivo_archivo IS 'Por qué se archivó. a_pedido: la quitamos porque lo pidió quien preguntó; se guarda bloqueada y a los años del parámetro preguntas_quitadas_anios_bloqueo se olvida.';
COMMENT ON COLUMN sitio.preguntas.olvidada_en IS 'Cuándo se vaciaron su texto, su firma y su respuesta, a los años de quitarla a pedido. Vacío mientras no se olvide.';

-- Una pregunta quitada a pedido no cambia. Lo único que puede pasarle: que la base suba su marca
-- (cambiada_en), y que se vacíen su texto, su firma y su respuesta pasados los años del parámetro
-- legal, contados desde que se quitó. Lo demás de la fila queda igual, también lo que se agregue
-- después: se compara la fila entera, menos lo que se vacía y la marca.
CREATE FUNCTION sitio.pregunta_quitada_no_cambia() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_cambia CONSTANT text[] := ARRAY['texto', 'firma_nombre', 'firma_rol', 'rubro', 'region', 'tamano', 'respuesta',
                                    'olvidada_en', 'cambiada_en'];
  v_anios integer;
BEGIN
  IF (to_jsonb(NEW) - v_cambia) = (to_jsonb(OLD) - v_cambia) THEN
    IF (NEW.texto, NEW.firma_nombre, NEW.firma_rol, NEW.rubro, NEW.region, NEW.tamano, NEW.respuesta, NEW.olvidada_en)
       IS NOT DISTINCT FROM
       (OLD.texto, OLD.firma_nombre, OLD.firma_rol, OLD.rubro, OLD.region, OLD.tamano, OLD.respuesta, OLD.olvidada_en) THEN
      RETURN NEW;  -- Solo la marca, o nada.
    END IF;
    IF OLD.olvidada_en IS NULL AND NEW.olvidada_en IS NOT NULL THEN
      v_anios := sitio.parametro_legal('preguntas_quitadas_anios_bloqueo', (OLD.archivada_en AT TIME ZONE sitio.zona())::date)::integer;
      IF v_anios IS NOT NULL AND OLD.archivada_en < now() - make_interval(years => v_anios) THEN
        RETURN NEW;  -- Que el texto, la firma y la respuesta queden vacíos lo exigen las reglas de la tabla.
      END IF;
    END IF;
  END IF;
  RAISE EXCEPTION 'Esa pregunta se quitó a pedido de quien la hizo: no se publica, no se cambia y no se devuelve. Si quiere, la persona puede preguntar de nuevo.' USING ERRCODE = 'P0001';
END
$$;
COMMENT ON FUNCTION sitio.pregunta_quitada_no_cambia() IS 'Disparador: una pregunta quitada a pedido no se publica, no se cambia ni se devuelve. Solo se olvida, pasados los años de preguntas_quitadas_anios_bloqueo.';
CREATE TRIGGER pregunta_quitada_no_cambia BEFORE UPDATE ON sitio.preguntas
  FOR EACH ROW WHEN (OLD.motivo_archivo = 'a_pedido') EXECUTE FUNCTION sitio.pregunta_quitada_no_cambia();

-- Cuándo se olvida una pregunta quitada a pedido: los años que regían el día en que se quitó.
CREATE FUNCTION sitio.se_olvida_desde(q sitio.preguntas) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT q.archivada_en + make_interval(years => sitio.parametro_legal('preguntas_quitadas_anios_bloqueo',
                                                   (q.archivada_en AT TIME ZONE sitio.zona())::date)::integer)
   WHERE q.motivo_archivo = 'a_pedido'
$$;
COMMENT ON FUNCTION sitio.se_olvida_desde(sitio.preguntas) IS 'Desde cuándo se vacían el texto, la firma y la respuesta de una pregunta quitada a pedido. Vacío si no se quitó a pedido.';

-- Pasados los años, vacía el texto, la firma y la respuesta de lo quitado a pedido. Se llama desde
-- el panel, como sitio.olvidar_reclamaciones_vencidas: así no hace falta una tarea programada.
CREATE FUNCTION sitio.olvidar_preguntas_quitadas() RETURNS integer
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  v_cuantas integer;
BEGIN
  UPDATE sitio.preguntas q
     SET texto = NULL, firma_nombre = NULL, firma_rol = NULL, rubro = NULL, region = NULL, tamano = NULL,
         respuesta = NULL, olvidada_en = now()
   WHERE q.motivo_archivo = 'a_pedido' AND q.olvidada_en IS NULL AND sitio.se_olvida_desde(q) < now();
  GET DIAGNOSTICS v_cuantas = ROW_COUNT;
  RETURN v_cuantas;
END
$$;
COMMENT ON FUNCTION sitio.olvidar_preguntas_quitadas() IS 'Vacía el texto, la firma y la respuesta de las preguntas quitadas a pedido que pasaron los años de preguntas_quitadas_anios_bloqueo (Ley 29733). Devuelve cuántas.';

REVOKE ALL ON FUNCTION sitio.pregunta_quitada_no_cambia() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.se_olvida_desde(sitio.preguntas) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.olvidar_preguntas_quitadas() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Lo que llama el panel /equipo/ (pestaña Preguntas). Pide responder_preguntas.

-- Quitar a pedido de quien preguntó: desde cualquier estado, también una ya archivada por otro
-- motivo. Deja de verse y se borra el correo de aviso; los años se cuentan desde aquí. Se puede
-- repetir: la segunda vez no cambia nada y dice lo mismo.
CREATE FUNCTION public.sitio_quitar_pregunta_a_pedido(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('responder_preguntas');
  q sitio.preguntas;
BEGIN
  SELECT * INTO q FROM sitio.preguntas WHERE id = p_id FOR UPDATE;
  IF q.id IS NULL THEN RAISE EXCEPTION 'Esa pregunta no existe.' USING ERRCODE = 'P0001'; END IF;
  IF q.motivo_archivo IS DISTINCT FROM 'a_pedido' THEN
    UPDATE sitio.preguntas SET estado = 'archivada', archivada_en = now(), archivada_por = v.correo,
           motivo_archivo = 'a_pedido', correo_aviso = NULL
     WHERE id = p_id
    RETURNING * INTO q;
    INSERT INTO sitio.preguntas_cambios (pregunta_id, quien, accion) VALUES (p_id, v.correo, 'archivar');
  END IF;
  RETURN jsonb_build_object('ok', true, 'se_olvida_desde', sitio.se_olvida_desde(q));
END
$$;
COMMENT ON FUNCTION public.sitio_quitar_pregunta_a_pedido(uuid) IS 'Quita una pregunta a pedido de quien la hizo: deja de verse, no vuelve, y a los años del parámetro legal se borran su texto, su firma y su respuesta. Dice desde cuándo.';

-- Lo que ve el equipo. Reemplaza a la de 20261129003000_sitio_preguntas_lo_que_se_publica.sql:
-- olvida lo vencido y no lista lo quitado a pedido, que está bloqueado. Por lo demás, igual.
CREATE OR REPLACE FUNCTION public.sitio_preguntas_equipo() RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('responder_preguntas');
  v_desde date := (now() AT TIME ZONE sitio.zona())::date - 29;
BEGIN
  PERFORM sitio.vencer_avisos();
  PERFORM sitio.olvidar_preguntas_quitadas();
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
          FROM sitio.preguntas q WHERE q.estado = 'archivada' AND q.motivo_archivo <> 'a_pedido'
         ORDER BY q.archivada_en DESC LIMIT 20) x),
    'opiniones', (SELECT coalesce(jsonb_agg(jsonb_build_object('ruta', o.ruta, 'si', o.si, 'no', o.no) ORDER BY o.si + o.no DESC), '[]')
        FROM (SELECT ruta, coalesce(sum(cuenta) FILTER (WHERE sirvio), 0) AS si, coalesce(sum(cuenta) FILTER (WHERE NOT sirvio), 0) AS no
                FROM sitio.opiniones_dia WHERE dia >= v_desde GROUP BY ruta) o),
    'faltantes', (SELECT coalesce(jsonb_agg(jsonb_build_object('ruta', f.ruta, 'texto', f.texto, 'recibido_en', f.recibido_en) ORDER BY f.recibido_en DESC), '[]')
        FROM (SELECT * FROM sitio.faltantes ORDER BY recibido_en DESC LIMIT 50) f));
END
$$;
COMMENT ON FUNCTION public.sitio_preguntas_equipo() IS 'La pestaña Preguntas del panel: por responder, publicadas, archivadas (sin lo quitado a pedido, que está bloqueado) y lo que dijeron en «¿Le sirvió?». Trae la firma tal como se guardó, y antes olvida lo quitado a pedido que ya pasó sus años.';

-- ---------------------------------------------------------------------------------------------
-- El enlace propio de quien preguntó. Reemplaza a la de 20261126120000_sitio_preguntas.sql: de una
-- quitada a pedido dice «quitada» y no trae el texto, que está bloqueado. Por lo demás, igual.
CREATE OR REPLACE FUNCTION public.sitio_mis_preguntas(p_claves text[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'clave', c.clave, 'ruta', q.ruta,
      'texto', CASE WHEN q.motivo_archivo IS DISTINCT FROM 'a_pedido' THEN q.texto END,
      'estado', CASE WHEN q.motivo_archivo = 'a_pedido' THEN 'quitada' ELSE q.estado END,
      'recibida_en', q.recibida_en,
      'respuesta', CASE WHEN q.estado = 'publicada' THEN q.respuesta END,
      'respondida_en', CASE WHEN q.estado = 'publicada' THEN q.respondida_en END,
      'pidio_aviso', q.correo_aviso IS NOT NULL)
      ORDER BY q.recibida_en DESC), '[]')
    FROM (SELECT DISTINCT unnest(p_claves[1:10]) AS clave) c
    JOIN sitio.preguntas q ON q.huella_clave = sitio.huella(c.clave)
$$;
COMMENT ON FUNCTION public.sitio_mis_preguntas(text[]) IS 'Estado y respuesta de las preguntas cuyos enlaces trae el navegador. Sin enlace no se ve nada. De una quitada a pedido, solo que se quitó.';

-- CREATE OR REPLACE conserva los permisos de la anterior; se repiten para que esta los diga.
REVOKE ALL ON FUNCTION public.sitio_quitar_pregunta_a_pedido(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_quitar_pregunta_a_pedido(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.sitio_preguntas_equipo() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_preguntas_equipo() TO authenticated;
REVOKE ALL ON FUNCTION public.sitio_mis_preguntas(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_mis_preguntas(text[]) TO anon, authenticated;
