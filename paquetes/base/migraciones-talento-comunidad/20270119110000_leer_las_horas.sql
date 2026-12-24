-- R48 de Talento: la persona elige la hora de su entrevista (RF-TAL-56), en
-- arquitectura/talento/rondas/r48-la-persona-elige-la-hora. Tercera parte: lo que
-- leen la persona y el negocio de una invitación. La persona, sus horas libres; el
-- negocio, cuántas quedan; los dos, cómo terminó. Que ella ya tenga otra
-- entrevista a esa hora no lo lee ningún negocio.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';


-- reemplaza: empleo.mi_entrevista (20270110100000_el_proceso_sigue.sql).
create or replace function empleo.mi_entrevista(p_postulacion uuid) returns jsonb
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_pais text;
  v_lugar record;
  v_horas integer;
  v_por_revisar boolean := false;
  v_libres jsonb := '[]'::jsonb;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  v_entrevista := empleo.ultima_entrevista(p_postulacion);
  if v_entrevista.id is null or v_entrevista.cuenta_id is distinct from v_cuenta then
    return null;
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Una primera entrevista en el local, con la regla mirada otra vez sobre el
  -- local de la entrevista: si ya no vale, la dirección no se entrega.
  if v_entrevista.modalidad = 'en_local' and v_entrevista.situacion in ('propuesta', 'aceptada', 'realizada')
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    v_por_revisar := empleo.motivo_sin_en_local_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta,
      v_tenant) is not null;
  end if;
  -- El lugar es el de la entrevista, no el que el aviso tenga ahora (R8,
  -- decisión 13): si el aviso cambió de local, la persona va al que le dijeron.
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada), en
  -- el local y con la regla de la primera entrevista cumplida: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta, v_tenant,
    v_entrevista.situacion in ('aceptada', 'realizada') and v_entrevista.modalidad = 'en_local' and not v_por_revisar);
  v_entrevista := empleo.con_su_oferta(v_entrevista, v_pais);
  -- Las horas que puede elegir, y en cuáles ya tiene otra entrevista aceptada: esa la mira con la puerta del
  -- negocio ya cerrada, entre las suyas. Con la dirección por revisar no puede elegir ninguna.
  if v_entrevista.situacion = 'propuesta' and not v_por_revisar then
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('iniciaEn', h.hora, 'tieneOtra', exists (
             select 1 from empleo.entrevista o
             where o.cuenta_id = v_cuenta and o.id <> v_entrevista.id and o.situacion = 'aceptada' and o.estado = 'activo'
               and pg_catalog.tstzrange(o.inicia_en, coalesce(o.termina_en, o.inicia_en + pg_catalog.make_interval(
                     mins => empleo.politica_de_hoy(v_pais, 'talento.minutos_de_entrevista'))), '[)')
                   && pg_catalog.tstzrange(h.hora, h.hora + pg_catalog.make_interval(mins => v_entrevista.minutos), '[)')))
             order by h.hora), '[]'::jsonb)
      into v_libres
      from pg_catalog.unnest(empleo.horas_para_la_persona(v_entrevista, v_pais, v_cuenta, v_tenant,
                                                          pg_catalog.clock_timestamp())) as h(hora);
  end if;
  -- Sin política vigente, la pantalla no dice el número: no deja de mostrar la entrevista.
  begin
    v_horas := empleo.horas_celular_despues(v_pais, v_entrevista.aceptada_en);
  exception when sqlstate 'CV070' then
    v_horas := null;
  end;
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', empleo.situacion_a_la_vista(v_entrevista.situacion, v_entrevista.inicia_en),
    'version', v_entrevista.version, 'modalidad', v_entrevista.modalidad,
    'iniciaEn', v_entrevista.inicia_en, 'terminaEn', v_entrevista.termina_en, 'minutos', v_entrevista.minutos,
    'ofreceDesde', v_entrevista.ofrece_desde, 'ofreceHasta', v_entrevista.ofrece_hasta, 'horasLibres', v_libres,
    'cierreSinHora', v_entrevista.cierre_sin_hora, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', v_lugar.distrito,
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion, 'direccionPorRevisar', v_por_revisar,
    'canceladaPor', v_entrevista.lado_que_cancelo, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas);
end
$$;
comment on function empleo.mi_entrevista(uuid) is 'La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Mientras está propuesta, y salvo con direccionPorRevisar, trae las horas que todavía puede elegir (horasLibres, de empleo.horas_para_la_persona) y en cuáles ya tiene otra entrevista aceptada (tieneOtra); también desde cuándo, hasta cuándo y cada cuántos minutos se ofreció, y si terminó sin hora (cierreSinHora), que se mira antes que quién la canceló (RF-TAL-56). Nunca quién del negocio la propuso, ni qué hora está ocupada.';


