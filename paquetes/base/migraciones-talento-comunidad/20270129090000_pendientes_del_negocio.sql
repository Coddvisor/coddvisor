-- R51 de Talento, T2 y T3 (RF-TAL-58, RF-TAL-39). Plan:
-- arquitectura/talento/rondas/r51-inicio-del-negocio, decisiones 1 y 2.
--
-- El Inicio del negocio dice cuántas personas esperan, cuántas le escribieron y
-- cuántas postularon en todos sus avisos, y hasta cuándo conviene responder.
-- Son los mismos números de Mis avisos: los cuenta una sola función interna, y
-- las dos puertas la llaman. Así las dos pantallas no se contradicen.
--
-- reemplaza: empleo.lo_que_espera_al_negocio(uuid[]), de 20270119120700 (R43). Pide sus números a empleo.cuentas_de_avisos en vez de contarlos aquí. Lo que recibe, lo que devuelve, su tope de 200 y sus permisos no cambian.
--
-- No hay tabla ni columna nueva.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.cuentas_de_avisos(p_negocio uuid, p_avisos uuid[])
  returns table (aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer,
                 primera_vence_en timestamptz)
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select v.id, e.cuantas,
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio
              -- Va aparte, aunque la_ve_el_negocio ya mire el estado: usa el índice postulacion_me_interesa y
              -- se salta lo ya terminado antes de revisar si el negocio lo ve.
              and p.situacion = 'me_interesa' and p.estado = 'activo'
              and (select m.quien from empleo.mensaje m
                   where m.postulacion_id = p.id and m.estado = 'activo'
                   order by m.escrito_en desc, m.id desc limit 1) = 'persona'
              and empleo.la_ve_el_negocio(p_negocio, p)),
           -- El total de la lista. La condición de empleo.la_ve_el_negocio va escrita aquí, a sabiendas: llamarla
           -- por cada postulación haría Mis avisos más lento con cada respuesta. Si una cambia, cambia la otra:
           -- lo-que-espera-al-negocio.test.ts compara este total con la lista en cada forma de salir de ella.
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio and p.estado = 'activo'
              and p.situacion not in ('retirada', 'olvidada') and p.quitada_en is null
              and not exists (select 1 from control.revision_del_equipo r
                              where r.negocio_id = p_negocio and r.aviso_id = p.aviso_publicado_id
                                and r.situacion = 'retirada_por_el_equipo'
                                and r.numero_de_version_retirada >= p.numero_de_version_del_aviso)
              and not exists (select 1 from empleo.bloqueo b
                              where b.cuenta_id = p.cuenta_id and b.negocio_id = p_negocio and b.estado = 'activo')),
           e.primera_vence_en
    from pg_catalog.unnest(p_avisos) v (id)
    -- La misma consulta que cuenta y cierra al cerrar el aviso (R8): los dos números no pueden diferir.
    cross join lateral (
      select pg_catalog.count(*)::integer as cuantas, pg_catalog.min(p.vence_en) as primera_vence_en
      from empleo.esperan_respuesta(p_negocio, v.id, pg_catalog.now()) x
      join empleo.postulacion p on p.id = x.id
      where x.la_ve) e
  $$;
comment on function empleo.cuentas_de_avisos(uuid, uuid[]) is 'Por cada aviso: cuántas postulaciones esperan su primera respuesta (empleo.esperan_respuesta), en cuántas conversaciones de Me interesa el último mensaje es de la persona, cuántas postularon (el total de la lista) y cuándo cumple sus días sin respuesta la primera que espera (empleo.postulacion.vence_en). Cuenta solo lo que ve el negocio (empleo.la_ve_el_negocio). Es la única cuenta: la usan empleo.lo_que_espera_al_negocio (Mis avisos, RF-TAL-39) y empleo.pendientes_del_negocio (Inicio, RF-TAL-58), con la puerta de su negocio abierta y los avisos que ya revisaron. No mira de quién es el aviso ni el permiso. La aplicación no la ejecuta.';
revoke all on function empleo.cuentas_de_avisos(uuid, uuid[]) from public;
grant execute on function empleo.cuentas_de_avisos(uuid, uuid[]) to coddvisor_puertas_empleo;

create or replace function empleo.lo_que_espera_al_negocio(p_avisos uuid[])
  returns table (aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer)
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
    select c.aviso_id, c.esperan_respuesta, c.le_escribieron, c.postularon
    from empleo.cuentas_de_avisos(v_tenant, v_avisos) c;
  perform nucleo.cerrar_puerta();
end
$$;

create function empleo.pendientes_del_negocio()
  returns table (aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer,
                 primera_vence_en timestamptz, termina_en timestamptz)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_locales uuid[];
  v_avisos uuid[];
begin
  perform empleo.revisar_contexto();
  -- Los locales activos, los mismos de Mis avisos. El permiso se pregunta una vez por local.
  v_locales := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.estado = 'activo'
      and identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  v_avisos := array(
    select a.id from empleo.aviso a
    where a.tenant_id = v_tenant and a.estado = 'activo' and a.establecimiento_id = any (v_locales));
  perform nucleo.abrir_puerta('empleo.pendientes_del_negocio');
  return query
    select c.aviso_id, c.esperan_respuesta, c.le_escribieron, c.postularon, c.primera_vence_en,
           -- Lo que llegue antes: su vencimiento o, si se cerró para corregirlo, el final de ese plazo.
           least(p.vence_en, p.corregir_hasta)
    from empleo.cuentas_de_avisos(v_tenant, v_avisos) c
    join empleo.aviso_publicado p on p.id = c.aviso_id
    where c.postularon > 0;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.pendientes_del_negocio() is 'Lo que dice el Inicio del negocio (RF-TAL-58) de cada aviso con alguna postulación, en todos los locales activos donde la cuenta revisa postulantes (RF-TAL-18): los tres números de empleo.lo_que_espera_al_negocio, contados por la misma función, cuándo cumple sus días sin respuesta la primera que espera (vacío si nadie espera; puede haber pasado, y todavía se le responde) y cuándo termina el aviso: su vencimiento o el final de su plazo para corregirlo, lo que llegue antes. Sin tope de avisos. Ni nombres, ni ids de postulaciones. No abre, no anota y no gasta lecturas (RF-TAL-10).';
select nucleo.preparar_puerta('empleo.pendientes_del_negocio()');
grant execute on function empleo.pendientes_del_negocio() to coddvisor_app;

-- El comentario de la condición dice dónde está su copia: quien la cambie se entera.
comment on function empleo.la_ve_el_negocio(uuid, empleo.postulacion) is 'Si el negocio ve una postulación a un aviso suyo: ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de una versión que el equipo retiró (RF-TAL-17), ni de una persona que lo bloqueó (RF-TAL-13). Es la condición de toda lista o cuenta de postulaciones del negocio: una nueva la usa en vez de repetirla, o la cuenta delataría el bloqueo. Hay una sola copia, a sabiendas y por velocidad: el total de empleo.cuentas_de_avisos (RF-TAL-51). Si cambia aquí, cambia allá. No dice de quién es el aviso: eso lo filtra quien la llama, con la puerta firmada abierta. La usan las puertas; la aplicación no la ejecuta.';
