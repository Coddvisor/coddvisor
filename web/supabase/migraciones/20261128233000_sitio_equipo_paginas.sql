-- Panel del equipo: las tres listas de la pestaña Equipo (quiénes pueden entrar, invitaciones sin
-- aceptar e historial de cambios) se leen por páginas. Con cuatro personas no se nota, pero el
-- equipo crece y el historial solo crece: la base entrega una página a la vez, no todo.
-- Cuántas filas tiene cada página es un ajuste (cambiable en Configuración), no un número en el programa.
-- Solo agrega: tres ajustes y una función nueva; sitio_equipo() se reemplaza para que también
-- entregue la primera página en vez de todo (el historial dejó de cortarse en 30: ahora se recorre entero).

INSERT INTO sitio.ajustes (clave, valor, explicacion, minimo, maximo) VALUES
  ('equipo_por_pagina', '10', 'Cuántas personas se ven por página en «Quiénes pueden entrar». Recomendado: 10.', 1, 100),
  ('invitaciones_por_pagina', '10', 'Cuántas invitaciones sin aceptar se ven por página. Recomendado: 10.', 1, 100),
  ('historial_por_pagina', '20', 'Cuántos cambios se ven por página en el historial del equipo. Recomendado: 20.', 1, 100)
ON CONFLICT (clave) DO NOTHING;

-- La pestaña Equipo, una página de cada lista. Las claves de siempre (personas, invitaciones,
-- historial) traen solo las filas de la página pedida; «paginas» dice cuántas hay en total y en qué
-- página se está. Una página que no existe (por ejemplo, la última después de anular su única
-- fila) se corrige a la última que sí. Quien solo ve el equipo no recibe invitaciones ni historial.
CREATE FUNCTION public.sitio_equipo_pagina(p_personas integer, p_invitaciones integer, p_historial integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('ver_equipo');
  v_admin boolean := sitio.puede('administrar_equipo');
  n_per integer := least(100, greatest(1, sitio.ajuste('equipo_por_pagina', '10')::integer));
  n_inv integer := least(100, greatest(1, sitio.ajuste('invitaciones_por_pagina', '10')::integer));
  n_his integer := least(100, greatest(1, sitio.ajuste('historial_por_pagina', '20')::integer));
  t_per integer;
  t_inv integer := 0;
  t_his integer := 0;
  g_per integer;
  g_inv integer;
  g_his integer;
BEGIN
  SELECT count(*) INTO t_per FROM sitio.colaboradores c WHERE v_admin OR c.archivado_en IS NULL;
  IF v_admin THEN
    SELECT count(*) INTO t_inv FROM sitio.invitaciones i WHERE i.aceptada_en IS NULL AND i.anulada_en IS NULL AND i.vence_en > now();
    SELECT count(*) INTO t_his FROM sitio.equipo_historial;
  END IF;
  g_per := least(greatest(coalesce(p_personas, 1), 1), greatest(1, ceil(t_per::numeric / n_per)::integer));
  g_inv := least(greatest(coalesce(p_invitaciones, 1), 1), greatest(1, ceil(t_inv::numeric / n_inv)::integer));
  g_his := least(greatest(coalesce(p_historial, 1), 1), greatest(1, ceil(t_his::numeric / n_his)::integer));

  RETURN jsonb_build_object(
    'yo', v.correo,
    'puede_administrar', v_admin,
    'roles', (SELECT jsonb_agg(jsonb_build_object('codigo', r.codigo, 'nombre', r.nombre, 'descripcion', r.descripcion) ORDER BY r.orden) FROM sitio.roles r),
    'personas', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'correo', c.correo, 'nombre', c.nombre, 'rol', c.rol,
        'agregado_en', c.agregado_en, 'archivado_en', c.archivado_en,
        'tiene_usuario', sitio.tiene_cuenta(c.correo))
        ORDER BY c.archivado_en IS NOT NULL, c.nombre, c.correo), '[]')
        FROM (SELECT * FROM sitio.colaboradores x WHERE v_admin OR x.archivado_en IS NULL
              ORDER BY x.archivado_en IS NOT NULL, x.nombre, x.correo LIMIT n_per OFFSET (g_per - 1) * n_per) c),
    'invitaciones', CASE WHEN v_admin THEN (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'tipo', i.tipo, 'correo', i.correo, 'nombre', i.nombre, 'rol', i.rol,
        'creada_por', i.creada_por, 'creada_en', i.creada_en, 'vence_en', i.vence_en) ORDER BY i.creada_en DESC, i.id), '[]')
        FROM (SELECT * FROM sitio.invitaciones x WHERE x.aceptada_en IS NULL AND x.anulada_en IS NULL AND x.vence_en > now()
              ORDER BY x.creada_en DESC, x.id LIMIT n_inv OFFSET (g_inv - 1) * n_inv) i) ELSE '[]'::jsonb END,
    'historial', CASE WHEN v_admin THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('en', h.en, 'quien', h.quien, 'accion', h.accion,
        'correo', h.correo, 'detalle', h.detalle) ORDER BY h.id DESC), '[]')
        FROM (SELECT * FROM sitio.equipo_historial ORDER BY id DESC LIMIT n_his OFFSET (g_his - 1) * n_his) h) ELSE '[]'::jsonb END,
    'paginas', jsonb_build_object(
      'personas', jsonb_build_object('total', t_per, 'pagina', g_per, 'por_pagina', n_per),
      'invitaciones', jsonb_build_object('total', t_inv, 'pagina', g_inv, 'por_pagina', n_inv),
      'historial', jsonb_build_object('total', t_his, 'pagina', g_his, 'por_pagina', n_his)));
END
$$;
COMMENT ON FUNCTION public.sitio_equipo_pagina(integer, integer, integer) IS 'La pestaña Equipo: una página de personas, de invitaciones y del historial, con los totales. El tamaño de página son ajustes.';

-- Las funciones que cambian algo devuelven sitio_equipo(): ahora, la primera página, no todo.
CREATE OR REPLACE FUNCTION public.sitio_equipo() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  RETURN public.sitio_equipo_pagina(1, 1, 1);
END
$$;
COMMENT ON FUNCTION public.sitio_equipo() IS 'La primera página de cada lista de la pestaña Equipo (ver sitio_equipo_pagina).';

REVOKE ALL ON FUNCTION public.sitio_equipo_pagina(integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_equipo_pagina(integer, integer, integer) TO authenticated;
