-- Entrar y anotar un uso esperan a lo que esté acortando cualquiera de los
-- negocios de la cuenta (RF-NEG-13). Arregla un cruce hallado el 13-dic-2026.
-- Solo agrega, salvo dos funciones que se reemplazan con la misma firma.
--
-- Lo que acorta a un negocio entero pide el candado de la gente del negocio y
-- después solo el de las cuentas con una sesión abierta a la vista. Lo que no
-- se ve tiene que estar esperando en el candado del negocio, y no siempre
-- estaba. La sesión quedaba con el tiempo viejo (7 días sin uso cuando tocaba
-- 1 hora):
--   * entrar leía los negocios de la cuenta antes de esperar el candado de la
--     cuenta: quien a la vez aceptaba sumarse a otro negocio entraba sin el
--     candado de ese;
--   * anotar un uso no pedía el candado de ningún negocio: el que alargaba una
--     sesión justo al vencer no se veía, porque lo confirmado ya la daba por
--     vencida.
-- Ahora las dos pasan por identidad.trabar_gente_y_sesiones_de, que vuelve a
-- leer los negocios cuando ya tiene la cuenta. El orden de los candados no
-- cambia (el de cada negocio, después el de la cuenta), y lo que acorta no
-- toma ninguno de más.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.trabar_gente_y_sesiones_de(p_cuenta uuid) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_negocios uuid[];
begin
  loop
    begin
      v_negocios := array(select m.negocio_id from control.membresia_de_cuenta m where m.cuenta_id = p_cuenta);
      perform identidad.trabar_negocios_de(p_cuenta);
      perform identidad.trabar_sesiones_de(p_cuenta);
      -- Con la cuenta en la mano ya no se suma a otro (sumarse pide ese
      -- candado al confirmar). Si mientras esperaba se sumó a uno, falta su
      -- candado: se sale con error, que suelta todo lo de este bloque, y se
      -- empieza de nuevo. Pedirlo aquí invertiría el orden.
      if exists (select 1 from control.membresia_de_cuenta m
                  where m.cuenta_id = p_cuenta and m.negocio_id <> all (v_negocios)) then
        raise exception using errcode = 'P0001';
      end if;
      return;
    exception when raise_exception then
      null;
    end;
  end loop;
end
$$;
comment on function identidad.trabar_gente_y_sesiones_de(uuid) is 'Toma el candado de la gente de cada negocio de la cuenta y después el de sus sesiones, y vuelve a leer sus negocios: si se sumó a otro mientras esperaba, suelta todo y empieza de nuevo. Con esto, lo que acorta a cualquiera de sus negocios espera a quien entra o anota un uso, o es esperado.';
grant execute on function identidad.trabar_gente_y_sesiones_de(uuid) to coddvisor_puertas_identidad;
comment on function identidad.trabar_negocios_de(uuid) is 'Toma, compartido y en orden, el candado de la gente de cada negocio que la cuenta tiene al llamarla. No ve el que se sume mientras espera: quien crea o alarga una sesión usa identidad.trabar_gente_y_sesiones_de, que vuelve a leerlos.';

-- reemplaza: identidad.revisar_sesion_del_sistema() (20261222100000_tiempos_de_sesion.sql). Misma firma; toma los candados con identidad.trabar_gente_y_sesiones_de.
create or replace function identidad.revisar_sesion_del_sistema() returns trigger
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Un sistema que no pide acceso (Talento) abre sesión a toda cuenta, también
  -- a quien no trabaja en ningún negocio, como siempre. Uno que no está en el
  -- catálogo o está inactivo lo pide: falla cerrado.
  v_pide boolean := coalesce((select s.requiere_acceso from control.sistema_del_equipo s
                               where s.codigo = new.sistema_codigo and s.estado = 'activo'), true);
