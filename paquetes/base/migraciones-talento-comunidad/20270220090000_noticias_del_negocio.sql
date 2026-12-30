-- R56 de Talento, T14 (RF-TAL-63, RF-TAL-10 y RF-TAL-18). Plan:
-- arquitectura/talento/rondas/r56-novedades, decisiones 6 y 8.
--
-- Lo que cambió en un negocio, para la campana y Novedades de quien trabaja en él.
-- Nada se guarda: sale de los pasos ya guardados.
--
-- 1. El primer nombre de quien postuló, en un solo lugar: lo usan Inicio y Novedades.
-- 2. La cuenta de quienes esperan y quienes escribieron, más rápida: la campana la pide en cada visita.
-- 3. Dos índices por negocio y fecha.
-- 4. La puerta.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.primer_nombre_a_la_vista(p_postulacion empleo.postulacion, p_cuenta uuid) returns text
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
    -- Solo la primera palabra (también si la separa un espacio de los que se pegan de otro lado), y solo de lo que el
    -- negocio ya abrió y no es de quien mira.
    select case when p_postulacion.vista_primera_en is not null and p_postulacion.cuenta_id is distinct from p_cuenta
                then (pg_catalog.regexp_match(p_postulacion.copia ->> 'nombre',
                       '[^\s\u00a0\u2007\u202f\u200b\u2060\ufeff]+'))[1]
           end
  $$;
