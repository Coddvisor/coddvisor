-- R8 de Talento, cerrar un aviso le responde a quien esperaba, solicitud 3,
-- T19, T20, T21 y T24 (RF-TAL-23, RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisiones 2, 8, 9 y 10.
--
-- Hasta hoy, cerrar un aviso no le decía nada a quien esperaba: su postulación
-- seguía enviada y ocupando cupo. Ahora el negocio dice por qué cierra:
--   termino: ya encontró a alguien o ya no lo necesita. Cada postulación que
--     sigue esperando pasa a aviso_cerrado y libera su cupo.
--   corregir: lo va a cambiar y volver a publicar. Nadie recibe nada y queda
--     hasta cuándo tiene (aviso_publicado.corregir_hasta). El motivo no se guarda.
--
-- La confirmación (empleo.vista_del_cierre) y el cierre cuentan con la misma
-- consulta, empleo.esperan_respuesta: el número que ve el negocio antes es el
-- que recibe después, salvo que alguien postule en medio, que también entra.
--
-- El número cuenta solo a quien el negocio ve (empleo.la_ve_el_negocio): si
-- contara a quien lo bloqueó, lo delataría. Esa persona recibe el cierre igual.
--
-- Orden de los candados: el del negocio, el aviso, el op_id, la cara pública,
-- las postulaciones por id. postular traba la cara pública para compartir, así
-- que cerrar y postular a la vez quedan en fila.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. Quiénes esperan: una sola consulta para contar y para cerrar.
-- ---------------------------------------------------------------------------
create function empleo.esperan_respuesta(p_negocio uuid, p_aviso uuid, p_ahora timestamptz,
                                         out id uuid, out la_ve boolean) returns setof record
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select p.id, empleo.la_ve_el_negocio(p_negocio, p)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.aviso_publicado_id = p_aviso and p.negocio_id = p_negocio and p.situacion = 'enviada'
      and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta, p_ahora) = 'enviada'
      -- Lo que cortó un retiro del equipo no lo cierra el negocio, tampoco si
      -- guardó el aviso retirado y ahora está en borrador (RF-TAL-17).
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version_del_aviso)
  $$;
comment on function empleo.esperan_respuesta(uuid, uuid, timestamptz) is 'Las postulaciones de un aviso del negocio que a esa hora se leen enviadas (empleo.postulacion_a_la_vista): las que reciben el cierre si el aviso terminó (RF-TAL-23). la_ve dice si el negocio la ve (empleo.la_ve_el_negocio): los números que se le muestran cuentan solo esas, para no delatar un bloqueo. Las que cortó un retiro del equipo no están: el negocio no las cierra (RF-TAL-17). La llaman empleo.vista_del_cierre y empleo.cerrar_aviso, con la puerta de su negocio abierta; la aplicación no la ejecuta.';
revoke all on function empleo.esperan_respuesta(uuid, uuid, timestamptz) from public;
grant execute on function empleo.esperan_respuesta(uuid, uuid, timestamptz) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- 2. Hasta cuándo se corrige: la misma cuenta para prometerlo y para fijarlo.
-- ---------------------------------------------------------------------------
create function empleo.plazo_para_corregir(p_aviso empleo.aviso_publicado, p_ahora timestamptz) returns timestamptz
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select case when p_aviso.situacion in ('visible', 'pausado') and p_aviso.vence_en > p_ahora then
      least(p_ahora + pg_catalog.make_interval(
              days => empleo.politica_de_hoy(p_aviso.pais_codigo, 'talento.dias_para_corregir')),
            p_aviso.vence_en) end
  $$;
