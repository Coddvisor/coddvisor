-- La cola de los trabajos, por funciones (R9 de Talento, solicitud 2, T12;
-- plan de R9, decisiones 4 y 5): el esquema cola, solo de funciones, encima
-- de pgmq (20261226090000_pgmq.sql). El proceso de los trabajos encola,
-- toma, termina, reintenta y abandona por aquí; su contrato lo fija
-- paquetes/base/pruebas/cola.test.ts.
--
-- Lo que pgmq no trae y pone cola:
--   - Una clave única (unoPorClave del puerto ColaDeTrabajos): con clave, no
--     se encola otro mensaje mientras uno con la misma clave espera o corre.
--     Un candado de transacción por clave ordena dos encolados a la vez.
--   - terminar borra el mensaje y encola lo que pidió el trabajo en la misma
--     transacción: todo o nada (decisión 5).
--   - Un mensaje que ya se tomó 3 veces no se entrega una cuarta: se
--     abandona, al archivo de pgmq.
--   - Solo lo termina, lo reintenta o lo abandona quien lo tiene: cada una
--     recibe el intento que entregó tomar, y si el mensaje ya va en otro
--     (su visibilidad venció y otro lo tomó), falla con P0002 y no toca nada
--     (revisión de concurrencia del 14-dic-2026).
--
-- Como con pg-boss, el rol de los trabajos usa su esquema de proveedor, y las
-- funciones de cola corren con sus permisos (decidido el 14-dic-2026). La
-- aplicación no llega a ninguno de los dos.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- pgmq, para el rol de los trabajos (como trabajos, el esquema de pg-boss),
-- solo en lo que usan las funciones de cola: su cola entera y, del archivo de
-- los abandonados, leer y anotar. La lista de las colas (meta) y lo ya
-- archivado no los cambia. Crear, vaciar o borrar una cola tampoco: no tiene
-- CREATE en el esquema ni es dueño de nada.
-- ---------------------------------------------------------------------------
grant usage on schema pgmq to coddvisor_trabajos;
grant select, insert, update, delete on pgmq.q_trabajos to coddvisor_trabajos;
grant select, insert on pgmq.a_trabajos to coddvisor_trabajos;
grant usage, select on sequence pgmq.q_trabajos_msg_id_seq to coddvisor_trabajos;
grant execute on all functions in schema pgmq to coddvisor_trabajos;

-- La clave de cola.encolar se busca por índice: planear encola un trabajo por
-- negocio en un solo terminar, y sin él cada clave recorrería la cola entera.
create index q_trabajos_clave on pgmq.q_trabajos ((message ->> 'clave'));
comment on index pgmq.q_trabajos_clave is 'La clave de cada trabajo en la cola, para que cola.encolar no encole dos con la misma clave sin recorrer la cola entera.';

-- ---------------------------------------------------------------------------
-- El esquema cola.
-- ---------------------------------------------------------------------------
create schema cola;
comment on schema cola is 'La cola de los trabajos de fondo, por funciones, encima de pgmq: encolar con clave única, tomar, terminar, reintentar y abandonar. Un trabajo lleva solo ids. Lo usa solo coddvisor_trabajos.';

create function cola.encolar(p_nombre text, p_datos jsonb, p_clave text default null)
returns bigint
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function cola.encolar(text, jsonb, text) is 'Encola un trabajo con sus datos (solo ids). Con clave, devuelve null y no encola si la misma clave ya espera o corre. Devuelve el id del mensaje.';

create function cola.tomar(p_cantidad integer, p_segundos integer)
returns table (id bigint, nombre text, datos jsonb, intento integer)
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function cola.tomar(integer, integer) is 'Entrega hasta p_cantidad mensajes listos y los oculta p_segundos. intento dice la vez que se toma; uno que ya se tomó 3 veces se abandona en vez de entregarse.';

create function cola.terminar(p_id bigint, p_intento integer, p_siguientes jsonb default '[]'::jsonb)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_clave text;
  v_siguiente jsonb;
begin
  if p_siguientes is null or jsonb_typeof(p_siguientes) <> 'array' then
    raise exception 'Lo que sigue a un trabajo va en una lista' using errcode = '22023';
  end if;
  select q.message ->> 'clave' into v_clave
    from pgmq.q_trabajos q
   where q.msg_id = p_id and q.read_ct = p_intento
     for update;
  if not found then
    raise exception 'El mensaje % ya no está en la cola en el intento %', p_id, p_intento using errcode = 'P0002';
  end if;
  -- Su clave se libera bajo su candado: un encolar de esa clave, a la vez, espera
  -- a ver si este borrado queda o no.
  if v_clave is not null then
    perform pg_advisory_xact_lock(hashtextextended('cola:' || v_clave, 0));
  end if;
  -- Primero se borra (pgmq lo borra; la fila ya está trabada en este intento):
  -- lo que sigue puede llevar la misma clave del que terminó.
  perform pgmq.delete('trabajos', p_id);
  for v_siguiente in select value from jsonb_array_elements(p_siguientes) loop
    perform cola.encolar(v_siguiente ->> 'nombre', v_siguiente -> 'datos', v_siguiente ->> 'clave');
  end loop;
end;
$$;
comment on function cola.terminar(bigint, integer, jsonb) is 'Termina un trabajo: borra su mensaje y encola lo que sigue (nombre, datos y clave de cada uno), en la misma transacción. Solo si el mensaje sigue en el intento que entregó tomar; si no, P0002 y no cambia nada.';

create function cola.reintentar(p_id bigint, p_intento integer, p_segundos integer)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function cola.reintentar(bigint, integer, integer) is 'Devuelve un trabajo a la cola, con el mismo id, para tomarlo otra vez dentro de p_segundos. Solo si sigue en el intento que entregó tomar; si no, P0002.';

create function cola.abandonar(p_id bigint, p_intento integer)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function cola.abandonar(bigint, integer) is 'Saca un trabajo de la cola sin terminarlo, solo si sigue en el intento que entregó tomar (si no, P0002); queda en el archivo de pgmq y su clave se libera.';

create function cola.hay_pendientes()
returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from pgmq.q_trabajos q where q.vt <= clock_timestamp());
$$;
comment on function cola.hay_pendientes() is 'Dice si hay un trabajo listo para tomar ahora: lo que corre todavía no cuenta.';

-- Solo el rol de los trabajos. Nadie más: ni PUBLIC ni los roles de la aplicación.
revoke all on schema cola from public;
revoke all on all functions in schema cola from public;
grant usage on schema cola to coddvisor_trabajos;
grant execute on all functions in schema cola to coddvisor_trabajos;