-- reemplaza: empleo.mi_postulacion (20270105170000_retirar_con_lo_que_vio.sql).
create or replace function empleo.mi_postulacion(p_id uuid) returns jsonb
  language plpgsql
  stable
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_resultado jsonb;
begin
  select pg_catalog.jsonb_build_object(
      'id', p.id, 'avisoPublicadoId', p.aviso_publicado_id, 'opcionPublicadaId', p.opcion_publicada_id,
      'puesto', a.puesto, 'distrito', a.distrito, 'situacion', p.situacion, 'motivo', p.motivo_codigo,
      'situacionALaVista', empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta),
      'corregirHasta', case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end,
      'copia', p.copia, 'enviadaEn', p.enviada_en, 'venceEn', p.vence_en, 'respondidaEn', p.respondida_en,
      'ocupaCupo', p.situacion = 'enviada' and p.vence_en > pg_catalog.now()
                   and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada',
      -- Con la misma lectura que usa retirar_postulacion: lo que ya se lee
      -- cerrado se puede quitar de la lista, esté guardado así o solo se lea;
      -- lo demás, si el catálogo deja retirarlo.
      'sePuedeRetirar', empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
                          in ('aviso_cerrado', 'aviso_vencido')
                        or exists (select 1 from empleo.transicion t
                                   where t.desde = empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en,
                                                                                 a.corregir_hasta)
                                     and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo'),
      'entrevistaSituacion', e.situacion, 'entrevistaEn', e.inicia_en, 'entrevistaCierre', e.cierre_sin_hora,
      -- Las últimas 20 veces, en orden, y cuántas fueron en total.
      'celularVistoEn', coalesce((select pg_catalog.jsonb_agg(u.visto_en order by u.visto_en, u.id)
                                  from (select v.visto_en, v.id from empleo.celular_visto v
                                        where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'
                                        order by v.visto_en desc, v.id desc limit 20) u),
                                 '[]'::jsonb),
      'celularVistoVeces', (select count(*) from empleo.celular_visto v
                            where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'),
      'silenciada', coalesce((select s.esta_silenciada from empleo.silencio s
                              where s.postulacion_id = p.id and s.cuenta_id = v_cuenta and s.estado = 'activo'), false),
      'negocioBloqueado', empleo.negocio_bloqueado(v_cuenta, d.negocio_id),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en,
          'cierreSinHora', case x.hacia when 'entrevista_cancelada' then (select n.cierre_sin_hora from empleo.entrevista n where n.id = x.entrevista_id) end)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en, u.cierre_sin_hora from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null;
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo, cómo se lee hoy (empleo.postulacion_a_la_vista) y hasta cuándo se corrige su aviso si el negocio lo está corrigiendo (RF-TAL-23), si ocupa cupo (la regla de empleo.cupo_ocupado), si se puede retirar o quitar de su lista (con la misma lectura que empleo.retirar_postulacion: lo que se lee cerrado se quita; lo demás, si el catálogo empleo.transicion lo deja), la situación y el momento de su última entrevista, las últimas 20 veces que el negocio vio su celular y cuántas fueron, si silenció la conversación, si bloqueó al negocio y su línea de tiempo, donde cada invitación que terminó sin hora dice por qué (cierreSinHora, RF-TAL-56). La de otra persona, o la que quitó de su lista, no existe para ella (CV043). Nunca el número de la cuenta ni qué integrante vio el celular.';


