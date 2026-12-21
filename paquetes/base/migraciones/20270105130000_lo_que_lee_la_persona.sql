-- R8 de Talento, solicitud 2, T14 (RF-TAL-23). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, filas A y M.
--
-- Lo que lee la persona. Mis postulaciones y el detalle de una postulación
-- devuelven, además de la situación guardada, cómo se lee hoy
-- (empleo.postulacion_a_la_vista) y, si el negocio está corrigiendo el aviso,
-- hasta cuándo puede volver a publicarlo (corregir_hasta). Si ocupa cupo se
-- calcula con la misma regla que empleo.cupo_ocupado: la pantalla y postular
-- no pueden decir dos cosas.
--
-- La situación guardada sigue en su columna: la web aprende las lecturas
-- nuevas en la solicitud 5 de R8, y hasta entonces lee lo que leía.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- contraer: empleo.mis_postulaciones cambia lo que devuelve (dos columnas
-- más), y PostgreSQL no cambia el tipo de una función sin quitarla. Se crea
-- otra vez con la misma firma en esta migración; nadie queda sin ella al
-- terminar la transacción.
drop function empleo.mis_postulaciones(uuid, integer);

create function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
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
    where p.cuenta_id = v_cuenta and p.estado = 'activo'
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23).';
select nucleo.preparar_puerta('empleo.mis_postulaciones(uuid, integer)');
grant execute on function empleo.mis_postulaciones(uuid, integer) to coddvisor_app;

-- reemplaza: empleo.mi_postulacion (20261228110000_nombres_que_dicen_que_guardan.sql). Suma situacionALaVista y corregirHasta, y ocupaCupo sigue la regla de empleo.cupo_ocupado (RF-TAL-23). Lo demás es igual.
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
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo, cómo se lee hoy (empleo.postulacion_a_la_vista) y hasta cuándo se corrige su aviso si el negocio lo está corrigiendo (RF-TAL-23), si ocupa cupo (la regla de empleo.cupo_ocupado), si se puede retirar (del catálogo empleo.transicion), la situación y el momento de su última entrevista, las últimas 20 veces que el negocio vio su celular y cuántas fueron, si silenció la conversación, si bloqueó al negocio y su línea de tiempo. La de otra persona no existe para ella (CV043). Nunca el número de la cuenta ni qué integrante vio el celular.';
