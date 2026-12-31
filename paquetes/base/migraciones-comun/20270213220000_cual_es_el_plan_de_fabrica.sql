-- R55 de Talento, T7 (RF-TAL-62, RF-PLA-02). Plan:
-- arquitectura/talento/rondas/r55-planes, decisión 1.
--
-- El plan que se tiene sin pedirlo no se ofrece ni dice que «todavía no se puede
-- contratar». Cuál es, es un dato: esta función lo da, para que nadie lo adivine
-- por su nombre ni por su lugar en la lista. Llega a las dos bases, como
-- configuracion.planes_del_negocio (BD-15, regla 6).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function configuracion.plan_de_fabrica() returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select p.codigo from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo'
$$;
comment on function configuracion.plan_de_fabrica() is 'El código del plan que tiene un negocio sin otro: al que se vuelve solo, sin pedirlo (RF-TAL-62, RF-PLA-02). Vacío si no hay uno activo. Otro módulo lo pide aquí, sin leer la tabla.';
revoke all on function configuracion.plan_de_fabrica() from public;
grant execute on function configuracion.plan_de_fabrica() to coddvisor_app;
