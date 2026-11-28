-- El sello del sitio para el libro de reclamaciones. Se propone el 28-nov-2026, después de unir el
-- libro (Coddvisor/coddvisor#103), donde quedó como decisión pendiente; la fundadora pidió
-- proponerlo.
--
-- Qué cierra. La función pública que guarda una hoja (public.sitio_registrar_reclamacion) se puede
-- llamar sin pasar por el sitio, con la llave publicable que está en cada página. Quien lo hace
-- puede hacer salir hasta 30 copias de la hoja al día hacia correos ajenos, con su propio texto.
--
-- Cómo. Como la puerta del servicio del sistema (sistema/aplicaciones/servicio/rutas/puerta.ts):
--   * functions/api/libro.js manda con cada hoja dos encabezados: x-coddvisor-sello, un secreto que
--     comparte con la base (SITIO_SELLO en Cloudflare, sitio_sello en la bóveda de Supabase), y
--     x-coddvisor-ip, la IP que Cloudflare le da en cf-connecting-ip;
--   * la base compara el sello por su huella y, solo si coincide, cree la IP.
--
-- Lo que hace el sello: decide si sale el correo, no si se guarda la hoja. Una hoja sin sello se
-- guarda igual, con su número y su plazo, pero su copia no sale (motivo sin_sello) y tiene un tope
-- propio por día (reclamaciones_sin_sello_por_dia: 10). Así:
--   * nadie puede usar la llave publicable para mandar correos;
--   * si el sello se rompe (la variable que se pierde en Cloudflare, el cambio de sello en un solo
--     lugar), las hojas siguen entrando con su número: la persona ve su hoja, el equipo recibe el
--     aviso de siempre con «Sin sello:», y el panel lo dice. Al arreglarlo, «Enviar otra vez» manda
--     las copias que faltaron. Pasado el tope de hojas sin sello del día (que también puede llenar
--     quien llame a la base directo), la persona recibe su hoja entera para mandarla por correo.
-- Un sello que exigiera guardar habría convertido cualquier error de configuración en reclamos
-- fuera del libro, que es justo lo que el libro no puede tener.
--
-- El cupo por dirección de internet. Con el sello, la base puede creer la IP. Cada grupo de
-- direcciones tiene un cupo de copias por día (copias_por_ip_dia: 3). Cuenta solo las copias que
-- salieron, como los otros dos topes. Pasado el cupo, la hoja se guarda igual y la persona la ve en
-- pantalla, pero no sale el correo. Así una sola dirección ya no gasta las 30 copias del día de
-- todos. No frena a quien tiene muchas direcciones (para eso sigue el tope de 30): sube el costo.
--
-- Por qué un grupo y no la IP. El sistema guarda la huella completa de la IP (control.cupo_usado):
-- se puede revertir en segundos y la archivará un trabajo de fondo. El sitio no tiene tareas
-- programadas. Aquí se guarda solo el grupo, uno de 65,536: 16 bits de la huella de la IP con una
-- clave al azar del día (sitio.sal_del_dia). Esa clave se reemplaza la primera vez que el libro o
-- el panel se usan un día nuevo, y después la base ya no puede recalcular a qué grupo iba una
-- dirección (las copias de respaldo de la base, si las hay, guardan la clave vieja mientras duran). Las
-- IPv6 cuentan por su bloque /64, y una IPv4 escrita como IPv6 (::ffff:1.2.3.4) cuenta como la IPv4,
-- igual que en el sistema (rutas/ip.ts).
--
-- Solo agrega: dos tablas, dos ajustes y cinco funciones internas. Nada se borra.
-- reemplaza: la regla de motivos de sitio.reclamacion_envios, para sumar sin_sello. Los motivos de
--   antes siguen valiendo.
-- reemplaza: public.sitio_registrar_reclamacion, para leer el sello, retener la copia sin él, el
--   tope de hojas sin sello y el cupo del grupo. El resto queda igual.
-- reemplaza: public.sitio_reclamaciones_equipo, para decirle al panel si falta el sello o llegan
--   hojas sin él, y para reemplazar la clave del día. El resto queda igual.

-- ---------------------------------------------------------------------------------------------
-- El motivo nuevo de una copia que no salió.

ALTER TABLE sitio.reclamacion_envios
  DROP CONSTRAINT reclamacion_envios_motivo_check,
  ADD CONSTRAINT reclamacion_envios_motivo_check
    CHECK (motivo IS NULL OR motivo IN ('sin_clave', 'tope', 'sospecha', 'error', 'sin_sello'));
COMMENT ON COLUMN sitio.reclamacion_envios.motivo IS 'Por qué no salió: sin_clave (falta resend_api_key), tope (muchas copias hoy), sospecha (lo llenó un robot), sin_sello (la hoja no llegó por el sitio) o error.';

-- ---------------------------------------------------------------------------------------------
-- El cupo por grupo de direcciones y la clave del día.

CREATE TABLE sitio.copias_por_grupo (
  dia    date    NOT NULL,
  grupo  integer NOT NULL CHECK (grupo BETWEEN 0 AND 65535),
  copias integer NOT NULL CHECK (copias >= 1),
  PRIMARY KEY (dia, grupo)
);
COMMENT ON TABLE sitio.copias_por_grupo IS 'Cuántas copias de la hoja del libro salieron por día hacia correos pedidos desde cada grupo de direcciones de internet. Guarda el número del grupo, nunca la dirección.';
COMMENT ON COLUMN sitio.copias_por_grupo.dia IS 'El día, en la hora de Lima. Lo de días pasados ya no cuenta.';
COMMENT ON COLUMN sitio.copias_por_grupo.grupo IS 'Uno de 65,536 grupos: 16 bits de la huella de la IP (de una IPv6, su bloque /64) con la clave al azar de ese día. Reemplazada la clave, no se puede saber qué dirección iba a qué grupo.';
COMMENT ON COLUMN sitio.copias_por_grupo.copias IS 'Cuántas copias salieron ese día desde el grupo. Solo sube, de uno en uno.';
ALTER TABLE sitio.copias_por_grupo ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.copias_por_grupo FROM PUBLIC, anon, authenticated;

-- Una sola fila. La clave se reemplaza al cambiar el día, no se borra nada: la de ayer se pierde
-- al escribir la de hoy.
CREATE TABLE sitio.sal_del_dia (
  unica boolean PRIMARY KEY DEFAULT true CHECK (unica),
  dia   date    NOT NULL,
  sal   text    NOT NULL CHECK (sal ~ '^[0-9a-f]{64}$')
);
COMMENT ON TABLE sitio.sal_del_dia IS 'La clave al azar con que se calcula hoy el grupo de una dirección de internet. Una sola fila, que se reemplaza cada día nuevo.';
COMMENT ON COLUMN sitio.sal_del_dia.unica IS 'Siempre true: la tabla tiene una sola fila.';
COMMENT ON COLUMN sitio.sal_del_dia.dia IS 'El día de la clave, en la hora de Lima.';
COMMENT ON COLUMN sitio.sal_del_dia.sal IS 'La clave: 32 bytes al azar, en hexadecimal. Nunca sale de la base.';
ALTER TABLE sitio.sal_del_dia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.sal_del_dia FROM PUBLIC, anon, authenticated;
INSERT INTO sitio.sal_del_dia (unica, dia, sal) VALUES (true, DATE '2000-01-01', encode(extensions.gen_random_bytes(32), 'hex'));

INSERT INTO sitio.ajustes (clave, valor, explicacion, minimo, maximo) VALUES
  ('copias_por_ip_dia', '3', 'Cuántas copias de la hoja salen por día hacia los correos que se piden desde un mismo grupo de direcciones de internet. Así una sola dirección no gasta las copias del día de todos.', 1, 30),
  ('reclamaciones_sin_sello_por_dia', '10', 'Cuántas hojas se aceptan por día sin el sello del sitio (no pasaron por el formulario). Se guardan, pero su copia no sale. Si el sello se rompe, las de las personas llegan por aquí.', 1, 1000)
ON CONFLICT (clave) DO NOTHING;

-- ---------------------------------------------------------------------------------------------
-- El sello y el grupo.

-- Si el pedido trae el sello del sitio, y la IP que mandó el sitio (solo entonces). El sello de la
-- bóveda tiene que tener al menos 32 letras. Se quitan los espacios y saltos de línea de los dos
-- lados: pegar el sello con un salto de línea no lo rompe. Se comparan las huellas, no los sellos:
-- así lo que tarda no depende de cuántas letras acierta quien prueba.
CREATE FUNCTION sitio.sello_del_pedido() RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE
  v_cab jsonb;
  v_secreto text;
  v_sellado boolean;
BEGIN
  BEGIN
    v_cab := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}');
  EXCEPTION WHEN others THEN v_cab := '{}';
  END;
  SELECT btrim(decrypted_secret, E' \t\r\n') INTO v_secreto FROM vault.decrypted_secrets WHERE name = 'sitio_sello' LIMIT 1;
  v_sellado := char_length(coalesce(v_secreto, '')) >= 32
    AND sitio.huella(btrim(coalesce(v_cab ->> 'x-coddvisor-sello', ''), E' \t\r\n')) = sitio.huella(v_secreto);
  RETURN jsonb_build_object('sellado', v_sellado,
    'ip', CASE WHEN v_sellado THEN nullif(btrim(coalesce(v_cab ->> 'x-coddvisor-ip', '')), '') END);
