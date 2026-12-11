-- Acceso entre sistemas del equipo de Coddvisor: la base (T2 y T3 de
-- arquitectura/funciones/2026-12-10-acceso-entre-sistemas; RF-NEG-12,
-- RF-TAL-06, RF-TAL-25). Se apoya en los roles del equipo de R13
-- (20261217090000_roles_del_equipo.sql) y solo agrega.
--
--   * Un catálogo de sistemas (Talento y el sistema).
--   * Cada rol del equipo es de un sistema y dice si se puede dar por pedido:
--     solo cifras y revisor sí; administrador solo por el flujo revisado.
--   * La parte «accesos» (pedir, decidir y suspender) la tiene solo quien administra.
--   * Cada fila del equipo dice su sistema y su origen: el piso (la fundadora
--     y un administrador del repositorio, que solo cambian por migración) o un
--     pedido aceptado por las dos partes.
--   * Una persona tiene un solo rol vigente por sistema, no uno solo en total.
--   * El piso no lo cambia nadie con una cuenta abierta, y el origen de una
--     fila no cambia nunca.
--
-- Las filas de hoy quedan como piso de Talento: los valores por omisión de
-- «sistema» y «origen» son lo que valía antes de esta migración.
--
-- Errores propios: ninguno nuevo. Lo que rompe una regla del catálogo falla
-- con 23514 o 23P01, y quien intenta cambiar el piso con una cuenta abierta
-- recibe 42501.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- El catálogo de sistemas. Es del plano de control: la aplicación no lo lee y
-- nada se borra.
-- ---------------------------------------------------------------------------
create table control.sistema_del_equipo (
  codigo text not null constraint sistema_del_equipo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint sistema_del_equipo_pkey primary key (codigo)
);
comment on table control.sistema_del_equipo is 'Los sistemas de Coddvisor donde una persona del equipo puede tener un rol: Talento y el sistema. Un sistema nuevo entra con una migración que aprueba un administrador del repositorio.';
comment on column control.sistema_del_equipo.codigo is 'El código estable del sistema: talento o sistema.';
comment on column control.sistema_del_equipo.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column control.sistema_del_equipo.orden is 'En qué orden se muestran.';
comment on column control.sistema_del_equipo.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('control.sistema_del_equipo', 'control');
select nucleo.prohibir_borrado('control.sistema_del_equipo');
insert into control.sistema_del_equipo (codigo, clave_de_texto, orden) values
  ('talento', 'identidad.sistemas_del_equipo.talento', 1),
  ('sistema', 'identidad.sistemas_del_equipo.sistema', 2);

-- ---------------------------------------------------------------------------
-- Cada rol es de un sistema y dice si se da por pedido.
-- ---------------------------------------------------------------------------
alter table control.rol_del_equipo
  add column sistema text not null default 'talento',
  add column ofrecible_por_pedido boolean not null default false;
alter table control.rol_del_equipo
  add constraint rol_del_equipo_sistema_fkey foreign key (sistema) references control.sistema_del_equipo (codigo) on delete restrict;
create index rol_del_equipo_sistema on control.rol_del_equipo (sistema);
comment on column control.rol_del_equipo.sistema is 'El sistema donde rige el rol. Los tres de hoy son de Talento.';
comment on column control.rol_del_equipo.ofrecible_por_pedido is 'Si un pedido de acceso entre sistemas puede dar este rol. Administrador no: solo lo da el flujo revisado de un administrador del repositorio (sin cadenas).';
update control.rol_del_equipo set ofrecible_por_pedido = true where codigo in ('solo_cifras', 'revisor');

-- La parte «accesos»: pedir, decidir y suspender el acceso de otra persona.
insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
  ('administrador', 'accesos', timestamptz '2026-12-01 00:00:00+00');

-- ---------------------------------------------------------------------------
-- Cada fila del equipo dice su sistema y su origen.
-- ---------------------------------------------------------------------------
alter table control.equipo_coddvisor
  add column sistema text not null default 'talento',
  add column origen text not null default 'piso',
  add column pedido_id uuid;
alter table control.equipo_coddvisor
  add constraint equipo_coddvisor_sistema_fkey foreign key (sistema) references control.sistema_del_equipo (codigo) on delete restrict,
  add constraint equipo_coddvisor_origen_valido check (origen in ('piso', 'pedido')),
  add constraint equipo_coddvisor_pedido_solo_del_pedido check ((origen = 'pedido') = (pedido_id is not null));
