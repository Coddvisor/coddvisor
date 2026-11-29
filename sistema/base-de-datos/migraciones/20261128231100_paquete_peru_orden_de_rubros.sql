-- Paquete Perú: en qué orden se ofrecen los rubros al abrir un negocio, con RUC
-- y sin RUC.
--
-- Perú entra como filas, no como código. Otro país carga su orden con otro
-- archivo como este; un país sin filas ofrece todos los rubros no archivados
-- por el orden general (configuracion.rubro.orden).
--
-- Decisión del fundador del 28-nov-2026, tras una investigación con estas
-- fuentes:
--   * SUNAT, Cuadro C10: contribuyentes por actividad económica (CIIU),
--     setiembre de 2026;
--   * INEI, Cuenta Satélite de la Economía Informal 2022-2024, Cuadro B2.1;
--   * INEI, Estructura Empresarial 2024;
--   * INEI, ENAHO 2021.
--
-- Con RUC, bodega y restaurante van primero: son los rubros con más
-- contribuyentes (SUNAT, Cuadro C10: 317 735 bodegas y 307 513 restaurantes).
-- El resto del orden lo fijó el fundador con la misma investigación.
--
-- Sin RUC, lo que es dato:
--   * bodega y restaurante siguen arriba. El comercio es el grupo con más
--     negocios sin RUC (1 313 mil, 76,0 %), y en restaurantes y alojamiento el
--     85,8 % no tiene RUC (INEI, Cuenta Satélite, Cuadro B2.1);
--   * venta por redes y puesto de mercado suben: el 54 % de los negocios sin RUC
--     no tiene local (INEI, ENAHO 2021);
--   * ferretería, botica y distribuidora bajan: entre los que tienen RUC son
--     negocios más grandes, que facturan a empresas. De las ferreterías con
--     RUC, solo el 34,5 % está en el Nuevo RUS, que no puede emitir facturas.
-- Lo que es criterio, no dato: el orden del medio. Se afinará con lo que elijan
-- las personas reales al abrir su negocio.
--
-- «Otro» va al final en los dos órdenes. «Servicios» no se ofrece: está archivado.

insert into configuracion.orden_del_rubro (pais_codigo, tiene_numero_tributario, rubro_codigo, orden) values
  ('PE', true, 'bodega', 1),
  ('PE', true, 'restaurante', 2),
  ('PE', true, 'libreria', 3),
  ('PE', true, 'distribuidora', 4),
  ('PE', true, 'ropa_y_calzado', 5),
  ('PE', true, 'taller_que_fabrica', 6),
  ('PE', true, 'venta_por_redes', 7),
  ('PE', true, 'taller_mecanico', 8),
  ('PE', true, 'ferreteria', 9),
  ('PE', true, 'puesto_de_mercado', 10),
  ('PE', true, 'peluqueria', 11),
  ('PE', true, 'botica', 12),
  ('PE', true, 'otro', 13);

insert into configuracion.orden_del_rubro (pais_codigo, tiene_numero_tributario, rubro_codigo, orden) values
  ('PE', false, 'bodega', 1),
  ('PE', false, 'restaurante', 2),
  ('PE', false, 'venta_por_redes', 3),
  ('PE', false, 'puesto_de_mercado', 4),
  ('PE', false, 'ropa_y_calzado', 5),
  ('PE', false, 'taller_que_fabrica', 6),
  ('PE', false, 'peluqueria', 7),
  ('PE', false, 'libreria', 8),
  ('PE', false, 'taller_mecanico', 9),
  ('PE', false, 'ferreteria', 10),
  ('PE', false, 'botica', 11),
  ('PE', false, 'distribuidora', 12),
  ('PE', false, 'otro', 13);
