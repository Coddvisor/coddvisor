-- La comunidad, etapa 2: una corrección del sitio que no entra no deja lo de
-- antes a la vista, y la pregunta vuelve cuando entra bien.
--
-- Lo encontró la revisión independiente del aviso de privacidad (#162). El
-- aviso promete que si el equipo corrige una pregunta en la guía (por ejemplo,
-- para quitarle un DNI), la comunidad hace lo mismo. Pero la copia revisa el
-- texto nuevo con las reglas de la comunidad antes de reemplazar, y el sitio no
-- las tiene todas: si la respuesta nombra «sunat.gob.pe» (CV327), la copia falla
-- y la comunidad seguía mostrando la versión vieja, con el DNI. La #163 la saca
-- de circulación, pero para siempre, como lo que el sitio archiva: guarda su
-- texto (con el DNI) en comunidad.texto_retirado, que solo se anexa, y no vuelve
-- aunque el equipo la arregle.
--
-- Ahora una pregunta copiada cuyo cambio no entra espera fuera de circulación:
--   * comunidad.apartar_de_guia: la puerta con que el servicio avisa que un
--     cambio del sitio, con su marca, no entró. Si lo que se ve es más viejo, la
--     pregunta y su respuesta salen de circulación sin guardar su texto ni la
--     firma: es lo de antes de una corrección, y el sitio no lo guarda. En lo
--     reservado queda la marca que espera.
--   * recibir_de_guia: cuando llega ese cambio, u otro más nuevo, y entra, la
--     pregunta vuelve a circulación con el texto nuevo, en la misma dirección,
--     con su respuesta elegida y sus «Me sirvió». Uno más viejo no la trae: el
--     sitio ya lo reemplazó, y podría traer lo que la corrección quitó.
--   * comunidad.dejar_fuera_de_circulacion: el cuerpo de sacar_de_circulacion,
--     que ahora puede no guardar el texto. Sigue siendo una sola pieza la que saca
--     algo de circulación.
--   * comunidad.volver_a_circulacion: lo inverso, solo para lo que salió sin
--     guardar su texto. Lo que se guardó en comunidad.texto_retirado (lo retiró
--     su autor, o el sitio lo archivó) no vuelve nunca.
--   * tambien_de_guia: la versión que ya se sabe que no entró, viajando liviana,
--     no hace bajar el corte (antes, todo volvía a viajar entero una hora sí y
--     otra no).
--
-- Estados que la tabla hace imposibles:
--   * una marca que espera sin una copia anterior, o que no es más nueva que lo
--     copiado (copia_de_guia_lo_que_espera).
--
-- Lo que no cubre, a la vista:
--   * Si el servicio se cae entre la falla y el apartado, la versión vieja sigue a
--     la vista hasta la copia siguiente, que la vuelve a intentar.
--   * Lo que espera y el sitio archiva después no queda anotado como quitado (la
--     copia compara con lo que está en circulación): sigue fuera, y si el sitio la
--     vuelve a publicar con un cambio más nuevo, vuelve.
--   * Una pregunta que el equipo pasa a otra guía en el sitio deja de verse y no
--     vuelve: lo copiado no cambia de guía ni de tema (CV332, como antes).
--   * Lo copiado con una marca del futuro (un reloj del sitio adelantado) toma
--     por más vieja una corrección real, que entonces ni se copia ni se aparta.
--     Ya pasaba antes; la marca que espera, en cambio, nunca pasa de ahora.
--   * Lo que viaja liviano con una marca más nueva que lo copiado (un corte mal
--     puesto) solo se descubre si su «A mí también me pasa» creció: la marca
--     copiada es reservada, y el servicio no la ve. Ya pasaba antes.
--   * La etapa 4, que suma lo oculto y lo retirado por orden legal, tiene que
--     impedir que vuelva algo que se retiró mientras esperaba.
--
-- Códigos de error nuevos: ninguno. Lo que no tiene forma es CV332 (carga_invalida).
--
-- Solo agrega: una columna, una regla de la tabla, tres funciones y el cuerpo
-- nuevo de tres.
-- reemplaza: comunidad.sacar_de_circulacion, para que su cuerpo viva en comunidad.dejar_fuera_de_circulacion, que puede no guardar el texto. Lo que hace no cambia.
-- reemplaza: comunidad.tambien_de_guia (de 20261129130000), para que la versión que ya se sabe que no entró devuelva true y no haga bajar el corte. Lo demás queda igual.
-- reemplaza: comunidad.recibir_de_guia (de 20261129150000), para que lo que espera su corrección vuelva a circulación con un cambio igual o más nuevo que el que esperaba. Lo demás queda igual.

-- ---------------------------------------------------------------------------
-- La marca que espera
-- ---------------------------------------------------------------------------
alter table comunidad.copia_de_guia add column cambio_sin_copiar_en timestamptz;
alter table comunidad.copia_de_guia add constraint copia_de_guia_lo_que_espera
  check (cambio_sin_copiar_en is null or (cambiada_en is not null and cambio_sin_copiar_en > cambiada_en));

comment on column comunidad.copia_de_guia.cambio_sin_copiar_en is 'La marca del cambio más nuevo del sitio que no entró, cuando ya había una versión copiada. Mientras está llena, la pregunta y su respuesta esperan fuera de circulación, sin su texto ni la firma. Se vacía cuando entra ese cambio u otro más nuevo. Siempre más nueva que cambiada_en.';
comment on table comunidad.copia_de_guia is 'De cada pregunta del sitio que la copia tocó: la marca del último cambio que se copió, la del cambio que no entró y si el sitio la dejó de publicar. Lo que llega con una marca más vieja no pisa lo copiado, lo que espera su corrección no vuelve con una versión anterior, y lo quitado no vuelve. La escriben solo las puertas de la copia.';
comment on column comunidad.aporte.retirado_en is 'Cuándo salió de circulación: su autor lo retiró, el sitio dejó de publicar la pregunta de una guía, o el cambio de esa pregunta no entró (vuelve a quedar vacío cuando entra). Vacío mientras está en circulación.';

-- ---------------------------------------------------------------------------
-- a. Sacar de circulación, guardando el texto o no
-- ---------------------------------------------------------------------------
-- El cuerpo de comunidad.sacar_de_circulacion (20261128230000), con una sola
-- diferencia: sin p_guardar_el_texto, el texto no pasa a comunidad.texto_retirado
-- y se pierde. Así sale lo copiado de una guía cuyo cambio no entró: es lo de
-- antes de una corrección, y el sitio no lo guarda. Lo demás, igual: marca el
-- aporte, apaga sus filas en las listas o resta su respuesta, y quita la
-- elección. Traba la raíz del hilo para escribir. Es la única pieza que saca algo
-- de circulación, y se puede repetir.
create function comunidad.dejar_fuera_de_circulacion(p_aporte uuid, p_guardar_el_texto boolean) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_raiz comunidad.aporte;
  v_fila record;
  v_cuando timestamptz;
begin
  if p_guardar_el_texto is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if not found then
    return;
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v.raiz_id for update;
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if comunidad.fuera_de_circulacion(v) then
    return;
  end if;

  -- Nunca antes de que salió: lo sin firma sale con la hora de su tanda, que
  -- puede ser posterior al comienzo de esta transacción.
  v_cuando := greatest(now(), v.publicado_en);
  if p_guardar_el_texto then
    insert into comunidad.texto_retirado (aporte_id, texto, retirado_en) values (v.id, v.texto, v_cuando);
  end if;
  update comunidad.aporte a set retirado_en = v_cuando, texto = null where a.id = p_aporte returning * into v;
  if v.nivel = 0 then
    for v_fila in select h.id from comunidad.hilo h where h.raiz_id = v.id order by h.id loop
      update comunidad.hilo h set esta_en_circulacion = false where h.id = v_fila.id;
    end loop;
  elsif comunidad.cuenta_como_respuesta(v, v_raiz) then
    perform comunidad.mover_respuestas(v.raiz_id, -1, null);
  end if;
  if exists (select 1 from comunidad.respuesta_elegida e where e.id = v.raiz_id and e.respuesta_id = v.id) then
    perform comunidad.poner_eleccion(v_raiz, null, null);
  end if;
end
$$;

comment on function comunidad.dejar_fuera_de_circulacion(uuid, boolean) is 'Saca un aporte de circulación: lo marca, guarda su texto aparte (o no, sin p_guardar_el_texto), apaga sus listas o resta su respuesta y quita la elección. Traba la raíz del hilo para escribir. Es la única pieza que lo hace, y se puede repetir.';

-- ---------------------------------------------------------------------------
-- b. Volver a circulación
-- ---------------------------------------------------------------------------
-- Lo inverso de dejar_fuera_de_circulacion, con el texto nuevo: el aporte vuelve a
-- tener texto y búsqueda, sus filas vuelven a las listas o su respuesta vuelve a
-- sumar. La elección la pone quien llama. Solo para lo copiado de una guía que
-- salió sin guardar su texto: lo que salió guardándolo no vuelve nunca, y si se
-- pide, falla (CV332). Traba la raíz del hilo para escribir, como al sacar. Se
-- puede repetir: lo que ya está en circulación no cambia. Solo la llama
-- recibir_de_guia.
create function comunidad.volver_a_circulacion(p_aporte uuid, p_texto text) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_raiz comunidad.aporte;
  v_fila record;
begin
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if not found then
    return;
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v.raiz_id for update;
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if not comunidad.fuera_de_circulacion(v) then
    return;
  end if;
  if v.origen_codigo <> 'guia' or p_texto is null
     or exists (select 1 from comunidad.texto_retirado r where r.aporte_id = v.id) then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  update comunidad.aporte a set retirado_en = null, texto = p_texto where a.id = p_aporte returning * into v;
  if v.nivel = 0 then
    for v_fila in select h.id from comunidad.hilo h where h.raiz_id = v.id order by h.id loop
      update comunidad.hilo h set esta_en_circulacion = true where h.id = v_fila.id;
    end loop;
  elsif comunidad.cuenta_como_respuesta(v, v_raiz) then
    perform comunidad.mover_respuestas(v.raiz_id, 1, null);
  end if;
end
$$;

comment on function comunidad.volver_a_circulacion(uuid, text) is 'Vuelve a poner en circulación, con su texto nuevo, lo copiado de una guía que salió sin guardar su texto: vuelve a las listas o vuelve a sumar como respuesta. Lo que salió guardando su texto no vuelve (CV332). Traba la raíz del hilo para escribir. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- c. Apartar una pregunta cuyo cambio no entró
-- ---------------------------------------------------------------------------
-- El servicio la llama cuando una pregunta de la lista del sitio no se pudo
-- copiar, sea por lo que sea (un texto que la comunidad no acepta, una guía que
-- no conoce, una pregunta sin forma, la base), con la marca de esa versión. La
-- base decide si había algo que apartar: si la pregunta ya estaba copiada, no se
-- quitó y lo copiado es más viejo que esa marca, ella y su respuesta salen de
-- circulación sin guardar su texto, la firma se vacía y la marca queda
-- esperando. Si no (nunca se copió, ya se quitó, o lo copiado es esa versión o
-- una más nueva), no hace nada. Devuelve true solo si sacó algo de la vista en
-- esta llamada. Se puede repetir: lo que ya espera sigue fuera, y con una marca
-- más nueva, la que espera sube. Firma «comunidad_apartar_de_guia»: la pregunta,
-- el país y la marca en milisegundos.
create function comunidad.apartar_de_guia(p_pregunta uuid, p_pais text, p_cambiada_ms bigint,
                                          p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
  v_respuesta uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text || '/respuesta');
  v_copia comunidad.copia_de_guia;
  v_espera timestamptz;
  v_a_la_vista boolean;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_apartar_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), int8send(p_cambiada_ms)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_cambiada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  -- En el mismo orden que las demás puertas de la copia: primero la copia.
  select * into v_copia from comunidad.copia_de_guia c
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta
   for update;
  if not found or v_copia.quitada_en is not null or v_copia.cambiada_en is null
     or comunidad.ms_de_instante(v_copia.cambiada_en) >= p_cambiada_ms then
    return false;
  end if;
  select a.texto is not null into v_a_la_vista
    from comunidad.aporte a where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia';
  if not found then
    return false;
  end if;

  -- La marca que espera nunca pasa de ahora: una marca del futuro (un reloj del
  -- sitio adelantado, un dato roto) dejaría la pregunta fuera hasta esa fecha,
  -- porque la corrección de verdad llegaría con una marca menor. Y siempre queda
  -- después de lo copiado, aunque lo copiado venga del futuro.
  v_espera := greatest(v_copia.cambio_sin_copiar_en,
                       least(comunidad.instante_de_ms(p_cambiada_ms), date_trunc('milliseconds', now())),
                       comunidad.instante_de_ms(comunidad.ms_de_instante(v_copia.cambiada_en) + 1));
  update comunidad.copia_de_guia c set cambio_sin_copiar_en = v_espera
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta
     and c.cambio_sin_copiar_en is distinct from v_espera;
  perform comunidad.dejar_fuera_de_circulacion(v_respuesta, false);
  perform comunidad.dejar_fuera_de_circulacion(v_id, false);
  -- La firma también es de la versión de antes: la nueva llega con el cambio.
  update comunidad.aporte a
     set firma_de_guia_nombre = null, firma_de_guia_rol_codigo = null, firma_de_guia_rubro_codigo = null,
         firma_de_guia_region_codigo = null, firma_de_guia_tamano_codigo = null
   where a.id = v_id
     and (a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
          a.firma_de_guia_region_codigo, a.firma_de_guia_tamano_codigo) is distinct from (null, null, null, null, null);
  return v_a_la_vista;
