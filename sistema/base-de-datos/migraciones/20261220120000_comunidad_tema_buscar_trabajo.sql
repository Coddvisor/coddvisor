-- La comunidad: el espacio del tema «Buscar trabajo».
--
-- El blog del sitio (Coddvisor/web, src/datos/temas.ts) suma un décimo tema,
-- «Buscar trabajo» (código trabajo), el único que no es para quien lleva un
-- negocio sino para quien busca trabajo en uno. Allí van las herramientas de
-- Talento «Compare dos ofertas de trabajo» y «Aviso a un familiar antes de ir».
-- Decisión de la fundadora del 20-dic-2026.
--
-- Cada tema del blog tiene su espacio en la comunidad (20261127233100), y la
-- prueba de los acuerdos con el sitio pide que sean los mismos. Este espacio se
-- crea antes que el tema del sitio: así este lado acepta el sitio de hoy y el
-- que viene, y el sitio se une después (arquitectura/propuestas/
-- sitio-en-su-repositorio.md, «Los acuerdos»).
--
-- Qué no cambia: ofrecer o buscar un puesto sigue yendo en «Oportunidades», el
-- único lugar para ofrecer o buscar (decisión del 27-nov-2026). En este espacio
-- se conversa sobre cómo buscar con cuidado: las entrevistas, las ofertas y lo
-- que conviene revisar antes de aceptar.
--
-- Solo agrega una fila al catálogo: no abre ninguna puerta ni cambia permisos.

insert into comunidad.espacio (pais_codigo, codigo, tipo_codigo, orden) values
  ('PE', 'trabajo', 'tema', 10);
