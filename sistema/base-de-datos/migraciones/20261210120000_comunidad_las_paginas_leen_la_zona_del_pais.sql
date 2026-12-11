-- La comunidad: las páginas leen la zona horaria del país.
--
-- Desde el 10-dic-2026 (EX-19 de arquitectura/bases/04-experiencia.md), junto a
-- lo publicado la comunidad escribe «Hoy», «Ayer» o el día con su mes y su año
-- («25/11/2026»), en lugar de «Hace 3 horas». Hoy y ayer se cuentan con el día
-- del país, nunca con el del servidor ni con el del aparato de quien lee. La
-- zona del país ya es un dato: nucleo.pais.zona_horaria (America/Lima, del
-- paquete del Perú), que lee comunidad.zona_del_pais para el correo del día.
--
-- Qué cambia: el rol de la aplicación, con el que las páginas leen, puede
-- llamar a comunidad.zona_del_pais. La función corre con los permisos de quien
-- la llama y solo lee nucleo.pais, que la aplicación ya lee por su clase
-- (catalogo). No escribe nada ni abre ninguna puerta nueva.

grant execute on function comunidad.zona_del_pais(text) to coddvisor_app;
