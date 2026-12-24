-- R41 de Talento, T2 (RF-TAL-10, RF-TAL-49, RF-TAL-21). Plan:
-- arquitectura/talento/rondas/r41-postulantes-por-etapa.
--
-- La lista de quienes postulan no decía ningún nombre, tampoco el de quien el
-- negocio ya abrió: para saber cuál era cada quien había que abrirla otra vez, y
-- otro día eso gasta otra lectura. Ahora dice el nombre de lo ya abierto, y de
-- nadie más. Dice también en qué etapa está cada una, y se puede pedir una sola.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- contraer: empleo.postulaciones_del_aviso suma un dato optativo (la etapa) y tres columnas al final, y eso no se puede reemplazar: se elimina y se crea otra vez con los mismos permisos. El servidor de antes la llama con tres datos y arma su respuesta campo por campo: con esta sigue funcionando. Un pedido suyo que justo cruce el cambio puede fallar una vez; es una lectura, y volver a pedirla funciona.
drop function empleo.postulaciones_del_aviso(uuid, uuid, integer);
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer, p_etapa text default null)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer,
                 entrevista_situacion text, entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text,
                 etapa text, nombre text, se_puede_responder boolean)
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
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
             and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id)
    from empleo.postulaciones_con_etapa(v_tenant, p_aviso, p_etapa, v_desde, p_cursor,
           least(greatest(coalesce(p_limite, 50), 1), 50)) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local (CV044): todas o las de una etapa (empleo.etapa_de_postulacion; 22023 si no existe), las más recientes primero, hasta 50 por vez desde el cursor (el id de la última que vio; 22023 si no es de este aviso). Cada una con la situación guardada y cómo se lee hoy (empleo.postulacion_a_la_vista), su etapa, el momento de su última entrevista (realizada si era aceptada y su hora ya pasó) y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093). De la persona entrega solo el nombre, y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10): ni el resto de su copia, ni el celular, ni la dirección, ni la cuenta. se_puede_responder dice si empleo.responder la aceptaría: su vista está anotada, no es de quien mira y le queda un toque (empleo.pasos_del_negocio). No gasta lecturas ni anota vistas. No muestra lo que el negocio no ve (empleo.la_ve_el_negocio): lo retirado, lo olvidado, lo de quien lo bloqueó y lo de un aviso que retiró el equipo.';
select nucleo.preparar_puerta('empleo.postulaciones_del_aviso(uuid, uuid, integer, text)');
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer, text) to coddvisor_app;
