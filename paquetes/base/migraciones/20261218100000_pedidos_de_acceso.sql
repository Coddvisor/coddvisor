-- Los datos del pedido de acceso entre sistemas del equipo de Coddvisor (T4, T5
-- y T6 de arquitectura/funciones/2026-12-10-acceso-entre-sistemas; RF-NEG-12).
-- Se apoya en 20261218090000_acceso_entre_sistemas.sql y solo agrega.
--
--   * control.pedido_de_acceso: el pedido y su ciclo de vida, en `situacion` (no
--     en `estado`): pendiente del destino, pendiente de la persona, aceptado,
--     rechazado por el destino, rechazado por la persona, vencido y cerrado.
--     Un solo pedido abierto por persona y destino. Lo escriben las puertas.
--   * control.anotacion_del_equipo: quién pidió, decidió, respondió o suspendió,
--     y cuándo. Un libro: solo se anexa, y solo lleva identificadores.
--   * control.operacion_del_equipo: el número de operación de cada pedido, para
--     que repetirlo dé lo mismo. Sin datos de personas.
--   * Las cuatro reglas como datos, en identidad.regla.
--   * La fila del equipo que da un pedido apunta, desde ahora, a un pedido que existe.
--
-- Errores propios: ninguno nuevo. Lo que rompe una regla de las tablas falla con
-- 23505 o 23514, y quien intenta editar o borrar un libro recibe CV002 o CV033.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- La tabla del equipo se toca al final (la clave foránea del pedido): se traba al
-- empezar, como en la migración anterior, por si una petición del equipo está a medias.
lock table control.equipo_coddvisor in access exclusive mode;

