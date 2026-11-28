-- Panel del equipo, fase 2 de la investigación del 28-nov-2026 («El panel que viene»): medir un
-- poco más, sin cookies ni datos de la persona.
--   - Visitas por hora: una tabla angosta por hora (en UTC) y equipo. El panel la muestra en la hora
--     del ajuste zona_horaria, con un «día típico» de referencia, y suma las partes del día.
--   - Señales de cada página, sumadas por día: si se leyó hasta el final, cuánto tiempo estuvo a la
--     vista (por tramos), clics a WhatsApp, uso de la calculadora, qué tan rápido se vio (por
--     tramos) y las direcciones que no existen. Qué señales hay, sus mínimos y sus tramos son datos.
-- Nada guarda la IP, cookies ni algo que diga quién es la persona. Solo agrega tablas, ajustes y
-- funciones, y reemplaza sitio_anotar_visita para que también sume por hora. Nada se borra.

-- ---------------------------------------------------------------------------------------------
-- Ajustes. Todos se cambian desde la pestaña Configuración.
INSERT INTO sitio.ajustes (clave, valor, explicacion, minimo, maximo) VALUES
  ('dias_dia_tipico', '28', 'Cuántos días anteriores promedia el «día típico» del gráfico por hora.', 7, 365),
  ('semanas_dias_y_horas', '8', 'Cuántas semanas suma el panel para «Qué día y a qué hora llegan».', 2, 104),
  ('tope_senales_dia', '5000', 'Cuántas veces al día se suma una misma señal de una misma página. Protege la base si alguien la llama sin parar.', 100, 1000000),
  ('tope_direcciones_dia', '200', 'Cuántas direcciones distintas que no son páginas del sitio (como las que no existen) se anotan por día. Protege la base de quien inventa direcciones.', 10, 100000),
  ('tabla_por_pagina', '15', 'Cuántas filas se ven por página en la tabla del gráfico («Ver como tabla»). Recomendado: 15.', 1, 100)
ON CONFLICT (clave) DO NOTHING;

-- ---------------------------------------------------------------------------------------------
-- Las partes del día con que el panel suma las entradas. Cada parte va desde su hora hasta la
-- siguiente; la última, hasta la medianoche.
CREATE TABLE sitio.partes_del_dia (
  desde  smallint PRIMARY KEY CHECK (desde BETWEEN 0 AND 23),
  nombre text     NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 40)
);
COMMENT ON TABLE sitio.partes_del_dia IS 'Cómo parte el día el panel para sumar las entradas. Cada parte va desde su hora hasta la de la siguiente. Debe haber una que empiece a las 0.';
COMMENT ON COLUMN sitio.partes_del_dia.desde IS 'Hora en que empieza, de 0 a 23, en la zona horaria del ajuste zona_horaria.';
COMMENT ON COLUMN sitio.partes_del_dia.nombre IS 'Nombre como se ve en el panel: Madrugada, Mañana, Tarde, Noche.';
ALTER TABLE sitio.partes_del_dia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.partes_del_dia FROM PUBLIC, anon, authenticated;
INSERT INTO sitio.partes_del_dia (desde, nombre) VALUES
  (0, 'Madrugada'), (6, 'Mañana'), (12, 'Tarde'), (18, 'Noche')
ON CONFLICT (desde) DO NOTHING;

