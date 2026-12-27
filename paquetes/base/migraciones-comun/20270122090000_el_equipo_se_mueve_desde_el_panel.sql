-- La lista del equipo de Coddvisor se podrá mover desde el panel (RF-TAL-52,
-- RF-TAL-25, RF-TAL-06; R44 de Talento, T1). Solo agrega, salvo una regla que
-- admite un origen más, un disparador que mira una columna más y cuatro
-- funciones que se reemplazan con la misma firma, cada una con su marca.
--
--   * Un origen nuevo, «panel»: el lugar viene de una invitación o de un lugar
--     anterior de la misma lista. Cambiar un rol o devolver un acceso cierra una
--     fila y abre otra que dice de cuál viene (decisión 2 del plan).
--   * Cada rol dice si se ofrece al invitar. Nace en falso: lo siembra T3.
--   * Con una cuenta abierta nadie se mueve a sí mismo, el piso no se toca y un
--     lugar solo se cierra, y en ese momento: no se reabre, no se alarga, no se cierra
--     con otra fecha ni cambia lo que decía.
--   * La parte «sumar_al_equipo», como «accesos», no va en un rol que se da por un
--     pedido: quien entró por un pedido no suma a nadie.
--   * La lista se edita (se cierra), así que lleva sus sellos (BD-09), sin quién:
--     quién lo hizo va en el historial, donde se vacía a los 2 años. En los sellos
--     quedaría para siempre.
--
-- Va en una común porque la lista, sus roles y sus frenos existen en las dos
-- bases. La invitación vive solo en la pública, así que invitacion_id no lleva
-- clave foránea: que coincidan lo exigirá un disparador de la pública (T4).
--
-- Nadie escribe todavía con el origen nuevo, y ningún acceso de hoy cambia.
-- Errores propios: ninguno. Lo que rompe una regla falla con 23514, 23505 o
-- 23P01, y lo que una cuenta abierta no puede mover, con 42501.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Traba al empezar, en el orden en que leen quienes abren el equipo, como en
-- 20261218090000_acceso_entre_sistemas.sql: o consigue las tres, o se deshace.
lock table control.equipo_coddvisor, control.rol_del_equipo, control.parte_del_rol_del_equipo in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Qué roles se ofrecen al invitar.
-- ---------------------------------------------------------------------------
alter table control.rol_del_equipo add column es_ofrecible_al_invitar boolean not null default false;
comment on column control.rol_del_equipo.es_ofrecible_al_invitar is 'Si quien administra puede dar este rol desde el panel, al invitar o al cambiar el de una persona (RF-TAL-52). Quien ya lo tenía lo conserva al devolverle el acceso.';
grant select (es_ofrecible_al_invitar) on control.rol_del_equipo to coddvisor_puertas_identidad;

-- contraer: el disparador espera_decisiones se vuelve a crear para que también mire la columna nueva: quien cambia el catálogo espera a las puertas que están dando ese rol.
drop trigger espera_decisiones on control.rol_del_equipo;
create trigger espera_decisiones before update of es_ofrecible_por_pedido, es_ofrecible_al_invitar, estado, sistema, vigente_desde, vigente_hasta on control.rol_del_equipo
  for each row execute function control.rol_del_equipo_espera_decisiones();
alter table control.rol_del_equipo enable always trigger espera_decisiones;

-- ---------------------------------------------------------------------------
-- De dónde viene un lugar dado desde el panel.
-- ---------------------------------------------------------------------------
alter table control.equipo_coddvisor add column invitacion_id uuid, add column viene_de_id uuid;
comment on table control.equipo_coddvisor is 'Las personas del equipo de Coddvisor y el sistema donde tienen su rol (decisión D4). El piso (la fundadora y un administrador del repositorio), lo que da un pedido de acceso entre sistemas y lo que se da desde el panel (RF-TAL-52). No son de ningún negocio. Entran con el código de su app; qué partes del panel se abren sin él lo dice identidad.partes_de_la_entrada. Se llama así para no confundirla con un integrante de un negocio.';
comment on column control.equipo_coddvisor.invitacion_id is 'La invitación que dio este lugar. Solo con el origen panel, y vacía si viene de un lugar anterior. Una invitación da un solo lugar.';
comment on column control.equipo_coddvisor.viene_de_id is 'El lugar anterior de la misma persona, al que este sigue: se le cambió el rol o se le devolvió el acceso. Solo con el origen panel, y vacío si viene de una invitación. A un lugar lo sigue uno solo.';
comment on column control.equipo_coddvisor.origen is 'De dónde viene el acceso: piso (la fundadora y un administrador del repositorio, que solo cambian por migración o por el flujo revisado), pedido (un pedido de acceso entre sistemas aceptado por las dos partes) o panel (una invitación, o un cambio hecho por quien administra). No cambia nunca. Sin valor por omisión: cada alta lo dice.';
-- contraer: la lista de orígenes suma uno. Las filas de hoy cumplen la nueva.
alter table control.equipo_coddvisor drop constraint equipo_coddvisor_origen_valido;
alter table control.equipo_coddvisor
  add constraint equipo_coddvisor_origen_valido check (origen in ('piso', 'pedido', 'panel')),
  add constraint equipo_coddvisor_panel_dice_de_donde_viene
    check (pg_catalog.num_nonnulls(invitacion_id, viene_de_id) = case when origen = 'panel' then 1 else 0 end),
  add constraint equipo_coddvisor_viene_de_fkey foreign key (viene_de_id) references control.equipo_coddvisor (id) on delete restrict;
