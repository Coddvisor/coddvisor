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
comment on function empleo.quienes_ven_el_panel() is 'Las personas con un rol vigente en Talento, para el panel del equipo (RF-TAL-25): su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo lo tiene y su última vez (lo más reciente entre su último código y su última entrada desde que tiene ese rol; vacía si todavía no entró). Las de otro sistema no salen. Solo una persona del equipo abierta en Talento con la parte «quienes», que pide el código de la app (CV052). No anota nada: no nombra a nadie de fuera del equipo.';
comment on function empleo.cifras_de_talento(text, date, date, text) is 'Las cifras de Talento que ve el equipo (RF-TAL-24), en vivo y en la zona del país que regía cada día (pais.zona_horaria; sin ella, CV040): la serie por día o por hora de desde a hasta (visitas, postulaciones por enviada_en y respondidas a tiempo, con la primera respuesta del negocio antes de su vence_en), lo más visto, de dónde llegan y desde qué equipo, y lo de ahora: negocios verificados (los que publicaron en el país y cuya última consulta del RUC lo dio activo y habido) y avisos abiertos y pausados. Solo sumas, de lo activo (BD-18): ningún nombre ni id de un negocio, un aviso o una persona. No anota nada. Solo una persona del equipo abierta en Talento con la parte «cifras» abierta (CV052). Por día hasta un año y por hora hasta una semana (22023). Lee las postulaciones sin negocio, solo para sumar.';
comment on function empleo.verificar_direccion_del_local(uuid, uuid, boolean, text) is 'El equipo de Coddvisor, con la parte «cola» abierta en Talento (CV052), verifica (verdadero) o revoca (falso) la dirección de un local activo de un negocio (CV042 si el local no es de ese negocio o no está activo), tal como está hoy: anexa una marca con la huella de la dirección, quién y cuándo. Verificar pide la huella que el equipo vio en el caso (leer_caso); si la dirección cambió desde entonces, CV173. Una marca que una consulta del RUC posterior dejó sin valor no cuenta como repetida. Nunca la de una persona natural ni la de un RUC sin una consulta que diga activo_y_habido de persona jurídica (CV172). Repetir lo mismo no anexa y devuelve cuándo quedó; revocar sin marca, tampoco (null). Revocar no cancela entrevistas ya propuestas. Devuelve cuándo quedó marcada.';
