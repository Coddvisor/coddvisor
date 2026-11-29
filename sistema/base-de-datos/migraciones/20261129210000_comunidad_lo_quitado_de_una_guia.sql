-- La comunidad, etapa 2: de lo copiado de una guía que sale de circulación, la
-- comunidad no guarda nada.
--
-- El aviso de privacidad del sitio (web/src/pages/privacidad.astro, «Cuánto tiempo
-- los guardamos», desde la solicitud #162) promete que una pregunta quitada a
-- pedido de quien la hizo deja de verse en la guía y en la comunidad, se guarda
-- sin publicarse dos años y después se borran su texto y su firma, «en los dos
-- lugares». Hasta hoy, al sacar de circulación una pregunta copiada, la comunidad
-- guardaba su texto y el de la respuesta en comunidad.texto_retirado, que no se
-- cambia ni se borra nunca, y dejaba la firma (firma_de_guia_*) en comunidad.aporte,
-- que la aplicación lee. Así no se podía cumplir.
--
-- Qué cambia, y por qué así:
--   * comunidad.sacar_de_circulacion ya no guarda en texto_retirado lo copiado de una
--     guía (origen_codigo = 'guia'): su original lo guarda el sitio, bloqueado los dos
--     años y después vaciado (migración del sitio 20261129050000). La copia es igual al
--     sitio, porque se reemplaza sin guardar lo de antes: guardarla aquí era tenerla dos
--     veces, y la de aquí no se podía borrar. Lo escrito en la comunidad, y lo que carga
--     el equipo, se guarda como antes.
--   * Todo lo que sale de circulación queda sin firma de guía: la firma se vacía en la
--     misma sentencia que el texto. Una regla nueva de la tabla lo exige
--     (aporte_retirado_sin_firma_de_guia).
--   * texto_retirado no cambia de regla: sigue sin cambiarse, borrarse ni vaciarse.
--     Solo deja de recibir lo copiado. Si la base real ya tuviera ahí el texto de una
--     pregunta copiada, esta migración se detiene: borrarlo pide cambiar esa regla, y
--     eso lo aprueba la fundadora.
--   * La comunidad no necesita saber por qué el sitio dejó de publicar una pregunta
--     (a pedido, spam, otro tema): de ninguna guarda nada, y el sitio guarda todas.
--
-- Lo que no cubre, a la vista: si una corrección del sitio no entró en la comunidad
-- (por ejemplo, CV327) y alguien reclama por el texto viejo que mostró la comunidad,
-- ese texto ya no está en ninguna base.
--
-- Solo agrega una regla y el cuerpo nuevo de una función.
-- reemplaza: comunidad.sacar_de_circulacion, para no guardar lo copiado de una guía y vaciar la firma de guía de lo que sale de circulación.

-- Antes de nada: que lo prometido se pueda cumplir en esta base.
do $$
begin
  if exists (select 1 from comunidad.texto_retirado r join comunidad.aporte a on a.id = r.aporte_id where a.origen_codigo = 'guia') then
    raise exception 'comunidad.texto_retirado ya guarda texto copiado de una guía: el aviso de privacidad promete borrarlo, y esa tabla no se borra. Hace falta un cambio de regla aprobado por la fundadora antes de esta migración.';
  end if;
end
$$;

-- La regla nueva: lo que salió de circulación no lleva firma de guía.
alter table comunidad.aporte add constraint aporte_retirado_sin_firma_de_guia check (retirado_en is null or (
  firma_de_guia_nombre is null and firma_de_guia_rol_codigo is null and firma_de_guia_rubro_codigo is null
  and firma_de_guia_region_codigo is null and firma_de_guia_tamano_codigo is null));

-- La función es del rol de la comunidad: quien migra toma ese rol para reemplazarla
-- (como 20261128232000) y lo suelta al final. Conserva sus permisos.
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;
set role coddvisor_comunidad;

-- Saca un aporte de circulación: lo marca, guarda su texto aparte (donde la
-- aplicación no lo lee) salvo que sea copiado de una guía, vacía su texto y su
-- firma de guía, apaga sus filas en las listas o resta su respuesta, y quita la
-- elección si era la respuesta elegida. Traba la raíz del hilo para escribir: las
-- puertas que responden, marcan o eligen la traban para leer, así nunca queda algo
-- retirado con una respuesta, una marca o una elección nueva. Es la única que saca
-- un aporte de circulación (aprendizaje 10). Se puede repetir.
create or replace function comunidad.sacar_de_circulacion(p_aporte uuid) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_raiz comunidad.aporte;
  v_fila record;
  v_cuando timestamptz;
begin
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
  -- Lo copiado de una guía tiene su original en el sitio, que lo guarda bloqueado y
  -- lo borra a su plazo: aquí no queda nada.
  if v.origen_codigo <> 'guia' then
    insert into comunidad.texto_retirado (aporte_id, texto, retirado_en) values (v.id, v.texto, v_cuando);
  end if;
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

comment on function comunidad.sacar_de_circulacion(uuid) is 'Saca un aporte de circulación: lo marca, guarda su texto aparte (salvo lo copiado de una guía, cuyo original guarda el sitio), vacía su texto y su firma de guía, apaga sus listas o resta su respuesta y quita la elección. Traba la raíz del hilo para escribir. Es la única que lo hace, y se puede repetir.';

reset role;
-- La tabla es de quien migra: su comentario, ya sin el rol de la comunidad.
comment on table comunidad.texto_retirado is 'El texto de lo que salió de circulación, guardado aparte, donde la aplicación no lo lee. Queda por si una autoridad lo pide; cuánto se guarda lo decide el abogado. No guarda lo copiado de una guía: su original lo guarda el sitio, que lo borra a su plazo. Solo se anexa.';
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