comment on function empleo.plazo_para_corregir(empleo.aviso_publicado, timestamptz) is 'Hasta cuándo tendría el negocio para corregir un aviso si lo cierra a esa hora (RF-TAL-23): los días de talento.dias_para_corregir de su país, sin pasar de su vencimiento. Vacío si el aviso no se está mostrando ni está pausado, o si ya venció: no hay nada que corregir gratis. La llaman empleo.vista_del_cierre, que lo promete, y empleo.cerrar_aviso, que lo fija; la aplicación no la ejecuta.';
revoke all on function empleo.plazo_para_corregir(empleo.aviso_publicado, timestamptz) from public;
grant execute on function empleo.plazo_para_corregir(empleo.aviso_publicado, timestamptz) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- 3. Lo que el negocio ve antes de confirmar.
-- ---------------------------------------------------------------------------
create function empleo.vista_del_cierre(p_aviso_id uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_ahora timestamptz := pg_catalog.clock_timestamp();
  v_avisadas integer;
begin
  perform empleo.revisar_contexto();
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  -- Un aviso que nunca se mostró no tiene cara pública: nadie espera.
  select p.* into v_publico from empleo.aviso_publicado p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.id and d.negocio_id = v_tenant
    where p.id = p_aviso_id;
  perform nucleo.abrir_puerta('empleo.vista_del_cierre');
  select pg_catalog.count(*)::integer into v_avisadas
    from empleo.esperan_respuesta(v_tenant, p_aviso_id, v_ahora) e where e.la_ve;
  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object('situacion', v_aviso.situacion, 'avisadas', v_avisadas,
    'corregirHasta', empleo.plazo_para_corregir(v_publico, v_ahora));
end
$$;
comment on function empleo.vista_del_cierre(uuid) is 'Lo que ve el negocio antes de cerrar un aviso suyo (CV043 si no lo es), con el permiso de publicar en su local (CV044): cómo está el aviso (situacion, lo que después manda como desde), a cuántas personas les llegaría el cierre si terminó (avisadas, las mismas que cuenta empleo.cerrar_aviso) y hasta cuándo tendría para corregirlo (corregirHasta; vacío si ya no se muestra o ya venció). Cuenta solo las que ve el negocio, para no delatar un bloqueo. No traba ni escribe nada, y no entrega ninguna postulación (RF-TAL-23).';
select nucleo.preparar_puerta('empleo.vista_del_cierre(uuid)');
grant execute on function empleo.vista_del_cierre(uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- 4. Cerrar con su motivo.
-- ---------------------------------------------------------------------------
-- contraer: empleo.cerrar_aviso(uuid, uuid) se elimina y nace con el motivo y con lo que vio el negocio (plan de R8, decisión 8; BD-14). Cerrar sin motivo ya no existe: dejaría a alguien esperando. La llama solo la ruta de cerrar del servidor, que cambia en esta misma solicitud.
drop function empleo.cerrar_aviso(uuid, uuid);
create function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid, p_motivo text, p_desde text) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('aviso', p_aviso_id, 'motivo', p_motivo, 'desde', p_desde));
  v_hecha jsonb;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_ahora timestamptz;
  v_ids uuid[] := '{}';
  v_avisadas integer := 0;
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
  -- La hora se toma con la cara pública trabada: quien postuló antes de este
  -- candado ya confirmó y entra; quien espera, ya no lo encuentra a la vista.
  v_ahora := pg_catalog.clock_timestamp();

  if p_motivo = 'termino' then
    perform nucleo.abrir_puerta('empleo.cerrar_aviso');
    -- Trabadas por id: retirar o responder a la vez espera o ya terminó.
    perform 1 from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso_id and p.negocio_id = v_tenant and p.situacion = 'enviada'
      order by p.id for update;
    -- En una sentencia aparte, ya con las filas trabadas: lo que se retiró o
    -- se respondió mientras esperaba aquí ya se ve.
    select coalesce(pg_catalog.array_agg(e.id), '{}'), (pg_catalog.count(*) filter (where e.la_ve))::integer
      into v_ids, v_avisadas
      from empleo.esperan_respuesta(v_tenant, p_aviso_id, v_ahora) e;
    update empleo.postulacion set situacion = 'aviso_cerrado' where id = any (v_ids);
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
      select nucleo.uuid_nuevo(), p.id, p.cuenta_id, 'aviso_cerrado', 'aviso', v_ahora
      from empleo.postulacion p where p.id = any (v_ids);
    perform nucleo.cerrar_puerta();
  end if;

  if v_aviso.situacion <> 'cerrado' then
    update empleo.aviso set situacion = 'cerrado' where tenant_id = v_tenant and id = p_aviso_id;
  end if;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'cerrada_por_el_negocio', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  -- La cara pública. Un plazo que ya pasó se queda: borrarlo volvería a mostrar
  -- como enviado lo que la persona ya leyó cerrado. Lo ya cerrado sin nada que
  -- cambiar no se vuelve a escribir: su última hora dice cuándo terminó.
  if v_publico.situacion in ('visible', 'pausado') then
    update empleo.aviso_publicado set situacion = 'cerrado',
        corregir_hasta = case when p_motivo = 'corregir' then empleo.plazo_para_corregir(v_publico, v_ahora) end
      where id = p_aviso_id;
  elsif p_motivo = 'termino' and v_publico.corregir_hasta > v_ahora then
    update empleo.aviso_publicado set corregir_hasta = null where id = p_aviso_id;
  end if;

  -- Terminar lo ya terminado no cambió nada. Mira las postulaciones que pasaron
  -- (v_ids) y no avisadas, que no cuenta a quien bloqueó al negocio.
  v_resultado := pg_catalog.jsonb_build_object('situacion', 'cerrado', 'avisadas', v_avisadas,
    'yaEstaba', v_aviso.situacion = 'cerrado' and pg_catalog.cardinality(v_ids) = 0
                and not coalesce(v_publico.corregir_hasta > v_ahora, false));
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
  return v_resultado;
