-- Panel del equipo: quien administra puede corregir el nombre de una persona del equipo.
-- Hasta hoy el nombre se escribía una sola vez, al invitar, y no había cómo arreglar una errata o
-- poner el nombre completo. Solo agrega: una función nueva y una acción más en el historial.
-- Nada se borra: el nombre anterior queda en el historial («antes → ahora»).

-- El historial acepta la acción nueva (la misma lista de la migración de roles, más cambiar_nombre).
ALTER TABLE sitio.equipo_historial DROP CONSTRAINT equipo_historial_accion_check;
ALTER TABLE sitio.equipo_historial ADD CONSTRAINT equipo_historial_accion_check CHECK (accion IN (
  'dar_acceso', 'quitar_acceso', 'devolver_acceso', 'cambiar_administra',
  'invitar', 'anular_invitacion', 'aceptar_invitacion', 'restablecer_contrasena', 'cambiar_rol', 'cambiar_permiso', 'cambiar_ajuste',
  'cambiar_nombre'));

-- Cambiar el nombre con que se muestra a una persona del equipo. Sirve también para el propio:
-- el nombre no da permisos (a diferencia del rol, que no se puede cambiar a uno mismo).
-- Funciona con quien ya no tiene acceso: así su nombre en el historial y en «Anotó...» sigue claro.
CREATE FUNCTION public.sitio_equipo_cambiar_nombre(p_correo text, p_nombre text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v sitio.colaboradores := sitio.exigir('administrar_equipo');
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_antes text;
BEGIN
  IF char_length(v_nombre) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION 'Escriba el nombre de la persona, de 1 a 80 letras.' USING ERRCODE = 'P0001';
  END IF;
  SELECT nombre INTO v_antes FROM sitio.colaboradores WHERE correo = v_correo FOR UPDATE;
  IF v_antes IS NULL THEN
    RAISE EXCEPTION 'Esa persona no está en el equipo.' USING ERRCODE = 'P0001';
  END IF;
  IF v_antes <> v_nombre THEN
    UPDATE sitio.colaboradores SET nombre = v_nombre WHERE correo = v_correo;
    INSERT INTO sitio.equipo_historial (quien, accion, correo, detalle) VALUES (v.correo, 'cambiar_nombre', v_correo, v_antes || ' → ' || v_nombre);
  END IF;
  RETURN public.sitio_equipo();
END
$$;
COMMENT ON FUNCTION public.sitio_equipo_cambiar_nombre(text, text) IS 'Cambia el nombre con que se muestra a una persona del equipo. Pide el permiso administrar_equipo. Queda en el historial.';

REVOKE ALL ON FUNCTION public.sitio_equipo_cambiar_nombre(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sitio_equipo_cambiar_nombre(text, text) TO authenticated;
