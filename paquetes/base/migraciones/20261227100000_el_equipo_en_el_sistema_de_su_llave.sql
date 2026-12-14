-- El portero abre al equipo solo en el sistema de su llave, y el segundo paso
-- se da solo en una sesión de ese sistema (RF-NEG-12, RNF-SEG-01). Solo
-- agrega, salvo dos funciones que se reemplazan con la misma firma (más abajo,
-- con su marca) y el comentario de otra.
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
-- El segundo paso que exige el portero tampoco estaba atado a un sistema. Lo
-- halló la revisión de privacidad de esta migración: identidad.dar_mi_segundo_paso
-- miraba que la sesión fuera de la cuenta, no de qué sistema. Con la llave de
-- un sistema se marcaba el segundo paso en una sesión del otro, sin ningún
-- código, y el portero de ese otro sistema abría después al equipo con su
-- propia llave: con la llave del sistema y la sesión de alguien del equipo de
-- Talento, se entraba al panel de Talento. Ahora la sesión tiene que ser
-- también del sistema firmado, como ya lo pide identidad.anotar_uso_de_sesion;
-- si no, CV052, el mismo error de una sesión que no es de la cuenta. Cada
-- servidor solo ve sus propias sesiones, así que nada legítimo cambia.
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

-- reemplaza: identidad.dar_mi_segundo_paso(uuid, bigint) (20261212090000_integrantes.sql). Misma firma; la sesión tiene que ser también del sistema firmado por el portero, para que la llave de un sistema no dé el segundo paso en una sesión del otro.
create or replace function identidad.dar_mi_segundo_paso(p_sesion uuid, p_paso bigint) returns void
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo'
               and s.bloqueado_hasta > pg_catalog.now()) then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  update control.segundo_paso s set situacion = 'activo', ultimo_paso = p_paso, intentos_fallidos = 0, bloqueado_hasta = null
    where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.ultimo_paso < p_paso
      and (s.bloqueado_hasta is null or s.bloqueado_hasta <= pg_catalog.now());
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos anotada' using errcode = 'CV053';
  end if;
  if not exists (select 1 from control.sesion s where s.id = p_sesion and s.cuenta_id = v_cuenta and s.estado = 'activo'
                   and s.sistema_codigo = nucleo.sistema_firmado()) then
    raise exception 'La sesión no es de la cuenta en el sistema de la llave' using errcode = 'CV052';
  end if;
  insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (nucleo.uuid_nuevo(), v_cuenta, p_sesion,
            pg_catalog.now() + pg_catalog.make_interval(hours => (identidad.ajuste_del_segundo_paso(v_cuenta)).horas));
end
$$;
comment on function identidad.dar_mi_segundo_paso(uuid, bigint) is 'Anota que la cuenta abierta dio un código válido en su sesión (el servidor lo revisó): confirma la app si estaba pendiente y abre el segundo paso por las horas de su ajuste. Un paso igual o anterior al último usado es CV053. La sesión tiene que ser de la cuenta y del sistema de la llave con que abrió el portero (CV052): la llave de un sistema no da el segundo paso en una sesión del otro.';
