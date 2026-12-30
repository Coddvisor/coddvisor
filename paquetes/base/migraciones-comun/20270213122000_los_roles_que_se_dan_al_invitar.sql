-- Los roles que se dan al invitar al equipo de Coddvisor (RF-TAL-52, RF-TAL-25; R44 de
-- Talento, T29). Cuáles son es un dato (control.rol_del_equipo.es_ofrecible_al_invitar):
-- la pantalla los pide y no los lleva escritos. Los ve quien ve quiénes son del equipo.
--
-- Va en una común porque solo usa lo que está en las dos bases (BD-15, regla 6).
-- Errores propios: ninguno (usa CV052).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.roles_que_se_dan_al_invitar() returns table (codigo text, clave text)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_ahora timestamptz := pg_catalog.clock_timestamp();
begin
  perform identidad.revisar_quienes();
  return query select r.codigo, r.clave_de_texto from control.rol_del_equipo r
    where r.sistema = nucleo.equipo_sistema_actual() and r.estado = 'activo' and r.es_ofrecible_al_invitar
      and r.vigente_desde <= v_ahora and (r.vigente_hasta is null or v_ahora < r.vigente_hasta)
      -- Un rol sin ninguna parte vigente no abre nada: tampoco se ofrece.
      and exists (select 1 from control.parte_del_rol_del_equipo p
                  where p.rol_codigo = r.codigo and p.estado = 'activo'
                    and p.vigente_desde <= v_ahora and (p.vigente_hasta is null or v_ahora < p.vigente_hasta))
    order by r.orden, r.codigo;
end
$$;
comment on function identidad.roles_que_se_dan_al_invitar() is 'Los roles que hoy se pueden dar al invitar o al cambiar el de una persona en el sistema abierto, en su orden, con la clave de su nombre en el catálogo de textos (RF-TAL-52). Solo para quien ve la parte «quienes» (CV052). Quien decide al darlo es la puerta que lo da.';
select nucleo.preparar_puerta('identidad.roles_que_se_dan_al_invitar()');
grant execute on function identidad.roles_que_se_dan_al_invitar() to coddvisor_app;