create unique index equipo_coddvisor_un_acceso_por_invitacion on control.equipo_coddvisor (invitacion_id) where invitacion_id is not null;
create unique index equipo_coddvisor_lo_sigue_uno on control.equipo_coddvisor (viene_de_id) where viene_de_id is not null;

-- ---------------------------------------------------------------------------
-- Los sellos, sin quién. La función es de control para que la usen también las
-- tablas del equipo que vienen después, en cualquiera de las dos bases.
-- ---------------------------------------------------------------------------
create function control.sellar_sin_quien() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  -- La hora del reloj, no la del comienzo: quien esperó un candado anota después de lo que esperó.
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.clock_timestamp();
    new.actualizado_en := new.creado_en;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.actualizado_en := pg_catalog.clock_timestamp();
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_por := null;
  return new;
end
$$;
comment on function control.sellar_sin_quien() is 'Los sellos (BD-09) de una tabla del equipo de Coddvisor, sin decir quién: la persona vive solo en el historial, que se vacía pasados los años de retención.';
revoke execute on function control.sellar_sin_quien() from public;

alter table control.equipo_coddvisor
  add column creado_por uuid,
  add column actualizado_en timestamptz not null default pg_catalog.now(),
  add column actualizado_por uuid,
  add column version integer not null default 1,
  add constraint equipo_coddvisor_sin_quien check (creado_por is null and actualizado_por is null);
comment on column control.equipo_coddvisor.creado_por is 'Siempre vacío: quién dio el lugar está en el historial, que se vacía a los 2 años. Lo pone la base.';
comment on column control.equipo_coddvisor.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.equipo_coddvisor.actualizado_por is 'Siempre vacío: quién lo cambió está en el historial. Lo pone la base.';
comment on column control.equipo_coddvisor.version is 'Sube en cada cambio. La pone la base.';
create trigger sello before insert or update on control.equipo_coddvisor
  for each row execute function control.sellar_sin_quien();
alter table control.equipo_coddvisor enable always trigger sello;

-- ---------------------------------------------------------------------------
-- Lo que nadie mueve con una cuenta abierta.
-- ---------------------------------------------------------------------------
-- reemplaza: control.proteger_el_piso() (20261218090000_acceso_entre_sistemas.sql). Misma firma. Con una cuenta abierta, además del piso, nadie toca su propio lugar ni se abre uno que siga al suyo, y un lugar ajeno solo se cierra.
create or replace function control.proteger_el_piso() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if tg_op = 'UPDATE' and new.origen is distinct from old.origen then
    raise exception 'El origen de una fila del equipo no cambia' using errcode = '23514';
  end if;
  if v_cuenta is null then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if (tg_op = 'INSERT' and new.origen = 'piso') or (tg_op in ('UPDATE', 'DELETE') and old.origen = 'piso') then
    raise exception 'El piso del equipo solo cambia por migración o por el flujo revisado, no con una cuenta abierta' using errcode = '42501';
  end if;
  -- Aceptar una invitación o un pedido sí lo hace la propia persona: trae invitacion_id o pedido_id.
  if (tg_op in ('UPDATE', 'DELETE') and old.cuenta_id = v_cuenta)
     or (tg_op = 'INSERT' and new.viene_de_id is not null and new.cuenta_id = v_cuenta) then
    raise exception 'Nadie cambia su propio lugar en el equipo' using errcode = '42501';
  end if;
  -- Se cierra ahora: ni uno que ya terminó, ni con una fecha pasada, ni para más adelante.
  if tg_op = 'UPDATE' and (
       old.vigente_hasta <= pg_catalog.clock_timestamp()
       or new.vigente_hasta is null
       or new.vigente_hasta not between pg_catalog.now() and pg_catalog.clock_timestamp()
       or (pg_catalog.to_jsonb(new) - 'vigente_hasta') is distinct from (pg_catalog.to_jsonb(old) - 'vigente_hasta')) then
    raise exception 'Un lugar del equipo solo se cierra, y en ese momento: no se reabre, no se alarga ni cambia' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$$;