comment on function empleo.primer_nombre_a_la_vista(empleo.postulacion, uuid) is 'La primera palabra del nombre de quien postuló, para un negocio que ya abrió esa postulación (RF-TAL-10). Vacía si no la abrió o si es de la cuenta que mira. No mira si el negocio todavía la ve: eso lo pregunta quien la llama, con empleo.la_ve_el_negocio. La usan empleo.proxima_entrevista_del_negocio y empleo.noticias_del_negocio.';
revoke all on function empleo.primer_nombre_a_la_vista(empleo.postulacion, uuid) from public;
grant execute on function empleo.primer_nombre_a_la_vista(empleo.postulacion, uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.proxima_entrevista_del_negocio(), de 20270210160000_proxima_entrevista_del_negocio.sql. Misma firma y misma respuesta. Pide el primer nombre a empleo.primer_nombre_a_la_vista.
create or replace function empleo.proxima_entrevista_del_negocio()
  returns table (dias integer, cuantas integer, inicia_en timestamptz, zona_horaria text, primer_nombre text)
  -- «stable», a propósito: lee con la foto de la sentencia que la llama, así Inicio entero es de un mismo momento.
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_locales uuid[];
  v_dias integer;
begin
  perform empleo.revisar_contexto();
  -- También los locales que ya no están: una entrevista por llamada sigue en pie, y la persona la espera (RF-TAL-16).
  v_locales := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  -- Con locales en países con distinto valor, el menor: el rótulo dice un solo número y vale para todos.
  select min(empleo.politica_de_hoy(m.pais_codigo, 'talento.dias_de_entrevistas_en_inicio')) into v_dias
    from nucleo.establecimiento l join nucleo.empresa m on m.tenant_id = l.tenant_id and m.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = any (v_locales);
  -- Sin un local donde revise, ninguna fila: no es cero, es que no lo ve (RF-TAL-18).
  if v_dias is null then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.proxima_entrevista_del_negocio');
  return query
    with proximas as materialized (
      select e.inicia_en, e.id, l.zona_horaria,
             empleo.primer_nombre_a_la_vista(p, v_cuenta) as primer_nombre
      from empleo.entrevista e
      -- El permiso va por el local de hoy del aviso, como en las listas; el huso, por el local de la entrevista.
      join empleo.postulacion p on p.id = e.postulacion_id
      join empleo.aviso a on a.tenant_id = v_tenant and a.id = p.aviso_publicado_id and a.estado = 'activo'
                         and a.establecimiento_id = any (v_locales)
      join nucleo.establecimiento l on l.tenant_id = v_tenant and l.id = e.establecimiento_id
      where e.negocio_id = v_tenant and e.situacion = 'aceptada' and e.estado = 'activo'
        and e.inicia_en > pg_catalog.now()
        -- Un tope holgado para el índice; el que vale es el de abajo, por el calendario del local.
        and e.inicia_en < pg_catalog.now() + pg_catalog.make_interval(days => v_dias + 2)
        and (e.inicia_en at time zone l.zona_horaria)::date
              - (pg_catalog.now() at time zone l.zona_horaria)::date <= v_dias
        and empleo.la_ve_el_negocio(v_tenant, p)
    ), primera as (
      select x.* from proximas x order by x.inicia_en, x.id limit 1
    )
    select v_dias, (select pg_catalog.count(*)::integer from proximas),
           f.inicia_en, f.zona_horaria, f.primer_nombre
    from (select 1) uno left join primera f on true;
  perform nucleo.cerrar_puerta();
end
$$;

-- reemplaza: empleo.cuentas_de_avisos(uuid, uuid[]), de 20270210150000_pendientes_del_negocio.sql. Misma firma y mismos números. Mira el último mensaje antes de preguntar si el negocio todavía ve la postulación: la campana la pide en cada visita.
create or replace function empleo.cuentas_de_avisos(p_negocio uuid, p_avisos uuid[])
 RETURNS TABLE(aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer, primera_vence_en timestamp with time zone)
 LANGUAGE sql
 STABLE
 set search_path = pg_catalog, pg_temp
AS $$
    select v.id, e.esperan,
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio
              -- Va aparte, aunque la_ve_el_negocio ya mire el estado: usa el índice postulacion_me_interesa y
              -- se salta lo ya terminado antes de revisar si el negocio lo ve.
              and p.situacion = 'me_interesa' and p.estado = 'activo'
              -- «case» fija el orden: si el negocio todavía la ve se pregunta solo donde el último mensaje es de la
              -- persona. Suelto, el planificador lo preguntaba primero por todas: 0.2 segundos con 10,000.
              and case when (select m.quien from empleo.mensaje m
                             where m.postulacion_id = p.id and m.estado = 'activo'
                             order by m.escrito_en desc, m.id desc limit 1) = 'persona'
                       then empleo.la_ve_el_negocio(p_negocio, p) else false end),
           e.postularon, e.primera_vence_en
    from pg_catalog.unnest(p_avisos) v (id)
    -- Si una enviada de este aviso todavía se lee enviada depende del aviso, no de la persona: se pregunta una vez
    -- por aviso, como en empleo.postulaciones_con_etapa. Un aviso que nunca salió no tiene fila: nadie espera.
    left join lateral (
      select empleo.postulacion_a_la_vista('enviada', 'activo', a.vence_en, a.corregir_hasta) = 'enviada' as abierto
      from empleo.aviso_publicado a where a.id = v.id) x on true
    cross join lateral (
      select pg_catalog.count(*)::integer as postularon,
             (pg_catalog.count(*) filter (where x.abierto and p.situacion = 'enviada'))::integer as esperan,
             pg_catalog.min(p.vence_en) filter (where x.abierto and p.situacion = 'enviada') as primera_vence_en
      from empleo.postulacion p
      where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio
        -- La condición de empleo.la_ve_el_negocio va escrita aquí, a sabiendas: llamarla por cada postulación
        -- tardaba 0.3 segundos con 20,000. Si una cambia, cambia la otra: lo-que-espera-al-negocio.test.ts compara
        -- estos números con la lista y con empleo.esperan_respuesta en cada forma de salir de ellas.
        and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada') and p.quitada_en is null
        and not exists (select 1 from control.revision_del_equipo r
                        where r.negocio_id = p_negocio and r.aviso_id = p.aviso_publicado_id
                          and r.situacion = 'retirada_por_el_equipo'
                          and r.numero_de_version_retirada >= p.numero_de_version_del_aviso)
        and not exists (select 1 from empleo.bloqueo b
                        where b.cuenta_id = p.cuenta_id and b.negocio_id = p_negocio and b.estado = 'activo')) e
  $$;

