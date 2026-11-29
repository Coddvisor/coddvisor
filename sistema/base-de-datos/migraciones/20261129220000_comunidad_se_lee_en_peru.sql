-- Comunidad: la de Perú se puede leer desde que se aplica esta migración.
-- Escribir sigue cerrado hasta la etapa 4.
--
-- Decisión de la fundadora del 28-nov-2026 (comunidad-etapa-2.md, sección 3):
-- la comunidad se lee desde que termina la etapa 2, y se escribe recién con la
-- etapa 4. Abrir es una fila nueva de comunidad.apertura, en una migración que
-- aprueba la fundadora: nada en el programa pregunta por la etapa.
--
-- Unir esta migración es abrir. El flujo «Migraciones a la base real» la aplica
-- al unirla a main, con la aprobación de la fundadora, y desde ese instante cada
-- página de comunidad.coddvisor.com deja de decir que la comunidad abre pronto.
--
-- Rige desde now(), el instante en que se aplica, para que la fila diga cuándo
-- se abrió de verdad. Una fecha escrita a mano diría otra cosa: si la migración
-- se aplicara después de esa fecha, la fila diría que la comunidad abrió antes
-- de abrir; si se aplicara antes, la comunidad abriría sola ese día, sin que
-- nadie lo mire.
--
-- Lo que tiene que estar antes de unirla lo dice su solicitud: la lista de la
-- sección 3 de la propuesta, y comunidad.coddvisor.com conectada y comprobada
-- con la comunidad cerrada (sistema/herramientas/repartidor/LEEME.md, paso 8).
--
-- Para cerrarla otra vez hace falta otra migración, con otra fila. Esta no se
-- edita ni se borra: la tabla solo se anexa.

insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir)
values ('PE', now(), true, false);
