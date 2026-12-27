-- R21 de Talento, solicitud 3, T38 (RF-TAL-16, RF-TAL-23, RF-TAL-14). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 30 y decisión 19.
--
-- Cerrar un aviso y cancelar una cita, sin puerta: lo mismo que hacen las
-- puertas del negocio, para quien no tiene una cuenta abierta, un permiso ni un
-- op_id. Lo usa el local olvidado, también cuando el sistema vuelve a olvidar
-- después de restaurar una copia. Las puertas pasan a llamarlos: hay una sola
-- forma de cerrar y una sola de cancelar.
--
-- reemplaza: empleo.cerrar_aviso(uuid, uuid, text, text), de 20270120090000.
-- Lo que hace después de decidir que cierra pasa a empleo.cerrar_aviso_trabado,
-- letra por letra. Lo que revisa antes es igual.
-- reemplaza: empleo.cancelar_entrevista_por_el_negocio(uuid, empleo.postulacion, empleo.entrevista, uuid, text), de 20270105150000 (R8).
-- Sigue con su candado y su permiso; lo que cambia después pasa a
-- empleo.cancelar_entrevista_trabada, letra por letra. Las puertas que la llaman
-- (empleo.cancelar_entrevista_del_negocio y empleo.responder) no cambian.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.cerrar_aviso_trabado(p_aviso empleo.aviso, p_publico empleo.aviso_publicado, p_motivo text)
returns jsonb
language plpgsql
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_ahora timestamptz;
  v_ids uuid[] := '{}';
  v_avisadas integer := 0;
begin
  -- La hora se toma con la cara pública trabada: quien postuló antes de este
  -- candado ya confirmó y entra; quien espera, ya no lo encuentra a la vista.
  v_ahora := pg_catalog.clock_timestamp();

  if p_motivo = 'termino' then
    perform nucleo.abrir_puerta('empleo.cerrar_aviso');
    -- Trabadas por id: retirar o responder a la vez espera o ya terminó.
    perform 1 from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso.id and p.negocio_id = p_aviso.tenant_id and p.situacion = 'enviada'
      order by p.id for update;
    -- En una sentencia aparte, ya con las filas trabadas: lo que se retiró o
    -- se respondió mientras esperaba aquí ya se ve.
    select coalesce(pg_catalog.array_agg(e.id), '{}'), (pg_catalog.count(*) filter (where e.la_ve))::integer
      into v_ids, v_avisadas
      from empleo.esperan_respuesta(p_aviso.tenant_id, p_aviso.id, v_ahora) e;
    update empleo.postulacion set situacion = 'aviso_cerrado' where id = any (v_ids);
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
      select nucleo.uuid_nuevo(), p.id, p.cuenta_id, 'aviso_cerrado', 'aviso', v_ahora
      from empleo.postulacion p where p.id = any (v_ids);
    perform nucleo.cerrar_puerta();
  end if;

  if p_aviso.situacion <> 'cerrado' then
    update empleo.aviso set situacion = 'cerrado' where tenant_id = p_aviso.tenant_id and id = p_aviso.id;
  end if;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'cerrada_por_el_negocio', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = p_aviso.tenant_id and r.aviso_id = p_aviso.id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  -- La cara pública. Un plazo que ya pasó se queda: borrarlo volvería a mostrar
  -- como enviado lo que la persona ya leyó cerrado. Lo ya cerrado sin nada que
  -- cambiar no se vuelve a escribir: su última hora dice cuándo terminó.
  if p_publico.situacion in ('visible', 'pausado') then
    update empleo.aviso_publicado set situacion = 'cerrado',
        corregir_hasta = case when p_motivo = 'corregir' then empleo.plazo_para_corregir(p_publico, v_ahora) end
      where id = p_aviso.id;
  elsif p_motivo = 'termino' and p_publico.corregir_hasta > v_ahora then
    update empleo.aviso_publicado set corregir_hasta = null where id = p_aviso.id;
  end if;

  -- Terminar lo ya terminado no cambió nada. Mira avisadas, que no cuenta a quien
  -- bloqueó al negocio: con las que pasaron (v_ids), un aviso cerrado antes de R8
  -- diría que alguien más esperaba, y solo de quien lo bloqueó (RF-TAL-13). A esa
  -- persona el cierre le llega igual.
  return pg_catalog.jsonb_build_object('situacion', 'cerrado', 'avisadas', v_avisadas,
    'yaEstaba', p_aviso.situacion = 'cerrado' and v_avisadas = 0
                and not coalesce(p_publico.corregir_hasta > v_ahora, false));