create index postulacion_evento_de_la_persona_al_negocio on empleo.postulacion_evento (negocio_id, ocurrido_en desc)
  where quien = 'persona' and hacia in ('entrevista_aceptada', 'entrevista_cancelada') and estado = 'activo';
create index revision_del_equipo_aprobadas on control.revision_del_equipo (negocio_id, resuelto_en desc)
  where situacion = 'aprobada' and estado = 'activo';

create function empleo.noticias_del_negocio(p_desde timestamptz, p_desde_id uuid, p_desde_tipo text,
                                            p_visto timestamptz, p_limite integer)
  returns table (tipo text, id uuid, aviso_id uuid, postulacion_id uuid, establecimiento_id uuid, puesto text,
                 primer_nombre text, cambia_nombre boolean, cambia_frase boolean, ocurrido_en timestamptz,
                 sin_leer boolean, visto_hasta timestamptz)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_desde timestamptz := pg_catalog.now()
    - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_de_novedades'));
  v_revisa uuid[];
  v_publica uuid[];
  v_administra boolean;
  v_visto timestamptz;
begin
  perform empleo.revisar_contexto();
  -- Los locales activos, los mismos de Mis avisos: cada fila lleva a una página que solo abre los de esos.
  v_revisa := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.estado = 'activo' and identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  v_publica := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.estado = 'activo' and identidad.tiene_permiso('talento.publicar_avisos', l.id));
  v_administra := identidad.administra_el_negocio();
  -- Lo visto es de la persona: se lee antes de abrir la puerta del negocio.
  v_visto := coalesce(p_visto,
    (select n.visto_hasta from empleo.novedades_vistas n where n.cuenta_id = v_cuenta and n.negocio_id = v_tenant),
    '-infinity');
  perform nucleo.abrir_puerta('empleo.noticias_del_negocio');
  return query
    with noticias as (
      -- El último paso de cada entrevista, si lo dio la persona.
      select v.hacia as tipo, e.id, a.id as aviso_id, v.postulacion_id, a.establecimiento_id, a.puesto,
             null::boolean as cambia_nombre, null::boolean as cambia_frase, v.ocurrido_en
      from empleo.postulacion_evento v
      join empleo.entrevista e on e.id = v.entrevista_id and e.negocio_id = v_tenant and e.estado = 'activo'
      -- Con otra respuesta después, la entrevista ya no dice nada.
      join empleo.postulacion p on p.id = v.postulacion_id and p.negocio_id = v_tenant and p.situacion = 'me_interesa'
      join empleo.aviso a on a.tenant_id = v_tenant and a.id = p.aviso_publicado_id and a.estado = 'activo'
                         and a.establecimiento_id = any (v_revisa)
      where v.negocio_id = v_tenant and v.quien = 'persona' and v.estado = 'activo'
        and v.hacia in ('entrevista_aceptada', 'entrevista_cancelada') and v.ocurrido_en > v_desde
        and case v.hacia when 'entrevista_aceptada' then e.situacion in ('aceptada', 'realizada')
                         else e.situacion = 'cancelada' and e.lado_que_cancelo = 'persona' end
      union all
      -- El aviso que el equipo aprobó, si hoy se ve: pausado por el RUC, manda «Por resolver». Si el negocio lo volvió a
      -- publicar después, ya no es lo que el equipo leyó. La última vez, si fueron varias.
      select 'aviso_aprobado', a.id, a.id, null, a.establecimiento_id, a.puesto, null, null,
             pg_catalog.max(r.resuelto_en)
      from control.revision_del_equipo r
      join empleo.aviso a on a.tenant_id = v_tenant and a.id = r.aviso_id and a.estado = 'activo'
                         and a.establecimiento_id = any (v_publica)
                         and a.situacion = 'publicado' and a.vence_en > pg_catalog.now()
                         and a.publicado_en <= r.resuelto_en
      where r.negocio_id = v_tenant and r.situacion = 'aprobada' and r.estado = 'activo' and r.resuelto_en > v_desde
      group by a.id, a.establecimiento_id, a.puesto
      union all
      -- Lo que el equipo decidió del nombre o la frase. Lo no aprobado, hasta que se guarda otra cosa, como en Mi
      -- negocio (empleo.mi_ficha): después, su motivo ya no se lee.
      select case c.situacion when 'aprobado' then 'ficha_aprobada' else 'ficha_no_aprobada' end, c.id,
             null, null, null, null, c.nombre is not null, c.frase is not null, c.resuelto_en
      from control.cambio_de_ficha c
      where v_administra and c.negocio_id = v_tenant and c.estado = 'activo'
        and c.situacion in ('aprobado', 'no_aprobado') and c.resuelto_en > v_desde
        and (c.situacion = 'aprobado'
             or (not exists (select 1 from control.cambio_de_ficha d
                             where d.negocio_id = v_tenant and (d.creado_en, d.id) > (c.creado_en, c.id))
                 and not exists (select 1 from empleo.ficha_del_negocio f
                                 where f.tenant_id = v_tenant and f.estado = 'activo' and f.actualizado_en > c.resuelto_en)))
    ), en_orden as materialized (
      select n.* from noticias n
      where p_desde is null or (n.ocurrido_en, n.id, n.tipo) < (p_desde, p_desde_id, p_desde_tipo)
      order by n.ocurrido_en desc, n.id desc, n.tipo desc
    )
    -- Si el negocio todavía ve la postulación, y si esa entrevista es la última que le propuso (con otra después, ya no
    -- dice nada), se pregunta al final y ya en orden: solo por las que se van a mostrar.
    select n.tipo, n.id, n.aviso_id, n.postulacion_id, n.establecimiento_id, n.puesto,
           (select empleo.primer_nombre_a_la_vista(p, v_cuenta) from empleo.postulacion p where p.id = n.postulacion_id),
           n.cambia_nombre, n.cambia_frase, n.ocurrido_en, n.ocurrido_en > v_visto, v_visto
    from en_orden n
    where n.postulacion_id is null
       or (n.id = (empleo.ultima_entrevista(n.postulacion_id)).id
           and (select empleo.la_ve_el_negocio(v_tenant, p) from empleo.postulacion p where p.id = n.postulacion_id))
    limit least(greatest(coalesce(p_limite, 20), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.noticias_del_negocio(timestamptz, uuid, text, timestamptz, integer) is 'Lo que cambió en el negocio abierto, para la cuenta que mira (RF-TAL-63), en los días de talento.dias_de_novedades, lo más nuevo primero. A quien revisa postulantes en el local del aviso: entrevista_aceptada o entrevista_cancelada, el último paso de la última entrevista de cada postulación en Me interesa, si lo dio la persona, con la primera palabra de su nombre según RF-TAL-10 (empleo.primer_nombre_a_la_vista); solo de postulaciones que el negocio todavía ve (empleo.la_ve_el_negocio). A quien publica en ese local: aviso_aprobado, si el aviso hoy se ve y el negocio no lo volvió a publicar después. A quien administra el negocio: ficha_aprobada o, mientras su motivo se lee en Mi negocio, ficha_no_aprobada, y si cambiaba el nombre o la frase, nunca su texto. Solo de los locales activos. id es la entrevista, el aviso o el cambio de la ficha. Por páginas, desde la fecha, el id y el tipo de la última fila; sin_leer compara con p_visto, que la página siguiente devuelve como vino en visto_hasta, o con lo que esa cuenta vio en ese negocio. Hasta 50. Sin negocio abierto, CV042. No abre, no anota y no gasta lecturas.';
select nucleo.preparar_puerta('empleo.noticias_del_negocio(timestamptz, uuid, text, timestamptz, integer)');
grant execute on function empleo.noticias_del_negocio(timestamptz, uuid, text, timestamptz, integer) to coddvisor_app;