-- reemplaza: empleo.seguimiento_de_postulacion (20270117103000_seguimiento_con_sus_respuestas.sql).
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_primera boolean;
  v_motivo text;
  v_a_la_vista text;
  v_abierta boolean;
  v_pasos jsonb := '[]'::jsonb;
  v_motivos jsonb := '[]'::jsonb;
  v_ultima empleo.entrevista;
  v_libres integer;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte: ve un retiro que confirmó después de leer la fila.
  if empleo.retirada_por_el_equipo(v_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta)
    into v_a_la_vista
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Con qué se responde, para responder desde la lista sin abrirla otra vez (RF-TAL-49): lo mismo que entrega
  -- empleo.leer_postulaciones. Una que nadie abrió no se responde (CV069), así que no trae nada.
  v_abierta := exists (select 1 from control.postulacion_vista v
                       where v.negocio_id = v_tenant and v.postulacion_id = v_postulacion.id);
  if v_abierta then
    v_pasos := empleo.pasos_del_negocio(v_a_la_vista);
    if v_pasos <> '[]'::jsonb then
      v_motivos := empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                              v_postulacion.numero_de_version_del_aviso);
    end if;
  end if;
  -- Lo que ofrece la última invitación y, si nadie eligió todavía, cuántas horas le quedan (RF-TAL-56).
  v_ultima := empleo.con_su_oferta(empleo.ultima_entrevista(v_postulacion.id), v_local.pais_codigo);
  if v_ultima.situacion = 'propuesta' then
    v_libres := pg_catalog.cardinality(empleo.horas_de_la_entrevista(v_ultima, v_local.pais_codigo,
                                                                     pg_catalog.clock_timestamp()));
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', v_a_la_vista,
      'abierta', v_abierta, 'pasos', v_pasos, 'motivos', v_motivos,
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', l.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'terminaEn', e.termina_en, 'minutos', v_ultima.minutos, 'ofreceDesde', v_ultima.ofrece_desde,
                       'ofreceHasta', v_ultima.ofrece_hasta, 'horasLibres', v_libres,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, e.establecimiento_id) is not null)
                     from empleo.entrevista e
                     -- El huso y la dirección son los del local de la entrevista (R8, decisión 13).
                     join nucleo.establecimiento l on l.tenant_id = v_tenant and l.id = e.establecimiento_id
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'cierreSinHora', v_ultima.cierre_sin_hora,
      'minutosParaOfrecer', pg_catalog.to_jsonb(empleo.minutos_para_ofrecer(v_local.pais_codigo)),
      'minutosDeFabrica', empleo.politica_de_hoy(v_local.pais_codigo, 'talento.minutos_de_entrevista'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en, 'cierreSinHora', case x.hacia when 'entrevista_cancelada' then (select n.cierre_sin_hora from empleo.entrevista n where n.id = x.entrevista_id) end)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  -- Si la persona se retiró o pidió el olvido mientras se armaba, sus pasos ya dirían que se fue: se responde como
  -- si no estuviera. En una sentencia aparte, que ve todo lo que vio la anterior.
  if not exists (select 1 from empleo.postulacion p
                 where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local, el de la entrevista, ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), con qué horas ofrece y, mientras nadie elige, cuántas le quedan (horasLibres), si la última terminó sin hora (cierreSinHora, que se mira antes que quién la canceló), cada cuántos minutos se puede ofrecer hoy y con cuál abre la pantalla (RF-TAL-56), su línea de tiempo, con los pasos de la entrevista y quién los dio, y, si el negocio ya la abrió (abierta), los toques que puede dar (empleo.pasos_del_negocio) y los motivos que respalda el aviso, los mismos de empleo.leer_postulaciones, para responderla desde la lista sin gastar otra lectura (RF-TAL-49); vacíos si nadie la abrió o si ya no le queda ninguno. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona, ni que tenga otra entrevista), sin la dirección del local y sin gastar lecturas.';