create index equipo_coddvisor_sistema on control.equipo_coddvisor (sistema);
create unique index equipo_coddvisor_un_acceso_abierto on control.equipo_coddvisor (cuenta_id, sistema)
  where estado = 'activo' and vigente_hasta is null;
comment on column control.equipo_coddvisor.sistema is 'El sistema donde tiene este rol. Las filas de antes de esta migración son de Talento.';
comment on column control.equipo_coddvisor.origen is 'De dónde viene el acceso: piso (la fundadora y un administrador del repositorio, que solo cambian por migración) o pedido (un pedido de acceso entre sistemas aceptado por las dos partes). No cambia nunca.';
comment on column control.equipo_coddvisor.pedido_id is 'El pedido de acceso que dio esta fila. Vacío en el piso, y solo en el piso.';

-- ---------------------------------------------------------------------------
-- Un solo rol vigente por persona y por sistema (antes, uno solo por persona).
-- ---------------------------------------------------------------------------
-- reemplaza: control.un_rol_vigente_del_equipo() (20261217090000_roles_del_equipo.sql). Misma firma y mismo error 23P01, pero ahora la persona puede tener un rol en cada sistema: el candado y la revisión valen por persona y sistema.
create or replace function control.un_rol_vigente_del_equipo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || new.cuenta_id::text || '|' || new.sistema));
  if new.estado = 'activo' and exists (
       select 1 from control.equipo_coddvisor e
       where e.cuenta_id = new.cuenta_id and e.sistema = new.sistema and e.estado = 'activo' and e.id <> new.id
         and pg_catalog.tstzrange(e.vigente_desde, e.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'La persona del equipo ya tiene otro rol vigente en ese sistema y ese periodo' using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function control.un_rol_vigente_del_equipo() is 'Una persona del equipo tiene un solo rol vigente a la vez en cada sistema (23P01).';
-- contraer: el disparador un_rol_vigente_del_equipo se vuelve a crear para que también mire la columna sistema.
drop trigger un_rol_vigente_del_equipo on control.equipo_coddvisor;
create trigger un_rol_vigente_del_equipo before insert or update of cuenta_id, sistema, vigente_desde, vigente_hasta, estado on control.equipo_coddvisor
  for each row execute function control.un_rol_vigente_del_equipo();

-- Un rol de un sistema solo se da en ese sistema, y el rol tiene que estar activo.
-- reemplaza: control.equipo_con_rol_activo() (20261217090000_roles_del_equipo.sql). Misma firma y mismo error 23514, y además el rol tiene que ser del sistema de la fila.
create or replace function control.equipo_con_rol_activo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if new.estado = 'activo' and not exists (
       select 1 from control.rol_del_equipo r
       where r.codigo = new.rol_del_equipo and r.estado = 'activo' and r.sistema = new.sistema) then
    raise exception 'El rol % del equipo no está activo en el catálogo o no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.equipo_con_rol_activo() is 'Una persona del equipo activa tiene un rol activo del catálogo y de su sistema (23514).';
-- contraer: el disparador equipo_con_rol_activo se vuelve a crear para que también mire la columna sistema.
drop trigger equipo_con_rol_activo on control.equipo_coddvisor;
create trigger equipo_con_rol_activo before insert or update of rol_del_equipo, sistema, estado on control.equipo_coddvisor
  for each row execute function control.equipo_con_rol_activo();

-- ---------------------------------------------------------------------------
-- El piso: la fundadora y un administrador del repositorio. Solo cambia por
-- migración o por el flujo que prepara la base, que corren sin una cuenta
-- abierta. Con una cuenta abierta, ni una puerta puede darlo de alta,
-- cambiarlo ni quitarlo; y el origen de una fila no cambia nunca.
-- ---------------------------------------------------------------------------
create function control.proteger_el_piso() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'UPDATE' and new.origen is distinct from old.origen then
    raise exception 'El origen de una fila del equipo no cambia' using errcode = '23514';
  end if;
  if nucleo.cuenta_actual() is not null
     and ((tg_op = 'INSERT' and new.origen = 'piso') or (tg_op in ('UPDATE', 'DELETE') and old.origen = 'piso')) then
    raise exception 'El piso del equipo solo cambia por migración, no con una cuenta abierta' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$$;
comment on function control.proteger_el_piso() is 'El piso del equipo de Coddvisor no lo cambia nadie con una cuenta abierta (42501), y el origen de una fila no cambia nunca (23514).';
create trigger proteger_el_piso before insert or update or delete on control.equipo_coddvisor
  for each row execute function control.proteger_el_piso();
alter table control.equipo_coddvisor enable always trigger proteger_el_piso;
