-- La comunidad: tres correcciones a respuestas de ejemplo de SUNAT, ya publicadas.
--
-- La sesión de privacidad comprobó en fuentes oficiales tres respuestas de
-- 20261129140000_comunidad_preguntas_de_ejemplo.sql, y la fundadora aprobó
-- corregirlas ya («Sí, ya; Dante revisa al final», 29-nov-2026):
--   * sunat-10: la tasa de restaurantes pide también no estar vinculado
--     económicamente con otras empresas (Ley 31556, art. 2.4; sigue vigente con
--     la Ley 32219). Eran tres requisitos; son cuatro.
--   * sunat-08: la multa de 1 UIT es antes de la rebaja: con ingresos de hasta 150
--     UIT, si declara apenas le notifican, baja entre 90 % y 99 %, según sus
--     ingresos y si paga la multa; con más, la rebaja es menor (R.S.
--     063-2007/SUNAT, art. 13-B, texto de la R.S. 000007-2025/SUNAT). Y, como en
--     sunat-04, que la primera vez a la microempresa de hasta 150 UIT le toca
--     primero un curso obligatorio (Ley 32335 y R.S. 000010-2026/SUNAT; lo
--     decidió el coordinador por encargo de la fundadora, el 29-nov-2026).
--   * sunat-04: para la microempresa de hasta 150 UIT, la primera falta lleva un
--     curso obligatorio en vez del cierre o la multa, avisado en su buzón; si no
--     lo termina en 5 días hábiles, va la sanción (R.S. 000010-2026/SUNAT).
--
-- La guía del IGV del sitio dice desde el 29-nov-2026 los cuatro requisitos
-- (web/src/pages/herramientas/igv.astro, en la misma solicitud), y queda
-- verificada ese día: su fecha entra al catálogo, y sunat-10 la cita. Así la
-- respuesta corregida no aparece como vieja frente a la guía al día.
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
-- Va antes de 20261129220000_comunidad_se_lee_en_peru.sql (la #160), que abre la
-- comunidad: así abre ya con el texto corregido.
--
-- Solo agrega.

-- La fecha nueva de la guía del IGV.
insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values
  ('PE', 'igv', '2026-11-29');

-- Las preguntas, con el rol de la comunidad: solo él ejecuta cargar_del_equipo.
grant coddvisor_comunidad to current_user with set true, inherit false;
set role coddvisor_comunidad;
select comunidad.cargar_del_equipo('PE', 'sunat-04', 'sunat', null, 'Casi todos mis clientes me pagan por Yape. ¿La captura del yapeo vale como comprobante?', 'No. A noviembre de 2026, ninguna norma reconoce la constancia de Yape o Plin como comprobante. Cuando le pagan por celular, emita la boleta igual que en efectivo. Entregar la captura en vez de la boleta es no emitir comprobante. En un local, se sanciona con el cierre: 3 días la primera vez. Si la falta no ocurre en un local, como en una venta por redes con delivery, es una multa. En el MYPE Tributario y el General es de 1 UIT, S/ 5,500 en 2026, y la primera vez baja a S/ 3,575. Si su negocio es una microempresa de hasta 150 UIT de ventas al año, la primera vez no le cierran ni le multan de frente: SUNAT le avisa en su buzón que tiene que hacer un curso obligatorio. Si no lo termina en 5 días hábiles, le aplican la sanción. Revise su buzón seguido.

D.L. 25632, art. 1; Reglamento de Comprobantes de Pago, art. 2; Código Tributario, art. 174, num. 1, y Tablas I a III; R.S. 226-2019/SUNAT; Ley 32335 y R.S. 000010-2026/SUNAT. Revísela con su contador.', array['yape-plin']::text[], array['2026-11-22']::date[]);
select comunidad.cargar_del_equipo('PE', 'sunat-08', 'sunat', null, 'Me olvidé de declarar un mes. ¿Qué hago para no pagar una multa grande?', 'Primero, revise si ese mes le tocaba declarar. Si le tocaba, póngase al día hoy, antes de que SUNAT le avise. En el Especial, el MYPE Tributario y el General, la multa se rebaja al 100 % si declara antes de que SUNAT le notifique. Es decir, no paga. Vale si sus ingresos del año anterior no pasaron de 150 UIT. En el Nuevo RUS, si paga la cuota atrasada antes de que le notifiquen el cierre, no le cierran ni le multan, aunque paga intereses. Si espera a que SUNAT lo detecte, en el MYPE Tributario y el General la multa es de 1 UIT, S/ 5,500 en 2026, antes de la rebaja. Si sus ingresos no pasaron de 150 UIT y declara apenas le notifican, baja entre 90 % y 99 %, según sus ingresos y si paga la multa. Si pasaron de 150 UIT, la rebaja es menor. Si su negocio es una microempresa de hasta 150 UIT de ventas al año, la primera vez no le multan de frente: SUNAT le avisa en su buzón que tiene que hacer un curso obligatorio. Si no lo termina en 5 días hábiles, le aplican la multa. Revise su buzón seguido.

Código Tributario, art. 176, num. 1, y Tablas I a III; R.S. 063-2007/SUNAT, art. 13-B (texto de la R.S. 000007-2025/SUNAT); RSNATI 000012-2021-SUNAT/700000; Ley 32335 y R.S. 000010-2026/SUNAT. Revísela con su contador.', array['declarar-en-cero']::text[], array['2026-11-22']::date[]);
select comunidad.cargar_del_equipo('PE', 'sunat-10', 'sunat', 'comida', 'Tengo un restaurante chico. ¿Cobro 18 % de IGV, como todos?', 'No necesariamente. Puede pagar una tasa especial si cumple cuatro cosas. Su negocio es micro o pequeña empresa, vende hasta 1,700 UIT al año, al menos el 70 % de sus ingresos viene del restaurante y no está vinculado económicamente con otras empresas, por ejemplo, con otra que tiene los mismos dueños. En 2026 la tasa es 10.5 %, y en 2027 será 15 %. Con 10.5 %, un menú de S/ 50 lleva S/ 4.75 de IGV. Si deja de cumplir un requisito, vuelve al 18 % desde el mes siguiente. Confirme su tasa con su contador cada enero, porque cambia de año en año.

Ley 31556, art. 2.4 para la vinculación, modificada por la Ley 32219; la tasa especial termina el 31-dic-2027. Revísela con su contador.', array['igv']::text[], array['2026-11-29']::date[]);
reset role;
revoke coddvisor_comunidad from current_user;