end
$$;
comment on function empleo.cerrar_aviso(uuid, uuid, text, text) is 'Cierra un aviso del negocio abierto (CV043 si no es suyo), con el permiso de publicar en su local (CV044), por su motivo (22023 si no es de la lista) y desde lo que vio (p_desde; vacío, 22004). Con termino, cada postulación que se lee enviada (empleo.esperan_respuesta) pasa a aviso_cerrado con su paso dado por el aviso y libera su cupo; también termina uno que se estaba corrigiendo. Con corregir, nadie recibe nada y se fija hasta cuándo (empleo.plazo_para_corregir). Me interesa y lo ya respondido no cambian. Deja de mostrarse y, si esperaba al equipo, su caso de primer aviso o de aviso retirado queda cerrada_por_el_negocio. Devuelve situacion, avisadas (cuántas recibieron el cierre, solo las que ve el negocio) y yaEstaba: verdadero si no hizo nada porque ya no está como se vio, porque el equipo lo retiró (RF-TAL-17), porque ya se puede corregir o porque ya estaba terminado. Toma el candado del negocio. El mismo op_id repetido devuelve lo mismo; con otro aviso, motivo o desde, CV051 (RF-TAL-23).';
select nucleo.preparar_puerta('empleo.cerrar_aviso(uuid, uuid, text, text)');
grant execute on function empleo.cerrar_aviso(uuid, uuid, text, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- 5. Volver a publicar termina el plazo.
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.exponer_aviso (20261228110000_nombres_que_dicen_que_guardan.sql). Misma firma. Al volver a la vista vacía corregir_hasta: sin esto, publicar otra vez un aviso cerrado para corregir chocaría con la regla aviso_publicado_corregir_solo_cerrado. Lo demás de volver a publicar (sin gastar, fijar lo que se leía) llega en la solicitud 4 de R8.
create or replace function empleo.exponer_aviso(p_aviso_id uuid) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_lugar record;
  v_ver record;
  v_numero integer;
  v_visible boolean;
  v_dueno uuid;
  v_dias integer := configuracion.derecho_del_negocio('talento.dias_publicado');
begin
  -- La fila pública es del negocio que la expuso primero: otro con el mismo id no la toca.
  insert into control.aviso_publicado_de (aviso_publicado_id, negocio_id) values (p_aviso_id, v_tenant)
    on conflict (aviso_publicado_id) do nothing;
  select d.negocio_id into strict v_dueno from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso_id;
  if v_dueno <> v_tenant then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- RF-TAL-04: sin el RUC activo y habido según su última consulta, queda pausado, nunca visible.
  select v.situacion, v.es_persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia,
      nombre_publico, tiene_ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.requiere_experiencia, case when v_ver.es_persona_natural then null else v_lugar.nombre end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      requiere_experiencia = excluded.requiere_experiencia, nombre_publico = excluded.nombre_publico,
      tiene_ruc_activo_y_habido = excluded.tiene_ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo', vaciado_en = null,
      -- El aviso vuelve: ya no se está corrigiendo (RF-TAL-23).
      corregir_hasta = null;

  update empleo.opcion_publicada p set estado = 'eliminado'
    where p.aviso_publicado_id = p_aviso_id and p.estado = 'activo'
      and not exists (select 1 from empleo.aviso_opcion o
                      where o.tenant_id = v_tenant and o.id = p.id and o.aviso_id = p_aviso_id and o.estado = 'activo');
  insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales,
      unidad_codigo, horas_por_semana, dias_por_semana, personas)
    select o.id, p_aviso_id, o.orden, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo,
           o.horas_por_semana, o.dias_por_semana, o.personas
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
    on conflict (id) do update set orden = excluded.orden, sueldo = excluded.sueldo,
      moneda_codigo = excluded.moneda_codigo, moneda_decimales = excluded.moneda_decimales,
      unidad_codigo = excluded.unidad_codigo, horas_por_semana = excluded.horas_por_semana,
      dias_por_semana = excluded.dias_por_semana,
      personas = excluded.personas, estado = 'activo';