-- ---------------------------------------------------------------------------------------------
-- Visitas por hora. Va en UTC para que la zona horaria siga siendo un ajuste.
CREATE TABLE sitio.visitas_hora (
  hora        timestamptz NOT NULL CHECK (extract(epoch FROM hora)::bigint % 3600 = 0),
  dispositivo text        NOT NULL CHECK (dispositivo IN ('celular', 'tableta', 'computadora')),
  entradas    integer     NOT NULL DEFAULT 0 CHECK (entradas >= 0),
  paginas     integer     NOT NULL DEFAULT 0 CHECK (paginas >= 0),
  PRIMARY KEY (hora, dispositivo),
  CHECK (entradas <= paginas)
);
COMMENT ON TABLE sitio.visitas_hora IS 'Contador de visitas por hora: la misma suma que visitas_dia, por hora y equipo, sin página ni procedencia. No guarda IP, cookies ni nada de la persona. Solo la escribe sitio_anotar_visita.';
COMMENT ON COLUMN sitio.visitas_hora.hora IS 'Inicio de la hora en UTC (por ejemplo 14:00 UTC, que en Lima son las 9:00). El panel la pasa a la zona horaria del ajuste zona_horaria.';
COMMENT ON COLUMN sitio.visitas_hora.dispositivo IS 'celular, tableta o computadora, según el navegador.';
COMMENT ON COLUMN sitio.visitas_hora.entradas IS 'Veces que alguien llegó desde fuera del sitio en esa hora.';
COMMENT ON COLUMN sitio.visitas_hora.paginas IS 'Páginas abiertas en esa hora, también al pasar de una página a otra del sitio.';
ALTER TABLE sitio.visitas_hora ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.visitas_hora FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Señales: qué se mide de cada página. Una señal nueva es una fila; el sitio la manda solo si
-- public/contador.js sabe medirla.
CREATE TABLE sitio.senales (
  codigo         text      PRIMARY KEY CHECK (codigo ~ '^[a-z_]{1,40}$'),
  nombre         text      NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 80),
  descripcion    text      NOT NULL CHECK (char_length(descripcion) BETWEEN 1 AND 300),
  unidad         text      NOT NULL DEFAULT '' CHECK (unidad IN ('', 'segundos', 'milisegundos')),
  minimo         integer   NOT NULL DEFAULT 0 CHECK (minimo >= 0),
  tramos         integer[] NOT NULL DEFAULT '{}' CHECK (cardinality(tramos) = 0 OR (tramos[1] = 0 AND 0 <= ALL (tramos))),
  nombres_tramos text[]    NOT NULL DEFAULT '{}' CHECK (cardinality(nombres_tramos) = 0 OR cardinality(nombres_tramos) = cardinality(tramos)),
  de_una_pagina  boolean   NOT NULL DEFAULT true,
  orden          integer   NOT NULL DEFAULT 100,
  activa         boolean   NOT NULL DEFAULT true,
  CHECK (cardinality(tramos) = 0 OR unidad <> '')
);
COMMENT ON TABLE sitio.senales IS 'Catálogo de señales que el sitio suma por día y página, sin datos de la persona: lectura completa, tiempo a la vista, WhatsApp, calculadora, velocidad y direcciones que no existen.';
COMMENT ON COLUMN sitio.senales.codigo IS 'Cómo la nombra el sitio al mandarla (public/contador.js).';
COMMENT ON COLUMN sitio.senales.nombre IS 'Nombre como se ve en el panel.';
COMMENT ON COLUMN sitio.senales.descripcion IS 'Qué cuenta, en palabras de quien lee el panel.';
COMMENT ON COLUMN sitio.senales.unidad IS 'Unidad del valor que trae: segundos, milisegundos o vacío si no trae valor.';
COMMENT ON COLUMN sitio.senales.minimo IS 'Con un valor menor, no se cuenta. Por ejemplo, llegar al final de una guía en 5 segundos no es leerla.';
COMMENT ON COLUMN sitio.senales.tramos IS 'Dónde empieza cada tramo, de menor a mayor y empezando en 0. Se guarda el tramo, nunca el valor exacto.';
COMMENT ON COLUMN sitio.senales.nombres_tramos IS 'Nombre de cada tramo para el panel (Rápida, Aceptable, Lenta). Vacío: el panel muestra el rango.';
COMMENT ON COLUMN sitio.senales.de_una_pagina IS 'true si la ruta es una página del sitio. false si es otra cosa, como una dirección que no existe.';
COMMENT ON COLUMN sitio.senales.orden IS 'Orden en el panel.';
COMMENT ON COLUMN sitio.senales.activa IS 'false: deja de contarse, sin perder lo ya sumado.';
ALTER TABLE sitio.senales ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.senales FROM PUBLIC, anon, authenticated;