end
$$;

comment on function comunidad.apartar_de_guia(uuid, text, bigint, bigint, integer, bytea) is 'Puerta: el cambio del sitio con esa marca no entró. Si lo copiado es más viejo, la pregunta y su respuesta salen de circulación sin guardar su texto ni la firma, y la marca espera hasta que entre ese cambio u otro más nuevo. true solo si sacó algo de la vista en esta llamada. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- d. Lo que es del rol de la comunidad, reemplazado actuando como él
-- ---------------------------------------------------------------------------
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;
set role coddvisor_comunidad;

create or replace function comunidad.sacar_de_circulacion(p_aporte uuid) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform comunidad.dejar_fuera_de_circulacion(p_aporte, true);
end
$$;

-- El cuerpo de 20261129130000, con una sola diferencia (marcada abajo): si esa
-- versión es la que ya se sabe que no entró, o una más vieja, devuelve true.
-- Antes devolvía false, porque lo copiado es más viejo que su marca, y la copia
-- bajaba el corte: todo lo cambiado después volvía a viajar entero una hora sí y
-- otra no, mientras el sitio no la corrigiera. La corrección mueve su marca, y
-- entonces viaja entera sola.
create or replace function comunidad.tambien_de_guia(p_pregunta uuid, p_pais text, p_cambiada_ms bigint, p_tambien integer,
                                                     p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
  v_raiz comunidad.aporte;
  v_copia comunidad.copia_de_guia;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_tambien_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), int8send(p_cambiada_ms), int4send(p_tambien)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_tambien is null or p_tambien < 0 or p_cambiada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  -- En el mismo orden que recibir_de_guia y quitar_de_guia: primero la copia.
  select * into v_copia from comunidad.copia_de_guia c
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta
   for update;
  if not found then
    return false;
  end if;
  if v_copia.quitada_en is not null then
    return true;
  end if;
  -- Nuevo: la versión que espera su corrección, o una más vieja. Fuera de
  -- circulación no hay «A mí también me pasa» que mostrar.
  if v_copia.cambio_sin_copiar_en is not null and p_cambiada_ms <= comunidad.ms_de_instante(v_copia.cambio_sin_copiar_en) then
    return true;
  end if;
  if v_copia.cambiada_en is null or comunidad.ms_de_instante(v_copia.cambiada_en) < p_cambiada_ms then
    return false;
  end if;
  select * into v_raiz from comunidad.aporte a
   where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia'
   for update;
  if not found then
    return false;
  end if;
  if comunidad.fuera_de_circulacion(v_raiz) then
    return true;
  end if;
  update comunidad.aporte a set tambien_en_la_guia = p_tambien where a.id = v_id and a.tambien_en_la_guia < p_tambien;
  return true;
