-- reemplaza: empleo.olvidar_persona anota su op_id sin la cuenta; el mismo pedido repetido responde lo mismo y no borra lo que la persona guardó después.
--
-- RF-TAL-16. Olvidar pedía su op_id y no lo guardaba. Quien es o fue integrante
-- de un negocio conserva su cuenta activa: podía olvidarse, guardar un perfil
-- nuevo, y perderlo si el primer pedido llegaba otra vez.
--
-- Ahora deja una fila en empleo.operacion_de_persona como la que deja todo lo
-- olvidado: su op_id, sin cuenta, huella ni resultado, eliminado. Su
-- resultado_id es el de la propia fila, que no lleva a nada.
--
-- Al repetirlo responde lo de la primera vez (si la cuenta quedó olvidada), no
-- CV051: olvidar repetido da lo mismo que uno. Por eso no usa
-- empleo.operacion_de_persona_hecha y busca su op_id aquí, con la puerta sin
-- negocio (APERTURAS_SIN_NEGOCIO), abierta solo para esa consulta y para anotar.
--
-- Nunca responde que olvidó sin haberlo hecho: solo busca si la cuenta ya está
-- en control.olvido. A quien nunca se olvidó, la olvida aunque ese op_id ya se
-- haya usado. Si la primera vez no pudo (CV072), no quedó nada anotado.
--
-- Errores propios: ninguno nuevo (22004, CV058, CV072 y CV099).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create or replace function empleo.olvidar_persona(p_op_id uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_fila uuid := nucleo.uuid_nuevo();
  v_repetido boolean;
  v_olvidada boolean;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  -- El candado va antes de buscar: de dos iguales a la vez, la segunda ve lo
  -- que anotó la primera.
  perform empleo.trabar_persona(v_cuenta);
  if exists (select 1 from control.olvido o where o.resumen =
       pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    v_repetido := exists (select 1 from empleo.operacion_de_persona o
                          where o.cuenta_id is null and o.op_id = p_op_id and o.tipo = 'olvidar_persona');
    perform nucleo.cerrar_puerta();
    if v_repetido then
      return exists (select 1 from control.cuenta c where c.id = v_cuenta and c.estado = 'eliminado');
    end if;
  end if;
  v_olvidada := empleo.olvidar_persona_de(v_cuenta, true);
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
  insert into empleo.operacion_de_persona (id, op_id, tipo, resultado_id, estado)
    values (v_fila, p_op_id, 'olvidar_persona', v_fila, 'eliminado');
  perform nucleo.cerrar_puerta();
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona(uuid) is
  'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), la cuenta de sus reportes (que quedan en su caso), sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id y lo anota sin la cuenta: el mismo pedido repetido responde lo mismo y no toca lo que la persona guardó después; con otro op_id, la olvida otra vez.';
comment on column empleo.operacion_de_persona.tipo is
  'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, escribir_mensaje, silenciar_conversacion, bloquear_negocio u olvidar_persona.';
comment on column empleo.operacion_de_persona.resultado_id is
  'El identificador de lo que resultó (el perfil o la postulación). En olvidar_persona, el de la propia fila: no lleva a nada.';