begin
  if tg_op = 'UPDATE' then
    if new.sistema_codigo is distinct from old.sistema_codigo or new.cuenta_id is distinct from old.cuenta_id then
      raise exception 'Una sesión no cambia de sistema ni de cuenta' using errcode = 'CV143';
    end if;
    if v_pide then
      -- Cerrada, no vuelve a abrirse; y no se alarga sin un uso nuevo, que solo
      -- anotan las puertas de identidad.
      if old.estado <> 'activo' and new.estado = 'activo' then
        raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
      end if;
      if new.vence_en > old.vence_en and new.ultimo_uso_en is not distinct from old.ultimo_uso_en then
        raise exception 'Una sesión del sistema no se alarga sin un uso nuevo' using errcode = 'CV143';
      end if;
    end if;
    return new;
  end if;
  if not v_pide then
    new.ultimo_uso_en := null;
    return new;
  end if;
  -- Entrar va en fila con acortar los tiempos y con anotar un uso.
  perform identidad.trabar_gente_y_sesiones_de(new.cuenta_id);
  if not identidad.trabaja_con_el_sistema(new.cuenta_id, new.sistema_codigo) then
    raise exception 'Esa cuenta no trabaja en ningún negocio con el sistema %', new.sistema_codigo using errcode = 'CV142';
  end if;
  new.ultimo_uso_en := pg_catalog.now();
  new.vence_en := least(new.vence_en,
    identidad.vencimiento_de_sesion(new.cuenta_id, new.sistema_codigo, pg_catalog.now(), pg_catalog.now()));
  return new;
end
$$;

-- reemplaza: identidad.anotar_uso_de_sesion(uuid, integer) (20261222100000_tiempos_de_sesion.sql). Misma firma y mismo resultado; toma también el candado de la gente de cada negocio de la cuenta.
create or replace function identidad.anotar_uso_de_sesion(p_sesion uuid, p_hace_segundos integer,
    out vence_en timestamptz, out minutos_sin_uso integer)
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sesion record;
  v_tiempos record;
  v_ahora timestamptz;
  v_uso timestamptz;
  v_vence timestamptz;
begin
  if v_cuenta is null then
    raise exception 'Un uso se anota con la persona abierta por el portero' using errcode = 'CV090';
  end if;
  -- En fila con entrar y con acortar los tiempos de esta cuenta. También con
  -- sus negocios: quien acorta uno mira si hay sesiones antes de pedir el
  -- candado de cada cuenta, y la que se alarga justo al vencer no se ve.
  perform identidad.trabar_gente_y_sesiones_de(v_cuenta);
  select s.cuenta_id, s.sistema_codigo, s.creado_en, s.ultimo_uso_en, s.vence_en, s.estado into v_sesion
    from control.sesion s where s.id = p_sesion
    for update;
  if not found or v_sesion.cuenta_id <> v_cuenta then
    raise exception 'Esa no es una sesión de la persona abierta' using errcode = 'CV090';
  end if;
  vence_en := v_sesion.vence_en;
  -- Una sesión de un sistema sin tiempos (Talento) no cambia; tampoco la de un
  -- sistema que no es el de la llave con que abrió el portero.
  if not exists (select 1 from control.sistema_del_equipo q
                  where q.codigo = v_sesion.sistema_codigo and q.requiere_acceso and q.estado = 'activo')
     or v_sesion.sistema_codigo is distinct from nucleo.sistema_firmado() then
    return;
  end if;
  select t.minutos_sin_uso, t.minutos_de_tope into v_tiempos
    from identidad.tiempos_de_sesion(v_cuenta, v_sesion.sistema_codigo) t;
  minutos_sin_uso := v_tiempos.minutos_sin_uso;
  -- La hora de ahora, no la de now(): pudo esperar el candado.
  v_ahora := pg_catalog.clock_timestamp();
  -- Un uso que llega tarde no revive una sesión vencida o cerrada.
  if v_sesion.estado <> 'activo' or v_sesion.vence_en <= v_ahora then
    return;
  end if;
  -- Quien ya no trabaja en ningún negocio con el sistema no la alarga.
  if not identidad.trabaja_con_el_sistema(v_cuenta, v_sesion.sistema_codigo) then
    return;
  end if;
  -- Uno del futuro cuenta como ahora; uno de antes del último no cambia nada.
  v_uso := v_ahora - pg_catalog.make_interval(secs => greatest(coalesce(p_hace_segundos, 0), 0));
  if v_sesion.ultimo_uso_en is not null and v_uso <= v_sesion.ultimo_uso_en then
    return;
  end if;
  -- Nunca adelanta el cierre.
  v_vence := greatest(v_sesion.vence_en,
    identidad.calcular_vencimiento(v_sesion.creado_en, v_uso, v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope));
  update control.sesion s set ultimo_uso_en = v_uso, vence_en = v_vence where s.id = p_sesion;
  vence_en := v_vence;
end
$$;
