-- El cierre tardío de la cola deja de necesitar un permiso de más (RF-TAL-04,
-- RF-TAL-20; hallazgos de revisor-de-base del 15-dic-2026 sobre
-- 20261228100000_terminar_tarde.sql).
--
-- Aquella migración dejó que coddvisor_trabajos actualizara la columna message
-- del archivo de pgmq para marcar «terminado_tarde». Con ese permiso el rol
-- podía reescribir el message de cualquier mensaje archivado (la cola solo
-- lleva ids) y quitar la marca para repetir el cierre. Además, con un
-- p_intento enorme, p_intento + 1 desbordaba y respondía 22003 en vez de P0002.
--
-- Ahora la marca de «ya se cerró tarde» es una fila propia del archivo, con el
-- id en negativo (los ids de pgmq salen de una secuencia y son siempre
-- positivos): la llave primaria del archivo (msg_id) hace que solo una
-- inserción gane, aunque dos cierres lleguen a la vez, y el rol de los
-- trabajos, que ya puede insertar en el archivo y no puede actualizar ni
-- borrar, no la puede quitar. Se quita el permiso de actualizar message. El
-- intento se compara con 3 y no se le suma nada.
--
-- Solo cambia una función con su misma firma y quita un permiso.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

revoke update (message) on pgmq.a_trabajos from coddvisor_trabajos;

-- reemplaza: cola.terminar(bigint, integer, jsonb) (20261228100000_terminar_tarde.sql). Misma firma y mismo resultado; la marca del cierre tardío pasa a una fila del archivo con el id en negativo, sin permiso de actualizar message, y el intento ya no se suma.
create or replace function cola.terminar(p_id bigint, p_intento integer, p_siguientes jsonb default '[]'::jsonb)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function cola.terminar(bigint, integer, jsonb) is 'Termina un trabajo: borra su mensaje y encola lo que sigue (nombre, datos y clave de cada uno), en la misma transacción. Solo si el mensaje sigue en el intento que entregó tomar; si no, P0002 y no cambia nada. Una excepción: el tercer intento, si la cuarta lectura de tomar ya abandonó su mensaje, lo termina una sola vez y encola lo que sigue.';
