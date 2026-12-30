-- R41 de Talento, T18 (RF-TAL-49, RF-TAL-10, RF-TAL-12). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa, decisiones 9 y 10.
--
-- La tarjeta de Postulantes lleva un botón por cada respuesta que queda, y de
-- quien el negocio ya abrió dice además su distrito y sus años de experiencia.
-- Antes, la lista decía solo si se podía responder, y de la persona, el nombre.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- contraer: empleo.postulaciones_del_aviso y empleo.postulantes_por_etapa suman tres columnas al final, y eso no se puede reemplazar: se eliminan y se crean otra vez con los mismos permisos. El servidor de antes las llama igual y lee sus columnas por su nombre: sigue funcionando.
drop function empleo.postulaciones_del_aviso(uuid, uuid, integer, text);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer, p_etapa text default null)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text,
                 etapa text, nombre text, se_puede_responder boolean,
                 pasos jsonb, distrito text, experiencia text)
  language plpgsql volatile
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
  select b.pais_codigo into v_pais from empleo.aviso_publicado b where b.id = p_aviso;
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  -- Una etapa que no existe no se confunde con una sin nadie.
  if p_etapa not in ('nuevos', 'me_interesan', 'entrevista', 'para_la_proxima', 'esta_vez_no', 'cerradas') then
    raise exception 'Esa etapa no existe' using errcode = '22023';
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  -- Se sigue desde su envío, que no cambia: sirve aunque ya haya pasado a otra etapa o se haya retirado.
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
    if not found then
      raise exception 'No se puede seguir desde una postulación que no es de este aviso' using errcode = '22023';
    end if;
  end if;
  -- De la persona, solo el nombre, el distrito y los años de experiencia, y solo si el negocio ya la abrió por
  -- empleo.leer_postulaciones, con su vista anotada (RF-TAL-10). No gasta lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           c.lo_abierto ->> 'nombre', pg_catalog.jsonb_array_length(t.pasos) > 0,
           t.pasos, v.distrito, c.lo_abierto ->> 'aniosDeExperiencia'
    from empleo.postulaciones_con_etapa(v_tenant, p_aviso, p_etapa, v_desde, p_cursor,
           least(greatest(coalesce(p_limite, 50), 1), 50)) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    -- La vista anotada, no solo su primera fecha: lo mismo que exige empleo.responder.
    cross join lateral (select not s.es_suya
        and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id) as abierta) a
    cross join lateral (select case when a.abierta then empleo.pasos_del_negocio(x.a_la_vista) else '[]'::jsonb end as pasos) t
    -- Lo único de la persona que sale de aquí, y solo si el negocio ya la abrió. La experiencia y el distrito son los que
    -- eligió de una lista: lo que escribió a mano se lee en la ficha, porque puede traer un número o un nombre.
    cross join lateral (select case when a.abierta then p.copia end as lo_abierto) c
    cross join lateral (select case when c.lo_abierto ->> 'distrito' in (
        select d.nombre_a_la_vista from nucleo.division_territorial d where d.pais_codigo = v_pais)
      then c.lo_abierto ->> 'distrito' end as distrito) v
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local (CV044): todas o las de una etapa (empleo.etapa_de_postulacion; 22023 si no existe), las más recientes primero, hasta 50 por vez desde el cursor (el id de la última que vio; 22023 si no es de este aviso). Cada una con la situación guardada y cómo se lee hoy (empleo.postulacion_a_la_vista), su etapa, el momento de su última entrevista (realizada si era aceptada y su hora ya pasó) y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093). De la persona entrega solo el nombre, y el distrito y los años de experiencia que eligió de una lista (lo escrito a mano va vacío), y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10): ni el resto de su copia, ni el celular, ni la dirección, ni la cuenta. pasos son los toques que le quedan, los mismos de empleo.seguimiento_de_postulacion, y se_puede_responder dice si hay alguno: su vista está anotada, no es de quien mira y le queda un toque (empleo.pasos_del_negocio). No gasta lecturas ni anota vistas. No muestra lo que el negocio no ve (empleo.la_ve_el_negocio): lo retirado, lo olvidado, lo de quien lo bloqueó y lo de un aviso que retiró el equipo.';
select nucleo.preparar_puerta('empleo.postulaciones_del_aviso(uuid, uuid, integer, text)');
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) to coddvisor_app;

