-- Si alguien tiene un permiso en todo el negocio, y no solo en un local (RF-TAL-65,
-- RF-TAL-18; R58 de Talento, T8).
--
-- La cifra de cómo responde un negocio es de todo el negocio: quien revisa
-- postulantes en un solo local no la recibe. identidad.tiene_permiso_en_todo ya lo
-- sabe, pero ningún otro módulo la ejecuta; esta es su puerta, como
-- identidad.administra_el_negocio lo es para administrar.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.puede_en_todo_el_negocio(p_permiso text) returns boolean
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$ select identidad.tiene_permiso_en_todo(p_permiso) $$;
comment on function identidad.puede_en_todo_el_negocio(text) is 'Si la cuenta abierta por el portero tiene hoy ese permiso en todo el negocio abierto, no solo en un local. Sin membresía vigente, no. La usa Talento para decir quién lee una cifra que es de todo el negocio (RF-TAL-65, RF-TAL-18). La aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.puede_en_todo_el_negocio(text)');