-- contraer: empleo.mis_postulaciones devuelve una columna más, y PostgreSQL no deja
-- cambiarla sin eliminarla: se elimina y se crea en la misma migración, con los
-- mismos parámetros (BD-14). El servidor publicado la lee por el nombre de sus columnas.
drop function empleo.mis_postulaciones(uuid, integer);
create function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text, situacion text, motivo_codigo text, enviada_en timestamptz, vence_en timestamptz, respondida_en timestamptz, ocupa_cupo boolean, situacion_a_la_vista text, corregir_hasta timestamptz, entrevista_situacion text, entrevista_en timestamptz, entrevista_zona_horaria text, ultimo_mensaje_de text, lo_primero text, entrevista_horas_libres integer)
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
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
      select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.pais_codigo, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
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
           case when e.situacion = 'propuesta' then 'responder_entrevista'
                when m.quien = 'negocio' then 'leer_mensaje'
                when e.situacion = 'aceptada' then 'ir_a_la_entrevista' end,
           e.libres
    from pagina p
    -- La propuesta a la que le queda alguna hora libre (RF-TAL-56), o la aceptada cuya hora no llegó: una propuesta
    -- sin horas ya no se acepta y una aceptada pasada ya se realizó.
    left join lateral (
      select w.situacion, w.inicia_en, w.establecimiento_id, w.libres
      from (select v.situacion, v.inicia_en, v.establecimiento_id,
                   case when v.situacion = 'propuesta' then pg_catalog.cardinality(empleo.horas_para_la_persona(
                     v, p.pais_codigo, v_cuenta, v_tenant, pg_catalog.clock_timestamp())) end as libres
              from empleo.entrevista_vigente(p.id) v) w
      where case w.situacion when 'propuesta' then w.libres > 0 else w.inicia_en > pg_catalog.now() end
    ) e on true
    -- El último mensaje, solo donde la persona todavía conversa: en Me interesa, sin silenciar, sin
    -- bloquear al negocio y sin que el equipo haya retirado el aviso.
    left join lateral (
      select x.quien from empleo.mensaje x
      where p.situacion = 'me_interesa' and x.postulacion_id = p.id and x.estado = 'activo'
        and not exists (select 1 from empleo.silencio s
                        where s.postulacion_id = p.id and s.esta_silenciada and s.estado = 'activo')
        and not empleo.negocio_bloqueado(v_cuenta, p.negocio_id)
        and not empleo.retirada_por_el_equipo(p.negocio_id, p.aviso_publicado_id, p.numero_de_version_del_aviso)
      order by x.escrito_en desc, x.id desc
      limit 1
    ) m on true
    order by p.enviada_en desc, p.id desc;
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, sin las que quitó de su lista, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23). Además (RF-TAL-09, R30): la entrevista aceptada cuya hora no llegó, o la propuesta a la que le queda alguna hora libre, con cuántas (entrevista_horas_libres, RF-TAL-56; entrevista_en es entonces la primera que se ofreció, y su día el de todas), con el huso de su local (el de la entrevista, aunque el aviso haya pasado a otro); quién escribió lo último en la conversación (persona o negocio), vacío si no está en Me interesa, si la persona la silenció, si bloqueó al negocio o si el equipo retiró el aviso; y qué va primero: responder_entrevista, leer_mensaje, ir_a_la_entrevista o vacío. No entrega el texto de ningún mensaje ni la dirección de la entrevista.';
select nucleo.preparar_puerta('empleo.mis_postulaciones(uuid, integer)');
grant execute on function empleo.mis_postulaciones(uuid, integer) to coddvisor_app;


-- contraer: empleo.postulaciones_del_aviso devuelve dos columnas más, y PostgreSQL no deja
-- cambiarlas sin eliminarla: se elimina y se crea en la misma migración, con los
-- mismos parámetros (BD-14). El servidor publicado la lee por el nombre de sus columnas.
drop function empleo.postulaciones_del_aviso(uuid, uuid, integer, text);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer, p_etapa text default null)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz, vista_primera_en timestamptz, respondida_en timestamptz, version integer, entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text, etapa text, nombre text, se_puede_responder boolean, entrevista_horas_libres integer, entrevista_cierre text)
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_pais text;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  -- Una etapa que no existe no se confunde con una sin nadie.
  if p_etapa not in ('nuevos', 'me_interesan', 'entrevista', 'para_la_proxima', 'esta_vez_no', 'cerradas') then
    raise exception 'Esa etapa no existe' using errcode = '22023';
  end if;
  select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = p_aviso;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  -- Se sigue desde su envío, que no cambia: sirve aunque ya haya pasado a otra etapa o se haya retirado.
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
    if not found then
      raise exception 'No se puede seguir desde una postulación que no es de este aviso' using errcode = '22023';
    end if;
  end if;
  -- De la persona, solo el nombre, y solo si el negocio ya la abrió por empleo.leer_postulaciones, que pone
  -- vista_primera_en (RF-TAL-10). No gasta lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           case when p.vista_primera_en is not null and not s.es_suya then p.copia ->> 'nombre' end,
           -- Lo mismo que exige empleo.responder: la vista anotada, no solo su primera fecha.
           not s.es_suya and pg_catalog.jsonb_array_length(empleo.pasos_del_negocio(x.a_la_vista)) > 0
             and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id),
           e.libres, e.cierre_sin_hora
    from empleo.postulaciones_con_etapa(v_tenant, p_aviso, p_etapa, v_desde, p_cursor,
           least(greatest(coalesce(p_limite, 50), 1), 50)) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (
      select u.situacion, u.inicia_en, u.cierre_sin_hora,
             case when u.situacion = 'propuesta' then pg_catalog.cardinality(empleo.horas_de_la_entrevista(
               u, v_pais, pg_catalog.clock_timestamp())) end as libres
        from empleo.ultima_entrevista(p.id) u) e on true
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local (CV044): todas o las de una etapa (empleo.etapa_de_postulacion; 22023 si no existe), las más recientes primero, hasta 50 por vez desde el cursor (el id de la última que vio; 22023 si no es de este aviso). Cada una con la situación guardada y cómo se lee hoy (empleo.postulacion_a_la_vista), su etapa, el momento de su última entrevista (realizada si era aceptada y su hora ya pasó), cuántas horas le quedan si nadie eligió todavía (entrevista_horas_libres) y si terminó sin hora (entrevista_cierre, RF-TAL-56) y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093). De la persona entrega solo el nombre, y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10): ni el resto de su copia, ni el celular, ni la dirección, ni la cuenta. se_puede_responder dice si empleo.responder la aceptaría: su vista está anotada, no es de quien mira y le queda un toque (empleo.pasos_del_negocio). No gasta lecturas ni anota vistas. No muestra lo que el negocio no ve (empleo.la_ve_el_negocio): lo retirado, lo olvidado, lo de quien lo bloqueó y lo de un aviso que retiró el equipo.';
select nucleo.preparar_puerta('empleo.postulaciones_del_aviso(uuid, uuid, integer, text)');
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) to coddvisor_app;


