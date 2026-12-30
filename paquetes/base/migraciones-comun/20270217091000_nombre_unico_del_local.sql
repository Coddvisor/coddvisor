-- R60 de Talento, T2 (RF-TAL-32). Dos locales activos de un negocio no llevan el
-- mismo nombre, sin mirar mayúsculas ni espacios de más. Uno quitado sí puede
-- repetirlo: al volver a activarlo, el índice lo frena.
--
-- Va en las dos bases: la tabla y la puerta que suma un local son las mismas. Los
-- que ya se repetían en la pública los numeró la migración anterior.
--
-- reemplaza: identidad.agregar_local(uuid, text, text, text, text, text), de
-- migraciones/20261212090000_integrantes.sql y las que la siguieron. Misma firma,
-- dueño y permisos. Un nombre repetido responde con su propio código.
--
-- Error propio: CV480, otro local activo del negocio ya lleva ese nombre.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create unique index establecimiento_nombre_unico on nucleo.establecimiento
  (tenant_id, pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(nombre, '\s+', ' ', 'g'))))
  where estado = 'activo';

create or replace function identidad.agregar_local(p_op_id uuid, p_nombre text, p_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_empresa uuid;
  v_id uuid;
begin
  perform identidad.revisar_contexto();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('nombre', p_nombre, 'direccion', p_direccion,
    'distrito', p_distrito, 'division', p_division_territorial, 'zona', p_zona_horaria));
  v_hecha := identidad.operacion_hecha(p_op_id, 'agregar_local', v_huella);
  perform identidad.exigir_permiso('identidad.administrar', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select e.id into v_empresa from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_empresa is null then
    raise exception 'El negocio no tiene empresa' using errcode = 'CV090';
  end if;
  v_id := nucleo.uuid_nuevo();
  begin
    insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
      values (v_tenant, v_id, v_empresa, p_nombre, p_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  exception when unique_violation then
    raise exception 'Otro local del negocio ya se llama así' using errcode = 'CV480';
  end;
  perform identidad.anotar_operacion(p_op_id, 'agregar_local', v_huella, pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$;
comment on function identidad.agregar_local(uuid, text, text, text, text, text) is 'La cuenta con identidad.administrar en todo el negocio suma un local a la primera empresa del negocio abierto. La zona horaria la revisa la tabla (CV038). No da acceso: no pide el segundo paso. El mismo op_id devuelve el mismo local.';
