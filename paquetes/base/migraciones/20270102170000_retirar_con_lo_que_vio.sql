-- R8 de Talento, solicitud 2, T17 (RF-TAL-23, RF-TAL-08). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 5.
--
-- Retirar con lo que vio la persona. retirar_postulacion recibe la
-- situación en que la persona vio su postulación (como la lee
-- empleo.postulacion_a_la_vista): si ya cambió, no hace nada y responde cómo
-- está. La firma vieja, sin ese dato, se elimina en la misma migración (BD-14).
--
-- Lo que ya se lee cerrado conserva su situación. Cómo terminó el proceso y
-- si la persona lo guarda en su lista son dos hechos distintos: retirarlo
-- vacía la copia y el celular y anota quitada_en, y Mis postulaciones no lo
-- muestra. Así no pierde volver a postular (RF-TAL-08) solo por limpiar su
-- lista. La regla de la tabla: con quitada_en, la copia y el celular están
-- vacíos, y la situación es de un aviso que terminó (u olvidada, si después
-- se olvida a la persona).
--
-- La columna nace vacía y sin valor por defecto: no reescribe la tabla.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table empleo.postulacion in access exclusive mode;

alter table empleo.postulacion add column quitada_en timestamptz;
comment on column empleo.postulacion.quitada_en is 'Cuándo la persona quitó de su lista una postulación que ya se leía cerrada (aviso_cerrado o aviso_vencido), al retirarla (RF-TAL-23). Conserva su situación, con la copia y el celular vacíos, y puede volver a postular si el aviso vuelve (RF-TAL-08). Vacío mientras está en su lista.';
alter table empleo.postulacion
  add constraint postulacion_quitada_vacia
    check (quitada_en is null or (copia is null and celular_enviado is null)),
  add constraint postulacion_quitada_solo_terminada
    check (quitada_en is null or situacion in ('aviso_cerrado', 'aviso_vencido', 'olvidada'));
comment on constraint postulacion_quitada_vacia on empleo.postulacion is 'Con quitada_en, la copia y el celular están vacíos: quitar de la lista revoca esa entrega como retirar (RF-TAL-23).';
comment on constraint postulacion_quitada_solo_terminada on empleo.postulacion is 'Solo se quita de la lista lo que se lee cerrado (aviso_cerrado o aviso_vencido); olvidar después a la persona la deja olvidada. Lo demás se retira (RF-TAL-08).';

-- contraer: la firma vieja de empleo.retirar_postulacion, sin lo que vio la
-- persona, se elimina en la misma migración que crea la nueva (BD-14): nadie
-- retira a ciegas. La ruta pasa a la nueva en el mismo cambio.
drop function empleo.retirar_postulacion(uuid, uuid);
create function empleo.retirar_postulacion(p_op_id uuid, p_id uuid, p_desde text) returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_entrevista uuid;
  v_pasada record;
  v_negocio uuid;
  v_lectura text;
  v_termino_en timestamptz;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  -- Se retira desde lo que la persona vio: sin eso no hay con qué comparar, y
  -- nunca se retira a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio la postulación' using errcode = '22004';
  end if;
  -- Lo que ya quitó de su lista no existe para ella.
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- Cómo se lee hoy, y cuándo terminó el aviso si ya terminó. El aviso se lee
  -- sin trabarlo: del lado de la persona solo se traba su candado y su
  -- postulación (decisión 9).
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta),
         case when a.corregir_hasta is not null and a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta
              else a.vence_en end
    into strict v_lectura, v_termino_en
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Ya no está como la vio (el negocio respondió, el aviso terminó, o se
  -- retiró en otra pestaña): no se hace nada, no se anota la operación y se
  -- responde cómo está. Si el negocio cerró en el mismo instante, vale lo que
  -- llegó primero.
  if v_lectura <> p_desde then
    return v_lectura;
  end if;
  -- Lo que ya se lee cerrado conserva su situación (decisión 5): cómo terminó
  -- el proceso y si la persona lo guarda en su lista son dos hechos. Retirarlo
  -- vacía la copia y el celular y lo quita de su lista; puede volver a
  -- postular si el aviso vuelve (RF-TAL-08). Lo que se lee cerrado por la hora,
  -- todavía enviada, se escribe primero como terminó, con su paso dado por el
  -- aviso cuando terminó.
  if v_lectura in ('aviso_cerrado', 'aviso_vencido') then
    if v_postulacion.situacion = 'enviada' then
      update empleo.postulacion set situacion = v_lectura where id = p_id and cuenta_id = v_cuenta;
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
        values (nucleo.uuid_nuevo(), p_id, v_cuenta, v_lectura, 'aviso', v_termino_en);
    end if;
    update empleo.postulacion set copia = null, celular_enviado = null, quitada_en = pg_catalog.now()
      where id = p_id and cuenta_id = v_cuenta;
    perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
      pg_catalog.jsonb_build_object('situacion', v_lectura));
    return v_lectura;
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = v_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = pg_catalog.now()
    where postulacion_id = p_id and cuenta_id = v_cuenta and situacion in ('propuesta', 'aceptada')
    returning id into v_entrevista;
  if v_entrevista is not null then
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_cancelada', 'persona', pg_catalog.clock_timestamp(),
              v_entrevista);
  end if;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = v_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'retirada'));
  return 'retirada';
