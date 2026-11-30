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
--     Una holgura que no es menor que cada cuánto copia no vale: cuenta como 0.
--   * recibir_de_guia (de 20261129120000): revisaba el texto con las reglas de la
--     comunidad antes de mirar la marca. Con una regla nueva (un largo más corto),
--     una pregunta copiada que el sitio nunca cambió fallaba al volver a viajar
--     entera, y el servicio la sacaba de circulación. Ahora el texto se revisa solo
--     cuando llega una versión nueva: no copiada, o con una marca más nueva.
--
-- Las tres funciones son del rol de la comunidad: quien migra toma ese rol para
-- reemplazarlas (como hacen 20261128230000 y 20261128232000) y lo suelta al final.
-- Conservan sus permisos. Sus comentarios se escriben de nuevo con lo que hacen.
--
-- Solo agrega: una fila de ajuste y el cuerpo nuevo de dos funciones.
-- reemplaza: comunidad.tomar_la_copia_de_guias, para darle la holgura del ajuste.
-- reemplaza: comunidad.terminar_la_copia_de_guias, para no poner corte cuando no tiene de dónde sacarlo.
-- reemplaza: comunidad.recibir_de_guia, para revisar el texto solo cuando llega una versión nueva.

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
  -- espera otra vuelta entera. Sin el ajuste, o si no es menor que cada cuánto, ninguna.
  v_holgura := coalesce(comunidad.ajuste_vigente(p_pais, 'copia_de_guias_holgura_minutos'), 0);

  insert into comunidad.copia_de_las_guias (pais_codigo) values (p_pais) on conflict (pais_codigo) do nothing;
  return query
  update comunidad.copia_de_las_guias c
     set tomada_en = v_ahora
   where c.pais_codigo = p_pais
     and (c.tomada_en is null or c.tomada_en <= v_ahora - make_interval(mins => v_cada) + make_interval(mins => case when v_holgura < v_cada then v_holgura else 0 end))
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