INSERT INTO sitio.senales (codigo, nombre, descripcion, unidad, minimo, tramos, nombres_tramos, de_una_pagina, orden) VALUES
  ('lectura_completa', 'Leyeron hasta el final', 'Llegó al final de una guía con al menos el mínimo de segundos a la vista. Una vez por visita a la página.', 'segundos', 15, '{}', '{}', true, 10),
  ('tiempo_activo', 'Tiempo a la vista', 'Cuánto tiempo estuvo la página a la vista mientras la persona la usaba, por tramos. Una vez por visita a la página.', 'segundos', 1, '{0,10,30,60,180,600}', '{}', true, 20),
  ('clic_whatsapp', 'Tocaron WhatsApp', 'Tocó un enlace que abre WhatsApp desde esta página.', '', 0, '{}', '{}', true, 30),
  ('calculo', 'Usaron la calculadora', 'Escribió o eligió algo en la calculadora de la página. No se guarda lo que escribió. Una vez por visita a la página.', '', 0, '{}', '{}', true, 40),
  ('velocidad', 'Qué tan rápido se vio', 'Cuánto tardó en verse lo principal de la página, por tramos. Una vez por visita a la página.', 'milisegundos', 1, '{0,2500,4000}', '{Rápida,Aceptable,Lenta}', true, 50),
  ('no_encontrada', 'Dirección que no existe', 'Alguien abrió una dirección del sitio que no existe. Aquí la ruta es la dirección pedida.', '', 0, '{}', '{}', false, 60)
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE sitio.senales_dia (
  dia         date    NOT NULL,
  ruta        text    NOT NULL CHECK (char_length(ruta) BETWEEN 1 AND 200 AND left(ruta, 1) = '/'),
  senal       text    NOT NULL REFERENCES sitio.senales (codigo),
  tramo       integer NOT NULL DEFAULT 0 CHECK (tramo >= 0),
  dispositivo text    NOT NULL CHECK (dispositivo IN ('celular', 'tableta', 'computadora')),
  veces       integer NOT NULL DEFAULT 0 CHECK (veces >= 0),
  PRIMARY KEY (dia, ruta, senal, tramo, dispositivo)
);
CREATE INDEX senales_dia_por_senal ON sitio.senales_dia (senal, dia);
COMMENT ON TABLE sitio.senales_dia IS 'Señales de cada página sumadas por día, como visitas_dia. No guarda IP, cookies ni nada de la persona. Solo la escribe sitio_anotar_senal.';
COMMENT ON COLUMN sitio.senales_dia.dia IS 'Día de la señal en la zona horaria del ajuste zona_horaria.';
COMMENT ON COLUMN sitio.senales_dia.ruta IS 'Página donde ocurrió, sin parámetros. En las señales que no son de una página, la dirección pedida.';
COMMENT ON COLUMN sitio.senales_dia.senal IS 'Qué señal es (sitio.senales).';
COMMENT ON COLUMN sitio.senales_dia.tramo IS 'Dónde empieza el tramo en que cayó el valor, en la unidad de la señal. 0 si la señal no tiene tramos.';
COMMENT ON COLUMN sitio.senales_dia.dispositivo IS 'celular, tableta o computadora, según el navegador.';
COMMENT ON COLUMN sitio.senales_dia.veces IS 'Cuántas veces ocurrió ese día. No pasa del ajuste tope_senales_dia.';
ALTER TABLE sitio.senales_dia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.senales_dia FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- El contador de siempre, que ahora también suma por hora. Reemplaza a la versión del 24-nov.
CREATE OR REPLACE FUNCTION public.sitio_anotar_visita(p_ruta text, p_dominio text, p_campana text, p_dispositivo text, p_entrada boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_dominio text := lower(coalesce(p_dominio, ''));
  v_campana text := trim(BOTH '-' FROM regexp_replace(lower(coalesce(p_campana, '')), '[^a-z0-9_-]+', '-', 'g'));
  v_dispositivo text := CASE WHEN p_dispositivo IN ('celular', 'tableta', 'computadora') THEN p_dispositivo ELSE 'computadora' END;
  v_entrada integer := CASE WHEN coalesce(p_entrada, false) THEN 1 ELSE 0 END;
  v_cabeceras jsonb;
  v_pais text := '';
BEGIN
  IF p_ruta IS NULL OR p_ruta !~ '^/[A-Za-z0-9._~/%-]{0,199}$' OR p_ruta LIKE '/equipo/%' OR p_ruta LIKE '/api/%' THEN
    RETURN;
  END IF;
  IF v_dominio !~ '^[a-z0-9.-]{0,100}$' THEN v_dominio := ''; END IF;
  v_campana := left(v_campana, 60);
  IF NOT coalesce(p_entrada, false) THEN v_dominio := ''; v_campana := ''; END IF;
  BEGIN
    v_cabeceras := nullif(current_setting('request.headers', true), '')::jsonb;
    v_pais := upper(coalesce(v_cabeceras ->> 'cf-ipcountry', ''));
  EXCEPTION WHEN others THEN v_pais := '';
  END;
  IF v_pais !~ '^[A-Z]{2}$' OR v_pais = 'XX' THEN v_pais := ''; END IF;

  INSERT INTO sitio.visitas_dia AS v (dia, ruta, dominio, campana, dispositivo, pais, entradas, paginas)
  VALUES ((now() AT TIME ZONE sitio.zona())::date, p_ruta, v_dominio, v_campana, v_dispositivo, v_pais, v_entrada, 1)
  ON CONFLICT (dia, ruta, dominio, campana, dispositivo, pais)
  DO UPDATE SET entradas = v.entradas + excluded.entradas, paginas = v.paginas + 1;

  INSERT INTO sitio.visitas_hora AS h (hora, dispositivo, entradas, paginas)
  VALUES (date_trunc('hour', now(), 'UTC'), v_dispositivo, v_entrada, 1)
  ON CONFLICT (hora, dispositivo)
  DO UPDATE SET entradas = h.entradas + excluded.entradas, paginas = h.paginas + 1;
END
$$;
COMMENT ON FUNCTION public.sitio_anotar_visita(text, text, text, text, boolean) IS 'Suma una página vista (y una entrada si llegó de fuera) al contador del sitio, por día y por hora. La llama cualquiera.';

-- ---------------------------------------------------------------------------------------------
-- Sumar una señal. La llama cualquiera, como el contador: public/contador.js.
CREATE FUNCTION public.sitio_anotar_senal(p_ruta text, p_senal text, p_valor integer, p_dispositivo text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  s sitio.senales;
  v_dia date := (now() AT TIME ZONE sitio.zona())::date;
  v_tramo integer;
  v_dispositivo text := CASE WHEN p_dispositivo IN ('celular', 'tableta', 'computadora') THEN p_dispositivo ELSE 'computadora' END;
BEGIN
  IF p_ruta IS NULL OR p_ruta !~ '^/[A-Za-z0-9._~/%-]{0,199}$' OR p_ruta LIKE '/equipo/%' OR p_ruta LIKE '/api/%' THEN
    RETURN;
  END IF;
  SELECT * INTO s FROM sitio.senales WHERE codigo = p_senal AND activa;
  IF s.codigo IS NULL THEN RETURN; END IF;
  -- Las que se miden traen su valor; por debajo del mínimo no se cuentan. Se guarda solo el tramo.
  IF s.unidad <> '' AND (p_valor IS NULL OR p_valor < s.minimo) THEN RETURN; END IF;
  SELECT max(t) INTO v_tramo FROM unnest(s.tramos) AS t WHERE t <= p_valor;
  -- Una dirección que no es página y es nueva hoy se anota solo si no se llegó al tope del día.
  IF NOT s.de_una_pagina
     AND NOT EXISTS (SELECT 1 FROM sitio.senales_dia d WHERE d.dia = v_dia AND d.senal = s.codigo AND d.ruta = p_ruta)
     AND (SELECT count(DISTINCT d.ruta) FROM sitio.senales_dia d WHERE d.dia = v_dia AND d.senal = s.codigo)
         >= sitio.ajuste('tope_direcciones_dia', '200')::int THEN
    RETURN;
  END IF;
  INSERT INTO sitio.senales_dia AS d (dia, ruta, senal, tramo, dispositivo, veces)
  VALUES (v_dia, p_ruta, s.codigo, coalesce(v_tramo, 0), v_dispositivo, 1)
  ON CONFLICT (dia, ruta, senal, tramo, dispositivo)
  DO UPDATE SET veces = d.veces + 1 WHERE d.veces < sitio.ajuste('tope_senales_dia', '5000')::int;
END
$$;
COMMENT ON FUNCTION public.sitio_anotar_senal(text, text, integer, text) IS 'Suma una señal de una página (sitio.senales) al día de hoy. Guarda el tramo, nunca el valor exacto. La llama cualquiera.';

-- ---------------------------------------------------------------------------------------------
-- Lo nuevo del panel, aparte de sitio_panel: por hora, días y partes del día, y las señales.
CREATE FUNCTION public.sitio_senales(p_escala text, p_periodo text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('ver_analisis');
  v_zona text := sitio.zona();
  v_escala text := CASE WHEN p_escala IN ('dia', 'semana', 'mes') THEN p_escala ELSE 'dia' END;
  v_paso interval := sitio.paso(v_escala);
  v_hoy date := (now() AT TIME ZONE v_zona)::date;
  v_actual date := sitio.inicio(v_escala, v_hoy);
  v_desde date := v_actual;
  v_hasta date;
  v_semanas integer := sitio.ajuste('semanas_dias_y_horas', '8')::int;
  -- El primer día de cada contador empezó a medias: los promedios cuentan desde el día siguiente.
  v_hora_desde date := (SELECT (min(hora) AT TIME ZONE v_zona)::date FROM sitio.visitas_hora);
  v_dia_desde date := (SELECT min(dia) FROM sitio.visitas_dia);
  v_tip_desde date;
  v_tip_dias integer := 0;
  v_sem_desde date;
  v_par_desde date;
  v_horas jsonb;
  v_semana jsonb := '[]';
  v_partes jsonb := '[]';
  v_paginas jsonb;
  v_equipos jsonb;
  v_direcciones jsonb;
BEGIN
  IF p_periodo ~ '^\d{4}-\d{2}-\d{2}$' THEN
    BEGIN
      v_desde := least(sitio.inicio(v_escala, p_periodo::date), v_actual);
    EXCEPTION WHEN others THEN v_desde := v_actual;
    END;
  END IF;
  v_hasta := (v_desde + v_paso - interval '1 day')::date;

  -- Por hora, al mirar un día: sus 24 horas y el día típico, el promedio de los días anteriores.
  IF v_escala = 'dia' THEN
    IF v_hora_desde IS NOT NULL THEN
      v_tip_desde := greatest(v_desde - sitio.ajuste('dias_dia_tipico', '28')::int, v_hora_desde + 1);
      v_tip_dias := greatest(v_desde - v_tip_desde, 0);
    END IF;
    WITH h AS (
      SELECT extract(hour FROM x.hora AT TIME ZONE v_zona)::int AS hora, (x.hora AT TIME ZONE v_zona)::date AS dia, x.entradas, x.paginas
        FROM sitio.visitas_hora x
       WHERE x.hora >= (coalesce(least(v_tip_desde, v_desde), v_desde)::timestamp AT TIME ZONE v_zona)
         AND x.hora < ((v_desde + 1)::timestamp AT TIME ZONE v_zona)
    )
    SELECT jsonb_agg(jsonb_build_object(
             'hora', g.h,
             'entradas', (SELECT coalesce(sum(h.entradas), 0) FROM h WHERE h.hora = g.h AND h.dia = v_desde),
             'paginas', (SELECT coalesce(sum(h.paginas), 0) FROM h WHERE h.hora = g.h AND h.dia = v_desde),
             'tipico', CASE WHEN v_tip_dias > 0 THEN round((SELECT coalesce(sum(h.entradas), 0) FROM h
                         WHERE h.hora = g.h AND h.dia >= v_tip_desde AND h.dia < v_desde)::numeric / v_tip_dias, 1) END)
           ORDER BY g.h)
      INTO v_horas
      FROM generate_series(0, 23) AS g(h);
  END IF;

  -- Qué día de la semana llegan: promedio de entradas de las últimas semanas, sin contar hoy.
  IF v_dia_desde IS NOT NULL THEN
    v_sem_desde := greatest(v_hoy - 7 * v_semanas, v_dia_desde + 1);
    SELECT coalesce(jsonb_agg(jsonb_build_object('dia_semana', t.w, 'promedio', t.promedio, 'dias', t.dias) ORDER BY t.w), '[]')
      INTO v_semana
      FROM (SELECT extract(isodow FROM g)::int AS w, count(*) AS dias,
                   round(avg((SELECT coalesce(sum(x.entradas), 0) FROM sitio.visitas_dia x WHERE x.dia = g::date)), 1) AS promedio
              FROM generate_series(v_sem_desde, v_hoy - 1, interval '1 day') AS g
             GROUP BY 1) t;
  END IF;

  -- A qué parte del día llegan: entradas de las mismas semanas, solo desde que se cuenta por hora.
  IF v_hora_desde IS NOT NULL THEN
    v_par_desde := greatest(v_hoy - 7 * v_semanas, v_hora_desde + 1);
    IF v_par_desde < v_hoy THEN
      SELECT coalesce(jsonb_agg(jsonb_build_object('desde', p.desde, 'nombre', p.nombre, 'entradas', coalesce(x.entradas, 0)) ORDER BY p.desde), '[]')
        INTO v_partes
        FROM sitio.partes_del_dia p
        LEFT JOIN (
          SELECT (SELECT max(pd.desde) FROM sitio.partes_del_dia pd WHERE pd.desde <= extract(hour FROM h.hora AT TIME ZONE v_zona)) AS parte,
                 sum(h.entradas) AS entradas
            FROM sitio.visitas_hora h
           WHERE h.hora >= (v_par_desde::timestamp AT TIME ZONE v_zona) AND h.hora < (v_hoy::timestamp AT TIME ZONE v_zona)
           GROUP BY 1
        ) x ON x.parte = p.desde;
    END IF;
  END IF;

  -- Señales del periodo por página, con sus vistas para comparar. Las 40 páginas más vistas.
  WITH s AS (
    SELECT d.ruta, d.senal, d.tramo, sum(d.veces)::bigint AS veces
      FROM sitio.senales_dia d JOIN sitio.senales c ON c.codigo = d.senal AND c.de_una_pagina
     WHERE d.dia BETWEEN v_desde AND v_hasta
     GROUP BY d.ruta, d.senal, d.tramo
  ),
  vistas AS (
    SELECT x.ruta, sum(x.paginas)::bigint AS vistas FROM sitio.visitas_dia x WHERE x.dia BETWEEN v_desde AND v_hasta GROUP BY x.ruta
  ),
  rutas AS (
    SELECT r.ruta, coalesce(vi.vistas, 0) AS vistas
      FROM (SELECT s.ruta FROM s UNION SELECT vistas.ruta FROM vistas) r LEFT JOIN vistas vi ON vi.ruta = r.ruta
     ORDER BY 2 DESC, 1 LIMIT 40
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'ruta', r.ruta, 'vistas', r.vistas,
           'senales', (SELECT coalesce(jsonb_object_agg(t.senal, t.veces), '{}') FROM
                         (SELECT s.senal, sum(s.veces) AS veces FROM s WHERE s.ruta = r.ruta GROUP BY s.senal) t),
           'tramos', (SELECT coalesce(jsonb_object_agg(t.senal, t.lista), '{}') FROM
                        (SELECT s.senal, jsonb_agg(jsonb_build_object('tramo', s.tramo, 'veces', s.veces) ORDER BY s.tramo) AS lista
                           FROM s JOIN sitio.senales c ON c.codigo = s.senal
                          WHERE s.ruta = r.ruta AND cardinality(c.tramos) > 0 GROUP BY s.senal) t))
         ORDER BY r.vistas DESC, r.ruta), '[]')
    INTO v_paginas
    FROM rutas r;

  -- Las señales con tramos, por equipo (la velocidad en celulares, por ejemplo).
  SELECT coalesce(jsonb_object_agg(t.senal, t.por_equipo), '{}')
    INTO v_equipos
    FROM (SELECT x.senal, jsonb_object_agg(x.dispositivo, x.lista) AS por_equipo
            FROM (SELECT y.senal, y.dispositivo, jsonb_agg(jsonb_build_object('tramo', y.tramo, 'veces', y.veces) ORDER BY y.tramo) AS lista
                    FROM (SELECT d.senal, d.dispositivo, d.tramo, sum(d.veces)::bigint AS veces
                            FROM sitio.senales_dia d JOIN sitio.senales c ON c.codigo = d.senal AND cardinality(c.tramos) > 0
                           WHERE d.dia BETWEEN v_desde AND v_hasta
                           GROUP BY d.senal, d.dispositivo, d.tramo) y
                   GROUP BY y.senal, y.dispositivo) x
           GROUP BY x.senal) t;

  -- Las direcciones que no son páginas (las que no existen), las 20 más pedidas.
  SELECT coalesce(jsonb_agg(jsonb_build_object('senal', t.senal, 'ruta', t.ruta, 'veces', t.veces) ORDER BY t.veces DESC, t.ruta), '[]')
    INTO v_direcciones
    FROM (SELECT d.senal, d.ruta, sum(d.veces)::bigint AS veces
            FROM sitio.senales_dia d JOIN sitio.senales c ON c.codigo = d.senal AND NOT c.de_una_pagina
           WHERE d.dia BETWEEN v_desde AND v_hasta
           GROUP BY d.senal, d.ruta
           ORDER BY 3 DESC, 2 LIMIT 20) t;

  RETURN jsonb_build_object(
    'escala', v_escala, 'desde', v_desde, 'hasta', v_hasta, 'hoy', v_hoy, 'zona', v_zona,
    'hora_actual', extract(hour FROM now() AT TIME ZONE v_zona)::int,
    'horas', v_horas, 'horas_desde', v_hora_desde, 'tipico_dias', v_tip_dias,
    'semana', v_semana, 'partes', v_partes, 'partes_dias', CASE WHEN v_par_desde < v_hoy THEN v_hoy - v_par_desde ELSE 0 END,
    'senales', (SELECT coalesce(jsonb_agg(jsonb_build_object('codigo', c.codigo, 'nombre', c.nombre, 'descripcion', c.descripcion,
                  'unidad', c.unidad, 'minimo', c.minimo, 'tramos', to_jsonb(c.tramos), 'nombres_tramos', to_jsonb(c.nombres_tramos),
                  'de_una_pagina', c.de_una_pagina) ORDER BY c.orden, c.codigo), '[]')
                  FROM sitio.senales c WHERE c.activa),
    'senales_desde', (SELECT min(d.dia) FROM sitio.senales_dia d),
    'paginas', v_paginas, 'por_equipo', v_equipos, 'direcciones', v_direcciones);
END
$$;
COMMENT ON FUNCTION public.sitio_senales(text, text) IS 'Lo de la fase 2 del panel: entradas por hora con el día típico, días de la semana, partes del día y señales de cada página. Pide ver_analisis.';

-- ---------------------------------------------------------------------------------------------
-- La tabla del gráfico con filtro de fechas: cada día, semana o mes entre dos fechas, del más nuevo
-- al más antiguo, con lo mismo que el gráfico. Pedido del equipo del 28-nov-2026: ver cualquier
-- fecha, no solo los últimos 30 días, de 15 en 15. Como las listas de Equipo, la base entrega una
-- página a la vez («paginas» dice cuántas hay y en cuál se está); una página que no existe se
-- corrige a la última que sí.
CREATE FUNCTION public.sitio_serie(p_escala text, p_desde date, p_hasta date, p_pagina integer DEFAULT 1) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('ver_analisis');
  v_zona text := sitio.zona();
  v_escala text := CASE WHEN p_escala IN ('dia', 'semana', 'mes') THEN p_escala ELSE 'dia' END;
  v_paso interval := sitio.paso(v_escala);
  v_hoy date := (now() AT TIME ZONE v_zona)::date;
  v_hasta date := sitio.inicio(v_escala, least(coalesce(p_hasta, v_hoy), v_hoy));
  v_desde date := sitio.inicio(v_escala, least(coalesce(p_desde, v_hasta), v_hasta));
  n integer := least(100, greatest(1, sitio.ajuste('tabla_por_pagina', '15')::integer));
  v_total integer;
  v_pagina integer;
BEGIN
  v_total := (SELECT count(*) FROM generate_series(v_desde, v_hasta, v_paso));
  v_pagina := least(greatest(coalesce(p_pagina, 1), 1), greatest(1, ceil(v_total::numeric / n)::integer));
  RETURN jsonb_build_object('escala', v_escala, 'desde', v_desde, 'hasta', v_hasta,
    'paginas', jsonb_build_object('pagina', v_pagina, 'por_pagina', n, 'total', v_total),
    'filas', (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
             'periodo', t.periodo, 'desde', t.periodo, 'hasta', t.fin,
             'entradas', (SELECT coalesce(sum(x.entradas), 0) FROM sitio.visitas_dia x WHERE x.dia BETWEEN t.periodo AND t.fin),
             'paginas', (SELECT coalesce(sum(x.paginas), 0) FROM sitio.visitas_dia x WHERE x.dia BETWEEN t.periodo AND t.fin),
             'pedidos', (SELECT count(*) FROM sitio.pedidos_contacto p
                          WHERE p.recibido_en >= t.periodo::timestamp AT TIME ZONE v_zona AND p.recibido_en < (t.fin + 1)::timestamp AT TIME ZONE v_zona),
             'atendidos', (SELECT count(*) FROM sitio.pedidos_contacto p
                            WHERE p.recibido_en >= t.periodo::timestamp AT TIME ZONE v_zona AND p.recibido_en < (t.fin + 1)::timestamp AT TIME ZONE v_zona
                              AND p.atendido_en IS NOT NULL))
           ORDER BY t.periodo DESC), '[]')
      FROM (SELECT g::date AS periodo, (g + v_paso - interval '1 day')::date AS fin
              FROM generate_series(v_desde, v_hasta, v_paso) AS g
             ORDER BY g DESC LIMIT n OFFSET (v_pagina - 1) * n) t));
END
$$;
COMMENT ON FUNCTION public.sitio_serie(text, date, date, integer) IS 'La tabla del gráfico entre dos fechas, por día, semana o mes, una página a la vez (ajuste tabla_por_pagina). Pide ver_analisis.';

REVOKE ALL ON FUNCTION public.sitio_anotar_senal(text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sitio_serie(text, date, date, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_serie(text, date, date, integer) TO authenticated;
REVOKE ALL ON FUNCTION public.sitio_senales(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_anotar_senal(text, text, integer, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_senales(text, text) TO authenticated;
