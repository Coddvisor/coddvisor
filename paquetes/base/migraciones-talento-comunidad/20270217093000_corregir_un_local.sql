-- R60 de Talento, T1 (RF-TAL-32, RF-TAL-18). La puerta interna que corrige un
-- local. La ejecuta solo empleo (empleo.guardar_local), que antes mira lo suyo:
-- las citas, los avisos y el op_id. La aplicación no la llama. Es como la del
-- nombre del negocio: identidad sigue siendo la dueña del local.
--
-- reemplaza: identidad.agregar_local(uuid, text, text, text, text, text). Misma
-- firma, dueño y permisos. Un nombre que ya lleva otro local activo responde con su
-- propio código, no con el de la tabla.
--
-- Las dos viven o cambian solo en la base pública, porque llenan tablas de las
-- cuentas: suman su línea a DERIVA_PERMITIDA.
--
-- Error propio: CV480, otro local activo del negocio ya lleva ese nombre. Usa CV042,
-- CV043, CV044, CV057 y 22023; CV192 viene de la lista de distritos.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.corregir_local_de(p_local uuid, p_version integer, p_nombre text, p_direccion text,
  p_distrito text, p_division_territorial text) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_local nucleo.establecimiento;
  v_distrito text;
  v_division text;
begin
  if v_tenant is null or nucleo.cuenta_actual() is null then
    raise exception 'Corregir un local pide una cuenta y un negocio abiertos' using errcode = 'CV042';
  end if;
  if not identidad.tiene_permiso_en_todo('identidad.administrar') then
    raise exception 'Solo quien administra todo el negocio corrige sus locales' using errcode = 'CV044';
  end if;
  select * into v_local from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.id = p_local and l.estado = 'activo' for no key update;
  if not found then
    raise exception 'El local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if p_version is distinct from v_local.version then
    raise exception 'El local cambió desde que se abrió' using errcode = 'CV057';
  end if;
  if pg_catalog.btrim(coalesce(p_nombre, '')) = '' or pg_catalog.btrim(coalesce(p_direccion, '')) = '' then
    raise exception 'Un local lleva su nombre y su dirección' using errcode = '22023';
  end if;
  -- Sin distrito, queda el que tenía: uno anterior a la lista no se pierde por
  -- corregir otra cosa. Con el mismo código, tampoco cambia. Uno escrito, sin código, deja el código vacío.
  if (p_distrito is null and p_division_territorial is null)
     or p_division_territorial = v_local.division_territorial then
    v_distrito := v_local.distrito;
    v_division := v_local.division_territorial;
  else
    v_distrito := coalesce(p_distrito, v_local.distrito);
    v_division := p_division_territorial;
  end if;
  if (p_nombre, p_direccion, v_distrito, v_division)
     is not distinct from (v_local.nombre, v_local.direccion, v_local.distrito, v_local.division_territorial) then
    return false;
  end if;
  begin
    update nucleo.establecimiento
       set nombre = p_nombre, direccion = p_direccion, distrito = v_distrito, division_territorial = v_division
     where tenant_id = v_tenant and id = p_local;
  exception when unique_violation then
    raise exception 'Otro local del negocio ya se llama así' using errcode = 'CV480';
  end;
  return true;
end
$$;
comment on function identidad.corregir_local_de(uuid, integer, text, text, text, text) is 'Corrige el nombre, la dirección o el distrito de un local activo del negocio abierto (RF-TAL-32), sobre la versión que se vio (CV057). Con la cuenta firmada administrando todo el negocio (CV044); uno ajeno, quitado u olvidado, CV043; un nombre que ya lleva otro local activo, CV480. Sin distrito ni código, conserva los que tenía; con código, el nombre lo pone la lista (CV192); un distrito escrito deja el código vacío. Devuelve si algo cambió. La ejecuta solo empleo.guardar_local, que mira antes las citas y pasa el distrito a los avisos.';
select nucleo.preparar_puerta('identidad.corregir_local_de(uuid, integer, text, text, text, text)');
grant execute on function identidad.corregir_local_de(uuid, integer, text, text, text, text) to coddvisor_puertas_empleo;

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
-- Sumar uno desde Mi negocio pasa por la misma puerta de siempre.
grant execute on function identidad.agregar_local(uuid, text, text, text, text, text) to coddvisor_puertas_empleo;
