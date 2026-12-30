-- R56 de Talento, T3 y T4 (RF-TAL-63 y RF-TAL-09). Plan:
-- arquitectura/talento/rondas/r56-novedades, decisiones 3 y 6.
--
-- Lo que quien busca trabajo tiene por hacer y lo que cambió en sus
-- postulaciones. Se arma al leer: no hay una tabla de avisos. Cuándo se puede
-- responder una entrevista y qué mensaje ve la persona son dos reglas que ya
-- usaba Mis postulaciones: pasan a una función cada una, y las dos pantallas la
-- llaman.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.politica
  add constraint politica_dias_de_novedades_para_todos
    check (clave <> 'talento.dias_de_novedades' or (valor between 2 and 365 and pais_codigo is null));
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_novedades', '2026-12-01', 30,
   'RF-TAL-63 y el plan de R56 de Talento, aprobado por FA el 30-dic-2026');
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha, talento.dias_de_entrevistas_en_inicio o talento.dias_de_novedades.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54). O de cuántos días son las novedades (RF-TAL-63).';

create function empleo.entrevista_se_puede_responder(p_negocio uuid, p_aviso uuid, p_entrevista empleo.entrevista,
                                                     p_cuenta uuid, p_tenant_previo uuid) returns boolean
  language sql
  set search_path = pg_catalog, pg_temp
  as $$
    select p_entrevista.situacion = 'propuesta' and p_entrevista.inicia_en > pg_catalog.now()
       and empleo.el_proceso_sigue(p_negocio, p_aviso)
       and not (p_entrevista.modalidad = 'en_local'
                and empleo.fue_propuesta_como_primera(p_entrevista.postulacion_id, p_entrevista.id, p_entrevista.propuesta_en)
                and empleo.motivo_sin_en_local_de_la_entrevista(p_negocio, p_entrevista.establecimiento_id,
                      p_cuenta, p_tenant_previo) is not null)
  $$;
comment on function empleo.entrevista_se_puede_responder(uuid, uuid, empleo.entrevista, uuid, uuid) is 'Si a la persona se le pide responder esa entrevista (RF-TAL-09, RF-TAL-63): está propuesta, su hora no llegó, el proceso sigue y, si es la primera y en el local, el local de hoy la permite. La usan empleo.mis_postulaciones y empleo.mis_pendientes. Recibe el negocio y el aviso de su postulación, la cuenta y el negocio que estaba abierto, que devuelve como estaba.';
revoke all on function empleo.entrevista_se_puede_responder(uuid, uuid, empleo.entrevista, uuid, uuid) from public;
grant execute on function empleo.entrevista_se_puede_responder(uuid, uuid, empleo.entrevista, uuid, uuid) to coddvisor_puertas_empleo;

comment on function empleo.el_proceso_sigue(uuid, uuid) is 'Si el proceso de quien está en Me interesa sigue en un aviso (RF-TAL-23, RF-TAL-11): la última consulta del RUC del negocio dice activo_y_habido, el equipo no tiene el aviso retirado y no espera su revisión. No mira si el aviso está publicado, cerrado o vencido: cerrado o vencido, sigue. Sin una consulta del RUC, falso. Solo lee control y lo público, así que vale con el negocio o con la persona abiertos. La llaman empleo.proponer_entrevista, empleo.aceptar_entrevista y empleo.celular_de_postulacion, para negar, y empleo.mi_entrevista y empleo.mis_postulaciones, para no ofrecer ni pedir aceptar una propuesta; toda puerta que entregue el celular la usa. En empleo.mi_entrevista solo cuenta para la propuesta: la persona conserva la dirección de la cita que ya aceptó. La aplicación no la ejecuta. También empleo.entrevista_se_puede_responder, la regla de empleo.mis_postulaciones y empleo.mis_pendientes (RF-TAL-63).';

create function empleo.la_persona_conversa(p_cuenta uuid, p_postulacion uuid, p_situacion text, p_negocio uuid,
                                           p_aviso uuid, p_numero_de_version integer) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select p_situacion = 'me_interesa'
      and not exists (select 1 from empleo.silencio s
                      where s.postulacion_id = p_postulacion and s.esta_silenciada and s.estado = 'activo')
      and not empleo.negocio_bloqueado(p_cuenta, p_negocio)
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p_numero_de_version)
  $$;