-- ---------------------------------------------------------------------------
-- El pedido y su ciclo de vida.
-- ---------------------------------------------------------------------------
create table control.pedido_de_acceso (
  id uuid not null,
  cuenta_id uuid not null,
  sistema_origen text not null,
  sistema_destino text not null,
  pidio_cuenta uuid not null,
  rol_de_origen text,
  rol_dado text,
  situacion text not null default 'pendiente_destino'
    constraint pedido_de_acceso_situacion_valida check (situacion in ('pendiente_destino', 'pendiente_persona', 'aceptado', 'rechazado_destino', 'rechazado_persona', 'vencido', 'cerrado')),
  vence_en timestamptz not null,
  decidio_por uuid,
  decidio_en timestamptz,
  persona_respondio_en timestamptz,
  rechazado_en timestamptz,
  acceso_id uuid,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint pedido_de_acceso_pkey primary key (id),
  constraint pedido_de_acceso_origen_distinto check (sistema_origen <> sistema_destino),
  constraint pedido_de_acceso_sin_rol_mientras_espera check (situacion <> 'pendiente_destino' or rol_dado is null),
  constraint pedido_de_acceso_aceptado_con_rol_y_acceso check (situacion <> 'aceptado' or (rol_dado is not null and acceso_id is not null)),
  constraint pedido_de_acceso_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint pedido_de_acceso_pidio_fkey foreign key (pidio_cuenta) references control.cuenta (id) on delete restrict,
  constraint pedido_de_acceso_decidio_fkey foreign key (decidio_por) references control.cuenta (id) on delete restrict,
  constraint pedido_de_acceso_origen_fkey foreign key (sistema_origen) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint pedido_de_acceso_destino_fkey foreign key (sistema_destino) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint pedido_de_acceso_rol_de_origen_fkey foreign key (rol_de_origen) references control.rol_del_equipo (codigo) on delete restrict,
  constraint pedido_de_acceso_rol_dado_fkey foreign key (rol_dado) references control.rol_del_equipo (codigo) on delete restrict,
  constraint pedido_de_acceso_acceso_fkey foreign key (acceso_id) references control.equipo_coddvisor (id) on delete restrict,
  constraint pedido_de_acceso_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint pedido_de_acceso_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table control.pedido_de_acceso is 'Un pedido para que una persona del equipo de Coddvisor entre también a otro sistema (RF-NEG-12). El origen lo pone el servidor, y el rol lo elige el destino: el rol de origen solo informa. Su ciclo de vida va en situacion. No es de ningún negocio.';
comment on column control.pedido_de_acceso.id is 'UUIDv7.';
comment on column control.pedido_de_acceso.cuenta_id is 'La persona del equipo a quien se le pide el acceso.';
comment on column control.pedido_de_acceso.sistema_origen is 'El sistema desde donde se pide, que pone el servidor y nadie escribe.';
comment on column control.pedido_de_acceso.sistema_destino is 'El sistema al que se pide entrar. Distinto del origen.';
comment on column control.pedido_de_acceso.pidio_cuenta is 'Quién envió el pedido.';
comment on column control.pedido_de_acceso.rol_de_origen is 'El rol que la persona tiene hoy en el sistema de origen. Solo informa: no viaja.';
comment on column control.pedido_de_acceso.rol_dado is 'El rol que eligió el destino al aceptar, entre los que se ofrecen por pedido. Vacío mientras el destino no decide.';
comment on column control.pedido_de_acceso.situacion is 'En qué va el pedido: pendiente_destino, pendiente_persona, aceptado, rechazado_destino, rechazado_persona, vencido o cerrado.';
comment on column control.pedido_de_acceso.vence_en is 'Cuándo vence si nadie lo atiende. Lo fija la regla de vencimiento.';
comment on column control.pedido_de_acceso.decidio_por is 'Quién del destino lo aceptó o lo rechazó.';
comment on column control.pedido_de_acceso.decidio_en is 'Cuándo decidió el destino.';
comment on column control.pedido_de_acceso.persona_respondio_en is 'Cuándo respondió la persona.';
comment on column control.pedido_de_acceso.rechazado_en is 'Cuándo se rechazó, por el destino o por la persona. Cuenta la espera para volver a pedir.';
comment on column control.pedido_de_acceso.acceso_id is 'La fila del equipo que dio este pedido, cuando se aceptó por las dos partes.';
comment on column control.pedido_de_acceso.creado_en is 'Cuándo se pidió.';
comment on column control.pedido_de_acceso.creado_por is 'Quién lo creó, sellado por la base.';
comment on column control.pedido_de_acceso.actualizado_en is 'Cuándo cambió por última vez.';
comment on column control.pedido_de_acceso.actualizado_por is 'Quién lo cambió por última vez, sellado por la base.';
comment on column control.pedido_de_acceso.version is 'Sube con cada cambio.';

select nucleo.preparar_tabla('control.pedido_de_acceso', 'control');
select nucleo.prohibir_borrado('control.pedido_de_acceso');
create trigger sello before insert or update on control.pedido_de_acceso
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.pedido_de_acceso enable always trigger sello;

-- Un solo pedido abierto por persona y destino.
create unique index pedido_de_acceso_un_pedido_abierto on control.pedido_de_acceso (cuenta_id, sistema_destino)
  where situacion in ('pendiente_destino', 'pendiente_persona');
create index pedido_de_acceso_pidio on control.pedido_de_acceso (pidio_cuenta);
create index pedido_de_acceso_decidio on control.pedido_de_acceso (decidio_por) where decidio_por is not null;
create index pedido_de_acceso_destino on control.pedido_de_acceso (sistema_destino);
-- El tope por día y sistema cuenta los pedidos que salieron de un sistema en las últimas 24 horas.
create index pedido_de_acceso_origen_creado on control.pedido_de_acceso (sistema_origen, creado_en);
create index pedido_de_acceso_acceso on control.pedido_de_acceso (acceso_id) where acceso_id is not null;
create index pedido_de_acceso_rol_de_origen on control.pedido_de_acceso (rol_de_origen) where rol_de_origen is not null;
create index pedido_de_acceso_rol_dado on control.pedido_de_acceso (rol_dado) where rol_dado is not null;

-- La fila del equipo que da un pedido apunta a un pedido que existe.
alter table control.equipo_coddvisor
  add constraint equipo_coddvisor_pedido_fkey foreign key (pedido_id) references control.pedido_de_acceso (id) on delete restrict;
create index equipo_coddvisor_pedido on control.equipo_coddvisor (pedido_id) where pedido_id is not null;

-- ---------------------------------------------------------------------------
-- Pasados los años de identidad.anos_de_retencion_del_equipo, las anotaciones
-- y las operaciones dejan de decir quién (RF-NEG-12, retención): lo único que
-- cambia es la persona, que se vacía. Lo demás sigue siendo un libro.
-- ---------------------------------------------------------------------------
create function identidad.anotacion_solo_vacia_la_persona() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    if new.actor_id is null or new.cuenta_id is null then
      raise exception 'Lo anotado por el equipo dice quién' using errcode = '23502';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - 'actor_id' - 'cuenta_id') = (pg_catalog.to_jsonb(old) - 'actor_id' - 'cuenta_id')
     and (new.actor_id is null or new.actor_id = old.actor_id)
     and (new.cuenta_id is null or new.cuenta_id = old.cuenta_id)
     and (new.actor_id, new.cuenta_id) is distinct from (old.actor_id, old.cuenta_id)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es quién, que se vacía pasados los años de retención' using errcode = 'CV002';
