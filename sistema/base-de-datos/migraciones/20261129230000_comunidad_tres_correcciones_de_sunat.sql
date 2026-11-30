-- La comunidad: tres correcciones a respuestas de ejemplo de SUNAT, ya publicadas.
--
-- La sesión de privacidad comprobó en fuentes oficiales tres respuestas de
-- 20261129140000_comunidad_preguntas_de_ejemplo.sql, y la fundadora aprobó
-- corregirlas ya («Sí, ya; Dante revisa al final», 29-nov-2026):
--   * sunat-10: la tasa de restaurantes pide también no estar vinculado
--     económicamente con otras empresas (Ley 31556, art. 2.4; sigue vigente con
--     la Ley 32219). Eran tres requisitos; son cuatro. Y qué es estar vinculado,
--     que no es solo tener los mismos dueños (D.S. 237-2022-EF, art. 7, y D.S.
--     008-2008-TR, art. 4).
--   * sunat-08: la multa de 1 UIT es antes de la rebaja: con ingresos de hasta 150
--     UIT, si declara apenas le notifican, baja entre 90 % y 99 %, según sus
--     ingresos y si paga la multa; con más, la rebaja es menor (R.S.
--     063-2007/SUNAT, art. 13-B, texto de la R.S. 000007-2025/SUNAT). Y, como en
--     sunat-04, que la primera vez a la microempresa de hasta 150 UIT le toca
--     primero un curso obligatorio (Ley 32335 y R.S. 000010-2026/SUNAT; lo
--     decidió el coordinador por encargo de la fundadora, el 29-nov-2026), que no
--     vale si el año anterior dejó de presentar más de una declaración mensual
--     (D.S. 288-2025-EF, art. 7.3). sunat-04 dice lo mismo.
--   * sunat-04: para la microempresa de hasta 150 UIT, la primera falta lleva un
--     curso obligatorio en vez del cierre o la multa, avisado en su buzón; si no
--     lo termina en 5 días hábiles, va la sanción (R.S. 000010-2026/SUNAT).
--
-- La guía del IGV del sitio dice desde el 29-nov-2026 los cuatro requisitos
-- (web/src/pages/herramientas/igv.astro, en la misma solicitud), y queda
-- verificada ese día: su fecha entra al catálogo, y sunat-10 la cita. Así la
-- respuesta corregida no aparece como vieja frente a la guía al día. Las otras
-- tres que citan esa guía (sunat-09, finanzas-02 y finanzas-05) siguen con su
-- texto y pasan a citarla en esa fecha: lo que dicen de la guía no cambió.
--
-- Lo de abajo no se escribió a mano: lo imprimieron, desde los archivos del sitio
-- y el documento aprobado,
--   node herramientas/comunidad/armar-carga.mjs guias PE
-- y, desde el documento aprobado
-- (arquitectura/propuestas/comunidad-contenido-inicial.md, que se corrige en la
-- misma solicitud),
--   node herramientas/comunidad/armar-carga.mjs ejemplos PE
-- Cada llamada anexa una edición: la misma dirección, el texto nuevo a la vista,
-- y el de antes en lo reservado. Las guías no cambian; la fecha del IGV de
-- sunat-10 pasa al 29-nov-2026.
--
-- Va después de 20261129220000_comunidad_se_lee_en_peru.sql (la #160), que ya
-- abrió la comunidad para leer: desde que se aplica, se lee el texto corregido.
--
-- Solo agrega.

-- La fecha nueva de la guía del IGV.
insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values
  ('PE', 'igv', '2026-11-29');

-- Las preguntas, con el rol de la comunidad: solo él ejecuta cargar_del_equipo.
grant coddvisor_comunidad to current_user with set true, inherit false;
set role coddvisor_comunidad;
select comunidad.cargar_del_equipo('PE', 'sunat-04', 'sunat', null, 'Casi todos mis clientes me pagan por Yape. ¿La captura del yapeo vale como comprobante?', 'No. A noviembre de 2026, ninguna norma reconoce la constancia de Yape o Plin como comprobante. Cuando le pagan por celular, emita la boleta igual que en efectivo. Entregar la captura en vez de la boleta es no emitir comprobante. En un local, se sanciona con el cierre: 3 días la primera vez. Si la falta no ocurre en un local, como en una venta por redes con delivery, es una multa. En el MYPE Tributario y el General es de 1 UIT, S/ 5,500 en 2026, y la primera vez baja a S/ 3,575. Si su negocio es una microempresa de hasta 150 UIT de ventas al año, la primera vez no le cierran ni le multan de frente: SUNAT le avisa en su buzón que tiene que hacer un curso obligatorio. Si no lo termina en 5 días hábiles, le aplican la sanción. Revise su buzón seguido. No vale si el año anterior dejó de presentar más de una declaración mensual.

D.L. 25632, art. 1; Reglamento de Comprobantes de Pago, art. 2; Código Tributario, art. 174, num. 1, y Tablas I a III; R.S. 226-2019/SUNAT; Ley 32335, D.S. 288-2025-EF y R.S. 000010-2026/SUNAT. Revísela con su contador.', array['yape-plin']::text[], array['2026-11-22']::date[]);
select comunidad.cargar_del_equipo('PE', 'sunat-08', 'sunat', null, 'Me olvidé de declarar un mes. ¿Qué hago para no pagar una multa grande?', 'Primero, revise si ese mes le tocaba declarar. Si le tocaba, póngase al día hoy, antes de que SUNAT le avise. En el Especial, el MYPE Tributario y el General, la multa se rebaja al 100 % si declara antes de que SUNAT le notifique. Es decir, no paga. Vale si sus ingresos del año anterior no pasaron de 150 UIT. En el Nuevo RUS, si paga la cuota atrasada antes de que le notifiquen el cierre, no le cierran ni le multan, aunque paga intereses. Si espera a que SUNAT lo detecte, depende de su negocio. Si es una microempresa de hasta 150 UIT de ventas al año y es la primera vez, no le multan de frente: SUNAT le avisa en su buzón que tiene que hacer un curso obligatorio, y si no lo termina en 5 días hábiles, le aplican la sanción. Revise su buzón seguido. No vale si el año anterior dejó de presentar más de una declaración mensual. Si no le toca el curso, en el MYPE Tributario y el General la multa es de 1 UIT, S/ 5,500 en 2026, antes de la rebaja. Si sus ingresos no pasaron de 150 UIT y declara apenas le notifican, baja entre 90 % y 99 %, según sus ingresos y si paga la multa. Si pasaron de 150 UIT, la rebaja es menor.

Código Tributario, art. 176, num. 1, y Tablas I a III; R.S. 063-2007/SUNAT, art. 13-B (texto de la R.S. 000007-2025/SUNAT); RSNATI 000012-2021-SUNAT/700000; Ley 32335, D.S. 288-2025-EF y R.S. 000010-2026/SUNAT. Revísela con su contador.', array['declarar-en-cero']::text[], array['2026-11-22']::date[]);
select comunidad.cargar_del_equipo('PE', 'sunat-09', 'sunat', null, 'Vendo un producto a S/ 59, con IGV incluido. ¿Cuánto de eso es IGV?', 'S/ 9. Divida el precio entre 1.18 y le sale el valor de venta: S/ 59 ÷ 1.18 = S/ 50. El IGV es la resta: S/ 59 − S/ 50 = S/ 9. No multiplique el precio por 0.18: es el error más común, y le daría S/ 10.62. Redondee una sola vez, al final. Si está en el Nuevo RUS, los S/ 59 son suyos: no cobra IGV, porque su cuota del mes lo reemplaza.

TUO de la Ley del IGV, art. 17; Ley 32387; D. Leg. 937 (Nuevo RUS), arts. 4 y 8. Revísela con su contador.', array['igv', 'poner-precio']::text[], array['2026-11-29', '2026-11-28']::date[]);
select comunidad.cargar_del_equipo('PE', 'sunat-10', 'sunat', 'comida', 'Tengo un restaurante chico. ¿Cobro 18 % de IGV, como todos?', 'No necesariamente. Puede pagar una tasa especial si cumple cuatro cosas. Su negocio es micro o pequeña empresa, vende hasta 1,700 UIT al año, al menos el 70 % de sus ingresos viene del restaurante y no está vinculado económicamente con otras empresas. Estar vinculado no es solo tener los mismos dueños: también cuenta, por ejemplo, que usted, su pareja o un pariente cercano tenga más del 30 % de otra empresa, que compartan gerente o que le venda casi todo a una sola empresa. En 2026 la tasa es 10.5 %, y en 2027 será 15 %. Con 10.5 %, un menú de S/ 50 lleva S/ 4.75 de IGV. Si deja de cumplir un requisito, vuelve al 18 % desde el mes siguiente. Confirme su tasa con su contador cada enero, porque cambia de año en año.

Ley 31556, art. 2.4 para la vinculación, modificada por la Ley 32219; D.S. 237-2022-EF, art. 7, y D.S. 008-2008-TR, art. 4, para qué es estar vinculado; la tasa especial termina el 31-dic-2027. Revísela con su contador. ### Inventario y compras (`inventario`) Qué tiene, qué se vende, qué comprar y a quién. Su única guía es de ropa, así que estas preguntas son de tiendas de ropa. El inventario de una bodega va en «Los huecos».', array['igv']::text[], array['2026-11-29']::date[]);
select comunidad.cargar_del_equipo('PE', 'finanzas-02', 'finanzas', null, 'Este mes vendí S/ 11,800 con boleta, y estoy en el Régimen MYPE Tributario. ¿Todo eso es mío?', 'No todo. Si sus precios incluyen IGV, una parte es de SUNAT: S/ 11,800 ÷ 1.18 = S/ 10,000 de venta y S/ 1,800 de IGV. Cada mes paga ese IGV menos el IGV de sus compras con factura. Además, adelanta el 1 % de sus ingresos del mes para el Impuesto a la Renta: S/ 100. Así es mientras sus ingresos del año no pasen de 300 UIT. Separe ese dinero cada día, para no gastarse lo que no es suyo. Y para saber cuánto ganó, a los S/ 10,000 le falta restar lo que le costó la mercadería y sus gastos.

TUO de la Ley del IGV, arts. 17, 18 y 19; D. Leg. 1269, art. 6. Revísela con su contador.', array['igv', 'declarar-en-cero']::text[], array['2026-11-29', '2026-11-22']::date[]);
select comunidad.cargar_del_equipo('PE', 'finanzas-05', 'finanzas', 'minimarket', 'En mi minimarket pongo los precios sin IGV, y lo sumo al cobrar. ¿Está bien?', 'No. Para quien compra en su tienda, el precio que usted exhibe es el total, con el IGV incluido. En la caja no se le puede sumar nada. Si la etiqueta dice S/ 10 y cobra S/ 11.80, cobró más de lo que mostró. Ponga en cada producto el precio final. Para saber cuánto de ese precio es IGV, divida el precio entre 1.18 y reste el resultado del precio. Con S/ 11.80, son S/ 10 de venta y S/ 1.80 de IGV. Si está en el Nuevo RUS, no cobra IGV, ni en la caja ni dentro del precio: su cuota del mes lo reemplaza.

Código de Protección y Defensa del Consumidor (Ley 29571); D. Leg. 937 (Nuevo RUS), arts. 4 y 8. Revísela con su contador.', array['vender-mas-cliente', 'boleta-o-factura', 'igv', 'poner-precio']::text[], array['2026-11-24', '2026-11-22', '2026-11-29', '2026-11-28']::date[]);
reset role;
revoke coddvisor_comunidad from current_user;
