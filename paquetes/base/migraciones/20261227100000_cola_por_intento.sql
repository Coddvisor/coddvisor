-- La cola de los trabajos, con lo que encontraron las revisiones de la base y
-- de concurrencia del 14-dic-2026 (R9 de Talento, solicitud 2, T11 y T12).
-- 20261226090000_pgmq.sql y 20261226100000_cola.sql se unieron antes de que
-- llegaran estos arreglos, y una migración unida no se edita (BD-15): van
-- aquí. Su contrato lo fija paquetes/base/pruebas/cola.test.ts.
--
--   - El rol de los trabajos usa de pgmq solo lo que usan las funciones de
--     cola: su cola entera y, del archivo de los abandonados, leer y anotar.
--     La lista de las colas (meta) y lo ya archivado no los cambia.
--   - La clave de cola.encolar se busca por índice: planear encola un trabajo
--     por negocio en un solo terminar, y sin él cada clave recorrería la cola
--     entera.
--   - Solo termina, reintenta o abandona un mensaje quien lo tiene: cada una
--     recibe el intento que entregó tomar, y si el mensaje ya va en otro (su
--     visibilidad venció y otro lo tomó), falla con P0002 y no toca nada.
--     Terminar y abandonar liberan la clave bajo su candado, y tomar también
--     cuando abandona uno que ya se tomó 3 veces.
--
-- Las funciones de antes, sin el intento, se quitan en
-- 20261227110000_cola_sin_las_de_antes.sql. Nadie las llama todavía: el
-- proceso de los trabajos pasa a la cola en T13.
--
-- 20261226090000_pgmq.sql dice todavía que el candado no revisa el cuerpo de
-- las funciones de pgmq (CUERPOS_FIJADOS). Desde ahora sí lo revisa, salvo sus
-- EXECUTE armados (paquetes/base/candado.ts, EXECUTE_ARMADO_PERDONADO).
--
-- reemplaza: cola.tomar, para que libere la clave bajo su candado al abandonar un mensaje que ya se tomó 3 veces.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- pgmq, para el rol de los trabajos: solo lo que usan las funciones de cola.
-- Crear, vaciar o borrar una cola tampoco: no tiene CREATE en el esquema ni
-- es dueño de nada.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema pgmq from coddvisor_trabajos;
revoke all on all sequences in schema pgmq from coddvisor_trabajos;
grant select, insert, update, delete on pgmq.q_trabajos to coddvisor_trabajos;
grant select, insert on pgmq.a_trabajos to coddvisor_trabajos;
grant usage, select on sequence pgmq.q_trabajos_msg_id_seq to coddvisor_trabajos;

create index q_trabajos_clave on pgmq.q_trabajos ((message ->> 'clave'));
comment on index pgmq.q_trabajos_clave is 'La clave de cada trabajo en la cola, para que cola.encolar no encole dos con la misma clave sin recorrer la cola entera.';

-- ---------------------------------------------------------------------------
-- Las funciones de cola, con el intento.
-- ---------------------------------------------------------------------------
create or replace function cola.tomar(p_cantidad integer, p_segundos integer)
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

revoke all on function cola.terminar(bigint, integer, jsonb), cola.reintentar(bigint, integer, integer), cola.abandonar(bigint, integer) from public;
grant execute on function cola.terminar(bigint, integer, jsonb), cola.reintentar(bigint, integer, integer), cola.abandonar(bigint, integer) to coddvisor_trabajos;
