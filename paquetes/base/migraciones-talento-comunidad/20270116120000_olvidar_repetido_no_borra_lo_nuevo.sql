-- reemplaza: empleo.olvidar_persona anota su op_id sin la cuenta; el mismo pedido repetido no borra lo que la persona guardó después.
--
-- RF-TAL-16. Olvidar pedía su op_id y no lo guardaba. Quien es o fue integrante
-- de un negocio conserva su cuenta activa: podía olvidarse, guardar un perfil
-- nuevo, y perderlo si el primer pedido llegaba otra vez.
--
-- Ahora deja una fila en empleo.operacion_de_persona como la que deja todo lo
-- olvidado: su op_id, sin cuenta, huella ni resultado, eliminado. Su
-- resultado_id es el de la propia fila, que no lleva a nada.
--
-- Al repetirse ese pedido:
-- - si la persona no guardó nada después, la olvida igual, como siempre, y
--   responde lo mismo: olvidar repetido da lo mismo que uno;
-- - si guardó algo después, CV051, y no toca nada. La base no puede saber si es
--   un duplicado de la red o si la persona lo volvió a confirmar con el mismo
--   número (la web lo reusa cuando se perdió la respuesta): responder que sí la
--   olvidó, con su celular todavía guardado, sería falso. La web, que sabe que
--   lo acaba de confirmar, lo pide otra vez con un número nuevo.
-- Así, cuando responde sin error, siempre la olvidó.
--
-- Lo guardado después se reconoce porque toda puerta de la persona deja su
-- operación con su cuenta, y las que no la anotan ahí dejan su cuenta en su propia
-- tabla: los reportes y los mensajes a Coddvisor (RF-TAL-47). Una tabla nueva de
-- control que empleo.olvidar_persona_de vacíe se suma aquí: lo exige
-- olvidar-y-reintentar.test.ts.
--
-- Busca su op_id aquí y no con empleo.operacion_de_persona_hecha, que responde
-- CV051 siempre; con la puerta sin negocio (APERTURAS_SIN_NEGOCIO), abierta solo
-- para esa consulta y para anotar. Solo busca si la cuenta ya está en
-- control.olvido: a quien nunca se olvidó, la olvida aunque ese op_id ya se haya
-- usado. Si la primera vez no pudo (CV072), no quedó nada anotado.
--
-- Los límites:
-- - Un olvido hecho antes de esta migración no dejó su op_id: repetirlo todavía
--   entra como nuevo. Es solo lo que esté en camino el día que se aplica.
-- - Una invitación que otro negocio le mandó después no cuenta como algo que ella
--   guardó: el pedido repetido la vence, como todo olvido. El negocio la vuelve a
--   mandar. Ya pasaba antes.
--
-- Errores propios: ninguno nuevo (22004, CV051, CV058, CV072 y CV099).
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
  v_repetido boolean := false;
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
  end if;
  -- Repetido, y con algo que guardó después: ni lo borra ni dice que la olvidó.
  if v_repetido
     and (exists (select 1 from empleo.operacion_de_persona o where o.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_de_aviso r where r.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_contado_de_cuenta k where k.cuenta_id = v_cuenta)
          or exists (select 1 from control.mensaje_a_coddvisor m where m.cuenta_id = v_cuenta)) then
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;
  v_olvidada := empleo.olvidar_persona_de(v_cuenta, true);
  if not v_repetido then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    insert into empleo.operacion_de_persona (id, op_id, tipo, resultado_id, estado)
      values (v_fila, p_op_id, 'olvidar_persona', v_fila, 'eliminado');
    perform nucleo.cerrar_puerta();
  end if;
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona(uuid) is
  'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), la cuenta de sus reportes (que quedan en su caso), la de los términos que aceptó (eliminados), lo que le escribió a Coddvisor, sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id y lo anota sin la cuenta: el mismo pedido repetido la olvida igual si no guardó nada después y, si guardó algo, es CV051 y no toca nada; con otro op_id, la olvida otra vez. Cuando responde, siempre la olvidó.';
comment on column empleo.operacion_de_persona.tipo is
  'Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, escribir_mensaje, silenciar_conversacion, bloquear_negocio, aceptar_terminos u olvidar_persona.';
comment on column empleo.operacion_de_persona.resultado_id is
  'El identificador de lo que resultó: el perfil, la postulación, la entrevista o la aceptación de los términos. En olvidar_persona, el de la propia fila: no lleva a nada.';
comment on table empleo.operacion_de_persona is
  'Las operaciones ya hechas por la persona, por su op_id: repetir una devuelve lo mismo que la primera vez (resultado), y con otros datos (otra huella) es CV051. Al olvidarla se vacían la cuenta, la huella y el resultado, y queda el op_id: repetir un pedido de antes de olvidar también es CV051 (RF-TAL-16). La del propio pedido de olvidar (olvidar_persona) nace sin la cuenta, para no borrar lo que la persona guardó después si se repite.';
