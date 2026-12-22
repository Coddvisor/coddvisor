-- R8 de Talento, cerrar un aviso le responde a quien esperaba, solicitud 2,
-- T10 (RF-TAL-23). Plan: arquitectura/talento/rondas/r8-cerrar-un-aviso,
-- decisión 2.
--
-- El plazo para corregir. Cuando el negocio cierra un aviso para corregirlo,
-- quien esperaba no recibe nada y su postulación sigue enviada. Lo único que
-- se guarda es hasta cuándo puede volver a publicarlo sin gastar:
-- empleo.aviso_publicado.corregir_hasta. Vive en la cara pública porque la
-- persona la lee sin abrir el negocio, y porque el aviso que se corrige pasa a
-- borrador del lado del negocio mientras su cara pública sigue cerrada. El
-- motivo del cierre no se guarda.
--
-- Tres reglas, para que la base no acepte un plazo que no tiene sentido:
-- solo con la cara pública cerrada, nunca después del vencimiento (volver a
-- publicar conserva esa fecha) y siempre después de publicarse.
--
-- Los días salen de la política talento.dias_para_corregir, con fecha y por
-- país: 10 en todo país. Es un dato propio, separado de los 10 días de
-- respuesta (talento.dias_sin_respuesta).
--
-- La columna nace vacía y sin valor por defecto: no reescribe la tabla. Las
-- tres reglas leen solo esa columna y las fechas de la misma fila; con la
-- columna vacía en todas las filas, revisarlas no cambia nada.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table empleo.aviso_publicado, empleo.politica in access exclusive mode;

alter table empleo.aviso_publicado add column corregir_hasta timestamptz;
comment on column empleo.aviso_publicado.corregir_hasta is 'Hasta cuándo el negocio puede volver a publicar sin gastar el aviso que cerró para corregir (RF-TAL-23): el cierre más los días de talento.dias_para_corregir, nunca después de vence_en. Vacío en cualquier otro caso: solo existe con la cara pública cerrada. Pasado el plazo, quien esperaba lee que el negocio cerró el aviso, sin un trabajo que pueda fallar.';

alter table empleo.aviso_publicado
  add constraint aviso_publicado_corregir_solo_cerrado
    check (corregir_hasta is null or situacion = 'cerrado'),
  add constraint aviso_publicado_corregir_antes_de_vencer
    check (corregir_hasta is null or corregir_hasta <= vence_en),
  add constraint aviso_publicado_corregir_despues_de_publicar
    check (corregir_hasta is null or corregir_hasta > publicado_en);
comment on constraint aviso_publicado_corregir_solo_cerrado on empleo.aviso_publicado is 'Un plazo para corregir solo con la cara pública cerrada: un aviso visible o pausado no se está corrigiendo (RF-TAL-23).';
comment on constraint aviso_publicado_corregir_antes_de_vencer on empleo.aviso_publicado is 'El plazo para corregir nunca pasa del vencimiento: volver a publicar dentro del plazo conserva vence_en, y corregir no alarga el aviso gratis (RF-TAL-23, RF-TAL-05).';
comment on constraint aviso_publicado_corregir_despues_de_publicar on empleo.aviso_publicado is 'El plazo para corregir termina después de publicarse: se cierra para corregir un aviso que ya se mostró (RF-TAL-23).';

-- La política, con fecha. Cambiarla es agregar una fila con otra fecha, en
-- otra migración que aprueba un administrador del repositorio.
alter table empleo.politica
  add constraint politica_dias_para_corregir_desde_uno
    check (clave <> 'talento.dias_para_corregir' or valor >= 1);
comment on constraint politica_dias_para_corregir_desde_uno on empleo.politica is 'El plazo para corregir es de un día o más: con cero, cerrar para corregir sería cerrar y avisar.';

insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.dias_para_corregir', '2026-12-08', 10,
   'RF-TAL-23 y decisión 2 del plan de R8 de Talento (8-dic-2026)');

comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado o talento.dias_para_corregir.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día.';
