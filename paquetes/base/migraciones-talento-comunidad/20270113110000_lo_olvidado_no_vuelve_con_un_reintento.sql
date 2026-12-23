-- reemplaza: empleo.operacion_de_persona_hecha también reconoce el op_id de un pedido que ya se olvidó, y responde CV051 en vez de decir que no se hizo.
--
-- RF-TAL-16. Al olvidar a una persona, sus filas de empleo.operacion_de_persona
-- quedan sin cuenta, huella ni resultado, pero con su op_id. Quien es o fue
-- integrante de un negocio conserva su cuenta activa (identidad.olvidar_cuenta),
-- así que CV058 no la frena: si llegaba otra vez un pedido de antes, con el
-- mismo op_id, esta función buscaba solo por la cuenta, no lo encontraba, y la
-- puerta lo hacía de nuevo. Con guardar_perfil volvía a nacer el perfil entero.
--
-- El arreglo va aquí, en la única función por la que pasan todas las puertas
-- de la persona que anotan su operación, y no guarda nada nuevo:
-- 1. El op_id que ya queda en la fila alcanza, y no nombra a nadie. Una huella
--    del op_id junto con la cuenta sí diría de quién era a quien tenga la lista
--    de cuentas, y por eso no se guarda.
-- 2. Vale también para lo que se olvidó antes de esta migración, y para lo que
--    vació el trabajo de cada noche (empleo.vaciar_postulacion).
-- 3. Un pedido nuevo trae otro op_id: quien se olvidó y sigue siendo integrante
--    vuelve a usar Talento.
-- 4. Responde lo mismo que repetir un op_id con otros datos: CV051, con el
--    mismo mensaje y desde la misma línea, y sin el op_id. Así el registro de la
--    base no dice que alguien pidió que lo olviden ni con qué número.
--
-- Una fila sin cuenta no es de nadie, y la seguridad por fila no la muestra: se
-- busca con la puerta sin negocio (APERTURAS_SIN_NEGOCIO del verificador),
-- abierta solo para esa consulta, que da un sí o un no. Usa el índice que ya
-- existe, operacion_de_persona_op_id_unico (cuenta_id, op_id). Abrir la puerta
-- escribe en la transacción: por eso la función deja de ser stable. Al cerrarla
-- cerraría también la de quien la llama; si ya hay una abierta, CV099.
--
-- Los límites:
-- - No reconoce un pedido que nunca llegó a hacerse antes de olvidar: de ese no
--   hay fila, y llega como uno nuevo.
-- - Otra cuenta que mande ese mismo op_id recibe CV051: tendría que conocerlo,
--   y saber de quién era pediría guardar la cuenta.
-- - Quien lee la base entera o una copia puede juntar la fila con su cuenta por
--   la hora en que se olvidó, igual que en las demás tablas que se vacían a la
--   vez. Ya pasaba antes.
--
-- Errores propios: ninguno nuevo (CV051 y CV099).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create or replace function empleo.operacion_de_persona_hecha(p_cuenta uuid, p_op_id uuid, p_tipo text, p_huella text)
  returns jsonb
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tipo text;
  v_huella text;
  v_resultado jsonb;
  v_no_vale boolean;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  if nucleo.hay_puerta() then
    raise exception 'El op_id se busca sin una puerta abierta: al terminar quedaría cerrada' using errcode = 'CV099';
  end if;
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from empleo.operacion_de_persona o
    where o.cuenta_id = p_cuenta and o.op_id = p_op_id and o.estado = 'activo';
  if found then
    v_no_vale := v_tipo <> p_tipo or v_huella is distinct from p_huella;
  else
    -- Un pedido de antes de olvidar (RF-TAL-16): su fila quedó con el op_id y
    -- sin la cuenta. Hacerlo otra vez traería de vuelta lo olvidado.
    perform nucleo.abrir_puerta_sin_negocio('empleo.operacion_de_persona_hecha');
    v_no_vale := exists (select 1 from empleo.operacion_de_persona o
                         where o.cuenta_id is null and o.op_id = p_op_id);
    perform nucleo.cerrar_puerta();
  end if;
  -- Un solo error para los dos casos, sin el op_id: el registro de la base no
  -- distingue un pedido olvidado.
  if v_no_vale then
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;
  -- Vacío si no se hizo.
  return v_resultado;
end
$$;
comment on function empleo.operacion_de_persona_hecha(uuid, uuid, text, text) is
  'Lo que respondió la primera vez la operación de la persona con ese op_id, o vacío si no se hizo. Con otro tipo u otros datos (otra huella), CV051. También CV051, sin distinguirse, si ese op_id es de un pedido que ya se olvidó o se vació (su fila quedó sin cuenta, RF-TAL-16): repetirlo no trae de vuelta lo olvidado. Para saberlo abre la puerta sin negocio solo en esa consulta, que da un sí o un no, y la cierra. Se llama con el candado de la persona tomado y sin una puerta abierta (CV099).';
comment on column empleo.operacion_de_persona.op_id is
  'El número de la operación, que manda el cliente. No se vacía al olvidarla: con él se reconoce un pedido de antes de olvidar y no se hace otra vez (empleo.operacion_de_persona_hecha). La fila olvidada no nombra a nadie, pero quien lee la base entera puede juntarla con su cuenta por la hora en que se olvidó (actualizado_en).';
comment on table empleo.operacion_de_persona is
  'Las operaciones ya hechas por la persona, por su op_id: repetir una devuelve lo mismo que la primera vez (resultado), y con otros datos (otra huella) es CV051. Al olvidarla se vacían la cuenta, la huella y el resultado, y queda el op_id: repetir un pedido de antes de olvidar también es CV051 (RF-TAL-16).';