drop function empleo.postulantes_por_etapa(uuid, integer);
create function empleo.postulantes_por_etapa(p_aviso uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text,
                 etapa text, nombre text, se_puede_responder boolean, cuantas integer,
                 pasos jsonb, distrito text, experiencia text)
  language plpgsql volatile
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
  select b.pais_codigo into v_pais from empleo.aviso_publicado b where b.id = p_aviso;
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulantes_por_etapa');
  -- Las mismas columnas y las mismas reglas que empleo.postulaciones_del_aviso. De la persona, solo el
  -- nombre, el distrito y los años de experiencia, y solo si el negocio ya la abrió por empleo.leer_postulaciones, con su
  -- vista anotada (RF-TAL-10).
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           c.lo_abierto ->> 'nombre', pg_catalog.jsonb_array_length(t.pasos) > 0,
           x.cuantas, t.pasos, v.distrito, c.lo_abierto ->> 'aniosDeExperiencia'
    from (
      select t.id, t.etapa, t.a_la_vista,
             pg_catalog.row_number() over (partition by t.etapa order by t.enviada_en desc, t.id desc) as lugar,
             (pg_catalog.count(*) over (partition by t.etapa))::integer as cuantas
      from empleo.postulaciones_con_etapa(v_tenant, p_aviso, null, null, null, null) t
    ) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    -- La vista anotada, no solo su primera fecha: lo mismo que exige empleo.responder.
    cross join lateral (select not s.es_suya
        and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id) as abierta) a
    cross join lateral (select case when a.abierta then empleo.pasos_del_negocio(x.a_la_vista) else '[]'::jsonb end as pasos) t
    -- Lo único de la persona que sale de aquí, y solo si el negocio ya la abrió. La experiencia y el distrito son los que
    -- eligió de una lista: lo que escribió a mano se lee en la ficha, porque puede traer un número o un nombre.
    cross join lateral (select case when a.abierta then p.copia end as lo_abierto) c
    cross join lateral (select case when c.lo_abierto ->> 'distrito' in (
        select d.nombre_a_la_vista from nucleo.division_territorial d where d.pais_codigo = v_pais)
      then c.lo_abierto ->> 'distrito' end as distrito) v
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where x.lugar <= least(greatest(coalesce(p_limite, 50), 1), 50)
    order by x.etapa, p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulantes_por_etapa(uuid, integer) is 'Quienes postulan a un aviso del negocio abierto (CV043 si no es suyo), agrupados por etapa (RF-TAL-49), para quien puede revisar en su local (CV044): las primeras de cada etapa, hasta 50, las más recientes primero (RF-TAL-21), y en cuantas, las que tiene esa etapa en total. Una etapa sin nadie no trae filas. Trae lo mismo de cada una que empleo.postulaciones_del_aviso, con las mismas reglas: de la persona, solo el nombre, el distrito y los años de experiencia de lo que el negocio ya abrió (RF-TAL-10). Lo que sigue de una etapa se pide a esa función, desde la última que se vio. Las filas y las cantidades salen de una sola sentencia. No gasta lecturas ni anota vistas, y lo que el negocio no ve no se cuenta (empleo.la_ve_el_negocio): la cantidad de nuevos es la que dice Mis avisos (empleo.lo_que_espera_al_negocio).';
select nucleo.preparar_puerta('empleo.postulantes_por_etapa(uuid, integer)');
grant execute on function empleo.postulantes_por_etapa(uuid, integer) to coddvisor_app;
