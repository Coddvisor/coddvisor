-- Cuánto dura la sesión de la app del teléfono (RF-TAL-28; R16 de Talento, T7,
-- decisión D).
--
-- 90 días, renovados con el uso: quien abre la app una vez al mes sigue dentro.
-- Es un dato de Coddvisor, igual para todos, no de cada negocio (DR,
-- 15-dic-2026). La hace cumplir identidad.revisar_sesion_del_sistema, que la lee
-- solo para una sesión de la app.
--
-- Va solo a la base pública: la regla es una fila de las cuentas (regla 6 de
-- BD-15).
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into identidad.regla (clave, valor) values
  ('identidad.dias_de_sesion_de_la_app', 90);
