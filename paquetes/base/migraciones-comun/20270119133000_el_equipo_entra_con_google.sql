-- El panel del equipo de Coddvisor pide una sesión que nació con Google
-- (RF-TAL-55, RF-TAL-06; R47 de Talento, T4, decisión 5).
--
-- Lo revisa el portero, por donde pasa todo el panel, en los dos sistemas. Una
-- sesión que nació con un código o con una contraseña no lo abre: ni con el
-- código de la app, ni en las partes que se abren solo con la entrada (R50). Una
-- que no dice cómo nació tampoco. La firma de las partes no cambia.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant select (entro_con) on control.sesion to coddvisor_puertas_nucleo;

-- reemplaza: portero.abrir_equipo_de(text, uuid, uuid, text) (20270119081500_las_partes_que_abre_el_portero.sql). Misma firma y mismo cuerpo; la sesión, además, nació con Google.
create or replace function portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text) returns boolean
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_sistema_de_la_llave text := portero.sistema_de_la_llave(p_llave);
  v_con_codigo boolean;
  v_partes text[] := '{}';
begin
  perform nucleo.firmar_sistema(v_sistema_de_la_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  perform nucleo.firmar_equipo_de(null, null);
  perform nucleo.firmar_partes_del_equipo(null, false, null);
  if p_sistema is distinct from v_sistema_de_la_llave
     or not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo_en(p_cuenta, p_sistema)
     -- Antes que el código y que las partes: ninguna de las dos vías abre una
     -- sesión que no nació con Google (RF-TAL-55).
     or not exists (select 1 from control.sesion s
                    where s.id = p_sesion and s.cuenta_id = p_cuenta and s.entro_con = 'google') then
    return false;
  end if;
  v_con_codigo := exists (select 1 from control.segundo_paso_dado d
                          join control.sesion s on s.id = d.sesion_id
                          where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                            and d.vence_en > pg_catalog.now()
                            and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now());
  if not v_con_codigo then
    v_partes := coalesce(identidad.partes_de_la_entrada(p_cuenta, p_sesion, p_sistema), '{}');
    if pg_catalog.cardinality(v_partes) = 0 then
      return false;
    end if;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  perform nucleo.firmar_equipo_de(p_cuenta, p_sistema);
  perform nucleo.firmar_partes_del_equipo(p_cuenta, v_con_codigo, v_partes);
  return true;
end
$$;
comment on function portero.abrir_equipo_de(text, uuid, uuid, text) is 'Abre a la persona del equipo de Coddvisor en el sistema de la llave, sin abrir ningún negocio, si el sistema pedido es ese, si hoy tiene su acceso en él y si esta sesión nació con Google: con un código o con una contraseña, o sin decir cómo nació, no abre ninguna parte, ni con el código de su app (RF-TAL-55). Firma qué partes del panel quedan abiertas: todas, si dio el código de su app en esta sesión y sigue vigente; si no, solo las que su entrada abre sin el código (identidad.partes_de_la_entrada). Firma el sistema con la persona, y antes el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene (CV148). Si ninguna parte queda abierta, no abre nada y devuelve falso: la llave de un servidor no abre al equipo en otro sistema. El sistema lo pone la aplicación, nunca la solicitud.';
