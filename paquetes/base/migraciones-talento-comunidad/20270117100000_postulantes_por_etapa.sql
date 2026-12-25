-- R41 de Talento, T3 (RF-TAL-49, RF-TAL-10, RF-TAL-21). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa.
--
-- Las columnas y las pestañas de Postulantes: las primeras de cada etapa y
-- cuántas hay en total. Las filas y las cantidades salen de una sola sentencia,
-- así que nunca se contradicen. Lo que sigue de una etapa lo entrega
-- empleo.postulaciones_del_aviso, desde la última que se vio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.postulantes_por_etapa(p_aviso uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text,
                 etapa text, nombre text, se_puede_responder boolean, cuantas integer)
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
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
           x.cuantas
    from (
      select t.id, t.etapa, t.a_la_vista,
             pg_catalog.row_number() over (partition by t.etapa order by t.enviada_en desc, t.id desc) as lugar,
             (pg_catalog.count(*) over (partition by t.etapa))::integer as cuantas
      from empleo.postulaciones_con_etapa(v_tenant, p_aviso, null, null, null, null) t
    ) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where x.lugar <= least(greatest(coalesce(p_limite, 50), 1), 50)
    order by x.etapa, p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulantes_por_etapa(uuid, integer) is 'Quienes postulan a un aviso del negocio abierto (CV043 si no es suyo), agrupados por etapa (RF-TAL-49), para quien puede revisar en su local (CV044): las primeras de cada etapa, hasta 50, las más recientes primero (RF-TAL-21), y en cuantas, las que tiene esa etapa en total. Una etapa sin nadie no trae filas. Trae lo mismo de cada una que empleo.postulaciones_del_aviso, con las mismas reglas: de la persona, solo el nombre de lo que el negocio ya abrió (RF-TAL-10). Lo que sigue de una etapa se pide a esa función, desde la última que se vio. Las filas y las cantidades salen de una sola sentencia. No gasta lecturas ni anota vistas, y lo que el negocio no ve no se cuenta (empleo.la_ve_el_negocio): la cantidad de nuevos es la que dice Mis avisos (empleo.lo_que_espera_al_negocio).';
select nucleo.preparar_puerta('empleo.postulantes_por_etapa(uuid, integer)');
grant execute on function empleo.postulantes_por_etapa(uuid, integer) to coddvisor_app;
