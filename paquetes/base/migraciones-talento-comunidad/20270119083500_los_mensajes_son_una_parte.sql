-- Abrir un mensaje de «Escríbanos» es una parte propia del panel (RF-TAL-47,
-- RF-TAL-25; R50 de Talento, T5).
--
-- Un mensaje trae el nombre y el correo de una persona. Hasta hoy lo abría la
-- parte «cola»; cuando la cola se abra solo con Google, abrirlo y marcarlo tienen
-- que seguir pidiendo el código. Por eso son la parte «mensajes», de quien revisa
-- y de quien administra: los mismos que hoy. La lista, que dice solo el asunto y
-- cuándo llegó, sigue en «cola».
--
-- La otra pieza, el nombre y el correo de quien escribió, va en
-- 20270119084500_a_quien_se_responde_con_el_codigo.sql, después de esta: así nadie
-- se queda sin leer un mensaje entre una y otra.
--
-- Errores propios: ninguno (usa CV043, CV052 y CV054).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
  ('revisor', 'mensajes', timestamptz '2026-12-01 00:00:00+00'),
  ('administrador', 'mensajes', timestamptz '2026-12-01 00:00:00+00');

create function empleo.revisar_mensajes() returns uuid
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('mensajes') then
    raise exception 'Solo el equipo de Coddvisor, con el código de su app y el rol que revisa en Talento, abre un mensaje' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_mensajes() is 'La persona del equipo abierta por el portero en el sistema Talento cuyo rol ve la parte «mensajes», o CV052. Esa parte pide el código de la app.';
revoke execute on function empleo.revisar_mensajes() from public;
grant execute on function empleo.revisar_mensajes() to coddvisor_puertas_empleo;

-- reemplaza: empleo.leer_mensaje_a_coddvisor(uuid) (20270114100000_escribirle_a_coddvisor.sql). Mismo cuerpo; pide la parte «mensajes» en vez de «cola».
create or replace function empleo.leer_mensaje_a_coddvisor(p_mensaje uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_mensajes();
  v_mensaje control.mensaje_a_coddvisor;
  v_contacto record;
  v_negocio uuid;
  v_nombre text;
  v_negocios text[] := '{}';
begin
  -- Trabado: si a la vez se vacía, o ya no existe o se lee entero.
  select * into v_mensaje from control.mensaje_a_coddvisor m
    where m.id = p_mensaje and m.vaciado_en is null for share;
  if not found then
    raise exception 'El mensaje no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, mensaje_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_mensaje, 'mensaje');
  select * into v_contacto from identidad.contacto_para_responder(v_mensaje.cuenta_id);
  -- Los negocios donde trabaja, por su nombre: el equipo sabe de qué local habla.
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_mensaje.cuenta_id and m.situacion_de_la_membresia = 'activa'
       and m.estado_de_la_membresia = 'activo'
     order by m.negocio_id limit 10
  loop
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    select t.nombre into v_nombre from nucleo.tenant t where t.id = v_negocio and t.estado <> 'eliminado';
    if v_nombre is not null then v_negocios := v_negocios || v_nombre; end if;
  end loop;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return pg_catalog.jsonb_build_object(
    'id', v_mensaje.id, 'asunto', v_mensaje.asunto_codigo, 'texto', v_mensaje.texto,
    'situacion', v_mensaje.situacion, 'enviadoEn', v_mensaje.enviado_en, 'respondidoEn', v_mensaje.respondido_en,
    'nombre', v_contacto.nombre, 'correo', v_contacto.correo, 'negocios', pg_catalog.to_jsonb(v_negocios));
end
$$;
comment on function empleo.leer_mensaje_a_coddvisor(uuid) is 'Un mensaje a Coddvisor entero, con el nombre y el correo de quien escribió y el nombre de los negocios donde trabaja (hasta 10), para responderle (RF-TAL-47). Anota la lectura en control.lectura_del_equipo con la puerta «mensaje». Uno que no existe o ya se vació, CV043. Pide la parte «mensajes», que se abre con el código de la app (CV052).';

-- reemplaza: empleo.responder_mensaje_a_coddvisor(uuid) (20270114100000_escribirle_a_coddvisor.sql). Mismo cuerpo; pide la parte «mensajes» en vez de «cola».
create or replace function empleo.responder_mensaje_a_coddvisor(p_mensaje uuid) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_mensajes();
  v_mensaje control.mensaje_a_coddvisor;
begin
  select * into v_mensaje from control.mensaje_a_coddvisor m where m.id = p_mensaje for update;
  -- Con la fila tomada, el rol se mira otra vez: si mientras esperaba le quitaron los mensajes, no marca.
  v_cuenta := empleo.revisar_mensajes();
  if v_mensaje.id is null or v_mensaje.vaciado_en is not null then
    raise exception 'El mensaje no existe' using errcode = 'CV043';
  end if;
  if v_mensaje.situacion = 'respondido' then
    -- Repetirlo la misma persona da lo mismo; otra ve que ya se respondió.
    if exists (select 1 from control.lectura_del_equipo l
                where l.mensaje_id = p_mensaje and l.puerta = 'mensaje_respondido' and l.cuenta_id = v_cuenta) then
      return 'respondido';
    end if;
    raise exception 'El mensaje ya se respondió' using errcode = 'CV054';
  end if;
  -- Quién lo marcó queda solo en lo anotado: la fila se sella como el sistema.
  perform nucleo.firmar_contexto(null, null);
  update control.mensaje_a_coddvisor set situacion = 'respondido', respondido_en = pg_catalog.now() where id = p_mensaje;
  perform nucleo.firmar_contexto(null, v_cuenta);
  insert into control.lectura_del_equipo (id, cuenta_id, mensaje_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_mensaje, 'mensaje_respondido');
  return 'respondido';
end
$$;
comment on function empleo.responder_mensaje_a_coddvisor(uuid) is 'Marca un mensaje a Coddvisor como respondido y lo saca de la cola (RF-TAL-47); no se deshace. La respuesta va por correo, fuera de Talento. Anota quién con la puerta «mensaje_respondido». Repetirlo la misma persona da lo mismo; si ya lo marcó otra, CV054. Uno que no existe o ya se vació, CV043. Pide la parte «mensajes», que se abre con el código de la app (CV052).';

comment on function empleo.mensajes_del_equipo(integer) is 'Los mensajes a Coddvisor que esperan respuesta, el más antiguo primero, hasta 100 (50 si no se dice): solo su asunto y cuándo llegaron. No dice quién escribió ni qué, así que no anota y va con la parte «cola»; para eso está empleo.leer_mensaje_a_coddvisor, que pide la parte «mensajes». Solo el equipo que revisa la cola (CV052).';
comment on table control.mensaje_a_coddvisor is 'Lo que alguien con cuenta le escribió a Coddvisor desde «Mi cuenta» (RF-TAL-47). Lo lee solo el equipo con la parte «mensajes», por su puerta, que anota la lectura. El texto no cambia: solo se responde o se vacía, al olvidar a la persona o a su plazo. Ningún negocio sabe que alguien escribió.';
