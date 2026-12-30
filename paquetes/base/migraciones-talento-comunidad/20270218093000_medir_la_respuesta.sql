-- Qué cuenta en cómo responde un negocio, y el trabajo que lo mide cada día
-- (RF-TAL-65; R58 de Talento, T4 y T5).
--
-- La definición vive en una sola función, empleo.medir_respuesta. Una postulación
-- entra a la cuenta cuando se cumplen sus días, respondida o no: así una respuesta
-- rápida no infla la cifra mientras las demás esperan (plan de R58, decisión 4).
-- Errores propios: ninguno. Usa CV083 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.medir_respuesta(p_negocio uuid, p_pais_codigo text, p_corte timestamptz, p_desde timestamptz,
                                       out porcentaje smallint, out dias smallint, out es_rapida boolean)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_minimo integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.respuesta_personas_minimas');
  v_ventana integer;
  v_personas integer;
  v_promedio numeric;
begin
  es_rapida := false;
  -- Primero la ventana reciente; si no llega al mínimo de personas, la larga.
  foreach v_ventana in array array[
    empleo.politica_de_hoy(p_pais_codigo, 'talento.respuesta_dias_recientes'),
    empleo.politica_de_hoy(p_pais_codigo, 'talento.respuesta_dias_largos')]
  loop
    with cumplidas as (
      select p.id, p.cuenta_id, p.enviada_en, p.vence_en, p.numero_de_version_del_aviso, p.aviso_publicado_id,
             -- La primera respuesta, si llegó a tiempo. respondida_en es la de la última. Quien se retira y vuelve a
             -- postular conserva sus pasos de antes: solo valen los de esta vez.
             (select min(e.ocurrido_en) from empleo.postulacion_evento e
               where e.postulacion_id = p.id and e.quien = 'negocio' and e.estado = 'activo'
                 and e.hacia in ('me_interesa', 'para_la_proxima', 'esta_vez_no')
                 and e.ocurrido_en between p.enviada_en and p.vence_en) as respondida_en,
             -- Hasta cuándo esperaba: sus días, o antes si el aviso terminó. Un aviso que terminó por la hora
             -- todavía no lo escribió en la postulación: se lee de su cara pública.
             least(p.vence_en,
                   (select min(e.ocurrido_en) from empleo.postulacion_evento e
                     where e.postulacion_id = p.id and e.quien = 'aviso' and e.estado = 'activo'
                       and e.ocurrido_en >= p.enviada_en),
                   case when p.situacion = 'enviada' then least(a.vence_en, a.corregir_hasta) end) as esperaba_hasta
        from empleo.postulacion p
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
       where p.negocio_id = p_negocio and p.estado = 'activo' and p.cuenta_id is not null
         and p.vence_en <= p_corte and p.vence_en > p_corte - pg_catalog.make_interval(days => v_ventana)
         and p.enviada_en > p_desde
         -- Nadie infla la cifra con su propia gente: la misma condición con que postular lo rechaza.
         and not exists (select 1 from control.membresia_de_cuenta m
                          where m.cuenta_id = p.cuenta_id and m.negocio_id = p_negocio
                            and m.situacion_de_la_membresia in ('activa', 'suspendida') and m.estado_de_la_membresia = 'activo')
    ), cuentan as (
      select c.* from cumplidas c
       where c.respondida_en is not null
          -- Sin respuesta, cuenta salvo que antes de cumplirse la espera la persona se fuera o el equipo retirara el
          -- aviso. Retirarse y bloquear pesan igual: si no, el negocio sabría por la cifra que lo bloquearon.
          or not (
            exists (select 1 from empleo.postulacion_evento e
                     where e.postulacion_id = c.id and e.hacia = 'retirada' and e.estado = 'activo'
                       and e.ocurrido_en >= c.enviada_en and e.ocurrido_en < c.esperaba_hasta)
            or exists (select 1 from empleo.bloqueo b
                        where b.cuenta_id = c.cuenta_id and b.negocio_id = p_negocio and b.estado = 'activo'
                          and b.bloqueado_en < c.esperaba_hasta)
            or exists (select 1 from control.revision_del_equipo r
                        where r.negocio_id = p_negocio and r.aviso_id = c.aviso_publicado_id
                          and r.situacion = 'retirada_por_el_equipo'
                          and r.numero_de_version_retirada >= c.numero_de_version_del_aviso
                          and r.resuelto_en < c.esperaba_hasta))
    )
    select pg_catalog.count(distinct c.cuenta_id),
           -- Hacia abajo: 100 quiere decir todos.
           pg_catalog.count(c.respondida_en) * 100 / nullif(pg_catalog.count(*), 0),
           pg_catalog.avg(extract(epoch from c.respondida_en - c.enviada_en)) / 86400
      into v_personas, porcentaje, v_promedio
      from cuentan c;
    exit when v_personas >= v_minimo;
  end loop;
  if v_personas < v_minimo then
    porcentaje := null;
    return;
  end if;
  dias := greatest(1, pg_catalog.round(v_promedio));
  if v_promedio is null then
    dias := null;
  end if;
  es_rapida := dias is not null
    and porcentaje >= empleo.politica_de_hoy(p_pais_codigo, 'talento.respuesta_rapida_porcentaje')
    and dias <= empleo.politica_de_hoy(p_pais_codigo, 'talento.respuesta_rapida_dias');
