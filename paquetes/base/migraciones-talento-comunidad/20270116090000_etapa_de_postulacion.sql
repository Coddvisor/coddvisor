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
      return case when p_entrevista in ('propuesta', 'aceptada', 'realizada') then 'entrevista' else 'me_interesan' end;
    when p_a_la_vista in ('para_la_proxima', 'esta_vez_no') then return p_a_la_vista;
    when p_a_la_vista in ('aviso_cerrado', 'aviso_vencido') then return 'cerradas';
    -- Lo que el negocio no ve no está en ninguna etapa.
    when p_a_la_vista in ('retirada', 'olvidada') or p_a_la_vista is null then return null;
  end case;
end
$$;
comment on function empleo.etapa_de_postulacion(text, text) is 'En qué etapa de Postulantes está una postulación (RF-TAL-49), por cómo se lee hoy (empleo.postulacion_a_la_vista) y la situación de su última entrevista: nuevos, me_interesan, entrevista (Me interesa con la última propuesta, aceptada o realizada), para_la_proxima, esta_vez_no o cerradas (esperaba y el aviso terminó). Vacía si el negocio no la ve. Es el único lugar que lo decide: depende solo de lo que el negocio respondió, de su entrevista y de si el aviso terminó (RF-TAL-21). Una situación que no conoce falla con 20000. La aplicación no la ejecuta.';

create function empleo.postulaciones_con_etapa(p_negocio uuid, p_aviso uuid, p_etapa text, p_desde timestamptz,
                                               p_desde_id uuid, p_limite integer)
  returns table (id uuid, etapa text, a_la_vista text, enviada_en timestamptz)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
begin
  return query
    select x.id, x.etapa, x.a_la_vista, x.enviada_en
    from (
      select p.id, v.a_la_vista, p.enviada_en,
             -- La última entrevista solo cambia la etapa de quien está en Me interesa: en las demás no se busca.
             empleo.etapa_de_postulacion(v.a_la_vista,
               case when v.a_la_vista = 'me_interesa' then (empleo.ultima_entrevista(p.id)).situacion end) as etapa
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      cross join lateral (select empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
                            as a_la_vista) v
      where p.aviso_publicado_id = p_aviso and empleo.la_ve_el_negocio(p_negocio, p)
        and (p_desde is null or (p.enviada_en, p.id) < (p_desde, p_desde_id))
      order by p.enviada_en desc, p.id desc
      -- Separa la etapa de su filtro: se calcula una vez por fila, en orden, y se deja de leer al llegar al límite.
      offset 0
    ) x
    where p_etapa is null or x.etapa = p_etapa
    order by x.enviada_en desc, x.id desc
    limit p_limite;
end
$$;
comment on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) is 'Las postulaciones de un aviso que ve el negocio (empleo.la_ve_el_negocio), cada una con cómo se lee hoy y su etapa (empleo.etapa_de_postulacion), de la más reciente a la más antigua (RF-TAL-21): todas o las de una etapa, desde la que se diga (su envío y su id) y hasta el límite, o sin él. De aquí salen la lista (empleo.postulaciones_del_aviso) y las cantidades (empleo.postulantes_por_etapa), así que no se contradicen. Sin datos de la persona. La llaman esas dos puertas, con la puerta de su negocio abierta; la aplicación no la ejecuta.';

revoke all on function empleo.etapa_de_postulacion(text, text) from public;
revoke all on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) from public;
grant execute on function empleo.etapa_de_postulacion(text, text) to coddvisor_puertas_empleo;
grant execute on function empleo.postulaciones_con_etapa(uuid, uuid, text, timestamptz, uuid, integer) to coddvisor_puertas_empleo;
