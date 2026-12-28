-- Lo que las puertas de la lista del equipo de Coddvisor necesitan de las tablas
-- que existen en las dos bases (RF-TAL-52, RF-TAL-25; R44 de Talento, T3, T11 y
-- T13). Solo agrega permisos por columna, un índice y comentarios.
--
--   * El catálogo de partes nombra sumar_al_equipo: invitar, enviar otra vez,
--     cambiar un rol y devolver el acceso. Nace sin ningún rol, así que nadie lo
--     hace todavía: se enciende con una fila, en su propia solicitud.
--   * Cambiar el rol de una persona o devolverle el acceso abre otra fila, y lo
--     que la anterior le pedía a su segundo paso no se afloja: se copia.
--   * Olvidar a una persona deja eliminados sus lugares ya cerrados (BD-18): el panel no
--     la muestra más, tampoco si conserva su cuenta por un negocio.
--   * El número de cada operación guarda quién la hizo. Pasados los años de
--     identidad.anos_de_retencion_del_equipo se vacía, y para eso las puertas
--     necesitan cambiar esa columna. Su disparador no deja cambiar nada más.
--
-- Va en una común porque las tres tablas están en las dos bases. Las puertas que
-- lo usan llenan tablas de las cuentas y viven solo en la pública (BD-15, regla 6).
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola, mensajes, quienes, accesos o sumar_al_equipo. El código pregunta por la parte, nunca por el nombre del rol.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, cola, mensajes (abrir y marcar lo que alguien le escribió a Coddvisor), quienes, accesos o sumar_al_equipo (invitar, cambiar un rol y devolver el acceso; mientras ningún rol la tiene, nadie puede).';

grant insert (horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo), update (estado)
  on control.equipo_coddvisor to coddvisor_puertas_identidad;

comment on table control.operacion_del_equipo is 'Cada operación ya hecha sobre los accesos del equipo de Coddvisor, por el número de operación (op_id) de la cuenta: repetirla devuelve lo mismo (RF-NEG-12, RF-TAL-52). Sin datos de personas.';
comment on column control.operacion_del_equipo.tipo is 'Qué operación fue, como pedir, decidir o invitar. No es una lista cerrada: cada puerta trae la suya.';
grant select (id, creado_en), update (cuenta_id) on control.operacion_del_equipo to coddvisor_puertas_identidad;
create index operacion_del_equipo_por_vaciar on control.operacion_del_equipo (creado_en, id) where cuenta_id is not null;
