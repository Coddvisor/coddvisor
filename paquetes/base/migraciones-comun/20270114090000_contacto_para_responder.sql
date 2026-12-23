-- A quién le responde el equipo de Coddvisor (RF-TAL-47; R39 de Talento, T3).
--
-- El nombre y el correo de una cuenta viven en control.cuenta, que solo leen las
-- puertas de identidad. Esta puerta los da a quien revisa la cola, para que
-- responda un mensaje desde el correo de Coddvisor. Va en una común porque es una función de
-- las cuentas; quién la ejecuta lo dice la migración de Talento que la usa.
--
-- Errores propios: ninguno (usa CV052).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.contacto_para_responder(p_cuenta uuid, out nombre text, out correo text)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if nucleo.equipo_actual() is null or not identidad.equipo_puede('cola') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que revisa, ve a quién responde' using errcode = 'CV052';
  end if;
  select c.nombre, c.correo into nombre, correo
    from control.cuenta c where c.id = p_cuenta and c.estado = 'activo';
end
$$;
comment on function identidad.contacto_para_responder(uuid) is 'El nombre y el correo de una cuenta activa, para que el equipo de Coddvisor le responda lo que escribió (RF-TAL-47); vacíos si la cuenta no existe o se olvidó. Pide una persona del equipo abierta cuyo rol ve la parte «cola» (CV052). No anota: la llama solo la puerta que lee el mensaje, que sí anota la lectura. La aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.contacto_para_responder(uuid)');
