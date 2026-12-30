-- R60 de Talento, T2 (RF-TAL-32). Plan: arquitectura/talento/rondas/r60-el-local-y-su-zona.
--
-- Dos locales activos de un negocio no llevan el mismo nombre, sin mirar
-- mayúsculas ni espacios de más. El índice que lo cuida va en la migración común
-- que sigue; aquí se numeran los que ya se repiten, que solo puede haber en esta
-- base: el más antiguo conserva su nombre y a los demás se les suma « (2)», « (3)».
-- El negocio lo corrige después en Mi negocio.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Quien suma un local espera a que termine: no queda uno repetido a medias.
lock table nucleo.establecimiento in share row exclusive mode;

do $$
declare
  v_local record;
  v_numero integer;
  v_nombre text;
begin
  for v_local in
    select r.tenant_id, r.id, r.nombre from (
      select l.tenant_id, l.id, l.nombre, l.creado_en,
             pg_catalog.row_number() over (partition by l.tenant_id,
               pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(l.nombre, '\s+', ' ', 'g')))
               order by l.creado_en, l.id) as orden
        from nucleo.establecimiento l where l.estado = 'activo') r
     where r.orden > 1
     order by r.tenant_id, r.creado_en, r.id
  loop
    v_numero := 2;
    loop
      v_nombre := pg_catalog.btrim(v_local.nombre) || ' (' || v_numero || ')';
      exit when not exists (
        select 1 from nucleo.establecimiento o
         where o.tenant_id = v_local.tenant_id and o.estado = 'activo'
           and pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(o.nombre, '\s+', ' ', 'g')))
             = pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(v_nombre, '\s+', ' ', 'g'))));
      v_numero := v_numero + 1;
    end loop;
    update nucleo.establecimiento set nombre = v_nombre where tenant_id = v_local.tenant_id and id = v_local.id;
  end loop;
end
$$;
