-- El portero abre al equipo solo en el sistema de su llave (RF-NEG-12,
-- RNF-SEG-01). Solo agrega, salvo una función que se reemplaza con la misma
-- firma (más abajo, con su marca), y el comentario de otra.
--
-- Hasta hoy portero.abrir_equipo_de abría a la persona del equipo en el
-- sistema que le pasaba la aplicación, con cualquier llave vigente de un
-- servidor. La llave de Talento abría al equipo en «sistema», donde se
-- atienden los pedidos de acceso, y la del sistema lo abría en Talento: la
-- llave filtrada de un servidor servía para el otro sistema. Se decidió el
-- 14-dic-2026 que la llave fije el sistema.
--
-- Ahora, si el sistema pedido no es el de la llave, el portero no abre nada y
-- devuelve falso, como cuando la persona no tiene su acceso: el pedido
-- responde 403. Antes de comparar, vacía el contexto y firma el sistema de la
-- llave, como siempre, así que un falso no deja abierto nada de antes. El
-- sistema sale del catálogo de llaves (control.llave_del_portero), no de un
-- «si» en el código: el día que un servidor maneje varios sistemas, su llave
-- los dirá allí. portero.abrir_equipo, la de tres parámetros, sigue abriendo
-- en Talento; con la llave de otro sistema ya no abre nada.
--
-- Ningún servidor llama hoy a abrir_equipo_de. El panel de Talento usa
-- abrir_equipo con la llave de Talento, y para él nada cambia.
--
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: portero.abrir_equipo_de(text, uuid, uuid, text) (20261223100000_el_sistema_en_la_firma.sql). Misma firma; si el sistema pedido no es el de la llave, no abre nada y devuelve falso, para que la llave de un servidor no abra al equipo en otro sistema.
create or replace function portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text) returns boolean
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_sistema_de_la_llave text := portero.sistema_de_la_llave(p_llave);
begin
  perform nucleo.firmar_sistema(v_sistema_de_la_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  perform nucleo.firmar_equipo_de(null, null);
  if p_sistema is distinct from v_sistema_de_la_llave
     or not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo_en(p_cuenta, p_sistema)
     or not exists (select 1 from control.segundo_paso_dado d
                    join control.sesion s on s.id = d.sesion_id
                    where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                      and d.vence_en > pg_catalog.now()
                      and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now()) then
    return false;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  perform nucleo.firmar_equipo_de(p_cuenta, p_sistema);
  return true;
end
$$;
comment on function portero.abrir_equipo_de(text, uuid, uuid, text) is 'Abre a la persona del equipo de Coddvisor en el sistema de la llave, sin abrir ningún negocio, si el sistema pedido es ese, si hoy tiene su acceso en él y si dio su segundo paso en esta sesión y sigue vigente. Firma el sistema con la persona, y antes el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene (CV148). Si no, no abre nada y devuelve falso: la llave de un servidor no abre al equipo en otro sistema. El sistema lo pone la aplicación, nunca la solicitud.';

comment on function portero.abrir_equipo(text, uuid, uuid) is 'Abre a la persona del equipo de Coddvisor en Talento, el sistema que siempre abrió este portero, con la llave del servidor de Talento. Con la llave de otro sistema no abre nada. Para otro sistema, portero.abrir_equipo_de.';
