-- R60 de Talento, T1 (RF-TAL-32, RF-TAL-18). La puerta interna que corrige un
-- local. La ejecuta solo empleo (empleo.guardar_local), que antes mira lo suyo:
-- las citas, los avisos y el op_id. La aplicación no la llama. Es como la del
-- nombre del negocio: identidad sigue siendo la dueña del local.
--
-- Vive solo en la base pública: suma su línea a DERIVA_PERMITIDA.
--
-- Errores propios: ninguno. Usa CV042, CV043, CV044, CV057, CV480 y 22023; CV192
-- viene de la lista de distritos.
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
-- Sumar uno desde Mi negocio pasa por la misma puerta de siempre.
grant execute on function identidad.agregar_local(uuid, text, text, text, text, text) to coddvisor_puertas_empleo;
