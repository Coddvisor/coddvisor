-- Cada sesión dice si es de la web o de la app del teléfono (RF-TAL-28; R16 de
-- Talento, T7, decisión D).
--
-- Hasta hoy solo se entraba por la web: toda sesión de antes es de la web, y se
-- lo da el valor de fábrica de la columna, sin reescribir ni una fila. Una nueva
-- que no lo diga también es de la web: la de la app nace solo cuando la entrada
-- de la app lo dice.
--
-- La de la app dura más que la de la web, así que su límite lo pone la base: no
-- vence después de hoy más los días de identidad.dias_de_sesion_de_la_app,
-- renovados con el uso. Esa regla se lee solo para una sesión de la app: su fila
-- es de las cuentas y vive en la base pública, en la migración que sigue a esta
-- (regla 6 de BD-15). En la del ERP, que no la tiene, una sesión de la app no
-- nace (CV041), y las de la web siguen como siempre. Una de la app sin fecha no
-- nace en ninguna de las dos (23502).
--
-- Y cerrada, no vuelve a servir (CV143): dura tanto que la base no se fía solo
-- del adaptador de la entrada, que da por viva a toda la que no está eliminada.
-- Por eso la de la app está abierta (activo) o cerrada (eliminado), y nunca
-- inactiva. Tampoco se alarga una que ya venció: se entra otra vez.
--
-- Entrar con la app va en fila con olvidar a la persona, con el candado de las
-- sesiones de su cuenta. Sin eso, olvidar no ve la sesión que se está creando y
-- la deja abierta. La de la web no toma ese candado: sigue como siempre.
--
-- La columna llega a las dos bases porque el adaptador de la entrada es el mismo
-- para Talento y para el sistema.
--
-- Better Auth dice el medio al crear la sesión y no lo puede cambiar: su permiso
-- de cambiar es por columna, y esta no está.
-- Errores propios: ninguno. Usa CV041, CV058 (la cuenta ya no está activa) y CV143.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- No reescribe la tabla. Las dos comprobaciones sí leen sus filas, una sola vez
-- y con la tabla trabada: hoy son las sesiones de pocas personas.
alter table control.sesion
  add column medio text not null default 'web'
    constraint sesion_medio_valido check (medio in ('web', 'app')),
  add constraint sesion_de_la_app_sin_inactivo check (medio <> 'app' or estado <> 'inactivo');
comment on column control.sesion.medio is 'Por dónde entró: web (el navegador; la de antes de esta columna y la que no lo dice) o app (la app del teléfono). Se dice al crearla y no cambia (CV143). La de la app no vence después de hoy más los días de identidad.dias_de_sesion_de_la_app, y cerrada no vuelve a abrirse: su estado es activo o eliminado, nunca inactivo.';
-- Olvidar a una persona cierra sus sesiones de la app, y las busca por aquí.
grant select (medio) on control.sesion to coddvisor_puertas_identidad;

-- reemplaza: identidad.revisar_sesion_del_sistema() (20261227090000_entrar_y_usar_esperan_a_sus_negocios.sql). Mismo cuerpo; una sesión tampoco cambia de medio, y la de la app no sale de eliminado, no se alarga vencida, no vence después de hoy más los días de su regla ni nace sin fecha, y va en fila con olvidar a su dueña.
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
    if new.medio is distinct from old.medio then
      raise exception 'Una sesión no cambia de medio' using errcode = 'CV143';
    end if;
    if old.medio = 'app' then
      -- Cerrada, no sale de ahí: olvidar a una persona la cierra para siempre.
      if old.estado = 'eliminado' and new.estado <> 'eliminado' then
        raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
      end if;
      -- Vencida, pasó sus días sin uso: se entra otra vez. Con la hora de este
      -- momento, no la del comienzo de la transacción: pudo esperar un candado.
      if old.vence_en <= pg_catalog.clock_timestamp() and new.vence_en > old.vence_en then
        raise exception 'Una sesión vencida no se alarga' using errcode = 'CV143';
      end if;
    end if;
  end if;
  -- La de la app, al nacer y cada vez que cambia su fecha. Cerrarla o anotarle
  -- el negocio no lee la regla. Una fecha vacía se rechaza aquí: least no la
  -- cuenta, y recibiría el plazo entero, o el de su rol en un sistema que pide
  -- acceso.
  if new.medio = 'app' and (tg_op = 'INSERT' or new.vence_en is distinct from old.vence_en) then
    if new.vence_en is null then
      raise exception 'Una sesión de la app dice cuándo vence' using errcode = '23502';
    end if;
    -- Sin la regla no nace ni se alarga (CV041), pero sí se acorta: suspender o
    -- dar de baja a una integrante lo hace en su misma transacción, y no puede
    -- fallar por esto.
    if tg_op = 'INSERT' or new.vence_en > old.vence_en
       or exists (select 1 from identidad.regla r
                   where r.clave = 'identidad.dias_de_sesion_de_la_app' and r.estado = 'activo') then
      new.vence_en := least(new.vence_en,
        pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_sesion_de_la_app')));
    end if;
  end if;
  if tg_op = 'UPDATE' then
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
    -- Entrar con la app va en fila con olvidar: o la sesión ya se confirmó y
    -- olvidar la cierra, o entrar espera y una cuenta olvidada ya no la abre.
    -- Aquí, y no al comienzo: donde se pide acceso, el candado de los negocios
    -- va antes que el de la cuenta.
    if new.medio = 'app' then
      perform identidad.trabar_sesiones_de(new.cuenta_id);
      if not exists (select 1 from control.cuenta c where c.id = new.cuenta_id and c.estado = 'activo') then
        raise exception 'La cuenta ya no está activa' using errcode = 'CV058';
      end if;
    end if;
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
comment on function identidad.revisar_sesion_del_sistema() is 'Frena (CV142) una sesión de un sistema que pide acceso, para quien no trabaja en un negocio que lo tiene; y (CV143) una que cambia de sistema, de cuenta o de medio, una de la app que sale de eliminado o se alarga ya vencida, y una del sistema que vuelve a abrirse o se alarga sin un uso nuevo. La del sistema nace con su primer uso y su vencimiento (decisión 2), con el candado de las sesiones de la cuenta; la de Talento nace sin último uso, como siempre y también para quien no tiene negocio. La de la app, al nacer y al renovarse, no vence después de hoy más los días de identidad.dias_de_sesion_de_la_app: si pide más, la corta; sin esa regla, CV041, salvo que se acorte; sin fecha, 23502. La de la app de Talento nace en fila con olvidar a la persona, con el candado de las sesiones de la cuenta, y no nace si la cuenta ya no está activa (CV058).';