end
$$;

-- El cuerpo de 20261129150000, con lo que espera su corrección (marcado abajo).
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
  -- quitar o un apartar, se ponen en fila aquí.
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

  -- Nuevo: lo que espera su corrección. Con el cambio que esperaba, o uno más
  -- nuevo, ya revisado arriba, vuelve a circulación con su texto y su respuesta,
  -- y la respuesta vuelve a quedar elegida. La firma y lo demás los pone al día
  -- el reemplazo de abajo, como a cualquier cambio más nuevo. Con uno más viejo
  -- sigue esperando: el sitio ya lo reemplazó.
  if v_copia.cambio_sin_copiar_en is not null then
    if p_cambiada_ms < comunidad.ms_de_instante(v_copia.cambio_sin_copiar_en) then
      return v_id;
    end if;
    update comunidad.copia_de_guia c set cambio_sin_copiar_en = null
     where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta;
    perform comunidad.volver_a_circulacion(v_id, p_texto);
    perform comunidad.volver_a_circulacion(v_respuesta, p_respuesta);
    select * into v_raiz from comunidad.aporte a where a.id = v_id;
    perform comunidad.poner_eleccion(v_raiz, v_respuesta, null);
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

comment on function comunidad.tambien_de_guia(uuid, text, bigint, integer, bigint, integer, bytea) is 'Puerta: sube el «A mí también me pasa» de una pregunta de una guía que viajó liviana. Nunca lo baja. false si la pregunta no está copiada o lo copiado es más viejo que su marca: entonces tiene que viajar entera. true, sin tocarla, si el sitio la quitó o si esa versión es la que espera su corrección.';
comment on function comunidad.sacar_de_circulacion(uuid) is 'Saca un aporte de circulación guardando su texto aparte, donde la aplicación no lo lee: lo hace comunidad.dejar_fuera_de_circulacion. Se puede repetir.';
comment on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) is 'Puerta: copia o pone al día una pregunta que el sitio publica, con su respuesta del equipo elegida, en el tema de su guía. Lo más nuevo reemplaza, sin guardar lo de antes, y solo eso se revisa con las reglas del texto; lo más viejo no pisa. Lo que espera su corrección vuelve con el cambio que esperaba o uno más nuevo. Lo que el sitio dejó de publicar no vuelve.';

