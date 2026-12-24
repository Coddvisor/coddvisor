-- El comentario de nucleo.abrir_puerta_sin_negocio dice quién la abre hoy (BD-14).
--
-- Nombraba a cuatro. Faltaban el trabajo que revisa el RUC, desde R8, y la que
-- reconoce un pedido ya olvidado por su op_id (RF-TAL-16). La lista que vale es
-- APERTURAS_SIN_NEGOCIO, en paquetes/base/verificador.ts.
--
-- La función está en las dos bases: por eso va en una común. Solo cambia el
-- comentario.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

comment on function nucleo.abrir_puerta_sin_negocio(text) is
  'Abre la puerta firmada sin negocio: mientras está abierta, la puerta ve todas las filas de las tablas de la persona. Solo la abren las puertas de la lista APERTURAS_SIN_NEGOCIO del revisor (retirar, olvidar, anonimizar, el trabajo que revisa el RUC, las cifras del equipo, que solo suman, y la que reconoce el op_id de un pedido ya olvidado), que la cierran antes de devolver. No depende del contexto: vale aunque la puerta vuelva a firmar otro.';
