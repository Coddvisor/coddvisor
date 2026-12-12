-- La cola de Talento exige un acceso vigente a Talento (T13 de
-- arquitectura/funciones/2026-12-10-acceso-entre-sistemas; RF-TAL-06).
-- Se apoya en 20261219090000_portero_del_equipo_con_sistema.sql y no agrega
-- tablas: reemplaza una sola función con la misma firma (más abajo, con su marca).
--
-- empleo.revisar_equipo() es la puerta común de la cola, del caso y de resolver
-- (R13). Pedía que la persona del equipo estuviera abierta y que su rol viera la
-- parte «cola». Desde que el portero abre a la persona en un sistema
-- (portero.abrir_equipo_de), un rol de otro sistema con esa parte llegaba a la cola
-- y a los casos de Talento. Ahora además pide que la persona se haya abierto en
-- Talento. El portero de tres parámetros, que es el que usa Talento, abre ya a
-- Talento, así que lo de hoy no cambia.
--
-- Errores propios: ninguno nuevo. Quien no cumple recibe CV052, como antes.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- Las puertas de empleo (que llaman a revisar_equipo) leen el sistema en que se abrió la persona,
-- igual que ya leen quién es (BD-14: solo lo que usan).
grant execute on function nucleo.equipo_sistema_actual() to coddvisor_puertas_empleo;

-- reemplaza: empleo.revisar_equipo() (20261217090000_roles_del_equipo.sql). Misma firma y mismo error CV052, y además la persona tiene que haberse abierto en el sistema Talento: un rol de otro sistema con la parte «cola» ya no llega a la cola ni a los casos de Talento.
create or replace function empleo.revisar_equipo() returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('cola') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que revisa en Talento, lee la cola' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_equipo() is 'La persona del equipo abierta por el portero en el sistema Talento cuyo rol ve la parte «cola», o CV052. Un rol de otro sistema no cuenta.';
