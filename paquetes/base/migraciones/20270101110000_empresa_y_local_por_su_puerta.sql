-- La empresa y el local de un negocio cambian solo por las puertas de identidad
-- (BD-05). La aplicación los sigue leyendo; deja de poder escribirlos directo.
--
-- nucleo.empresa y nucleo.establecimiento son de clase negocio, y esa clase le
-- da a la aplicación insert y update. Con eso, una vendedora con su negocio
-- abierto cambiaba el RUC, la razón social o un local, o sumaba una empresa, con
-- una sentencia directa, aunque la puerta identidad.agregar_local le pide
-- identidad.administrar (CV044). Ninguna ruta lo hacía: lo encontró el ensayo de
-- la ficha del 21-dic-2026 (bases-por-producto.md, paso 9). Las dos tablas las
-- escriben solo las puertas de coddvisor_identidad, con su propio permiso, y no
-- cambia ninguna.
--
-- La clase no cambia (BD-01 no lo deja): las dos tablas entran en la lista
-- cerrada NEGOCIO_SOLO_POR_PUERTA del verificador, con su porqué.
--
-- Errores propios: ninguno. Quien intente escribir directo recibe el 42501 del
-- propio PostgreSQL.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

revoke insert, update on table nucleo.empresa from coddvisor_app;
revoke insert, update on table nucleo.establecimiento from coddvisor_app;