create or replace function comunidad.recibir_de_guia(p_pregunta uuid, p_pais text, p_ruta text, p_texto text, p_firma_nombre text, p_firma_rol text, p_firma_rubro text, p_firma_region text, p_firma_tamano text, p_respuesta text, p_publicada_ms bigint, p_cambiada_ms bigint, p_tambien integer, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_guia comunidad.guia;
  v_id uuid;
  v_respuesta uuid;
  v_clave text := p_pregunta::text;
  v_publicada timestamptz;
  v_cambiada timestamptz;
  v_copia comunidad.copia_de_guia;
  v_nuevo comunidad.aporte;
  v_raiz comunidad.aporte;
  v_nombre text;
  v_rol text;
  v_rubro text;
  v_region text;
  v_tamano text;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_recibir_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), convert_to(p_ruta, 'UTF8'), convert_to(p_texto, 'UTF8'),
          coalesce(convert_to(p_firma_nombre, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_rol, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_rubro, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_region, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_tamano, 'UTF8'), ''::bytea), convert_to(p_respuesta, 'UTF8'),
          int8send(p_publicada_ms), int8send(p_cambiada_ms), int4send(p_tambien)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_guia from comunidad.guia g where g.pais_codigo = p_pais and g.ruta = p_ruta and g.archivado_en is null;
  if not found then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  if p_tambien is null or p_tambien < 0 or p_publicada_ms is null or p_cambiada_ms is null or p_cambiada_ms < p_publicada_ms then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  -- Nunca en el futuro: la hora del sitio no manda sobre la de la base.
  v_publicada := least(to_timestamp(p_publicada_ms / 1000.0), now());
  v_cambiada := to_timestamp(p_cambiada_ms / 1000.0);
  v_nombre := nullif(btrim(p_firma_nombre), '');
  v_rol := comunidad.rol_conocido(p_firma_rol);
  v_rubro := comunidad.rubro_conocido(p_firma_rubro);
  v_region := comunidad.region_conocida(p_pais, p_firma_region);
  -- El tamaño acompaña a algo del negocio, como en el sitio.
  v_tamano := case when coalesce(v_rol, v_rubro, v_region) is not null then comunidad.tamano_que_se_publica(p_firma_tamano) end;

  -- Primero lo de la copia: dos copias de la misma pregunta, o una copia y un
  -- quitar, se ponen en fila aquí.
  insert into comunidad.copia_de_guia (pais_codigo, pregunta_del_sitio_id, cambiada_en) values (p_pais, p_pregunta, v_cambiada)
  on conflict (pais_codigo, pregunta_del_sitio_id) do nothing;
  select * into v_copia from comunidad.copia_de_guia c where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta for update;

  v_id := comunidad.id_de_lo_cargado('guia', v_clave);
  v_respuesta := comunidad.id_de_lo_cargado('guia', v_clave || '/respuesta');
  if v_copia.quitada_en is not null then
    return v_id;
  end if;
  -- El texto se revisa solo cuando llega una versión nueva: una pregunta que no
  -- está copiada, o una marca más nueva que la copiada. Con una igual o más vieja
  -- no cambia nada del texto, así que no se revisa: si no, una regla nueva de la
  -- comunidad (un largo más corto) rechazaría preguntas que el sitio nunca cambió.
  if not exists (select 1 from comunidad.aporte a where a.id = v_id) or v_cambiada > v_copia.cambiada_en then
    perform comunidad.exigir_texto(p_pais, 'pregunta', p_texto);
    perform comunidad.exigir_texto(p_pais, 'respuesta', p_respuesta);
  end if;

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                autoria_codigo, firma_de_guia_nombre, firma_de_guia_rol_codigo, firma_de_guia_rubro_codigo,
                                firma_de_guia_region_codigo, firma_de_guia_tamano_codigo, tambien_en_la_guia, texto,
                                configuracion_de_busqueda, origen_codigo, origen_clave, guia_codigo, publicado_en)
  values (v_id, 'pregunta', 0, v_id, p_pais, v_guia.espacio_codigo, 'tema', 'guia', v_nombre, v_rol, v_rubro, v_region, v_tamano,
          p_tambien, p_texto, comunidad.busqueda_de(p_pais), 'guia', v_clave, v_guia.codigo, v_publicada)
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    perform comunidad.al_nacer_un_aporte(v_nuevo);
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_id for update;
  if v_raiz.pais_codigo <> p_pais or v_raiz.guia_codigo <> v_guia.codigo then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  if comunidad.fuera_de_circulacion(v_raiz) then
    return v_id;
  end if;

  if v_nuevo.id is null and v_cambiada > v_copia.cambiada_en then
    -- Un cambio más nuevo en el sitio: lo de antes se reemplaza, sin guardarlo.
    update comunidad.aporte a
       set texto = p_texto, firma_de_guia_nombre = v_nombre, firma_de_guia_rol_codigo = v_rol,
           firma_de_guia_rubro_codigo = v_rubro, firma_de_guia_region_codigo = v_region,
           firma_de_guia_tamano_codigo = v_tamano, tambien_en_la_guia = greatest(a.tambien_en_la_guia, p_tambien)
     where a.id = v_id
       and (a.texto, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
            a.firma_de_guia_region_codigo, a.firma_de_guia_tamano_codigo, a.tambien_en_la_guia)
           is distinct from (p_texto, v_nombre, v_rol, v_rubro, v_region, v_tamano, greatest(a.tambien_en_la_guia, p_tambien));
    update comunidad.aporte a set texto = p_respuesta
     where a.id = v_respuesta and a.texto is distinct from p_respuesta and a.retirado_en is null;
    update comunidad.copia_de_guia c set cambiada_en = v_cambiada
     where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta;
  elsif v_nuevo.id is null and p_tambien > v_raiz.tambien_en_la_guia then
    -- Una lista igual o más vieja: solo lo que en el sitio solo crece.
    update comunidad.aporte a set tambien_en_la_guia = p_tambien where a.id = v_id;
  end if;

  v_nuevo := null;
  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                autoria_de_la_raiz_codigo, texto, configuracion_de_busqueda, origen_codigo, origen_clave,
                                guia_codigo, publicado_en)
  values (v_respuesta, 'respuesta', 1, v_id, v_id, 0, p_pais, 'equipo', 'guia', p_respuesta, comunidad.busqueda_de(p_pais),
          'guia', v_clave || '/respuesta', v_guia.codigo, v_raiz.publicado_en)
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    perform comunidad.al_nacer_un_aporte(v_nuevo);
    perform comunidad.poner_eleccion(v_raiz, v_respuesta, null);
  end if;
  return v_id;
end
$$;

comment on function comunidad.tomar_la_copia_de_guias(text, bigint, integer, bytea) is 'Puerta: le dice a una sola copia del servicio, cada vez que pasa el ajuste copia_de_guias_cada_minutos (menos la holgura de copia_de_guias_holgura_minutos), que le toca copiar las preguntas de las guías, con su seña y desde qué marca basta lo liviano. A las demás no les devuelve nada.';
comment on function comunidad.terminar_la_copia_de_guias(text, bigint, bigint, bigint, bigint, integer, bytea) is 'Puerta: la copia que tomó la copia de las guías avisa que leyó la lista entera. Pone desde qué marca basta lo liviano: la más nueva que vio, menos lo que tardó y el margen, y antes de lo que falló. Sin un corte anterior y sin de dónde sacarlo, no pone ninguno. Si otra la tomó después, no hace nada.';
comment on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) is 'Puerta: copia o pone al día una pregunta que el sitio publica, con su respuesta del equipo elegida, en el tema de su guía. Lo más nuevo reemplaza, sin guardar lo de antes, y solo eso se revisa con las reglas del texto; lo más viejo no pisa. Lo que el sitio dejó de publicar no vuelve.';

reset role;
-- La tabla es de quien migra: su comentario, ya sin el rol de la comunidad.
comment on column comunidad.copia_de_las_guias.tomada_en is 'Cuándo una copia del servicio tomó la copia por última vez, al milisegundo. Hasta que pase el ajuste copia_de_guias_cada_minutos, menos la holgura de copia_de_guias_holgura_minutos, ninguna otra la toma. Es también la seña con que la termina.';
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
