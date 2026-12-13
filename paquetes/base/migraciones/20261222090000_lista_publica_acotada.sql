-- Los cimientos de la base, solicitud 5 (R10 de Talento, T20): lo vencido no
-- pesa en la lista pública (RF-TAL-07). Plan: arquitectura/talento/rondas/r10-cimientos-de-la-base,
-- decisión 8.
--
-- Lo vencido sigue `visible` en empleo.aviso_publicado: la lista lo saltaba
-- con `vence_en > now()`, pero una página que no se llena (la última, o un
-- filtro poco común) recorría el índice de la lista hasta el final. Ningún
-- aviso a la vista se publicó hace más días que los del plan más largo, porque
-- publicar fija las dos fechas juntas. La consulta de la lista
-- (modulos/empleo/servidor/rutas.ts) se acota con este número y lee solo lo
-- publicado dentro de esos días.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.dias_de_publicacion_mas_largos() returns integer
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_dias integer;
begin
  select pg_catalog.max(d.valor) into v_dias
    from configuracion.derecho d
   where d.clave = 'talento.dias_publicado';
  -- Sin el derecho, la lista no se vacía en silencio: CV041, como en
  -- configuracion.derecho_del_negocio.
  if v_dias is null then
    raise exception 'Ningún plan tiene el derecho talento.dias_publicado' using errcode = 'CV041';
  end if;
  return v_dias;
end;
$$;
comment on function empleo.dias_de_publicacion_mas_largos() is 'Los días de publicación más largos de cualquier plan: el mayor talento.dias_publicado de configuracion.derecho, en cualquier estado (CV041 si ningún plan lo tiene), para no sacar de la lista un aviso que se publicó con un plan que después cambió. Acota la lista pública (RF-TAL-07): nada a la vista se publicó hace más días. Bajar los días de un plan saca de la lista, antes de vencer, los avisos ya publicados con más días: se planea junto con lo que ya está a la vista.';
grant execute on function empleo.dias_de_publicacion_mas_largos() to coddvisor_app;
