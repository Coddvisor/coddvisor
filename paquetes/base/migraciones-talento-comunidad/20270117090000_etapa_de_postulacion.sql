-- R41 de Talento, T1 (RF-TAL-49, RF-TAL-21). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa.
--
-- El negocio ve a quienes postularon en una sola lista, mezclados los que ya
-- respondió con los que no. Aquí cada postulación dice en qué etapa está, según
-- lo que el negocio respondió. La etapa se calcula en un solo lugar, al leer: un
-- aviso vence sin que nada escriba, y una columna guardada quedaría vieja.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.etapa_de_postulacion(p_a_la_vista text, p_entrevista text) returns text
  language plpgsql immutable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  -- Sin else a propósito: una situación nueva sin etapa falla (20000) en vez de esconder a alguien.
  case
    when p_a_la_vista = 'enviada' then return 'nuevos';
    when p_a_la_vista = 'me_interesa' then
      case
        when p_entrevista in ('propuesta', 'aceptada', 'realizada') then return 'entrevista';
        when p_entrevista in ('cancelada', 'olvidada') or p_entrevista is null then return 'me_interesan';
      end case;
    when p_a_la_vista in ('para_la_proxima', 'esta_vez_no') then return p_a_la_vista;
    when p_a_la_vista in ('aviso_cerrado', 'aviso_vencido') then return 'cerradas';
    -- Lo que el negocio no ve no está en ninguna etapa.
    when p_a_la_vista in ('retirada', 'olvidada') or p_a_la_vista is null then return null;
  end case;
end
$$;
comment on function empleo.etapa_de_postulacion(text, text) is 'En qué etapa de Postulantes está una postulación (RF-TAL-49), por cómo se lee hoy (empleo.postulacion_a_la_vista) y la situación de su última entrevista: nuevos, me_interesan, entrevista (Me interesa con la última propuesta, aceptada o realizada), para_la_proxima, esta_vez_no o cerradas (esperaba y el aviso terminó). Vacía si el negocio no la ve. Es el único lugar que lo decide: depende solo de lo que el negocio respondió, de su entrevista y de si el aviso terminó (RF-TAL-21). Una situación que no conoce, de la postulación o de la entrevista, falla con 20000. La aplicación no la ejecuta.';

-- reemplaza: empleo.ultima_entrevista (20261210090000_empleo_entrevista_y_conversacion.sql). Misma firma. La vigente (propuesta o aceptada, una como máximo) va primero: propuesta_en es la hora en que empezó la operación, y una que se propuso y canceló mientras otra esperaba podía quedar como la última, con la vigente escondida detrás.
create or replace function empleo.ultima_entrevista(p_postulacion uuid) returns empleo.entrevista
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select e.* from empleo.entrevista e
    where e.postulacion_id = p_postulacion and e.estado = 'activo'
    order by (e.situacion in ('propuesta', 'aceptada')) desc, e.propuesta_en desc, e.id desc
    limit 1
  $$;

create function empleo.postulaciones_con_etapa(p_negocio uuid, p_aviso uuid, p_etapa text, p_desde timestamptz,
                                               p_desde_id uuid, p_limite integer)
  returns table (id uuid, etapa text, a_la_vista text, enviada_en timestamptz)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
begin
  return query
    -- Cómo se lee cada situación depende del aviso, no de la persona: se calcula una vez por situación y no por
    -- fila. Con 10,000 postulaciones, por fila pasaba de 200 ms.
    with lecturas as materialized (
      select s.situacion, v.a_la_vista, empleo.etapa_de_postulacion(v.a_la_vista, null) as etapa
      from (select distinct p.situacion from empleo.postulacion p where p.aviso_publicado_id = p_aviso) s
      join empleo.aviso_publicado a on a.id = p_aviso
      -- Lo eliminado no lo ve el negocio (empleo.la_ve_el_negocio, abajo): aquí todo se lee como activo.
      cross join lateral (select empleo.postulacion_a_la_vista(s.situacion, 'activo', a.vence_en, a.corregir_hasta)
                            as a_la_vista) v
    )
    select p.id, x.etapa, l.a_la_vista, p.enviada_en
    from empleo.postulacion p
    join lecturas l on l.situacion = p.situacion
    -- La última entrevista solo cambia la etapa de quien está en Me interesa: en las demás no se busca. Es la de
    -- empleo.ultima_entrevista, escrita aquí: llamarla por fila revisaba la puerta firmada en cada una, y un aviso
    -- con 10,000 y muchas entrevistas pasaba de un segundo. Una prueba compara las dos.
    cross join lateral (
      select case when l.a_la_vista = 'me_interesa'
                  then empleo.etapa_de_postulacion(l.a_la_vista, (
                         select e.situacion from empleo.entrevista e
                         where e.postulacion_id = p.id and e.estado = 'activo'
                         order by (e.situacion in ('propuesta', 'aceptada')) desc, e.propuesta_en desc, e.id desc
                         limit 1))
                  else l.etapa end as etapa) x
    where p.aviso_publicado_id = p_aviso
      and (p_desde is null or (p.enviada_en, p.id) < (p_desde, p_desde_id))
      -- Si el negocio la ve es lo que más cuesta: se pregunta solo por las de la etapa pedida. En un «and», la base
      -- lo preguntaba por todas al recorrer la tabla, antes de saber su etapa.
      and case when p_etapa is null or x.etapa = p_etapa then empleo.la_ve_el_negocio(p_negocio, p) else false end
    order by p.enviada_en desc, p.id desc
    limit p_limite;
end
$$;
comment on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) is 'Las postulaciones de un aviso que ve el negocio (empleo.la_ve_el_negocio), cada una con cómo se lee hoy y su etapa (empleo.etapa_de_postulacion), de la más reciente a la más antigua (RF-TAL-21): todas o las de una etapa, desde la que se diga (su envío y su id) y hasta el límite, o sin él. De aquí salen la lista (empleo.postulaciones_del_aviso) y las cantidades (empleo.postulantes_por_etapa), así que no se contradicen. Sin datos de la persona. La llaman esas dos puertas, con la puerta de su negocio abierta; la aplicación no la ejecuta.';

revoke all on function empleo.etapa_de_postulacion(text, text) from public;
revoke all on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) from public;
grant execute on function empleo.etapa_de_postulacion(text, text) to coddvisor_puertas_empleo;
grant execute on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) to coddvisor_puertas_empleo;
