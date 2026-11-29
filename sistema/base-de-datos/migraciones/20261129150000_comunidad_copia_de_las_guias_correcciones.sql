-- La comunidad, etapa 2: lo que encontró la segunda revisión de la copia de las guías.
--
-- La #158 se unió antes de aplicar la segunda revisión. Esta migración corrige,
-- en la base, dos de sus hallazgos (los demás van en el servicio y el Worker):
--
--   * terminar_la_copia_de_guias: sin un corte anterior, y sin margen o sin una
--     marca vista, ponía de corte la hora de la toma (least() salta el nulo) y no
--     cuidaba lo que falló. Ahora queda sin corte: la vez siguiente viaja todo
--     entero, que es lo seguro.
--   * tomar_la_copia_de_guias: exigía una hora exacta al milisegundo. La vuelta del
--     reloj que llegaba unos segundos antes que la anterior esperaba otra vuelta
--     entera, y la copia corría cada 75 minutos. Ahora tiene una holgura, el ajuste
--     copia_de_guias_holgura_minutos (2), siempre menor que cada cuánto copia: sigue
--     corriendo una sola por vez, porque la toma va en fila sobre la fila del país.
--
-- Las dos funciones son del rol de la comunidad: quien migra toma ese rol para
-- reemplazarlas, como en 20261129120000_comunidad_carga_del_equipo.sql, y lo suelta
-- al final. Conservan sus permisos.
--
-- Solo agrega: una fila de ajuste y el cuerpo nuevo de dos funciones.
-- reemplaza: comunidad.tomar_la_copia_de_guias, para darle la holgura del ajuste.
-- reemplaza: comunidad.terminar_la_copia_de_guias, para no poner corte cuando no tiene de dónde sacarlo.

insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values
  -- Cuántos minutos antes de la hora del ajuste se puede volver a tomar la copia.
  ('PE', 'copia_de_guias_holgura_minutos', '2026-11-29 00:00:00-05', 2);

grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;
set role coddvisor_comunidad;

create or replace function comunidad.tomar_la_copia_de_guias(p_pais text, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (tomada_ms bigint, liviano_hasta_ms bigint)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cada integer;
  v_holgura integer;
  v_ahora timestamptz := date_trunc('milliseconds', now());
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_tomar_la_copia_de_guias',
    array[convert_to(p_pais, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not exists (select 1 from comunidad.guia g where g.pais_codigo = p_pais) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  -- Sin su ajuste, la copia no se hace (requisito 12).
  v_cada := comunidad.ajuste_vigente(p_pais, 'copia_de_guias_cada_minutos');
  if v_cada is null or v_cada = 0 then
    return;
  end if;
  -- La holgura: la vuelta del reloj que llega unos segundos antes que la anterior no
  -- espera otra vuelta entera. Sin el ajuste, ninguna.
  v_holgura := coalesce(comunidad.ajuste_vigente(p_pais, 'copia_de_guias_holgura_minutos'), 0);

  insert into comunidad.copia_de_las_guias (pais_codigo) values (p_pais) on conflict (pais_codigo) do nothing;
  return query
  update comunidad.copia_de_las_guias c
     set tomada_en = v_ahora
   where c.pais_codigo = p_pais
     and (c.tomada_en is null or c.tomada_en <= v_ahora - make_interval(mins => v_cada) + make_interval(mins => least(v_holgura, v_cada - 1)))
  returning comunidad.ms_de_instante(c.tomada_en), comunidad.ms_de_instante(c.liviano_hasta_en);
end
$$;

create or replace function comunidad.terminar_la_copia_de_guias(p_pais text, p_tomada_ms bigint, p_vista_ms bigint, p_fallida_ms bigint,
                                                     p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_copia comunidad.copia_de_las_guias;
  v_margen integer;
  v_ahora timestamptz := now();
  v_corte timestamptz;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_terminar_la_copia_de_guias',
    array[convert_to(p_pais, 'UTF8'), coalesce(int8send(p_tomada_ms), ''::bytea),
          coalesce(int8send(p_vista_ms), ''::bytea), coalesce(int8send(p_fallida_ms), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_tomada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  select * into v_copia from comunidad.copia_de_las_guias c where c.pais_codigo = p_pais for update;
  if not found or v_copia.tomada_en is distinct from comunidad.instante_de_ms(p_tomada_ms) then
    return false;
  end if;

  v_margen := nullif(comunidad.ajuste_vigente(p_pais, 'copia_de_guias_margen_minutos'), 0);
  v_corte := v_copia.liviano_hasta_en;
  if v_margen is not null and p_vista_ms is not null then
    -- Lo que tardó la copia, medido con el reloj de la base: de que se tomó a ahora.
    v_corte := comunidad.instante_de_ms(p_vista_ms) - (v_ahora - v_copia.tomada_en) - make_interval(mins => v_margen);
  end if;
  if v_corte is not null and p_fallida_ms is not null then
    -- Lo que falló vuelve a viajar entero: el corte queda un milisegundo antes de su marca.
    v_corte := least(v_corte, comunidad.instante_de_ms(p_fallida_ms - 1));
  end if;

  update comunidad.copia_de_las_guias c
     set terminada_en = v_ahora,
         -- Nunca después de la toma menos el margen: si el reloj del sitio iba adelantado, la
         -- marca más nueva puede ser del futuro. Bajar el corte siempre es seguro.
         -- Sin corte (ninguno antes, y esta no tuvo de dónde sacarlo), queda sin corte:
         -- least() saltaría el nulo y pondría la toma, sin cuidar lo que falló.
         liviano_hasta_en = case when v_corte is null then null
                                 else least(v_corte, v_copia.tomada_en - make_interval(mins => coalesce(v_margen, 0))) end
   where c.pais_codigo = p_pais;
  return true;
end
$$;

reset role;
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
