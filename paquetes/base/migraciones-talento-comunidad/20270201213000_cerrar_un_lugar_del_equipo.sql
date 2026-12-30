-- R21 de Talento, solicitud 4, T50 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 38 y decisión 16.
--
-- El núcleo que cierra un lugar del equipo de Coddvisor, para volver a cerrarlo
-- después de restaurar una copia. Hoy ninguna puerta cierra uno: lo cierran una
-- migración o «Preparar la base de Talento», cuando el lugar de quien administra
-- reemplaza al que tenía. Cuando llegue la puerta que saca a alguien del equipo,
-- llama a este núcleo.
--
-- Va solo en la base pública porque cambia una tabla de las cuentas (decisión
-- 22): suma su línea a DERIVA_PERMITIDA.
--
-- Errores propios: ninguno nuevo (22004 y CV043).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.cerrar_lugar_del_equipo_de(p_lugar uuid, p_dia date) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_desde timestamptz;
  v_hasta timestamptz;
  v_estado text;
  v_cierre timestamptz := p_dia::timestamp at time zone 'UTC';
  v_cambiadas integer;
begin
  if p_lugar is null or p_dia is null then
    raise exception 'Cerrar un lugar del equipo pide su id y el día' using errcode = '22004';
  end if;
  select e.vigente_desde, e.vigente_hasta, e.estado into v_desde, v_hasta, v_estado
    from control.equipo_coddvisor e where e.id = p_lugar for update;
  if not found then
    raise exception 'El lugar del equipo no existe' using errcode = 'CV043';
  end if;
  -- Ya no da acceso, o deja de darlo antes: no se alarga ni se reabre.
  if v_estado <> 'activo' or v_hasta <= v_cierre then
    return false;
  end if;
  -- Como el sistema: el piso del equipo cambia sin una cuenta abierta.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  if v_cierre > v_desde then
    update control.equipo_coddvisor set vigente_hasta = v_cierre where id = p_lugar;
  else
    -- Empezó ese mismo día o después: no puede terminar antes de empezar
    -- (equipo_coddvisor_vigencia), así que se desactiva.
    update control.equipo_coddvisor set estado = 'inactivo' where id = p_lugar;
  end if;
  get diagnostics v_cambiadas = row_count;
  if v_cambiadas <> 1 then
    raise exception 'Cerrar el lugar cambió % filas', v_cambiadas using errcode = 'CV043';
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return true;
end
$$;
comment on function identidad.cerrar_lugar_del_equipo_de(uuid, date) is 'El núcleo de cerrar un lugar del equipo de Coddvisor (RF-TAL-16): deja de valer al empezar ese día, en UTC, unas horas antes que la fecha exacta. Si empezó ese mismo día o después, se desactiva. Devuelve si lo cerró: uno que ya no vale, o que termina antes, no cambia. Uno que no existe, CV043. Actúa como el sistema, sin cuenta, y vuelve al contexto de quien llamó. No revisa quién lo pide. La aplicación no lo ejecuta.';
select nucleo.preparar_puerta('identidad.cerrar_lugar_del_equipo_de(uuid, date)');
grant execute on function identidad.cerrar_lugar_del_equipo_de(uuid, date) to coddvisor_puertas_empleo;
