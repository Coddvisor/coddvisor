-- Cada sesión dice cómo nació: con Google, con un código al correo o con una
-- contraseña (RF-TAL-55; R47 de Talento, T3, decisión 5).
--
-- Hasta hoy solo se entraba con Google, así que toda sesión de antes dice
-- google. Se lo da el valor inicial de la columna al sumarla, sin reescribir ni
-- una fila; enseguida se quita, para que una sesión nueva que no lo diga quede
-- vacía y no pase por una de Google. El servidor que lo escribe va en la misma
-- solicitud. Mientras corre el de antes, sus sesiones nacen sin decirlo.
--
-- Better Auth lo escribe al crear la sesión y no lo puede cambiar: su permiso de
-- cambiar es por columna, y esta no está.
-- Errores propios: ninguno. Usa CV143.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.sesion add column entro_con text default 'google'
  constraint sesion_entro_con_valido check (entro_con in ('google', 'codigo', 'contrasena'));
-- contraer: quita solo el valor inicial de la columna recién sumada; no se pierde ningún dato.
alter table control.sesion alter column entro_con drop default;
comment on column control.sesion.entro_con is 'Cómo nació: google, codigo (un código al correo, en Talento) o contrasena (en el sistema de gestión). Las de antes de esta columna dicen google. Vacío: quien la creó no lo dijo, y no abre el panel del equipo. No cambia (CV143).';
-- La puerta que anota qué sesión abrió un código mira que haya nacido así.
grant select (entro_con) on control.sesion to coddvisor_puertas_identidad;

-- reemplaza: identidad.revisar_sesion_del_sistema() (20261227090000_entrar_y_usar_esperan_a_sus_negocios.sql). Mismo cuerpo; una sesión tampoco cambia cómo nació, y la de un código no vuelve a abrirse.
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
    if new.entro_con is distinct from old.entro_con then
      raise exception 'Una sesión no cambia cómo nació' using errcode = 'CV143';
    end if;
    -- La que nació con un código, tampoco: de cada código queda una sola viva.
    if old.entro_con = 'codigo' and old.estado <> 'activo' and new.estado = 'activo' then
      raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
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
comment on function identidad.revisar_sesion_del_sistema() is 'Frena (CV142) una sesión de un sistema que pide acceso, para quien no trabaja en un negocio que lo tiene; y (CV143) una que cambia de sistema, de cuenta o cómo nació, una que nació con un código y vuelve a abrirse, y una del sistema que vuelve a abrirse o se alarga sin un uso nuevo. La del sistema nace con su primer uso y su vencimiento (decisión 2), con el candado de las sesiones de la cuenta; la de Talento nace sin último uso, como siempre y también para quien no tiene negocio.';
