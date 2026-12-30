-- R60 de Talento, T2 (RF-TAL-32). Plan: arquitectura/talento/rondas/r60-el-local-y-su-zona.
--
-- Dos locales activos de un negocio no llevan el mismo nombre. Aquí se numeran los
-- que ya se repiten, que solo puede haber en esta base: el más antiguo conserva su
-- nombre y a los demás se les suma « (2)», « (3)». El negocio lo corrige después en
-- Mi negocio.
--
-- El índice que lo cuida nace aquí mismo, con la tabla todavía trabada: en otra
-- transacción, un repetido podía entrar entre las dos y la segunda ya no terminaba.
-- La migración común que sigue lo crea donde falte, en la base del ERP.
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
               nucleo.nombre_para_comparar(l.nombre)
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
           and nucleo.nombre_para_comparar(o.nombre)
             = nucleo.nombre_para_comparar(v_nombre));
      v_numero := v_numero + 1;
    end loop;
    update nucleo.establecimiento set nombre = v_nombre where tenant_id = v_local.tenant_id and id = v_local.id;
  end loop;
end
$$;

create unique index establecimiento_nombre_unico on nucleo.establecimiento
  (tenant_id, nucleo.nombre_para_comparar(nombre)) where estado = 'activo';
-- El nombre es personal: el índice tampoco deja muestras en las estadísticas (BD-17).
alter index nucleo.establecimiento_nombre_unico alter column 2 set statistics 0;
