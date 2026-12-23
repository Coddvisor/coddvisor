-- R21, T13 ampliada (modo cambio del 22-dic-2026, decisión 12 del plan;
-- RNF-PRI-06). La regla de la marca por el nombre pide que una columna cuyo
-- nombre sugiere un dato de una persona diga si lo es. Los dos sueldos de un
-- aviso no lo son: son la oferta del negocio para el puesto, que fija antes
-- de saber a quién contrata, y se publican. Con [personal], el libro
-- empleo.aviso_version.contenido, que los copia y solo se anexa, guardaría
-- un dato personal que no se puede vaciar.
--
-- Solo cambia dos comentarios: no toca filas, tipos ni estadísticas.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

comment on column empleo.aviso_opcion.sueldo is '[no personal] El sueldo bruto por unidad de pago que el negocio ofrece en esta opción. Es del puesto, no de una persona: el negocio lo fija antes de saber a quién contrata, y sale a la vista solo al publicar el aviso (un borrador, uno en revisión o uno rechazado no se muestra). Vacío en un borrador que no lo dice todavía. Lo que cobra una persona contratada no va aquí: es un dato sensible, sus ingresos, y va marcado así en su propia tabla.';

comment on column empleo.opcion_publicada.sueldo is '[no personal] El sueldo bruto por unidad de pago que ofrece el aviso, a la vista de todos: copia de empleo.aviso_opcion.sueldo al publicar, con su misma marca. Es del puesto, no de una persona: no dice cuánto cobra quien se contrate, y Coddvisor no anota a quién se contrató. Lo que cobra una persona es un dato sensible y va en su propia tabla.';