end
$$;
comment on function empleo.exponer_aviso(uuid) is 'Pone el aviso del negocio abierto en lo público, sin la dirección ni el negocio en la lista, con su vencimiento según el plan y sin plazo para corregir (RF-TAL-23). Si el RUC ya no está activo y habido, lo deja pausado. Una fila pública de otro negocio con el mismo id es CV043. La llaman solo publicar_aviso y la aprobación del equipo; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- 6. Postular a la vez que se cierra.
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.postular (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma. Lee la cara pública trabada para compartir: quien postula en el mismo instante en que el negocio cierra entra a ese cierre o recibe CV043; nunca queda esperando en un aviso cerrado.
create or replace function empleo.postular(p_op_id uuid, p_opcion uuid, p_numero_de_version integer, p_consentimiento integer)
  returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_id uuid;
  v_aviso empleo.aviso_publicado;
  v_negocio uuid;
  v_perfil empleo.perfil_postulante;
  v_fecha date;
  v_edad integer;
  v_cupo integer;
  v_ocupadas integer;
  v_libera timestamptz;
  v_dias integer;
  v_huella text;
  v_hecha jsonb;
  v_consentimiento integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('opcion', p_opcion, 'numeroDeVersion', p_numero_de_version,
    'consentimiento', p_consentimiento));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'postular', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;

  -- El aviso es visible y no venció. Se lee trabando solo su fila pública
  -- (for share of p), nunca la opción: exponer_aviso escribe el aviso y después
  -- las opciones. Si el negocio lo cierra a la vez, esta postulación entra a
  -- ese cierre o recibe que el aviso ya no se muestra (R8, decisión 9).
  select p.* into v_aviso from empleo.opcion_publicada o
    join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where o.id = p_opcion and o.estado = 'activo'
      and p.estado = 'activo' and p.situacion = 'visible' and p.vence_en > pg_catalog.now()
    for share of p;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  select d.negocio_id into v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso.id;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  -- Bloqueó a este negocio (RF-TAL-13). Se dice antes que lo demás: no tiene
  -- que completar su perfil ni liberar su cupo para saberlo. Bloquear toma el
  -- mismo candado de la persona: a la vez, una espera a la otra.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'La persona bloqueó a este negocio' using errcode = 'CV176';
  end if;
  -- Lo que acepta es lo que se muestra hoy.
  -- El detalle dice las vigentes (versión del aviso, consentimiento): la
  -- pantalla vuelve a pedir que acepte esas, sin esperar a su caché.
  v_consentimiento := empleo.consentimiento_vigente();
  if p_numero_de_version is distinct from v_aviso.numero_de_version
     or p_consentimiento is distinct from v_consentimiento then
    raise exception 'El aviso o el consentimiento cambiaron desde que se abrieron' using errcode = 'CV062',
      detail = v_aviso.numero_de_version::text || ',' || v_consentimiento::text;
  end if;
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found or v_perfil.nombre is null or v_perfil.fecha_nacimiento is null or v_perfil.distrito is null
     or v_perfil.celular is null then
    raise exception 'El perfil no está completo' using errcode = 'CV063';
  end if;
  -- La edad mínima es la mayor entre la de la ley del país y la de la política, al día del local.
  v_fecha := (pg_catalog.now() at time zone empleo.zona_del_aviso(v_negocio, v_aviso.id, v_cuenta, v_tenant))::date;
  v_edad := greatest(
    (nucleo.parametro_vigente(v_aviso.pais_codigo, 'laboral.edad_minima_para_postular', v_fecha)).valor::integer,
    empleo.politica_vigente(v_aviso.pais_codigo, 'talento.edad_minima', v_fecha));
  if v_perfil.fecha_nacimiento + pg_catalog.make_interval(years => v_edad) > v_fecha then
    raise exception 'La persona no cumple la edad mínima para postular' using errcode = 'CV059';
  end if;
  if exists (select 1 from control.membresia_de_cuenta m
             where m.negocio_id = v_negocio and m.cuenta_id = v_cuenta
               and m.estado_de_la_membresia = 'activo' and m.situacion_de_la_membresia in ('activa', 'suspendida')) then
    raise exception 'Un integrante del negocio no postula a sus avisos' using errcode = 'CV071';
  end if;
  if exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.aviso_publicado_id = v_aviso.id) then
    raise exception 'La persona ya postuló a este aviso' using errcode = 'CV060';
  end if;
  -- RF-TAL-15: ocupa cupo lo enviado y no vencido a avisos del mismo país,
  -- con la política de hoy: lo mismo que muestra empleo.mi_cupo.
  v_cupo := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.cupo_de_postulaciones');
  select c.ocupadas, c.se_libera_en into v_ocupadas, v_libera from empleo.cupo_ocupado(v_cuenta, v_aviso.pais_codigo) c;
  if v_ocupadas >= v_cupo then
    raise exception 'La persona tiene su cupo de postulaciones lleno' using errcode = 'CV061',
      detail = coalesce(pg_catalog.to_char(v_libera at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  end if;
  v_dias := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.dias_sin_respuesta');

  v_id := nucleo.uuid_nuevo();
  insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
      consentimiento_version, copia, celular_enviado, tiene_la_edad_minima, situacion, enviada_en, vence_en)
    values (v_id, v_cuenta, v_aviso.id, p_opcion, p_numero_de_version, p_consentimiento,
            pg_catalog.jsonb_build_object('nombre', v_perfil.nombre, 'distrito', v_perfil.distrito,
              'oficios', pg_catalog.to_jsonb(coalesce(v_perfil.oficios, '{}'::text[])),
              'experiencia', v_perfil.experiencia, 'presentacion', v_perfil.presentacion),
            v_perfil.celular, true, 'enviada', pg_catalog.now(),
            pg_catalog.now() + pg_catalog.make_interval(days => v_dias));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), v_id, v_cuenta, 'enviada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'postular', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;

