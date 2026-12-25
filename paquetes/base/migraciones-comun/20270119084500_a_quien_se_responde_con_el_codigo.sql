-- A quién le responde el equipo pide el código de la app (RF-TAL-47, RF-TAL-25;
-- R50 de Talento, T5).
--
-- El nombre y el correo de quien le escribió a Coddvisor los pide la parte
-- «mensajes», no «cola»: así, cuando la cola se abra solo con la entrada, los
-- datos de una persona siguen pidiendo el código. Va en una común porque es una
-- función de las cuentas. Donde ningún rol tiene esa parte, no abre nada.
--
-- Errores propios: ninguno (usa CV052).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: identidad.contacto_para_responder(uuid) (20270114090000_contacto_para_responder.sql). Mismo cuerpo; pide la parte «mensajes» en vez de «cola».
create or replace function identidad.contacto_para_responder(p_cuenta uuid, out nombre text, out correo text)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if nucleo.equipo_actual() is null or not identidad.equipo_puede('mensajes') then
    raise exception 'Solo el equipo de Coddvisor, con el código de su app y el rol que revisa, ve a quién responde' using errcode = 'CV052';
  end if;
  select c.nombre, c.correo into nombre, correo
    from control.cuenta c where c.id = p_cuenta and c.estado = 'activo';
end
$$;
comment on function identidad.contacto_para_responder(uuid) is 'El nombre y el correo de una cuenta activa, para que el equipo de Coddvisor le responda lo que escribió (RF-TAL-47); vacíos si la cuenta no existe o se olvidó. Pide una persona del equipo abierta con la parte «mensajes», que se abre con el código de la app (CV052). No anota: la llama solo la puerta que lee el mensaje, que sí anota la lectura. La aplicación no la ejecuta.';
