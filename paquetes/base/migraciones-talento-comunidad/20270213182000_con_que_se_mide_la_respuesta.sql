-- Con qué se mide cómo responde un negocio (RF-TAL-65; R58 de Talento, T1).
--
-- Cinco datos con fecha: desde cuántas personas hay cifra, las dos ventanas, y desde
-- dónde es «Responde rápido». Ningún plan los cambia. Los días para responder no están
-- aquí: son los de cada postulación (talento.dias_sin_respuesta, en su vence_en).
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.politica
  add constraint politica_respuesta_en_su_rango check (
    clave not in ('talento.respuesta_personas_minimas', 'talento.respuesta_dias_recientes', 'talento.respuesta_dias_largos',
                  'talento.respuesta_rapida_porcentaje', 'talento.respuesta_rapida_dias')
    or valor between 1 and (case when clave = 'talento.respuesta_rapida_porcentaje' then 100 else 3650 end));
comment on constraint politica_respuesta_en_su_rango on empleo.politica is 'Con cero personas o cero días la cifra no diría nada, y ningún porcentaje pasa de 100 (RF-TAL-65).';
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha, talento.dias_de_entrevistas_en_inicio, talento.respuesta_personas_minimas, talento.respuesta_dias_recientes, talento.respuesta_dias_largos, talento.respuesta_rapida_porcentaje o talento.respuesta_rapida_dias.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54), o con qué se mide cómo responde un negocio: desde cuántas personas, en cuántos días hacia atrás, y desde qué porcentaje y hasta cuántos días es «Responde rápido» (RF-TAL-65).';

-- La ventana larga termina antes de que se vacíe lo que cuenta (RF-TAL-20). Se mira al poner la ventana, contra el
-- plazo más corto que haya en ese país; acortar después ese plazo, que puede pedirlo la ley, no se frena aquí.
create function empleo.ventana_antes_del_vaciado() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if exists (select 1 from empleo.politica p
              where p.clave = 'talento.dias_para_anonimizar_postulacion' and p.estado = 'activo' and p.valor <= new.valor
                and (new.pais_codigo is null or p.pais_codigo is null or p.pais_codigo = new.pais_codigo)) then
    raise exception 'Los días que se miran hacia atrás tienen que ser menos que los que se guarda una postulación' using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function empleo.ventana_antes_del_vaciado() is 'Frena (23514) una ventana de talento.respuesta_dias_largos que llegue al plazo en que se vacía una postulación (talento.dias_para_anonimizar_postulacion): contaría lo que ya no está (RF-TAL-65, RF-TAL-20).';
revoke execute on function empleo.ventana_antes_del_vaciado() from public;
create trigger ventana_antes_del_vaciado before insert or update on empleo.politica
  for each row when (new.clave = 'talento.respuesta_dias_largos' and new.estado = 'activo')
  execute function empleo.ventana_antes_del_vaciado();

insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.respuesta_personas_minimas', '2026-12-01', 5, 'RF-TAL-65 y el plan de R58 de Talento, aprobado por FA el 30-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.respuesta_dias_recientes', '2026-12-01', 90, 'RF-TAL-65 y el plan de R58 de Talento, aprobado por FA el 30-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.respuesta_dias_largos', '2026-12-01', 365, 'RF-TAL-65 y el plan de R58 de Talento, aprobado por FA el 30-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.respuesta_rapida_porcentaje', '2026-12-01', 80, 'RF-TAL-65 y el plan de R58 de Talento, aprobado por FA el 30-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.respuesta_rapida_dias', '2026-12-01', 3, 'RF-TAL-65 y el plan de R58 de Talento, aprobado por FA el 30-dic-2026');
