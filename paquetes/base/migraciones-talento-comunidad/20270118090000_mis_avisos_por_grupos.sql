-- R43 de Talento, T2 y T3 (RF-TAL-51, RF-TAL-39). Plan:
-- arquitectura/talento/rondas/r43-mis-avisos-como-la-maqueta.
--
-- Mis avisos se filtra por abiertos, por vencer y cerrados, y dice cuántas
-- personas postularon a cada aviso. Dos cosas le faltan a la base:
--
-- 1. Con cuántos días un aviso está «por vencer»: una política de Talento, con
--    fecha, junto a los días para corregir. El servidor la lee por una puerta
--    que da solo ese valor.
-- 2. El total de quienes postularon, en la puerta que ya cuenta quién espera.
-- No hay tabla ni columna nueva.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.politica
  add constraint politica_dias_por_vencer_desde_uno
    check (clave <> 'talento.dias_por_vencer' or valor >= 1);
comment on constraint politica_dias_por_vencer_desde_uno on empleo.politica is 'Un aviso está por vencer desde un día antes o más: con cero, ninguno lo estaría (RF-TAL-51).';
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje o talento.dias_por_vencer.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47).';
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_por_vencer', '2026-12-01', 5,
   'RF-TAL-51 y decisión 3 del plan de R43 de Talento, aprobado por FA el 23-dic-2026');

create function empleo.dias_por_vencer(p_pais_codigo text)
  returns integer
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_por_vencer') $$;
comment on function empleo.dias_por_vencer(text) is 'Con cuántos días o menos un aviso a la vista está «por vencer» en Mis avisos (RF-TAL-51): la política talento.dias_por_vencer que rige hoy en ese país. No lee nada de un negocio ni de una persona.';
select nucleo.preparar_puerta('empleo.dias_por_vencer(text)');
grant execute on function empleo.dias_por_vencer(text) to coddvisor_app;

-- contraer: empleo.lo_que_espera_al_negocio cambia lo que devuelve (una columna más, al final), y eso no se puede reemplazar: se elimina y se crea otra vez con la misma firma y los mismos permisos. El servidor de antes pide las suyas por su nombre y sigue funcionando.
drop function empleo.lo_que_espera_al_negocio(uuid[]);
create function empleo.lo_que_espera_al_negocio(p_avisos uuid[])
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
    select v.id,
           -- La misma consulta que cuenta y cierra al cerrar el aviso (R8): los dos números no pueden diferir.
           (select pg_catalog.count(*)::integer
            from empleo.esperan_respuesta(v_tenant, v.id, pg_catalog.now()) e where e.la_ve),
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = v_tenant
              -- Va aparte, aunque la_ve_el_negocio ya mire el estado: usa el índice postulacion_me_interesa y
              -- se salta lo ya terminado antes de revisar si el negocio lo ve.
              and p.situacion = 'me_interesa' and p.estado = 'activo'
              and (select m.quien from empleo.mensaje m
                   where m.postulacion_id = p.id and m.estado = 'activo'
                   order by m.escrito_en desc, m.id desc limit 1) = 'persona'
              and empleo.la_ve_el_negocio(v_tenant, p)),
           -- El total de la lista. La condición de empleo.la_ve_el_negocio va escrita aquí, a sabiendas: llamarla
           -- por cada postulación haría Mis avisos más lento con cada respuesta. Si una cambia, cambia la otra:
           -- lo-que-espera-al-negocio.test.ts compara este total con la lista en cada forma de salir de ella.
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = v_tenant and p.estado = 'activo'
              and p.situacion not in ('retirada', 'olvidada') and p.quitada_en is null
              and not exists (select 1 from control.revision_del_equipo r
                              where r.negocio_id = v_tenant and r.aviso_id = p.aviso_publicado_id
                                and r.situacion = 'retirada_por_el_equipo'
                                and r.numero_de_version_retirada >= p.numero_de_version_del_aviso)
              and not exists (select 1 from empleo.bloqueo b
                              where b.cuenta_id = p.cuenta_id and b.negocio_id = v_tenant and b.estado = 'activo'))
    from pg_catalog.unnest(v_avisos) v (id);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.lo_que_espera_al_negocio(uuid[]) is 'Por cada aviso pedido del negocio abierto donde la cuenta revisa postulantes (RF-TAL-18, RF-TAL-39): cuántas postulaciones esperan su primera respuesta (enviadas que todavía se pueden responder, con empleo.esperan_respuesta, la misma cuenta de cerrar el aviso) y en cuántas conversaciones de Me interesa el último mensaje es de la persona. Y cuántas postularon: el total de esa lista. Cuenta solo las que ve el negocio (empleo.la_ve_el_negocio), las mismas de empleo.postulaciones_del_aviso: retirar, olvidar, bloquear y el retiro del equipo dejan de contar a la vez que salen de la lista. Que la persona silencie no cambia nada. Un aviso ajeno, o de un local sin el permiso, no trae fila y no da error; uno sin nadie trae ceros. Hasta 200 avisos distintos por vez (22023). Solo tres números: ni nombres, ni ids de postulaciones. No abre, no anota y no gasta lecturas (RF-TAL-10).';
select nucleo.preparar_puerta('empleo.lo_que_espera_al_negocio(uuid[])');
grant execute on function empleo.lo_que_espera_al_negocio(uuid[]) to coddvisor_app;

-- El comentario de la condición dice dónde está su copia: quien la cambie se entera.
comment on function empleo.la_ve_el_negocio(uuid, empleo.postulacion) is 'Si el negocio ve una postulación a un aviso suyo: ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de una versión que el equipo retiró (RF-TAL-17), ni de una persona que lo bloqueó (RF-TAL-13). Es la condición de toda lista o cuenta de postulaciones del negocio: una nueva la usa en vez de repetirla, o la cuenta delataría el bloqueo. Hay una sola copia, a sabiendas y por velocidad: el total de empleo.lo_que_espera_al_negocio (RF-TAL-51). Si cambia aquí, cambia allá. No dice de quién es el aviso: eso lo filtra quien la llama, con la puerta firmada abierta. La usan las puertas; la aplicación no la ejecuta.';
