-- El tercer intento de un trabajo que sigue corriendo no pierde su cierre
-- (RF-TAL-04, RF-TAL-20; R9 de Talento, decisión de la fundadora del 15-dic-2026).
--
-- cola.tomar abandona (archiva) un mensaje que ya se tomó 3 veces. Si el tercer
-- intento no murió, sino que sigue corriendo pasados los 180 s de visibilidad,
-- otra lectura lo toma como cuarta y lo abandona; cuando el tercero termina, su
-- cola.terminar recibía P0002 y la continuación que traía (por ejemplo la
-- siguiente fase de anonimizar_vencidos) no se encolaba.
--
-- Ahora cola.terminar acepta ese caso, y solo ese: el intento 3, con el
-- mensaje archivado por la cuarta lectura (en el archivo de pgmq queda con
-- read_ct 4). Encola lo que sigue y deja una marca en el archivo
-- (terminado_tarde) para que valga una sola vez. Un reintentar, un abandonar,
-- un terminar de otro intento o de un mensaje que abandonó quien lo corría
-- siguen siendo P0002 y no cambian nada.
--
-- Solo cambia una función con su misma firma y suma un permiso mínimo: actualizar la
-- columna message del archivo, para dejar esa marca.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant update (message) on pgmq.a_trabajos to coddvisor_trabajos;

-- reemplaza: cola.terminar(bigint, integer, jsonb) (20261227100000_cola_por_intento.sql). Misma firma; el último intento termina una sola vez un mensaje que la cuarta lectura de tomar ya abandonó, para no perder su continuación.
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
    -- Lo abandonó la cuarta lectura de tomar mientras este intento, el último,
    -- seguía corriendo: sigue siendo suyo el cierre, una sola vez.
    update pgmq.a_trabajos a
       set message = a.message || '{"terminado_tarde": true}'::jsonb
     where a.msg_id = p_id and a.read_ct = p_intento + 1 and a.read_ct > 3
       and a.message ->> 'terminado_tarde' is null
    returning a.message ->> 'clave' into v_clave;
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
  -- Primero se borra (pgmq lo borra; la fila ya está trabada en este intento):
  -- lo que sigue puede llevar la misma clave del que terminó. Un mensaje ya
  -- abandonado no tiene qué borrar.
  if not v_tarde then
    perform pgmq.delete('trabajos', p_id);
  end if;
  for v_siguiente in select value from jsonb_array_elements(p_siguientes) loop
    perform cola.encolar(v_siguiente ->> 'nombre', v_siguiente -> 'datos', v_siguiente ->> 'clave');
  end loop;
end;
$$;
comment on function cola.terminar(bigint, integer, jsonb) is 'Termina un trabajo: borra su mensaje y encola lo que sigue (nombre, datos y clave de cada uno), en la misma transacción. Solo si el mensaje sigue en el intento que entregó tomar; si no, P0002 y no cambia nada. Una excepción: el último intento, si la cuarta lectura de tomar ya abandonó su mensaje, lo termina una sola vez y encola lo que sigue.';