END
$$;
COMMENT ON FUNCTION sitio.sello_del_pedido() IS 'Si el pedido trae el sello del sitio (x-coddvisor-sello igual a sitio_sello de la bóveda) y, solo entonces, la IP que mandó el sitio.';

-- Si la bóveda tiene un sello que sirve. Para el aviso del panel.
CREATE FUNCTION sitio.sello_listo() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM vault.decrypted_secrets
                  WHERE name = 'sitio_sello' AND char_length(btrim(decrypted_secret, E' \t\r\n')) >= 32)
$$;
COMMENT ON FUNCTION sitio.sello_listo() IS 'Si la bóveda tiene el sello del sitio (sitio_sello, de al menos 32 letras). Sin él, las copias del libro no salen.';

-- Qué se cuenta de una IP: la IPv4 tal cual, una IPv4 escrita como IPv6 (::ffff:1.2.3.4) como la
-- IPv4, una IPv6 por su bloque /64, y sin IP o una que no se entiende, «sin-ip».
CREATE FUNCTION sitio.clave_de_ip(p_ip text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  v inet;
BEGIN
  BEGIN
    v := nullif(btrim(coalesce(p_ip, '')), '')::inet;
  EXCEPTION WHEN others THEN RETURN 'sin-ip';
  END;
  IF v IS NULL THEN RETURN 'sin-ip'; END IF;
  IF family(v) = 6 AND v <<= '::ffff:0:0/96'::inet THEN
    v := '0.0.0.0'::inet + (v - '::ffff:0.0.0.0'::inet);
  END IF;
  IF family(v) = 6 THEN RETURN network(set_masklen(v, 64))::text; END IF;
  RETURN host(v);
END
$$;
COMMENT ON FUNCTION sitio.clave_de_ip(text) IS 'Lo que se cuenta de una IP: la IPv4, el bloque /64 de una IPv6, o sin-ip.';

-- La clave del día. Si el día cambió, la reemplaza por una nueva al azar: la de ayer se pierde.
-- Solo avanza: un día anterior al guardado usa la clave de hoy.
CREATE FUNCTION sitio.sal_de_hoy(p_dia date) RETURNS text
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  v text;
BEGIN
  UPDATE sitio.sal_del_dia SET dia = p_dia, sal = encode(extensions.gen_random_bytes(32), 'hex')
   WHERE unica AND dia < p_dia;
  SELECT sal INTO v FROM sitio.sal_del_dia WHERE unica;
  RETURN v;
END
$$;
COMMENT ON FUNCTION sitio.sal_de_hoy(date) IS 'La clave al azar del día para los grupos de direcciones. Al cambiar el día, la reemplaza.';

-- El grupo de una IP con la clave del día: 16 bits de la huella, de 0 a 65,535.
CREATE FUNCTION sitio.grupo_de_ip(p_ip text, p_sal text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT ('x' || left(sitio.huella(p_sal || '|' || sitio.clave_de_ip(p_ip)), 4))::bit(16)::integer
$$;
COMMENT ON FUNCTION sitio.grupo_de_ip(text, text) IS 'El grupo (0 a 65,535) de una IP con la clave del día, para contar copias sin guardar la dirección.';

REVOKE ALL ON FUNCTION sitio.sello_del_pedido() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.sello_listo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.clave_de_ip(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.sal_de_hoy(date) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.grupo_de_ip(text, text) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Las dos funciones que cambian. Reemplazar una función conserva sus permisos: la primera la sigue
-- llamando anon y la segunda, solo el equipo.

-- 1. Guardar una hoja: con el sello, como antes más el cupo del grupo; sin él, se guarda con su
-- número, pero la copia no sale.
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
         >= sitio.ajuste('copias_por_dia', '30')::integer THEN 'tope'
    WHEN (SELECT count(*) FROM sitio.reclamacion_envios e JOIN sitio.reclamaciones r ON r.id = e.reclamacion_id
           WHERE r.recibida_en >= v_desde AND sitio.correo_buzon(r.correo) = sitio.correo_buzon(h.correo)
             AND e.que = 'copia' AND e.solicitud_id IS NOT NULL AND e.encolado_en >= v_desde)
         >= sitio.ajuste('copias_por_correo_dia', '3')::integer THEN 'tope'
  END;
  -- El cupo del grupo de direcciones de internet: se mira antes y se suma solo si la copia salió,
  -- como los otros dos topes. No hay carrera: el candado de la numeración pone en fila a todos.
  IF v_retener IS NULL THEN
    v_grupo := sitio.grupo_de_ip(v_sello ->> 'ip', sitio.sal_de_hoy(v_fecha));
    IF coalesce((SELECT c.copias FROM sitio.copias_por_grupo c WHERE c.dia = v_fecha AND c.grupo = v_grupo), 0)
       >= sitio.ajuste('copias_por_ip_dia', '3')::integer THEN
      v_retener := 'tope';
    END IF;
  END IF;
  v_envio := sitio.encolar_envio(h.id, 'copia', NULL, NULL, v_retener);
  IF v_retener IS NULL AND v_envio.solicitud_id IS NOT NULL THEN
    INSERT INTO sitio.copias_por_grupo AS c (dia, grupo, copias) VALUES (v_fecha, v_grupo, 1)
    ON CONFLICT (dia, grupo) DO UPDATE SET copias = c.copias + 1;
  END IF;
  RETURN sitio.recibo_de(h, true);
END
$$;
COMMENT ON FUNCTION public.sitio_registrar_reclamacion(jsonb) IS 'Guarda una hoja del libro de reclamaciones con su número correlativo y su plazo, y encola la copia al correo de quien reclama si la hoja trae el sello del sitio.';

-- 2. La pestaña Reclamaciones del panel: ahora dice también si falta el sello o llegan hojas sin él.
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
    -- Las hojas de los últimos 7 días que llegaron sin el sello y siguen así: no descartadas y sin una
    -- copia que haya salido después. El aviso se apaga cuando el equipo resuelve cada una.
    'sin_sello_pendientes', (SELECT count(*) FROM sitio.reclamaciones r
        WHERE r.olvidada_en IS NULL AND r.recibida_en >= now() - interval '7 days'
          AND NOT EXISTS (SELECT 1 FROM sitio.reclamacion_descartes d WHERE d.reclamacion_id = r.id)
          AND (SELECT x.motivo FROM sitio.reclamacion_envios x WHERE x.reclamacion_id = r.id AND x.que = 'copia'
                ORDER BY x.id DESC LIMIT 1) = 'sin_sello'),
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
COMMENT ON FUNCTION public.sitio_reclamaciones_equipo() IS 'La pestaña Reclamaciones del panel: las hojas por responder, con su plazo, las últimas respondidas y las descartadas, y si falta la clave de correo o el sello.';