reset role;

-- ---------------------------------------------------------------------------
-- e. Permisos y dueños
-- ---------------------------------------------------------------------------
revoke all on function comunidad.dejar_fuera_de_circulacion(uuid, boolean) from public;
revoke all on function comunidad.volver_a_circulacion(uuid, text) from public;
revoke all on function comunidad.apartar_de_guia(uuid, text, bigint, bigint, integer, bytea) from public;

-- La puerta, para el servicio.
grant execute on function comunidad.apartar_de_guia(uuid, text, bigint, bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad (como en la
-- migración de la etapa 2): solo sobre lo que todavía es de quien migra.
do $$
declare
  v_rol text;
  v_objeto text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      for v_objeto in
        select p.oid::regprocedure::text
        from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'comunidad' and p.proowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
      loop
        execute format('revoke all on function %s from %I', v_objeto, v_rol);
      end loop;
    end if;
  end loop;
end
$$;

-- Al final: después de cambiar de dueño, quien migra ya no toca sus permisos.
alter function comunidad.dejar_fuera_de_circulacion(uuid, boolean) owner to coddvisor_comunidad;
alter function comunidad.volver_a_circulacion(uuid, text) owner to coddvisor_comunidad;
alter function comunidad.apartar_de_guia(uuid, text, bigint, bigint, integer, bytea) owner to coddvisor_comunidad;

revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