end
$$;
comment on function identidad.anotacion_solo_vacia_la_persona() is 'Una anotación nace con quién, y frena todo cambio que no sea vaciar a la persona pasados los años de identidad.anos_de_retencion_del_equipo (RF-NEG-12).';

create function identidad.operacion_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Una operación dice de quién es' using errcode = '23502';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - 'cuenta_id') = (pg_catalog.to_jsonb(old) - 'cuenta_id')
     and new.cuenta_id is null and old.cuenta_id is not null
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Una operación solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de retención' using errcode = 'CV002';
end
$$;
comment on function identidad.operacion_solo_vacia_la_cuenta() is 'Una operación nace con su cuenta, y frena todo cambio que no sea vaciarla pasados los años de identidad.anos_de_retencion_del_equipo (RF-NEG-12).';

-- ---------------------------------------------------------------------------
-- Las anotaciones del equipo: un libro, solo se anexa y solo lleva identificadores.
-- ---------------------------------------------------------------------------
create table control.anotacion_del_equipo (
  id uuid not null,
  tipo text not null
    constraint anotacion_del_equipo_tipo_valido check (tipo in ('pedido', 'decision_destino', 'respuesta_persona', 'vencio', 'suspension')),
  actor_id uuid,
  cuenta_id uuid,
  sistema text not null,
  pedido_id uuid,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint anotacion_del_equipo_pkey primary key (id),
  constraint anotacion_del_equipo_actor_fkey foreign key (actor_id) references control.cuenta (id) on delete restrict,
  constraint anotacion_del_equipo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint anotacion_del_equipo_sistema_fkey foreign key (sistema) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint anotacion_del_equipo_pedido_fkey foreign key (pedido_id) references control.pedido_de_acceso (id) on delete restrict
);
comment on table control.anotacion_del_equipo is 'Cada pedido, decisión, respuesta, vencimiento y suspensión de un acceso del equipo entre sistemas: quién, a quién, dónde y cuándo (RF-NEG-12). Solo se anexa y solo lleva identificadores; lo único que cambia es quién, que se vacía pasados los años de retención.';
comment on column control.anotacion_del_equipo.id is 'UUIDv7.';
comment on column control.anotacion_del_equipo.tipo is 'Qué pasó: pedido, decision_destino, respuesta_persona, vencio o suspension.';
comment on column control.anotacion_del_equipo.actor_id is 'Quién lo hizo. Vacío pasados los años de identidad.anos_de_retencion_del_equipo: la anotación sigue, sin quién.';
comment on column control.anotacion_del_equipo.cuenta_id is 'A quién se refiere: la persona del equipo cuyo acceso cambió. Vacía pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.anotacion_del_equipo.sistema is 'En qué sistema.';
comment on column control.anotacion_del_equipo.pedido_id is 'El pedido, cuando hubo uno. Vacío en una suspensión.';
comment on column control.anotacion_del_equipo.creado_en is 'Cuándo pasó.';

