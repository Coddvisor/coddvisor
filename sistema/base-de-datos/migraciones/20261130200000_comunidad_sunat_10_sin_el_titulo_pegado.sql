-- La comunidad: sunat-10 sin el título del tema siguiente pegado al final.
--
-- En 20261130010000_comunidad_tres_correcciones_de_sunat.sql, la respuesta de
-- sunat-10 (la tasa de IGV de restaurantes) se publicó con un texto que no es
-- suyo. Después de «Revísela con su contador.» seguía «### Inventario y compras
-- (`inventario`)» y la presentación de ese tema. Al acomodar las líneas del
-- documento aprobado, el título del tema siguiente quedó dentro del párrafo
-- «Sale de» de sunat-10. El programa lo copió como parte de las normas.
--
-- El documento (arquitectura/propuestas/comunidad-contenido-inicial.md) vuelve a
-- tener el título en su lugar, igual que antes de ese cambio. Lo de abajo no se
-- escribió a mano: lo imprimió, desde el documento corregido,
--   node herramientas/comunidad/armar-carga.mjs ejemplos PE
-- Es una edición más de la misma pregunta: la misma dirección, el texto limpio
-- a la vista, y el de antes en lo reservado. El texto de la respuesta no cambia
-- en nada más.
--
-- En la misma solicitud, el programa que lee el documento falla en tres casos:
-- si el texto que se publica trae una marca del documento, como «#» o «`»; si
-- después de «Sale de» sigue otro párrafo; y si una pregunta queda bajo un tema
-- que no es el suyo. Así este error no se vuelve a publicar.
--
-- Solo agrega.

-- Las preguntas, con el rol de la comunidad: solo él ejecuta cargar_del_equipo.
grant coddvisor_comunidad to current_user with set true, inherit false;
set role coddvisor_comunidad;
select comunidad.cargar_del_equipo('PE', 'sunat-10', 'sunat', 'comida', 'Tengo un restaurante chico. ¿Cobro 18 % de IGV, como todos?', 'No necesariamente. Puede pagar una tasa especial si cumple cuatro cosas. Su negocio es micro o pequeña empresa, vende hasta 1,700 UIT al año, al menos el 70 % de sus ingresos viene del restaurante y no está vinculado económicamente con otras empresas. Estar vinculado no es solo tener los mismos dueños: también cuenta, por ejemplo, que usted, su pareja o un pariente cercano tenga más del 30 % de otra empresa, que compartan gerente o que le venda casi todo a una sola empresa. En 2026 la tasa es 10.5 %, y en 2027 será 15 %. Con 10.5 %, un menú de S/ 50 lleva S/ 4.75 de IGV. Si deja de cumplir un requisito, vuelve al 18 % desde el mes siguiente. Confirme su tasa con su contador cada enero, porque cambia de año en año.

Ley 31556, art. 2.4 para la vinculación, modificada por la Ley 32219; D.S. 237-2022-EF, art. 7, y D.S. 008-2008-TR, art. 4, para qué es estar vinculado; la tasa especial termina el 31-dic-2027. Revísela con su contador.', array['igv']::text[], array['2026-11-29']::date[]);
reset role;
revoke coddvisor_comunidad from current_user;
