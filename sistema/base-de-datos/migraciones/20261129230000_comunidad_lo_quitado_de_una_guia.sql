-- La comunidad, etapa 2: de lo copiado de una guía que el sitio deja de
-- publicar, la comunidad no guarda nada.
--
-- El aviso de privacidad del sitio (web/src/pages/privacidad.astro, «Cuánto tiempo
-- los guardamos», desde la solicitud #162) promete que una pregunta quitada a
-- pedido de quien la hizo deja de verse en la guía y en la comunidad, se guarda
-- sin publicarse dos años y después se borran su texto y su firma, «en los dos
-- lugares». El sitio ya lo cumple (#168, migración del sitio 20261129050000). En la
-- comunidad, comunidad.quitar_de_guia sacaba de circulación con
-- comunidad.sacar_de_circulacion, que guarda el texto de la pregunta y el de la
-- respuesta en comunidad.texto_retirado (no se cambia ni se borra nunca), y la
-- firma (firma_de_guia_*) quedaba en comunidad.aporte, que la aplicación lee.
--
-- Qué cambia, y por qué así:
--   * quitar_de_guia saca de circulación sin guardar el texto, con
--     comunidad.dejar_fuera_de_circulacion(…, false), como ya hace apartar_de_guia
--     (20261129160000). El original lo guarda el sitio, bloqueado y vaciado a su
--     plazo; la copia es igual a él, porque se reemplaza sin guardar lo de antes.
--     Guardarla aquí era tenerla dos veces, y la de aquí no se podía borrar. Lo que
--     el sitio quitó no vuelve igual que antes: lo impide la marca de
--     comunidad.copia_de_guia (quitada_en), que miran recibir_de_guia,
--     apartar_de_guia y tambien_de_guia antes que nada, y ahora también
--     comunidad.volver_a_circulacion, que antes se fiaba de texto_retirado.
--   * dejar_fuera_de_circulacion vacía la firma de guía en la misma sentencia que
--     el texto, guarde el texto o no. Una regla nueva de la tabla lo exige:
--     lo que salió de circulación no lleva firma de guía
--     (aporte_retirado_sin_firma_de_guia). apartar_de_guia ya la vaciaba después,
--     con otra sentencia: ahora esa sentencia no encuentra nada que cambiar. Lo que
--     vuelve a circulación recibe la firma nueva después de volver (recibir_de_guia).
--   * sacar_de_circulacion no cambia: lo que retira su autor, y lo que retire la
--     etapa 4, se sigue guardando en texto_retirado.
--   * texto_retirado no cambia de regla: sigue sin cambiarse, borrarse ni vaciarse.
--     Si la base real ya tuviera ahí el texto de una pregunta copiada, esta
--     migración se detiene: borrarlo pide cambiar esa regla, y eso lo aprueba la
--     fundadora.
--   * La comunidad no necesita saber por qué el sitio dejó de publicar una
--     pregunta (a pedido, spam, otro tema): de ninguna guarda nada, y el sitio
--     guarda todas.
--
-- Lo que no cubre, a la vista: lo que la comunidad mostró y el sitio ya no tiene
-- (una versión anterior a una corrección del sitio) no está en ninguna base. Es lo
-- mismo que decidió el sitio al corregir sin guardar el texto de antes.
--
-- Solo agrega una regla de la tabla y el cuerpo nuevo de tres funciones.
-- reemplaza: comunidad.dejar_fuera_de_circulacion (de 20261129160000), para vaciar la firma de guía en la misma sentencia que el texto. Lo demás queda igual.
-- reemplaza: comunidad.quitar_de_guia (de 20261129120000), para sacar de circulación sin guardar el texto. Lo demás queda igual.
-- reemplaza: comunidad.volver_a_circulacion (de 20261129160000), para que lo que el sitio quitó no vuelva aunque no haya dejado su texto en texto_retirado. Lo demás queda igual.

-- Antes de nada: que lo prometido se pueda cumplir en esta base.
do $$
begin
  if exists (select 1 from comunidad.texto_retirado r join comunidad.aporte a on a.id = r.aporte_id where a.origen_codigo = 'guia') then
    raise exception 'comunidad.texto_retirado ya guarda texto copiado de una guía: el aviso de privacidad promete borrarlo, y esa tabla no se borra. Hace falta un cambio de regla aprobado por la fundadora antes de esta migración.';
  end if;
end
$$;

-- Las funciones son del rol de la comunidad: quien migra toma ese rol para
-- reemplazarlas (como 20261129160000) y lo suelta al final. Conservan sus permisos.
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;
set role coddvisor_comunidad;

-- El cuerpo de 20261129160000, con una sola diferencia (marcada abajo): la firma
-- de guía se vacía junto con el texto.
create or replace function comunidad.dejar_fuera_de_circulacion(p_aporte uuid, p_guardar_el_texto boolean) returns void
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
  -- Nuevo: la firma de guía sale con el texto (aporte_retirado_sin_firma_de_guia).
  update comunidad.aporte a
     set retirado_en = v_cuando, texto = null, firma_de_guia_nombre = null, firma_de_guia_rol_codigo = null,
         firma_de_guia_rubro_codigo = null, firma_de_guia_region_codigo = null, firma_de_guia_tamano_codigo = null
   where a.id = p_aporte
  returning * into v;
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

comment on function comunidad.dejar_fuera_de_circulacion(uuid, boolean) is 'Saca un aporte de circulación: lo marca, guarda su texto aparte (o no, sin p_guardar_el_texto), vacía su texto y su firma de guía, apaga sus listas o resta su respuesta y quita la elección. Traba la raíz del hilo para escribir. Es la única pieza que lo hace, y se puede repetir.';

-- El cuerpo de 20261129120000, con una sola diferencia (marcada abajo): lo copiado
-- sale sin guardar su texto. El sitio archivó la pregunta (spam, datos de una
-- persona, repetida, o la quitó a pedido de quien la hizo): sale de circulación en
-- la comunidad con la respuesta del equipo, sin dejar su texto ni su firma. Queda
-- anotado aunque nunca se haya copiado, para que una copia con una lista vieja no
-- la traiga. Se puede repetir. Firma «comunidad_quitar_de_guia»: la pregunta y el país.
create or replace function comunidad.quitar_de_guia(p_pregunta uuid, p_pais text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
  v_respuesta uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text || '/respuesta');
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_quitar_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not exists (select 1 from comunidad.guia g where g.pais_codigo = p_pais) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;

  insert into comunidad.copia_de_guia (pais_codigo, pregunta_del_sitio_id, quitada_en) values (p_pais, p_pregunta, now())
  on conflict (pais_codigo, pregunta_del_sitio_id) do nothing;
  perform 1 from comunidad.copia_de_guia c where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta for update;
  update comunidad.copia_de_guia c set quitada_en = now()
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta and c.quitada_en is null;

  if exists (select 1 from comunidad.aporte a where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia') then
    -- Nuevo: sin guardar el texto. El original lo guarda el sitio.
    perform comunidad.dejar_fuera_de_circulacion(v_respuesta, false);
    perform comunidad.dejar_fuera_de_circulacion(v_id, false);
  end if;
end
$$;

comment on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) is 'Puerta: saca de circulación, con su respuesta, la pregunta de una guía que el sitio ya no publica, sin guardar su texto ni su firma (el original lo guarda el sitio), y lo anota aunque no se haya copiado: no vuelve. Se puede repetir.';

-- El cuerpo de 20261129160000, con una sola diferencia (marcada abajo): lo que el
-- sitio quitó no vuelve aunque no haya dejado texto en texto_retirado. Antes, que
-- se hubiera guardado su texto era la señal de que no volvía; desde aquí lo
-- quitado sale sin guardarlo, y la señal es la marca de su copia (quitada_en).
-- Así la única pieza que devuelve algo a circulación se cuida sola, sin depender
-- de que quien la llama mire antes.
create or replace function comunidad.volver_a_circulacion(p_aporte uuid, p_texto text) returns void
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
  -- Nuevo: lo que el sitio quitó, que ya no guarda su texto aquí. La clave de
  -- origen de la pregunta de una guía es el id de la pregunta en el sitio.
  if exists (select 1 from comunidad.copia_de_guia c
              where c.pais_codigo = v_raiz.pais_codigo and c.pregunta_del_sitio_id = v_raiz.origen_clave::uuid
                and c.quitada_en is not null) then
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

comment on function comunidad.volver_a_circulacion(uuid, text) is 'Vuelve a poner en circulación, con su texto nuevo, lo copiado de una guía que salió sin guardar su texto: vuelve a las listas o vuelve a sumar como respuesta. Lo que salió guardando su texto, y lo que el sitio quitó, no vuelve (CV332). Traba la raíz del hilo para escribir. Se puede repetir.';

reset role;

-- La regla nueva: lo que salió de circulación no lleva firma de guía. Va después
-- de las funciones: la tabla es de quien migra.
alter table comunidad.aporte add constraint aporte_retirado_sin_firma_de_guia check (retirado_en is null or (
  firma_de_guia_nombre is null and firma_de_guia_rol_codigo is null and firma_de_guia_rubro_codigo is null
  and firma_de_guia_region_codigo is null and firma_de_guia_tamano_codigo is null));

comment on table comunidad.texto_retirado is 'El texto de lo que salió de circulación, guardado aparte, donde la aplicación no lo lee. Queda por si una autoridad lo pide; cuánto se guarda lo decide el abogado. No guarda lo copiado de una guía: su original lo guarda el sitio, que lo borra a su plazo. Solo se anexa.';
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
