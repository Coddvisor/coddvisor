-- Revisar avisos y ver las cifras se abre entrando con Google, por 12 horas
-- (RF-TAL-06, RF-TAL-14, RF-TAL-24; R50 de Talento, T8). Aprobado por FA el 23-dic-2026.
--
-- Es por ahora: antes de abrir Talento al público, otra migración les pone fin a
-- estas dos filas y el código vuelve a ser obligatorio en todo el panel
-- (RF-TAL-33; tarea T16 de R50). Va al final, cuando lo que sigue pidiendo el
-- código (los mensajes, quién ve el panel y los accesos) ya lo pide por su parte.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into control.entrada_sin_codigo (sistema_codigo, parte, vigente_desde, horas) values
  ('talento', 'cola', timestamptz '2026-12-24 00:00:00+00', 12),
  ('talento', 'cifras', timestamptz '2026-12-24 00:00:00+00', 12);

comment on function empleo.revisar_equipo() is 'La persona del equipo abierta por el portero en el sistema Talento que puede usar la parte «cola», con el código de su app o con una entrada reciente con Google (control.entrada_sin_codigo), o CV052. Un rol de otro sistema no cuenta. Lo que no es revisar pide su propia parte.';
comment on function empleo.quienes_ven_el_panel() is 'Las personas con un rol vigente en Talento, para el panel del equipo (RF-TAL-25): su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo lo tiene y su última vez (lo más reciente entre su último código y su última entrada; vacía si nunca entró). Las de otro sistema no salen. Solo una persona del equipo abierta en Talento con la parte «quienes», que pide el código de la app (CV052). No anota nada: no nombra a nadie de fuera del equipo.';