-- contraer: empleo.postulantes_por_etapa devuelve dos columnas más, y PostgreSQL no deja
-- cambiarlas sin eliminarla: se elimina y se crea en la misma migración, con los
-- mismos parámetros (BD-14). Nadie la llama todavía.
drop function empleo.postulantes_por_etapa(uuid, integer);
create function empleo.postulantes_por_etapa(p_aviso uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz, vista_primera_en timestamptz, respondida_en timestamptz, version integer, entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text, etapa text, nombre text, se_puede_responder boolean, cuantas integer, entrevista_horas_libres integer, entrevista_cierre text)
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_pais text;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = p_aviso;
  perform nucleo.abrir_puerta('empleo.postulantes_por_etapa');
  -- Las mismas columnas y las mismas reglas que empleo.postulaciones_del_aviso. De la persona, solo el nombre, y
  -- solo si el negocio ya la abrió por empleo.leer_postulaciones, que pone vista_primera_en (RF-TAL-10).
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           case when p.vista_primera_en is not null and not s.es_suya then p.copia ->> 'nombre' end,
           -- Lo mismo que exige empleo.responder: la vista anotada, no solo su primera fecha.
           not s.es_suya and pg_catalog.jsonb_array_length(empleo.pasos_del_negocio(x.a_la_vista)) > 0
             and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id),
           x.cuantas, e.libres, e.cierre_sin_hora
    from (
      select t.id, t.etapa, t.a_la_vista,
             pg_catalog.row_number() over (partition by t.etapa order by t.enviada_en desc, t.id desc) as lugar,
             (pg_catalog.count(*) over (partition by t.etapa))::integer as cuantas
      from empleo.postulaciones_con_etapa(v_tenant, p_aviso, null, null, null, null) t
    ) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (
      select u.situacion, u.inicia_en, u.cierre_sin_hora,
             case when u.situacion = 'propuesta' then pg_catalog.cardinality(empleo.horas_de_la_entrevista(
               u, v_pais, pg_catalog.clock_timestamp())) end as libres
        from empleo.ultima_entrevista(p.id) u) e on true
    where x.lugar <= least(greatest(coalesce(p_limite, 50), 1), 50)
    order by x.etapa, p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulantes_por_etapa(uuid, integer) is 'Quienes postulan a un aviso del negocio abierto (CV043 si no es suyo), agrupados por etapa (RF-TAL-49), para quien puede revisar en su local (CV044): las primeras de cada etapa, hasta 50, las más recientes primero (RF-TAL-21), y en cuantas, las que tiene esa etapa en total. Una etapa sin nadie no trae filas. Trae lo mismo de cada una que empleo.postulaciones_del_aviso, con las mismas reglas: de la persona, solo el nombre de lo que el negocio ya abrió (RF-TAL-10). Lo que sigue de una etapa se pide a esa función, desde la última que se vio. Las filas y las cantidades salen de una sola sentencia. No gasta lecturas ni anota vistas, y lo que el negocio no ve no se cuenta (empleo.la_ve_el_negocio): la cantidad de nuevos es la que dice Mis avisos (empleo.lo_que_espera_al_negocio).';
select nucleo.preparar_puerta('empleo.postulantes_por_etapa(uuid, integer)');
grant execute on function empleo.postulantes_por_etapa(uuid, integer) to coddvisor_app;