end
$function$;
revoke execute on function empleo.cerrar_aviso_trabado(empleo.aviso, empleo.aviso_publicado, text) from public;
grant execute on function empleo.cerrar_aviso_trabado(empleo.aviso, empleo.aviso_publicado, text) to coddvisor_puertas_empleo;
comment on function empleo.cerrar_aviso_trabado(empleo.aviso, empleo.aviso_publicado, text) is 'El núcleo de cerrar un aviso (RF-TAL-23): cierra el aviso y su cara pública (vacía si nunca se publicó), retira su caso de la cola si esperaba al equipo y, con termino, cierra cada postulación que esperaba respuesta. Devuelve lo que responde empleo.cerrar_aviso. No revisa quién lo pide ni guarda un op_id. Se llama con el negocio del aviso firmado, su candado empleo.publicaciones tomado y las dos filas trabadas. Lo llaman empleo.cerrar_aviso y el local olvidado (RF-TAL-16); la aplicación no lo ejecuta.';

create or replace function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid, p_motivo text, p_desde text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('aviso', p_aviso_id, 'motivo', p_motivo, 'desde', p_desde));
  v_hecha jsonb;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar, que anotar el RUC y que la cola del equipo:
  -- cerrar y aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como publicar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'cerrar_aviso', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  if p_motivo is null or p_motivo not in ('termino', 'corregir') then
    raise exception 'Cerrar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Se cierra desde lo que el negocio vio: nunca a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  select p.* into v_publico from empleo.aviso_publicado p
    where p.id = p_aviso_id
      and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    -- No «for update»: quien quita su postulación de la lista la escribe dos
    -- veces, y la segunda revisa sus claves foráneas (for key share) sobre esta
    -- fila mientras el cierre espera esa postulación. Se trabarían entre sí.
    -- Con postular (for share) sigue chocando, que es lo que hace falta.
    for no key update;
  -- No se hace nada y se responde cómo está si:
  --   ya no está como lo vio (otro lo cerró, lo publicó o el RUC lo pausó);
  --   el equipo lo retiró: cerrar no deshace un retiro (RF-TAL-17);
  --   quiere corregir algo que ya no se muestra: ya lo puede cambiar.
  if v_aviso.situacion <> p_desde
     or (v_aviso.situacion = 'rechazado'
         and empleo.retirada_por_el_equipo(v_tenant, p_aviso_id, v_publico.numero_de_version))
     or (p_motivo = 'corregir' and v_aviso.situacion in ('borrador', 'rechazado', 'cerrado')) then
    -- Se anota igual: el mismo pedido, repetido cuando el aviso ya volvió a
    -- estar como lo vio, no lo cierra.
    v_resultado := pg_catalog.jsonb_build_object('situacion', v_aviso.situacion, 'avisadas', 0, 'yaEstaba', true);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
    return v_resultado;
  end if;
  v_resultado := empleo.cerrar_aviso_trabado(v_aviso, v_publico, p_motivo);
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
  return v_resultado;
end
$function$;

create function empleo.cancelar_entrevista_trabada(p_tenant uuid, p_postulacion empleo.postulacion, p_entrevista empleo.entrevista, p_pais_codigo text)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $function$
begin
  -- El mismo candado que cuenta las cancelaciones: quien viene de la puerta ya
  -- lo tiene y no espera.
  if p_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista.id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion.id, p_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista.id);
  if p_entrevista.situacion = 'aceptada' then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista.id, p_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(p_tenant, p_postulacion.aviso_publicado_id, p_pais_codigo);
  end if;
