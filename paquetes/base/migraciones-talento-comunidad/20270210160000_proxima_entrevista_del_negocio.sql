-- R51 de Talento, T4 y T5 (RF-TAL-58, RF-TAL-10). Plan:
-- arquitectura/talento/rondas/r51-inicio-del-negocio, decisión 3.
--
-- El Inicio del negocio dice cuántas entrevistas aceptadas tiene en los próximos
-- días y, de la más cercana, el día, la hora y el primer nombre de la persona.
--
-- 1. Con cuántos días se cuentan: una política de Talento, con fecha.
-- 2. La puerta. Entrega la primera palabra del nombre, y nada más, con las
--    condiciones de la lista de quienes postulan (RF-TAL-10).
-- No hay tabla ni columna nueva.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.politica
  add constraint politica_dias_de_entrevistas_desde_uno
    check (clave <> 'talento.dias_de_entrevistas_en_inicio' or valor >= 1);
comment on constraint politica_dias_de_entrevistas_desde_uno on empleo.politica is 'Inicio cuenta las entrevistas de un día o más desde hoy: con cero, diría «próximos 0 días» (RF-TAL-58).';
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha o talento.dias_de_entrevistas_en_inicio.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54).';
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_entrevistas_en_inicio', '2026-12-01', 7,
   'RF-TAL-58 y el plan de R51 de Talento, aprobado por FA el 28-dic-2026');

create function empleo.proxima_entrevista_del_negocio()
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
             -- Solo la primera palabra (también si la separa un espacio de los que se pegan de otro lado), y solo de lo que el negocio ya abrió y no es de quien mira (RF-TAL-10).
             case when p.vista_primera_en is not null and p.cuenta_id is distinct from v_cuenta
                  then (pg_catalog.regexp_match(p.copia ->> 'nombre',
                         '[^\s\u00a0\u2007\u202f\u200b\u2060\ufeff]+'))[1]
             end as primer_nombre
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
comment on function empleo.proxima_entrevista_del_negocio() is 'Lo que dice el Inicio del negocio (RF-TAL-58) de sus entrevistas: en cuántos días se cuentan (la política talento.dias_de_entrevistas_en_inicio), cuántas aceptadas hay desde ahora hasta ese día, por el calendario del local de cada una, y de la más cercana su momento, su huso y el primer nombre de la persona. Solo de los avisos de los locales donde la cuenta revisa postulantes (RF-TAL-18), también los que ya no están, porque una por llamada sigue en pie: sin ninguno, no trae fila; sin entrevistas, trae cero. Cuenta solo lo que ve el negocio (empleo.la_ve_el_negocio): retirarse, bloquear, olvidarse y el retiro del equipo la sacan. De la persona entrega solo la primera palabra de su nombre, y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10). No abre, no anota y no gasta lecturas.';
select nucleo.preparar_puerta('empleo.proxima_entrevista_del_negocio()');
grant execute on function empleo.proxima_entrevista_del_negocio() to coddvisor_app;
