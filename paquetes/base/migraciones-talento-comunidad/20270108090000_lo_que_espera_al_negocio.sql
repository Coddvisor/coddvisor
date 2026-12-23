-- R30 de Talento, T1 (RF-TAL-39). Plan:
-- arquitectura/talento/rondas/r30-enterarse-a-tiempo.
--
-- Mis avisos no dice quién espera al negocio: hay que abrir cada aviso para
-- enterarse. Esta puerta cuenta, por aviso, las dos cosas que esperan: quien
-- postuló y no tiene respuesta, y quien escribió lo último en su conversación.
--
-- Cuenta con la misma condición de la lista (empleo.la_ve_el_negocio, R28): lo
-- que la lista no muestra no suma aquí, o el número delataría un bloqueo. Lo
-- que ya se lee cerrado (el aviso venció o se cerró) tampoco espera: el negocio
-- ya no puede responderlo (CV094).
--
-- Recibe los avisos que la pantalla ya trajo, no todos los del negocio: cuando
-- Mis avisos vaya por páginas (R31), cada página pide solo los suyos.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.lo_que_espera_al_negocio(p_avisos uuid[])
  returns table (aviso_id uuid, esperan_respuesta integer, le_escribieron integer)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedidos uuid[];
  v_locales uuid[];
  v_avisos uuid[];
begin
  perform empleo.revisar_contexto();
  v_pedidos := array(select distinct x from pg_catalog.unnest(p_avisos) x where x is not null);
  if pg_catalog.cardinality(v_pedidos) > 200 then
    raise exception 'Se cuentan hasta 200 avisos por vez' using errcode = '22023';
  end if;
  -- Un aviso de otro negocio, o de un local donde no revisa postulantes, no da
  -- error: no trae su fila. El permiso se pregunta una vez por local.
  v_locales := array(
    select l.id from (select distinct a.establecimiento_id as id from empleo.aviso a
                      where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo') l
    where identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  v_avisos := array(
    select a.id from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo'
      and a.establecimiento_id = any (v_locales));
  perform nucleo.abrir_puerta('empleo.lo_que_espera_al_negocio');
  return query
    select v.id,
           (pg_catalog.count(e.situacion) filter (where e.situacion = 'enviada'))::integer,
           (pg_catalog.count(e.situacion) filter (where e.situacion = 'me_interesa'))::integer
    from pg_catalog.unnest(v_avisos) v (id)
    left join lateral (
      select p.situacion
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.aviso_publicado_id = v.id and p.negocio_id = v_tenant
        -- Va aparte, aunque el case ya las descarte: así lo respondido se salta antes de revisar si el
        -- negocio lo ve, y Mis avisos no se pone más lento con cada respuesta que da.
        and p.situacion in ('enviada', 'me_interesa')
        and case p.situacion
              when 'enviada' then
                empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada'
              when 'me_interesa' then
                (select m.quien from empleo.mensaje m
                 where m.postulacion_id = p.id and m.estado = 'activo'
                 order by m.escrito_en desc, m.id desc limit 1) = 'persona'
              else false
            end
        and empleo.la_ve_el_negocio(v_tenant, p)
    ) e on true
    group by v.id;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.lo_que_espera_al_negocio(uuid[]) is 'Por cada aviso pedido del negocio abierto donde la cuenta revisa postulantes (RF-TAL-18, RF-TAL-39): cuántas postulaciones esperan su primera respuesta (enviadas que todavía se pueden responder) y en cuántas conversaciones de Me interesa el último mensaje es de la persona. Cuenta solo las que ve el negocio (empleo.la_ve_el_negocio), las mismas de empleo.postulaciones_del_aviso: retirar, olvidar, bloquear y el retiro del equipo dejan de contar a la vez que salen de la lista. Que la persona silencie no cambia nada. Un aviso ajeno, o de un local sin el permiso, no trae fila y no da error; uno sin nadie trae ceros. Hasta 200 avisos distintos por vez (22023). Solo dos números: ni nombres, ni ids de postulaciones. No abre, no anota y no gasta lecturas (RF-TAL-10).';
select nucleo.preparar_puerta('empleo.lo_que_espera_al_negocio(uuid[])');
grant execute on function empleo.lo_que_espera_al_negocio(uuid[]) to coddvisor_app;