comment on function control.proteger_el_piso() is 'Con una cuenta abierta nadie cambia el piso del equipo de Coddvisor ni su propio lugar, y un lugar ajeno solo se cierra, en ese momento (42501). El origen de una fila no cambia nunca (23514). Las migraciones y el flujo revisado corren sin cuenta abierta.';

-- reemplaza: control.equipo_con_rol_activo() (20261228110000_nombres_que_dicen_que_guardan.sql). Misma firma. Un lugar dado desde el panel lleva un rol que se ofrece al invitar, o el mismo que la persona ya tenía.
create or replace function control.equipo_con_rol_activo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_estado text;
  v_sistema text;
  v_por_pedido boolean;
  v_al_invitar boolean;
begin
  if new.estado <> 'activo' then
    return new;
  end if;
  if new.origen in ('pedido', 'panel') then
    -- El acceso por pedido y el del panel los escribe una puerta sin permiso de bloqueo sobre el catálogo: lee el
    -- rol sin candado de fila, y el candado de aviso por rol (compartido en la puerta, exclusivo en el catálogo)
    -- hace que el catálogo espere a esta transacción.
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.es_ofrecible_al_invitar into v_estado, v_sistema, v_por_pedido, v_al_invitar
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo;
  else
    select r.estado, r.sistema into v_estado, v_sistema
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo for share;
  end if;
  if not found or v_estado <> 'activo' or v_sistema <> new.sistema then
    raise exception 'El rol % del equipo no está activo en el catálogo o no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
  end if;
  if new.origen = 'pedido' and not v_por_pedido then
    raise exception 'El rol % del equipo no se da por pedido de acceso', new.rol_del_equipo using errcode = '23514';
  end if;
  if new.origen = 'panel' and not v_al_invitar and not exists (
       select 1 from control.equipo_coddvisor e
       where e.id = new.viene_de_id and e.cuenta_id = new.cuenta_id and e.rol_del_equipo = new.rol_del_equipo) then
    raise exception 'El rol % del equipo no se da desde el panel', new.rol_del_equipo using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.equipo_con_rol_activo() is 'Una persona del equipo activa tiene un rol activo del catálogo y de su sistema; un pedido solo da un rol que se ofrece por pedido, y el panel, uno que se ofrece al invitar o el que la persona ya tenía (23514).';

-- ---------------------------------------------------------------------------
-- Sin cadenas: quien entró por un pedido no suma a nadie.
-- ---------------------------------------------------------------------------
-- reemplaza: control.parte_accesos_sin_cadenas() (20261228110000_nombres_que_dicen_que_guardan.sql). Misma firma. La parte sumar_al_equipo se frena igual que accesos.
create or replace function control.parte_accesos_sin_cadenas() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if new.parte in ('accesos', 'sumar_al_equipo') and new.estado = 'activo' and exists (
       select 1 from control.rol_del_equipo r where r.codigo = new.rol_codigo and r.es_ofrecible_por_pedido for share) then
    raise exception 'El rol % se ofrece por pedido: no puede llevar la parte %', new.rol_codigo, new.parte using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.parte_accesos_sin_cadenas() is 'Las partes accesos y sumar_al_equipo no se dan a un rol que se ofrece por pedido (23514): sin cadenas.';

-- reemplaza: control.rol_del_equipo_sin_cadenas() (20261228110000_nombres_que_dicen_que_guardan.sql). Misma firma. Mira también la parte sumar_al_equipo.
create or replace function control.rol_del_equipo_sin_cadenas() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if new.es_ofrecible_por_pedido and exists (
       select 1 from control.parte_del_rol_del_equipo p
       where p.rol_codigo = new.codigo and p.parte in ('accesos', 'sumar_al_equipo') and p.estado = 'activo') then
    raise exception 'El rol % lleva una parte que da accesos: no se puede ofrecer por pedido', new.codigo using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.sistema is distinct from old.sistema and exists (
       select 1 from control.equipo_coddvisor e where e.rol_del_equipo = old.codigo) then
    raise exception 'El rol % lo tienen personas del equipo: no cambia de sistema', old.codigo using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.rol_del_equipo_sin_cadenas() is 'Un rol del equipo que se ofrece por pedido no lleva las partes accesos ni sumar_al_equipo, y un rol con personas no cambia de sistema (23514).';

-- ---------------------------------------------------------------------------
-- Lo que las puertas de identidad podrán hacer: abrir un lugar desde el panel y
-- cerrarlo. BD-14: solo las columnas que usan. Los frenos de arriba valen igual.
-- ---------------------------------------------------------------------------
grant select (invitacion_id, viene_de_id), insert (invitacion_id, viene_de_id), update (vigente_hasta)
  on control.equipo_coddvisor to coddvisor_puertas_identidad;