end
$function$;
revoke execute on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text) from public;
grant execute on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text) to coddvisor_puertas_empleo;
comment on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text) is 'El núcleo de cancelar una entrevista por el negocio (RF-TAL-14): la deja cancelada, anota el paso en la línea de tiempo y, si la persona ya la había aceptado, la cuenta en control.cancelacion_del_negocio con el candado empleo.cancelaciones del negocio y revisa si va a la cola del equipo. No revisa quién lo pide. Pide la puerta firmada abierta, y la postulación y la entrevista vigente trabadas. Lo llaman empleo.cancelar_entrevista_por_el_negocio, que antes revisa el permiso, y el local olvidado (RF-TAL-16); la aplicación no lo ejecuta.';

create or replace function empleo.cancelar_entrevista_por_el_negocio(p_tenant uuid, p_postulacion empleo.postulacion, p_entrevista empleo.entrevista, p_establecimiento uuid, p_pais_codigo text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio. Tras
  -- esa espera se revisa otra vez el permiso.
  if p_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
    perform empleo.revisar_permiso('talento.revisar_postulantes', p_establecimiento);
  end if;
  perform empleo.cancelar_entrevista_trabada(p_tenant, p_postulacion, p_entrevista, p_pais_codigo);
end
$function$;
comment on function empleo.cancelar_entrevista_por_el_negocio(uuid, empleo.postulacion, empleo.entrevista, uuid, text) is 'Cancelar una entrevista del lado del negocio, para las puertas: si la persona ya la había aceptado, toma el candado empleo.cancelaciones del negocio y, después de esa espera, revisa otra vez el permiso de revisar en el local. Lo demás lo hace empleo.cancelar_entrevista_trabada. Pide la puerta firmada abierta, la postulación y la entrevista trabadas, la entrevista vigente y, si es aceptada, que su hora no haya pasado. La llaman empleo.cancelar_entrevista_del_negocio y, desde R8, empleo.responder; la aplicación no la ejecuta.';

-- Quién las llama ahora: su comentario nombraba a las puertas.
comment on function empleo.revisar_cancelaciones(uuid, uuid, text) is 'Con el candado empleo.cancelaciones del negocio: si canceló talento.cancelaciones_para_revisar entrevistas aceptadas en los últimos talento.dias_de_cancelaciones días (desde la última revisión de cancelaciones resuelta), deja un caso cancelaciones en la cola del equipo, con el aviso de la última, si no tiene uno pendiente. La llama solo empleo.cancelar_entrevista_trabada, el núcleo de toda cancelación del negocio: cancelar, responder desde Me interesa y borrar la dirección del local (RF-TAL-16).';
comment on function empleo.esperan_respuesta(uuid, uuid, timestamptz) is 'Las postulaciones de un aviso del negocio que a esa hora se leen enviadas (empleo.postulacion_a_la_vista): las que reciben el cierre si el aviso terminó (RF-TAL-23) y las que esperan su primera respuesta en Mis avisos (RF-TAL-39). la_ve dice si el negocio la ve (empleo.la_ve_el_negocio): los números que se le muestran cuentan solo esas, para no delatar un bloqueo. Las que cortó un retiro del equipo no están: el negocio no las cierra (RF-TAL-17). La llaman empleo.vista_del_cierre, empleo.cerrar_aviso_trabado y empleo.lo_que_espera_al_negocio, con la puerta de su negocio abierta; la aplicación no la ejecuta.';
comment on function empleo.plazo_para_corregir(empleo.aviso_publicado, timestamptz) is 'Hasta cuándo tendría el negocio para corregir un aviso si lo cierra a esa hora (RF-TAL-23): los días de talento.dias_para_corregir de su país, sin pasar de su vencimiento. Vacío si el aviso no se está mostrando ni está pausado, o si ya venció: no hay nada que corregir gratis. La llaman empleo.vista_del_cierre, que lo promete, y empleo.cerrar_aviso_trabado, que lo fija; la aplicación no la ejecuta.';
