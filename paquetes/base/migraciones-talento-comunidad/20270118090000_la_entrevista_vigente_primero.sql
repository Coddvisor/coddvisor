-- R41 de Talento, T5 (RF-TAL-49, RF-TAL-14). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa.
--
-- Dos cosas que halló la revisión adversaria de la solicitud 745, que se unió
-- antes de tenerlas. La primera: con muchas entrevistas, las etapas de un aviso
-- grande tardaban más de un segundo. La segunda: una entrevista vigente podía
-- quedar escondida detrás de otra ya cancelada.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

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

-- reemplaza: empleo.postulaciones_con_etapa (20270117090000_etapa_de_postulacion.sql). Misma firma. La última entrevista (la vigente primero) se busca con su índice en la misma consulta, sin llamar a empleo.ultima_entrevista en cada fila.
create or replace function empleo.postulaciones_con_etapa(p_negocio uuid, p_aviso uuid, p_etapa text, p_desde timestamptz,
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