comment on function empleo.la_persona_conversa(uuid, uuid, text, uuid, uuid, integer) is 'Si a la persona se le avisa de los mensajes de una postulación suya (RF-TAL-09, RF-TAL-63): está en Me interesa, no la silenció, no bloqueó al negocio y el equipo no retiró el aviso. La usan empleo.mis_postulaciones y empleo.mis_noticias.';
revoke all on function empleo.la_persona_conversa(uuid, uuid, text, uuid, uuid, integer) from public;
grant execute on function empleo.la_persona_conversa(uuid, uuid, text, uuid, uuid, integer) to coddvisor_puertas_empleo;

-- reemplaza: empleo.mis_postulaciones(uuid, integer), de 20270120100000_responder_solo_si_el_proceso_sigue.sql. Misma firma y misma respuesta. Pregunta sus dos reglas a empleo.entrevista_se_puede_responder y empleo.la_persona_conversa.
create or replace function empleo.mis_postulaciones(p_cursor uuid DEFAULT NULL::uuid, p_limite integer DEFAULT NULL::integer)
 RETURNS TABLE(id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text, situacion text, motivo_codigo text, enviada_en timestamp with time zone, vence_en timestamp with time zone, respondida_en timestamp with time zone, ocupa_cupo boolean, situacion_a_la_vista text, corregir_hasta timestamp with time zone, entrevista_situacion text, entrevista_en timestamp with time zone, entrevista_zona_horaria text, ultimo_mensaje_de text, lo_primero text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 set search_path = pg_catalog, pg_temp
AS $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    with pagina as materialized (
      select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
             p.enviada_en, p.vence_en, p.respondida_en, p.negocio_id, p.numero_de_version_del_aviso,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
             case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end as corregir_hasta
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
        and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
      order by p.enviada_en desc, p.id desc
      limit least(greatest(coalesce(p_limite, 50), 1), 50)
    )
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.puesto, p.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.a_la_vista = 'enviada',
           p.a_la_vista, p.corregir_hasta,
           e.situacion, e.inicia_en,
           -- El huso es el del local de la entrevista, no el del que el aviso tenga ahora (R8, decisión 13).
           case when e.situacion is not null then
             (empleo.lugar_de_la_entrevista(p.negocio_id, e.establecimiento_id, v_cuenta, v_tenant, false)).zona_horaria end,
           m.quien,
           -- Las dos negativas de empleo.aceptar_entrevista que no se ven en la fila: el proceso
           -- detenido (CV043) y la primera en un local que ya no la permite (CV171). La propuesta
           -- sigue a la vista, pero no se pide responderla.
           case when e.situacion = 'propuesta'
                     and empleo.entrevista_se_puede_responder(p.negocio_id, p.aviso_publicado_id, e.fila, v_cuenta, v_tenant)
                  then 'responder_entrevista'
                when m.quien = 'negocio' then 'leer_mensaje'
                when e.situacion = 'aceptada' then 'ir_a_la_entrevista' end
    from pagina p
    -- La vigente cuya hora no llegó: una propuesta pasada ya no se acepta (CV077) y una aceptada pasada ya se realizó.
    left join lateral (
      select v.situacion, v.inicia_en, v.establecimiento_id, v as fila from empleo.entrevista_vigente(p.id) v
      where v.inicia_en > pg_catalog.now()
    ) e on true
    -- El último mensaje, solo donde la persona todavía conversa.
    left join lateral (
      select x.quien from empleo.mensaje x
      where x.postulacion_id = p.id and x.estado = 'activo'
        and empleo.la_persona_conversa(v_cuenta, p.id, p.situacion, p.negocio_id, p.aviso_publicado_id,
                                       p.numero_de_version_del_aviso)
      order by x.escrito_en desc, x.id desc
      limit 1
    ) m on true
    order by p.enviada_en desc, p.id desc;
end
$$;

create function empleo.revisar_persona_sin_negocio() returns uuid
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  if nucleo.tenant_actual() is not null then
    raise exception 'Lo de la persona se pide sin un negocio abierto' using errcode = 'CV058';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_persona_sin_negocio() is 'La cuenta abierta por el portero como persona, o CV058: también si hay un negocio abierto, para que lo de un lado no salga en el otro (RF-TAL-59, RF-TAL-63).';
revoke all on function empleo.revisar_persona_sin_negocio() from public;
grant execute on function empleo.revisar_persona_sin_negocio() to coddvisor_puertas_empleo;

create function empleo.mis_pendientes(p_limite integer)
  returns table (postulacion_id uuid, puesto text, negocio text, inicia_en timestamptz, zona_horaria text, total integer)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona_sin_negocio();
begin
  return query
    with suyas as materialized (
      select p.id, a.puesto, a.nombre_publico, p.negocio_id, e.inicia_en, e.establecimiento_id
      from empleo.entrevista e
      join empleo.postulacion p on p.id = e.postulacion_id and p.cuenta_id = v_cuenta
                               and p.estado = 'activo' and p.quitada_en is null
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where e.cuenta_id = v_cuenta and e.situacion = 'propuesta' and e.estado = 'activo'
        and empleo.entrevista_se_puede_responder(p.negocio_id, p.aviso_publicado_id, e, v_cuenta, null)
    ), primeras as materialized (
      select s.*, (pg_catalog.count(*) over ())::integer as cuantas from suyas s
      order by s.inicia_en, s.id limit least(greatest(coalesce(p_limite, 20), 1), 50)
    )
    select s.id, s.puesto, s.nombre_publico, s.inicia_en,
           (empleo.lugar_de_la_entrevista(s.negocio_id, s.establecimiento_id, v_cuenta, null, false)).zona_horaria,
           s.cuantas
    from primeras s order by s.inicia_en, s.id;
end
$$;
comment on function empleo.mis_pendientes(integer) is 'Lo que la persona abierta por el portero tiene por hacer (RF-TAL-63): las entrevistas propuestas que todavía puede responder (empleo.entrevista_se_puede_responder), la de hora más cercana primero, con el puesto, el nombre público del negocio (vacío si no lo muestra, RF-TAL-04), el huso del local y cuántas hay en total. Hasta 50. Con un negocio abierto, CV058. No cambia nada.';
select nucleo.preparar_puerta('empleo.mis_pendientes(integer)');
grant execute on function empleo.mis_pendientes(integer) to coddvisor_app;

create function empleo.mis_noticias(p_desde timestamptz, p_desde_postulacion uuid, p_desde_tipo text,
                                    p_visto timestamptz, p_limite integer)
  returns table (tipo text, postulacion_id uuid, puesto text, negocio text, ocurrido_en timestamptz, sin_leer boolean,
                 visto_hasta timestamptz)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona_sin_negocio();
  v_dias integer := empleo.politica_de_hoy(null, 'talento.dias_de_novedades');
  v_visto timestamptz := coalesce(p_visto,
    (select n.visto_hasta from empleo.novedades_vistas n where n.cuenta_id = v_cuenta and n.negocio_id is null),
    '-infinity');
begin
  return query
    with mias as materialized (
      select p.id, p.situacion, p.respondida_en, p.negocio_id, p.aviso_publicado_id, p.numero_de_version_del_aviso,
             a.puesto, a.nombre_publico,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Cuándo terminó, si se lee terminado por la hora: lo mismo que anota empleo.retirar_postulacion_de.
             case when a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta else a.vence_en end as termino_en
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null and p.situacion <> 'retirada'
    ), noticias as (
      -- La última respuesta. «Le interesa» se calla si después le propuso una entrevista: una sola fila.
      select m.situacion as tipo, m.id, m.puesto, m.nombre_publico, m.respondida_en as ocurrido_en
      from mias m
      where m.situacion in ('me_interesa', 'para_la_proxima', 'esta_vez_no')
        and not (m.situacion = 'me_interesa'
                 and exists (select 1 from empleo.entrevista e
                             where e.postulacion_id = m.id and e.estado = 'activo' and e.propuesta_en >= m.respondida_en))
      union all
      -- La que canceló una respuesta tiene su misma hora: la dice la respuesta.
      select 'entrevista_cancelada', m.id, m.puesto, m.nombre_publico, e.cancelada_en
      from empleo.entrevista e join mias m on m.id = e.postulacion_id and m.situacion = 'me_interesa'
      where e.cuenta_id = v_cuenta and e.situacion = 'cancelada' and e.estado = 'activo'
        and e.lado_que_cancelo in ('negocio', 'coddvisor') and e.cancelada_en > m.respondida_en
        -- Cancelar una cuya hora ya pasó es solo el paso para proponer otra: no se le avisa de una cita de ayer.
        and e.cancelada_en < e.inicia_en
        -- Con otra entrevista después, esta ya no dice nada.
        and e.id = (empleo.ultima_entrevista(m.id)).id
      union all
      select 'mensaje', m.id, m.puesto, m.nombre_publico, u.escrito_en
      from mias m cross join lateral (
        select x.quien, x.escrito_en from empleo.mensaje x
        where x.postulacion_id = m.id and x.estado = 'activo' order by x.escrito_en desc, x.id desc limit 1) u
      where m.situacion = 'me_interesa' and u.quien = 'negocio'
      union all
      select m.a_la_vista, m.id, m.puesto, m.nombre_publico,
             case when m.situacion = 'enviada' then m.termino_en
                  else (select pg_catalog.max(v.ocurrido_en) from empleo.postulacion_evento v
                        where v.postulacion_id = m.id and v.hacia = m.situacion and v.estado = 'activo') end
      from mias m where m.a_la_vista in ('aviso_cerrado', 'aviso_vencido')
    ), en_orden as materialized (
      select n.* from noticias n
      where n.ocurrido_en > pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
        and (p_desde is null or (n.ocurrido_en, n.id, n.tipo) < (p_desde, p_desde_postulacion, p_desde_tipo))
      order by n.ocurrido_en desc, n.id desc, n.tipo desc
    )
    -- Si bloqueó al negocio y si todavía conversa se pregunta al final y ya en orden: solo por las que se van a
    -- mostrar, no por todas.
    select n.tipo, n.id, n.puesto, n.nombre_publico, n.ocurrido_en, n.ocurrido_en > v_visto, v_visto
    from en_orden n
    where not empleo.negocio_bloqueado(v_cuenta, (select m.negocio_id from mias m where m.id = n.id))
      and (n.tipo <> 'mensaje'
       or (select empleo.la_persona_conversa(v_cuenta, m.id, m.situacion, m.negocio_id, m.aviso_publicado_id,
                                             m.numero_de_version_del_aviso) from mias m where m.id = n.id))
    limit least(greatest(coalesce(p_limite, 20), 1), 50);
end
$$;
comment on function empleo.mis_noticias(timestamptz, uuid, text, timestamptz, integer) is 'Lo que cambió en las postulaciones de la persona abierta por el portero (RF-TAL-63), en los días de talento.dias_de_novedades, lo más nuevo primero: la última respuesta del negocio, la entrevista que le cancelaron, el último mensaje si es del negocio y el aviso que terminó sin respuesta. Nada de un negocio que bloqueó. tipo es la situación, entrevista_cancelada o mensaje; nunca el texto de un mensaje ni el motivo. Por páginas, desde la fecha, la postulación y el tipo de la última fila; sin_leer compara con p_visto, que la página siguiente devuelve como vino en visto_hasta, o con lo guardado. Hasta 50. Con un negocio abierto, CV058. No cambia nada.';
select nucleo.preparar_puerta('empleo.mis_noticias(timestamptz, uuid, text, timestamptz, integer)');
grant execute on function empleo.mis_noticias(timestamptz, uuid, text, timestamptz, integer) to coddvisor_app;

create function empleo.dias_de_novedades() returns integer
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select empleo.politica_de_hoy(null, 'talento.dias_de_novedades') $$;
comment on function empleo.dias_de_novedades() is 'Cuántos días de lo que cambió muestra Novedades (RF-TAL-63): la política talento.dias_de_novedades, una para todos.';
select nucleo.preparar_puerta('empleo.dias_de_novedades()');
grant execute on function empleo.dias_de_novedades() to coddvisor_app;