end
$$;
comment on function empleo.retirar_postulacion(uuid, uuid, text) is 'La persona abierta por el portero retira una postulación suya (otra, o una que ya quitó de su lista, no existe para ella: CV043) desde lo que vio (p_desde, como la lee empleo.postulacion_a_la_vista; vacío, 22004): si ya no está así, no hace nada y responde cómo está. Lo que ya se lee cerrado (aviso_cerrado o aviso_vencido) conserva su situación (si estaba enviada, la escribe primero con su paso dado por el aviso): retirarlo vacía la copia y el celular, anota quitada_en y devuelve esa situación; puede volver a postular si el aviso vuelve (RF-TAL-08, RF-TAL-23). Lo demás se retira si el catálogo lo permite (CV065). Cancela su entrevista vigente, por la persona (una aceptada cuya hora ya pasó queda realizada), vacía la copia, el celular y los mensajes de los dos lados (sin texto ni cuenta), y la huella del texto que cada lado guardó para repetir sus mensajes, y anota los pasos. El negocio deja de verla y la conversación se cierra. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051.';
select nucleo.preparar_puerta('empleo.retirar_postulacion(uuid, uuid, text)');
grant execute on function empleo.retirar_postulacion(uuid, uuid, text) to coddvisor_app;

-- reemplaza: empleo.mis_postulaciones (20270102130000_lo_que_lee_la_persona.sql). No muestra lo que la persona quitó de su lista (RF-TAL-23). Lo demás es igual.
create or replace function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (
    id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text, situacion text,
    motivo_codigo text, enviada_en timestamptz, vence_en timestamptz, respondida_en timestamptz,
    ocupa_cupo boolean, situacion_a_la_vista text, corregir_hasta timestamptz
  )
  language plpgsql stable
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now()
             and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada',
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta),
           -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
           case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, sin las que quitó de su lista, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23).';

-- reemplaza: empleo.mi_postulacion (20270102130000_lo_que_lee_la_persona.sql). Lo que la persona quitó de su lista no existe para ella (RF-TAL-23). Lo demás es igual.
create or replace function empleo.mi_postulacion(p_id uuid) returns jsonb
  language plpgsql stable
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
      'sePuedeRetirar', exists (select 1 from empleo.transicion t
                                where t.desde = p.situacion and t.hacia = 'retirada' and t.quien = 'persona'
                                  and t.estado = 'activo'),
      'entrevistaSituacion', e.situacion, 'entrevistaEn', e.inicia_en,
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
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null;
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo, cómo se lee hoy (empleo.postulacion_a_la_vista) y hasta cuándo se corrige su aviso si el negocio lo está corrigiendo (RF-TAL-23), si ocupa cupo (la regla de empleo.cupo_ocupado), si se puede retirar (del catálogo empleo.transicion), la situación y el momento de su última entrevista, las últimas 20 veces que el negocio vio su celular y cuántas fueron, si silenció la conversación, si bloqueó al negocio y su línea de tiempo. La de otra persona, o la que quitó de su lista, no existe para ella (CV043). Nunca el número de la cuenta ni qué integrante vio el celular.';