end
$$;
comment on function empleo.medir_respuesta(uuid, text, timestamptz, timestamptz) is 'Cómo responde un negocio (RF-TAL-65), la única definición: de las postulaciones que cumplieron sus días antes del corte y dentro de la ventana, qué parte recibió su primera respuesta a tiempo, en cuántos días en promedio y si gana «Responde rápido». Primero la ventana reciente; si no llega al mínimo de personas distintas, la larga; si tampoco, todo vacío. No cuentan las olvidadas, las de un integrante del negocio, las enviadas hasta p_desde, ni las sin respuesta de quien se retiró o lo bloqueó, o cuyo aviso retiró el equipo, antes de cumplirse sus días y de que el aviso terminara. Rige la política vigente hoy de ese país (sin una, CV070). Lee lo de cada persona: la llama solo el trabajo, con la puerta sin negocio abierta. La aplicación no la ejecuta.';
revoke execute on function empleo.medir_respuesta(uuid, text, timestamptz, timestamptz) from public;
grant execute on function empleo.medir_respuesta(uuid, text, timestamptz, timestamptz) to coddvisor_puertas_empleo;

create function empleo.trabajo_medir_respuestas(p_lote integer, p_cursor uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_corte timestamptz := pg_catalog.date_trunc('day', pg_catalog.now() at time zone 'UTC') at time zone 'UTC';
  v_dia date := (pg_catalog.now() at time zone 'UTC')::date;
  -- Sin cursor, desde el primero. Nunca vacío: con «is null or», el plan guardado recorre el índice desde el
  -- principio en cada negocio en vez de saltar (medido en R58: de 2 a 12 segundos por vuelta).
  v_cursor uuid := coalesce(p_cursor, '00000000-0000-0000-0000-000000000000');
  v_negocio uuid;
  v_fila control.respuesta_del_negocio;
  v_pais text;
  v_medida record;
  v_medidos integer := 0;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_medir_respuestas');
  for i in 1..p_lote loop
    -- El siguiente negocio, por su id, con postulaciones o con una cifra que quizá ya no le toca. Un salto por el
    -- índice en cada uno: no recorre las postulaciones para saber de quién son.
    v_negocio := least(
      (select p.negocio_id from empleo.postulacion p
        where p.estado = 'activo' and p.negocio_id > v_cursor
        order by p.negocio_id limit 1),
      (select r.negocio_id from control.respuesta_del_negocio r
        where r.negocio_id > v_cursor
        order by r.negocio_id limit 1));
    v_cursor := v_negocio;
    exit when v_negocio is null;
    select r.* into v_fila from control.respuesta_del_negocio r where r.negocio_id = v_negocio;
    -- Ya se midió hoy: repetir el trabajo no cambia nada.
    continue when v_fila.fecha_de_la_medida >= v_dia;
    select a.pais_codigo into v_pais
      from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
     where d.negocio_id = v_negocio order by d.aviso_publicado_id desc limit 1;
    select m.* into v_medida
      from empleo.medir_respuesta(v_negocio, v_pais, v_corte, coalesce(v_fila.olvidado_en, '-infinity')) m;
    -- Quien nunca llegó al mínimo no deja una fila; quien dejó de llegar, la vacía.
    continue when v_fila.negocio_id is null and v_medida.porcentaje is null;
    -- Dos vueltas a la vez, o una dirección que se borra mientras se mide: vale la que llegó primero.
    insert into control.respuesta_del_negocio as r (negocio_id, fecha_de_la_medida, porcentaje, dias, es_rapida)
      values (v_negocio, v_dia, v_medida.porcentaje, v_medida.dias, v_medida.es_rapida)
      on conflict (negocio_id) do update
        set fecha_de_la_medida = excluded.fecha_de_la_medida, porcentaje = excluded.porcentaje, dias = excluded.dias, es_rapida = excluded.es_rapida
        where r.fecha_de_la_medida < excluded.fecha_de_la_medida and r.olvidado_en is not distinct from v_fila.olvidado_en;
    if found then
      v_medidos := v_medidos + 1;
    end if;
  end loop;
  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object('negocios', v_medidos, 'cursor', v_cursor);
end
$$;
comment on function empleo.trabajo_medir_respuestas(integer, uuid) is 'Una vuelta del trabajo medir_respuestas (RF-TAL-65): mide cómo responden, por su id y desde el cursor, tantos negocios como el lote (de 1 a 1000), con lo que cumplió sus días antes de que empezara el día de hoy en UTC, y guarda una fila por negocio en control.respuesta_del_negocio. El que ya se midió hoy no se toca: repetirlo, o correr dos a la vez, deja lo mismo. Quien deja de llegar al mínimo queda sin cifra, y quien nunca llegó no deja fila. Devuelve cuántas filas guardó y el cursor (vacío si no quedan negocios); nunca una postulación ni una cuenta. Solo coddvisor_trabajos sin contexto (CV083).';
select nucleo.preparar_puerta('empleo.trabajo_medir_respuestas(integer, uuid)');
grant execute on function empleo.trabajo_medir_respuestas(integer, uuid) to coddvisor_trabajos;

-- ---------------------------------------------------------------------------
-- Al borrar la dirección del negocio (RF-TAL-16)
-- ---------------------------------------------------------------------------
-- Con un RUC de persona natural la cifra es un dato de quien pidió que la olviden. Va
-- en su propio disparador, y no en empleo.vaciar_ficha: esa también corre cuando un RUC
-- resulta ser de una persona, y ahí la cifra sigue siendo del negocio.
create function empleo.olvidar_la_respuesta() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
begin
  -- Sella como el sistema: quien lo pide acaba de pedir que la olviden.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  insert into control.respuesta_del_negocio as r (negocio_id, fecha_de_la_medida, olvidado_en)
    -- La hora de ahora y no la del inicio: quien postuló mientras esto esperaba un candado también queda antes.
    values (new.tenant_id, (pg_catalog.now() at time zone 'UTC')::date, pg_catalog.clock_timestamp())
    on conflict (negocio_id) do update
      set porcentaje = null, dias = null, es_rapida = false, olvidado_en = excluded.olvidado_en;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$$;
comment on function empleo.olvidar_la_respuesta() is 'Al borrar la dirección de un local (RF-TAL-16) vacía la cifra de cómo responde el negocio (RF-TAL-65) y anota desde cuándo: lo postulado hasta entonces ya no vuelve a contar.';
select nucleo.preparar_puerta('empleo.olvidar_la_respuesta()');
-- Corren por orden de nombre: después de olvidado_en_talento, que traba y cierra los avisos.
create trigger olvidado_y_su_respuesta after update of olvidado_en on nucleo.establecimiento
  for each row when (old.olvidado_en is null and new.olvidado_en is not null)
  execute function empleo.olvidar_la_respuesta();
alter table nucleo.establecimiento enable always trigger olvidado_y_su_respuesta;

-- Las direcciones que se borraron antes de esta migración: lo de entonces tampoco vuelve a contar.
insert into control.respuesta_del_negocio (negocio_id, fecha_de_la_medida, olvidado_en)
  select l.tenant_id, (pg_catalog.now() at time zone 'UTC')::date - 1, pg_catalog.max(l.olvidado_en)
    from nucleo.establecimiento l where l.olvidado_en is not null group by l.tenant_id;

-- ---------------------------------------------------------------------------
-- Bloquear deja escrito cómo terminó lo que ya había terminado (RF-TAL-13)
-- ---------------------------------------------------------------------------
-- Retirarse de un aviso que ya terminó escribe que terminó y cuándo; bloquear no
-- escribía nada, y al renovarse el aviso esa hora se perdía: la cifra subía con quien
-- bloqueó y no con quien se retiró. Desde aquí los dos lo escriben. Que lo escriba
-- también renovar, para todos, es de R8 (T28).
create function empleo.fijar_al_bloquear() returns trigger
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_fila record;
begin
  -- Lo que se toca es de quien bloquea, con su contexto: sin otra puerta. En orden de id, ya con su candado.
  for v_fila in
    select p.id, empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as lectura,
           case when a.corregir_hasta is not null and a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta
                else a.vence_en end as termino_en
      from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
     where p.cuenta_id = new.cuenta_id and p.negocio_id = new.negocio_id
       and p.situacion = 'enviada' and p.estado = 'activo'
     order by p.id for update of p
  loop
    continue when v_fila.lectura not in ('aviso_cerrado', 'aviso_vencido');
    update empleo.postulacion set situacion = v_fila.lectura where id = v_fila.id;
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
      values (nucleo.uuid_nuevo(), v_fila.id, new.cuenta_id, v_fila.lectura, 'aviso', v_fila.termino_en);
  end loop;
  return null;
end
$$;
comment on function empleo.fijar_al_bloquear() is 'Al bloquear a un negocio, las postulaciones de esa persona a él que ya se leían cerradas o vencidas quedan escritas así, con la hora en que su aviso terminó, como al retirarse (empleo.retirar_postulacion_de). La persona ya lo leía; el negocio no ve nada nuevo. Sin esto, la cifra de cómo responde el negocio diría si alguien lo bloqueó o se retiró cuando el aviso se renueva (RF-TAL-13, RF-TAL-65).';
select nucleo.preparar_puerta('empleo.fijar_al_bloquear()');
create trigger fijar_lo_terminado after insert on empleo.bloqueo
  for each row execute function empleo.fijar_al_bloquear();
alter table empleo.bloqueo enable always trigger fijar_lo_terminado;