-- ---------------------------------------------------------------------------
-- 7. Responder a la vez que se cierra: el negocio lee que ya terminó.
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.responder (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma. Mira si la postulación ya se lee cerrada antes de comparar la versión: el cierre la sube, y quien respondía en ese instante leía que otra persona de su equipo ya había respondido (R8, decisión 9).
create or replace function empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_huella text;
  v_hecha jsonb;
  v_entrevista empleo.entrevista;
  v_lugar record;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida, responde el toque que dio la primera vez: nunca la situación de
  -- hoy, que diría si la persona se retiró o pidió que la olviden. La versión
  -- no entra en la huella: un reenvío manda la misma.
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('id', p_id, 'toque', p_toque, 'motivo', p_motivo));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'responder', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_id);
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo que la persona ya leyó cerrado queda cerrado: el negocio no le responde
  -- después (RF-TAL-23). El aviso se lee sin trabarlo: trabarlo después de la
  -- postulación chocaría con cerrar_aviso, que traba primero la cara pública.
  -- Va antes de comparar la versión: el cierre la sube, y decir «otra persona
  -- de su equipo ya respondió» sería falso. Se lee con la hora de después de trabar la fila (clock_timestamp), no con
  -- la de inicio de la transacción: si la espera cruzó el vencimiento, la
  -- persona ya pudo leer «terminó su plazo» y no se le responde.
  if (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta,
                                           pg_catalog.clock_timestamp())
        from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id)
     in ('aviso_cerrado', 'aviso_vencido') then
    raise exception 'La postulación ya terminó' using errcode = 'CV094';
  end if;
  -- Se responde sobre lo que se leyó: si otra persona del equipo respondió antes, no lo pisa.
  if p_version is distinct from v_postulacion.version then
    raise exception 'Otra persona de su equipo ya respondió' using errcode = 'CV067';
  end if;
  select * into v_transicion from empleo.transicion t
    where t.desde = v_postulacion.situacion and t.hacia = p_toque and t.quien = 'negocio' and t.estado = 'activo';
  if not found then
    raise exception 'Ese paso no está en el catálogo' using errcode = 'CV065';
  end if;
  if v_transicion.requiere_motivo then
    -- El motivo vale si está en la lista y lo respalda la versión del aviso que
    -- aceptó la persona: la misma lista que entrega leer_postulaciones.
    if p_motivo is null or not empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                 v_postulacion.numero_de_version_del_aviso)
                             @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('codigo', p_motivo)) then
      raise exception 'Ese paso pide un motivo de la lista que el aviso respalde' using errcode = 'CV066';
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  -- Responder a quien está en Me interesa cierra su proceso: la entrevista
  -- vigente se cancela en la misma operación, con el mismo núcleo que
  -- cancelarla, y con ella deja de entregarse el celular (RF-TAL-11). Una
  -- aceptada cuya hora ya pasó se hizo: queda realizada, como al proponer la
  -- siguiente. Primero la postulación, después la entrevista: el orden de toda
  -- puerta.
  if v_postulacion.situacion = 'me_interesa' then
    select e.* into v_entrevista from empleo.entrevista e
      where e.postulacion_id = p_id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
      for update;
    if found then
      if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
        update empleo.entrevista set situacion = 'realizada' where id = v_entrevista.id;
        insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
          values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
                  v_entrevista.inicia_en, v_entrevista.id);
      else
        select * into strict v_lugar from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
        perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
          v_lugar.establecimiento_id, v_lugar.pais_codigo);
      end if;
    end if;
  end if;
  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'responder', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', p_toque));
  return p_toque;
end
$$;
comment on function empleo.responder(uuid, uuid, text, text, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) con un toque: me_interesa, para_la_proxima o esta_vez_no; desde Me interesa, Para la próxima o Esta vez no (RF-TAL-12). Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Lo que la persona ya lee cerrado (empleo.postulacion_a_la_vista: aviso_cerrado o aviso_vencido) no recibe respuesta (CV094, RF-TAL-23; se dice antes que CV067, porque el cierre también cambia la versión), leído con la hora de después de trabar la postulación. Desde Me interesa, cancela en la misma operación su entrevista vigente con empleo.cancelar_entrevista_por_el_negocio (una aceptada que todavía no ocurre cuenta como cancelación del negocio, RF-TAL-14; una aceptada cuya hora ya pasó queda realizada). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.';