select nucleo.preparar_tabla('control.anotacion_del_equipo', 'control');
select nucleo.prohibir_borrado('control.anotacion_del_equipo');
create trigger solo_vacia_la_persona before insert or update on control.anotacion_del_equipo
  for each row execute function identidad.anotacion_solo_vacia_la_persona();
alter table control.anotacion_del_equipo enable always trigger solo_vacia_la_persona;
create index anotacion_del_equipo_actor on control.anotacion_del_equipo (actor_id);
create index anotacion_del_equipo_cuenta on control.anotacion_del_equipo (cuenta_id);
create index anotacion_del_equipo_sistema on control.anotacion_del_equipo (sistema);
create index anotacion_del_equipo_pedido on control.anotacion_del_equipo (pedido_id) where pedido_id is not null;

-- ---------------------------------------------------------------------------
-- El número de operación de cada pedido, para que repetirlo dé lo mismo. Sin
-- datos de personas: la huella es un resumen de lo pedido.
-- ---------------------------------------------------------------------------
create table control.operacion_del_equipo (
  id uuid not null,
  cuenta_id uuid,
  op_id uuid not null,
  tipo text not null constraint operacion_del_equipo_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  huella text not null constraint operacion_del_equipo_huella_es_resumen check (huella ~ '^[0-9a-f]{64}$'),
  resultado jsonb not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint operacion_del_equipo_pkey primary key (id),
  constraint operacion_del_equipo_unica unique (cuenta_id, op_id),
  constraint operacion_del_equipo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict
);
comment on table control.operacion_del_equipo is 'Cada operación de acceso entre sistemas ya hecha, por el número de operación (op_id) de la cuenta: repetirla devuelve lo mismo (RF-NEG-12). Sin datos de personas.';
comment on column control.operacion_del_equipo.id is 'UUIDv7.';
comment on column control.operacion_del_equipo.cuenta_id is 'La cuenta que hizo la operación. Vacía pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.operacion_del_equipo.op_id is 'El número de la operación, que manda el cliente.';
comment on column control.operacion_del_equipo.tipo is 'Qué operación fue: pedir, decidir, responder o suspender.';
comment on column control.operacion_del_equipo.huella is 'Un resumen sha256 de lo pedido. Con otros datos y el mismo número, la operación se rechaza.';
comment on column control.operacion_del_equipo.resultado is 'Lo que respondió, solo con identificadores.';
comment on column control.operacion_del_equipo.creado_en is 'Cuándo se hizo.';

select nucleo.preparar_tabla('control.operacion_del_equipo', 'control');
select nucleo.prohibir_borrado('control.operacion_del_equipo');
create trigger solo_vacia_la_cuenta before insert or update on control.operacion_del_equipo
  for each row execute function identidad.operacion_solo_vacia_la_cuenta();
alter table control.operacion_del_equipo enable always trigger solo_vacia_la_cuenta;

-- ---------------------------------------------------------------------------
-- Las cuatro reglas del pedido, como datos. Las cambia una migración que aprueba
-- un administrador del repositorio, no un negocio.
-- ---------------------------------------------------------------------------
insert into identidad.regla (clave, valor) values
  ('identidad.dias_de_vencimiento_del_pedido', 7),
  ('identidad.pedidos_por_dia_y_sistema', 10),
  ('identidad.horas_de_espera_tras_rechazo', 24),
  ('identidad.anos_de_retencion_del_equipo', 2);
