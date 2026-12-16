-- La foto del esquema cola: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema cola: La cola de los trabajos de fondo, por funciones, encima de pgmq: encolar con clave única, tomar, terminar, reintentar y abandonar. Un trabajo lleva solo ids. Lo usa solo coddvisor_trabajos.
-- permisos del esquema: coddvisor_trabajos: USAGE

-- Saca un trabajo de la cola sin terminarlo, solo si sigue en el intento que entregó tomar (si no, P0002); queda en el archivo de pgmq y su clave se libera.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.abandonar(p_id bigint, p_intento integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_clave text;
begin
  select q.message ->> 'clave' into v_clave
    from pgmq.q_trabajos q
   where q.msg_id = p_id and q.read_ct = p_intento
     for update;
  if not found then
    raise exception 'El mensaje % ya no está en la cola en el intento %', p_id, p_intento using errcode = 'P0002';
  end if;
  if v_clave is not null then
    perform pg_advisory_xact_lock(hashtextextended('cola:' || v_clave, 0));
  end if;
  perform pgmq.archive('trabajos', p_id);
end;
$function$
;

-- Encola un trabajo con sus datos (solo ids). Con clave, devuelve null y no encola si la misma clave ya espera o corre. Devuelve el id del mensaje.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.encolar(p_nombre text, p_datos jsonb, p_clave text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_id bigint;
begin
  if p_nombre is null or btrim(p_nombre) = '' then
    raise exception 'Un trabajo sin nombre no se encola' using errcode = '22023';
  end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' then
    raise exception 'Los datos de un trabajo van en un objeto' using errcode = '22023';
  end if;
  if p_clave is not null then
    -- Dos encolados de la misma clave a la vez: el segundo espera al primero y lo ve.
    perform pg_advisory_xact_lock(hashtextextended('cola:' || p_clave, 0));
    if exists (select 1 from pgmq.q_trabajos q where q.message ->> 'clave' = p_clave) then
      return null;
    end if;
  end if;
  select s into v_id
    from pgmq.send('trabajos', jsonb_build_object('nombre', p_nombre, 'datos', p_datos, 'clave', p_clave)) as s;
  return v_id;
end;
$function$
;

-- Dice si hay un trabajo listo para tomar ahora: lo que corre todavía no cuenta.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.hay_pendientes()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from pgmq.q_trabajos q where q.vt <= clock_timestamp());
$function$
;

-- Devuelve un trabajo a la cola, con el mismo id, para tomarlo otra vez dentro de p_segundos. Solo si sigue en el intento que entregó tomar; si no, P0002.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.reintentar(p_id bigint, p_intento integer, p_segundos integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_segundos is null or p_segundos < 0 then
    raise exception 'Reintentar pide unos segundos de 0 o más' using errcode = '22023';
  end if;
  perform 1 from pgmq.q_trabajos q where q.msg_id = p_id and q.read_ct = p_intento for update;
  if not found then
    raise exception 'El mensaje % ya no está en la cola en el intento %', p_id, p_intento using errcode = 'P0002';
  end if;
  perform 1 from pgmq.set_vt('trabajos', p_id, p_segundos);
end;
$function$
;

-- Termina un trabajo: borra su mensaje y encola lo que sigue (nombre, datos y clave de cada uno), en la misma transacción. Solo si el mensaje sigue en el intento que entregó tomar; si no, P0002 y no cambia nada. Una excepción: el tercer intento, si la cuarta lectura de tomar ya abandonó su mensaje, lo termina una sola vez y encola lo que sigue.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.terminar(p_id bigint, p_intento integer, p_siguientes jsonb DEFAULT '[]'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_clave text;
  v_siguiente jsonb;
  v_tarde boolean := false;
begin
  if p_siguientes is null or jsonb_typeof(p_siguientes) <> 'array' then
    raise exception 'Lo que sigue a un trabajo va en una lista' using errcode = '22023';
  end if;
  select q.message ->> 'clave' into v_clave
    from pgmq.q_trabajos q
   where q.msg_id = p_id and q.read_ct = p_intento
     for update;
  if not found then
    -- Lo abandonó la cuarta lectura de tomar (en el archivo queda con 4
    -- lecturas) mientras el tercer intento, el último, seguía corriendo: su
    -- cierre sigue siendo suyo, una sola vez.
    select a.message ->> 'clave' into v_clave
      from pgmq.a_trabajos a
     where a.msg_id = p_id and a.read_ct = 4 and p_intento = 3;
    if not found then
      raise exception 'El mensaje % ya no está en la cola en el intento %', p_id, p_intento using errcode = 'P0002';
    end if;
    -- La marca: gana una sola inserción, aunque dos cierres lleguen a la vez.
    insert into pgmq.a_trabajos (msg_id, read_ct, vt, message)
    values (-p_id, 5, pg_catalog.now(), '{"terminado_tarde": true}'::jsonb)
    on conflict (msg_id) do nothing;
    if not found then
      raise exception 'El mensaje % ya no está en la cola en el intento %', p_id, p_intento using errcode = 'P0002';
    end if;
    v_tarde := true;
  end if;
  -- Su clave se libera bajo su candado: un encolar de esa clave, a la vez, espera
  -- a ver si este cierre queda o no.
  if v_clave is not null then
    perform pg_advisory_xact_lock(hashtextextended('cola:' || v_clave, 0));
  end if;
  -- Primero se borra (la fila ya está trabada en este intento): lo que sigue
  -- puede llevar la misma clave del que terminó. Un mensaje ya abandonado no
  -- tiene qué borrar.
  if not v_tarde then
    perform pgmq.delete('trabajos', p_id);
  end if;
  for v_siguiente in select value from jsonb_array_elements(p_siguientes) loop
    perform cola.encolar(v_siguiente ->> 'nombre', v_siguiente -> 'datos', v_siguiente ->> 'clave');
  end loop;
end;
$function$
;

-- Entrega hasta p_cantidad mensajes listos y los oculta p_segundos. intento dice la vez que se toma; uno que ya se tomó 3 veces se abandona en vez de entregarse.
-- dueño: migrador; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION cola.tomar(p_cantidad integer, p_segundos integer)
 RETURNS TABLE(id bigint, nombre text, datos jsonb, intento integer)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_mensaje record;
begin
  if p_cantidad is null or p_cantidad < 1 or p_segundos is null or p_segundos < 0 then
    raise exception 'Tomar pide una cantidad de 1 o más y unos segundos de 0 o más' using errcode = '22023';
  end if;
  for v_mensaje in select m.msg_id, m.read_ct, m.message from pgmq.read('trabajos', p_segundos, p_cantidad) m loop
    -- Ya se tomó 3 veces: no se entrega otra vez, se abandona.
    if v_mensaje.read_ct > 3 then
      if v_mensaje.message ->> 'clave' is not null then
        perform pg_advisory_xact_lock(hashtextextended('cola:' || (v_mensaje.message ->> 'clave'), 0));
      end if;
      perform pgmq.archive('trabajos', v_mensaje.msg_id);
      continue;
    end if;
    id := v_mensaje.msg_id;
    nombre := v_mensaje.message ->> 'nombre';
    datos := v_mensaje.message -> 'datos';
    intento := v_mensaje.read_ct;
    return next;
  end loop;
end;
$function$
;
