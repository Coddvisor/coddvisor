-- Los plazos y el máximo de Mi gente (RF-TAL-64; R57 de Talento, T1). Plan:
-- arquitectura/talento/rondas/r57-mi-gente, decisión 10.
--
-- Va en su propio archivo: cambiar las reglas de empleo.politica la traba hasta
-- confirmar, y toda puerta la lee.
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- El techo cuida que un valor mal escrito no guarde a nadie por años.
alter table empleo.politica add constraint politica_mi_gente_en_su_rango
  check (clave not in ('talento.meses_en_mi_gente', 'talento.dias_para_responder_mi_gente',
                       'talento.dias_para_renovar_mi_gente', 'talento.maximo_en_mi_gente')
         or valor between case when clave = 'talento.meses_en_mi_gente' then 2 else 1 end
                      and case clave when 'talento.meses_en_mi_gente' then 60 when 'talento.maximo_en_mi_gente' then 1000
                                     else 60 end) not valid;
alter table empleo.politica validate constraint politica_mi_gente_en_su_rango;
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.meses_en_mi_gente', '2026-12-01', 12, 'RF-TAL-64, aprobado por FA el 30-dic-2026; pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_para_responder_mi_gente', '2026-12-01', 30, 'RF-TAL-64, aprobado por FA el 30-dic-2026; pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_para_renovar_mi_gente', '2026-12-01', 30, 'RF-TAL-64, aprobado por FA el 30-dic-2026; pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.maximo_en_mi_gente', '2026-12-01', 30, 'RF-TAL-64, aprobado por FA el 30-dic-2026; pendiente de confirmar con el abogado');
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha, talento.dias_de_entrevistas_en_inicio, talento.dias_de_novedades, talento.meses_en_mi_gente, talento.dias_para_responder_mi_gente, talento.dias_para_renovar_mi_gente o talento.maximo_en_mi_gente.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54), o cuántos meses dura el permiso de Mi gente, cuántos días hay para responder o para renovar y cuántas personas caben por local (RF-TAL-64). O de cuántos días son las novedades (RF-TAL-63).';
