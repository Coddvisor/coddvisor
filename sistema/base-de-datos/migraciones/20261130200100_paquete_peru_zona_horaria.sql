-- Paquete del Perú: la zona horaria principal del país.
--
-- La comunidad lee aquí la hora del correo del día (ajuste
-- correo_hora_del_resumen, las 8 de la noche) y a qué día pertenece cada
-- correo (comunidad-etapa-3.md, sección 6). Un segundo país carga la suya en su
-- propio paquete, sin tocar el programa.

update nucleo.pais set zona_horaria = 'America/Lima' where codigo = 'PE' and zona_horaria is null;
