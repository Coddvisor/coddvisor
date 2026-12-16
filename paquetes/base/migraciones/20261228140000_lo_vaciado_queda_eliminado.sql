-- Los cimientos de la base, solicitud 6 (R10 de Talento, T26): lo vaciado y lo
-- olvidado quedan eliminado (RF-TAL-16, RF-TAL-20). Plan:
-- arquitectura/talento/rondas/r10-cimientos-de-la-base, decisión 14.
--
-- Hasta aquí, olvidar a la persona o vaciar una postulación a los 730 días la
-- dejaba olvidada pero activo, mientras sus mensajes y entrevistas pasaban a
-- eliminado. Desde aquí empleo.vaciar_postulacion, la única que escribe los
-- dos caminos, la deja eliminado: ya no se muestra y no cuenta en los
-- reportes. Un aviso de hace más de dos años deja de mostrar cuántas personas
-- postularon. Lo que ya se vació queda como está.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.vaciar_postulacion(uuid). Misma firma; la postulación vaciada u olvidada queda eliminado.
create or replace function empleo.vaciar_postulacion(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_negocio uuid;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = p_id;
  -- Cuándo vio el negocio su celular y si silenció la conversación.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella del
  -- texto: se vacía abriendo el negocio solo para eso, y se vuelve al
  -- contexto de quien llamó. Repetir ese op_id después da CV051.
  select d.negocio_id into v_negocio from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    where p.id = p_id;
  if v_negocio is not null then
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- El bloqueo hecho desde esta postulación pierde la postulación y sigue
  -- valiendo para la persona y el negocio (RF-TAL-13): la cuenta queda en el
  -- bloqueo, no ligada a la postulación vaciada. Olvidar a la persona entera
  -- (olvidar_persona_de) vacía antes la cuenta de sus bloqueos, que ya no
  -- ligan a nadie y conservan su postulación. Las operaciones guardadas
  -- de la persona que apuntan a la postulación, a sus mensajes o a sus
  -- entrevistas se vacían: su cuenta y la huella de lo que escribió la
  -- volvían a ligar a la postulación vaciada (revisión adversaria de R5).
  update empleo.bloqueo set postulacion_id = null where postulacion_id = p_id and cuenta_id is not null;
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      and (o.resultado_id = p_id
           or o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id)
           or o.resultado_id in (select e.id from empleo.entrevista e where e.postulacion_id = p_id));
  -- Vaciada u olvidada, la postulación queda eliminado, como lo que cuelga de
  -- ella: una sola forma para los dos caminos, y el aviso deja de contarla
  -- (R10, decisión 14).
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = p_id;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where postulacion_id = p_id;
end
$function$;
comment on function empleo.vaciar_postulacion(uuid) is 'Vacía una postulación: su copia, su celular y su cuenta (queda olvidada y eliminado, como lo que cuelga de ella, y el aviso deja de contarla), su línea de tiempo, su conversación entera, sus entrevistas, las veces que el negocio vio el celular, su silencio, la postulación del bloqueo hecho desde ella (el bloqueo sigue valiendo para la persona y el negocio), las operaciones guardadas de la persona que apuntan a ella, a sus mensajes o a sus entrevistas (sin cuenta, huella ni resultado) y la huella de los mensajes del negocio en sus operaciones. No toca los libros, ni las lecturas del negocio, ni los reportes o el perfil de la persona. Pide la puerta de la clase persona abierta y la postulación trabada; vuelve al contexto de quien llamó. La llaman empleo.olvidar_persona_de y el trabajo anonimizar_vencidos; la aplicación no la ejecuta.';
