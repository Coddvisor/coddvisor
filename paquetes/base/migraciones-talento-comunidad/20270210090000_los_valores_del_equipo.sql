-- Los valores de fábrica de la lista del equipo de Coddvisor (RF-TAL-52; R44 de
-- Talento, T3). Todos son datos: cambiarlos es una migración, no un programa.
--
--   * Cuántos días vale una invitación, cuántas se mandan por día en cada sistema
--     (las que se envían otra vez también cuentan: cada una manda un correo) y de
--     cuántas filas son las listas.
--   * Qué roles se ofrecen al invitar: los tres de Talento. Un rol se ofrece solo si tiene
--     una pantalla que ver, y «Solo cifras» ya tiene la suya (R13, /equipo/cifras).
--
-- La parte sumar_al_equipo no se le da a ningún rol: todo nace apagado hasta que
-- esté la primera entrega de «Estrenar el segundo paso» (RF-NEG-15).
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into identidad.regla (clave, valor) values
  ('identidad.dias_de_la_invitacion_al_equipo', 7),
  ('identidad.invitaciones_al_equipo_por_dia', 10),
  ('identidad.filas_de_las_listas_del_equipo', 10),
  ('identidad.filas_del_historial_del_equipo', 20);

update control.rol_del_equipo set es_ofrecible_al_invitar = true where codigo in ('solo_cifras', 'revisor', 'administrador');
