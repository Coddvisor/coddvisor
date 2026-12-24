-- La puerta que vacía los códigos viejos (RF-TAL-55, RNF-PRI-06; R47 de Talento,
-- T12). La llama el trabajo de cada día (limpiar_codigos, en la solicitud 3).
--
-- La huella de la conexión solo sirve para contar el tope del día: pasado un día se
-- vacía. Lo demás, a los identidad.dias_para_vaciar_un_codigo.
-- Errores propios: ninguno. Usa CV041.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.limpiar_codigos(p_lote integer) returns integer
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_dias integer := identidad.regla_de('identidad.dias_para_vaciar_un_codigo');
  v_codigos integer;
  v_conexiones integer;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  -- Lo que alguien tiene trabado queda para la próxima vuelta: el trabajo no espera.
  update control.codigo_de_entrada
     set huella_del_correo = null, huella_de_la_conexion = null, resumen_del_codigo = null, sesion_id = null,
         acertado_en = null, acertado_vence_en = null,
         vaciado_en = v_ahora, estado = 'eliminado'
   where id in (select c.id from control.codigo_de_entrada c
                 where c.vaciado_en is null and c.pedido_en <= v_ahora - pg_catalog.make_interval(days => v_dias)
                 order by c.pedido_en, c.id limit p_lote for update skip locked);
  get diagnostics v_codigos = row_count;
  update control.codigo_de_entrada set huella_de_la_conexion = null
   where id in (select c.id from control.codigo_de_entrada c
                 where c.huella_de_la_conexion is not null and c.pedido_en <= v_ahora - interval '1 day'
                 order by c.pedido_en, c.id limit p_lote for update skip locked);
  get diagnostics v_conexiones = row_count;
  return v_codigos + v_conexiones;
end
$$;
comment on function identidad.limpiar_codigos(integer) is 'Una vuelta de la limpieza de los códigos para entrar (RF-TAL-55, RNF-PRI-06): vacía hasta p_lote (de 1 a 1000) pedidos hace identidad.dias_para_vaciar_un_codigo o más, y la huella de la conexión de hasta otros tantos pedidos hace un día o más, los más viejos primero. Lo trabado queda para la próxima vuelta. Devuelve cuántos cambió: cero, cuando ya no queda nada. La llama solo el trabajo de cada día; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.limpiar_codigos(integer)');
grant execute on function identidad.limpiar_codigos(integer) to coddvisor_trabajos;
