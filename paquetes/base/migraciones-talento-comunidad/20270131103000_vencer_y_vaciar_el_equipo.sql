-- El trabajo que cuida la lista del equipo de Coddvisor (RF-TAL-52, RNF-PRI-06; R44
-- de Talento, T13). Una vuelta hace cinco cosas, cada una hasta el lote:
--
--   1. Vence las invitaciones que ya pasaron su plazo: se vacían el correo y el nombre
--      y, con ellos, el alta que dejaba crear la cuenta (T4).
--   2. Pasados los años de identidad.anos_de_retencion_del_equipo (2), vacía cada nombre
--      que ya no se muestra, y el último de quien salió del equipo hace más que eso.
--   3. Lo mismo quién y a quién en el historial, y los nombres que cita: la anotación sigue.
--   4. Quién invitó y quién aceptó en cada invitación cerrada.
--   5. Quién hizo cada operación guardada, también las de los pedidos de acceso: ahí
--      quedaría dicho quién invitó.
--
-- No espera a nadie: lo que otro tiene trabado queda para la próxima vuelta. La llama
-- el trabajo cuidar_el_equipo, que llega con la solicitud 2 (T26).
-- Errores propios: ninguno (usa 22023 y CV041).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

comment on column control.nombre_del_equipo.nombre is '[personal] El nombre que se muestra. Se vacía al olvidar la cuenta y, pasados los años de identidad.anos_de_retencion_del_equipo, el que ya no se muestra y el de quien salió del equipo.';

-- Cada fase busca con su índice, que solo tiene lo que falta vaciar. La del último nombre
-- de quien salió recorre los nombres de hoy: son tantos como personas tuvo el equipo.
create index nombre_del_equipo_por_vaciar on control.nombre_del_equipo (vigente_hasta, id) where nombre is not null and vigente_hasta is not null;
create index cambio_del_equipo_por_vaciar on control.cambio_del_equipo (creado_en, id) where actor_id is not null or cuenta_id is not null;
create index invitacion_al_equipo_por_vaciar on control.invitacion_al_equipo (cerrada_en, id) where cerrada_en is not null and (invitada_por is not null or aceptada_por is not null);

create function identidad.cuidar_el_equipo(p_lote integer) returns integer
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_hasta timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_fase integer;
  v_total integer := 0;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
    where id in (select i.id from control.invitacion_al_equipo i
                  where i.situacion = 'pendiente' and i.vence_en <= pg_catalog.now()
                  order by i.vence_en, i.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.nombre_del_equipo set nombre = null
    where id in (select n.id from control.nombre_del_equipo n
                  where n.nombre is not null and n.vigente_hasta < v_hasta
                  order by n.vigente_hasta, n.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  -- El último nombre de quien ya no es del equipo: desde entonces se la nombra como en su cuenta.
  update control.nombre_del_equipo set nombre = null
    where id in (select n.id from control.nombre_del_equipo n
                  where n.nombre is not null and n.vigente_hasta is null
                    and not exists (select 1 from control.equipo_coddvisor e
                                     where e.cuenta_id = n.cuenta_id and e.estado = 'activo'
                                       and (e.vigente_hasta is null or e.vigente_hasta >= v_hasta))
                  order by n.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.cambio_del_equipo set actor_id = null, cuenta_id = null, nombre_antes_id = null, nombre_despues_id = null
    where id in (select c.id from control.cambio_del_equipo c
                  where (c.actor_id is not null or c.cuenta_id is not null) and c.creado_en < v_hasta
                  order by c.creado_en, c.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.invitacion_al_equipo set invitada_por = null, aceptada_por = null
    where id in (select i.id from control.invitacion_al_equipo i
                  where i.cerrada_en < v_hasta and (i.invitada_por is not null or i.aceptada_por is not null)
                  order by i.cerrada_en, i.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.operacion_del_equipo set cuenta_id = null
    where id in (select o.id from control.operacion_del_equipo o
                  where o.cuenta_id is not null and o.creado_en < v_hasta
                  order by o.creado_en, o.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  return v_total + v_fase;
end
$$;
comment on function identidad.cuidar_el_equipo(integer) is 'Una vuelta del trabajo que cuida la lista del equipo (RF-TAL-52, RNF-PRI-06), hasta p_lote filas (de 1 a 1000) en cada fase: vence y vacía las invitaciones que pasaron su plazo y, pasados los años de identidad.anos_de_retencion_del_equipo, vacía los nombres que ya no se muestran y el último de quien salió del equipo, las personas del historial, quién invitó y quién aceptó, y quién hizo cada operación guardada. Las filas siguen. Lo trabado queda para la próxima vuelta. Devuelve cuántas cambió: cero, cuando ya no queda nada. La llama solo el trabajo de cada día; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.cuidar_el_equipo(integer)');
grant execute on function identidad.cuidar_el_equipo(integer) to coddvisor_trabajos;
