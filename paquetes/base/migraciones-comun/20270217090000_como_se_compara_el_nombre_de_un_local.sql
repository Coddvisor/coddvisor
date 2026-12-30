-- R60 de Talento, T2 (RF-TAL-32). Cuándo dos nombres de local son el mismo para quien
-- los lee: sin mirar mayúsculas, espacios de más ni letras que no se ven, y con la
-- tilde escrita de una forma o de otra. La usan el índice que no deja repetirlo, la
-- numeración de los que ya se repetían y la puerta que lo guarda: una sola regla.
--
-- Va en las dos bases: la usa un índice de nucleo.establecimiento.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function nucleo.nombre_para_comparar(p_nombre text) returns text
language sql
immutable
parallel safe
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(normalize(p_nombre, nfc),
      '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]+', '', 'g'),
    '[\s\u0000-\u0020\u007F-\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u2800\u3000]+', ' ', 'g')))
$$;
comment on function nucleo.nombre_para_comparar(text) is 'Un nombre como se compara con otro: en minúsculas, con la tilde de una sola forma, sin letras que no se ven y con un solo espacio entre palabras (RF-TAL-32). Vacío si no tiene nada que se vea. No cambia nunca lo que devuelve: la usa un índice.';
revoke execute on function nucleo.nombre_para_comparar(text) from public;
-- El índice corre con el permiso de quien escribe el local.
grant execute on function nucleo.nombre_para_comparar(text) to coddvisor_puertas_identidad;
