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
--   * El ciclo del pedido y su vínculo con el acceso, cerrados en la base: el pedido
--     nace pendiente del destino y sigue un solo camino; cada situación dice lo que
--     ya pasó; el rol que da es de los que se ofrecen por pedido en el sistema destino;
--     un pedido aceptado nombra al acceso de la misma persona, sistema y rol; y la fila
--     del equipo que da un pedido solo entra mientras el pedido espera a la persona.
--     Un pedido se pasa a aceptado en tres pasos: pendiente de la persona, el acceso,
--     aceptado con su acceso_id (las puertas T8 a T10 lo hacen así).
--
-- Errores propios: ninguno nuevo. Lo que rompe una regla de las tablas falla con
-- 23505, 23514 o 23502, y quien intenta editar o borrar un libro recibe CV002 o CV033.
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
  constraint pedido_de_acceso_vence_despues_de_nacer check (vence_en > creado_en),
  -- Cada situación dice qué ya pasó y qué todavía no (el ciclo, sin estados a medias).
  constraint pedido_de_acceso_ciclo_pendiente_destino check (situacion <> 'pendiente_destino'
    or (decidio_por is null and decidio_en is null and persona_respondio_en is null and rechazado_en is null and acceso_id is null)),
  constraint pedido_de_acceso_ciclo_pendiente_persona check (situacion <> 'pendiente_persona'
    or (rol_dado is not null and decidio_por is not null and decidio_en is not null
        and persona_respondio_en is null and rechazado_en is null and acceso_id is null)),
  constraint pedido_de_acceso_ciclo_aceptado check (situacion <> 'aceptado'
    or (decidio_por is not null and decidio_en is not null and persona_respondio_en is not null and rechazado_en is null)),
  constraint pedido_de_acceso_ciclo_rechazado_destino check (situacion <> 'rechazado_destino'
    or (rol_dado is null and decidio_por is not null and decidio_en is not null and rechazado_en is not null
        and persona_respondio_en is null and acceso_id is null)),
  constraint pedido_de_acceso_ciclo_rechazado_persona check (situacion <> 'rechazado_persona'
    or (rol_dado is not null and decidio_por is not null and decidio_en is not null and persona_respondio_en is not null
        and rechazado_en is not null and acceso_id is null)),
  constraint pedido_de_acceso_ciclo_vencido check (situacion <> 'vencido' or acceso_id is null),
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
-- Un acceso lo da, a lo más, un pedido.
create unique index pedido_de_acceso_un_pedido_por_acceso on control.pedido_de_acceso (acceso_id) where acceso_id is not null;
create index pedido_de_acceso_rol_de_origen on control.pedido_de_acceso (rol_de_origen) where rol_de_origen is not null;
create index pedido_de_acceso_rol_dado on control.pedido_de_acceso (rol_dado) where rol_dado is not null;

-- La fila del equipo que da un pedido apunta a un pedido que existe.
alter table control.equipo_coddvisor
  add constraint equipo_coddvisor_pedido_fkey foreign key (pedido_id) references control.pedido_de_acceso (id) on delete restrict;

-- ---------------------------------------------------------------------------
-- El ciclo del pedido y su vínculo con el acceso que da, cerrados en la base
-- (y no solo en cada puerta): el pedido nace pendiente del destino y sigue un
-- solo camino; el rol que da es uno que se ofrece por pedido en el sistema
-- destino; lo que ya se decidió no cambia; y un pedido aceptado nombra al
-- acceso de la misma persona, del sistema destino y con el rol dado. La fila
-- del equipo que da un pedido, a su vez, solo entra mientras el pedido espera
-- a la persona. Los dos lados leen al otro con candado compartido: aceptar y
-- vencer a la vez no deja un acceso vivo de un pedido vencido.
-- ---------------------------------------------------------------------------
create function control.pedido_de_acceso_ciclo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_rol record;
  v_acceso record;
begin
  if tg_op = 'INSERT' then
    if new.situacion <> 'pendiente_destino' then
      raise exception 'Un pedido de acceso nace pendiente del destino' using errcode = '23514';
    end if;
  else
    if (new.cuenta_id, new.sistema_origen, new.sistema_destino, new.pidio_cuenta, new.vence_en)
       is distinct from (old.cuenta_id, old.sistema_origen, old.sistema_destino, old.pidio_cuenta, old.vence_en) then
      raise exception 'De un pedido de acceso no cambian quién, dónde ni cuándo vence' using errcode = '23514';
    end if;
    if (old.rol_dado is not null and new.rol_dado is distinct from old.rol_dado)
       or (old.decidio_por is not null and new.decidio_por is distinct from old.decidio_por)
       or (old.decidio_en is not null and new.decidio_en is distinct from old.decidio_en)
       or (old.persona_respondio_en is not null and new.persona_respondio_en is distinct from old.persona_respondio_en)
       or (old.rechazado_en is not null and new.rechazado_en is distinct from old.rechazado_en)
       or (old.acceso_id is not null and new.acceso_id is distinct from old.acceso_id) then
      raise exception 'Lo que ya se decidió en un pedido de acceso no cambia' using errcode = '23514';
    end if;
    if new.situacion <> old.situacion and not (
         (old.situacion = 'pendiente_destino' and new.situacion in ('pendiente_persona', 'rechazado_destino', 'vencido', 'cerrado'))
      or (old.situacion = 'pendiente_persona' and new.situacion in ('aceptado', 'rechazado_persona', 'vencido', 'cerrado'))
      or (old.situacion = 'aceptado' and new.situacion = 'cerrado')) then
      raise exception 'Un pedido de acceso no pasa de % a %', old.situacion, new.situacion using errcode = '23514';
    end if;
  end if;

  -- El rol que da el destino: de su sistema, activo y de los que se ofrecen por pedido.
  if new.rol_dado is not null and (tg_op = 'INSERT' or new.rol_dado is distinct from old.rol_dado) then
    select r.estado, r.sistema, r.ofrecible_por_pedido into v_rol
      from control.rol_del_equipo r where r.codigo = new.rol_dado for share;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> new.sistema_destino or not v_rol.ofrecible_por_pedido then
      raise exception 'El rol % no se da por pedido en el sistema %', new.rol_dado, new.sistema_destino using errcode = '23514';
    end if;
  end if;
  -- El rol de origen solo informa, y es del sistema desde donde se pidió.
  if new.rol_de_origen is not null and (tg_op = 'INSERT' or new.rol_de_origen is distinct from old.rol_de_origen) then
    select r.sistema into v_rol from control.rol_del_equipo r where r.codigo = new.rol_de_origen for share;
    if not found or v_rol.sistema <> new.sistema_origen then
      raise exception 'El rol de origen % no es del sistema %', new.rol_de_origen, new.sistema_origen using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.situacion <> old.situacion then
    if new.situacion = 'aceptado' then
      -- El acceso que da el pedido existe y es de esta persona, de este sistema y de este rol.
      select e.cuenta_id, e.sistema, e.rol_del_equipo, e.origen, e.pedido_id into v_acceso
        from control.equipo_coddvisor e where e.id = new.acceso_id for share;
      if not found or v_acceso.origen <> 'pedido' or v_acceso.pedido_id is distinct from new.id
         or v_acceso.cuenta_id <> new.cuenta_id or v_acceso.sistema <> new.sistema_destino
         or v_acceso.rol_del_equipo is distinct from new.rol_dado then
        raise exception 'El acceso del pedido aceptado no es de esta persona, de este sistema y de este rol, o no nombra a este pedido' using errcode = '23514';
      end if;
    elsif old.situacion <> 'aceptado' and exists (select 1 from control.equipo_coddvisor e where e.pedido_id = new.id) then
      raise exception 'El pedido ya dio un acceso: no se puede cerrar sin aceptarlo' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
comment on function control.pedido_de_acceso_ciclo() is 'El ciclo del pedido de acceso: nace pendiente del destino, sigue un solo camino, lo decidido no cambia, el rol es de los que se ofrecen por pedido en el sistema destino, y un pedido aceptado nombra al acceso de la misma persona, sistema y rol (23514).';
create trigger ciclo before insert or update on control.pedido_de_acceso
  for each row execute function control.pedido_de_acceso_ciclo();
alter table control.pedido_de_acceso enable always trigger ciclo;

create function control.equipo_de_pedido_coherente() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_pedido record;
begin
  if tg_op = 'UPDATE' then
    if new.pedido_id is distinct from old.pedido_id or new.origen is distinct from old.origen
       or (old.pedido_id is not null and (new.cuenta_id is distinct from old.cuenta_id or new.sistema is distinct from old.sistema)) then
      raise exception 'Un acceso dado por pedido no cambia de pedido, de persona ni de sistema' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.origen = 'pedido' then
    select p.situacion, p.cuenta_id, p.sistema_destino, p.rol_dado into v_pedido
      from control.pedido_de_acceso p where p.id = new.pedido_id for share;
    if not found or v_pedido.situacion <> 'pendiente_persona' or v_pedido.cuenta_id <> new.cuenta_id
       or v_pedido.sistema_destino <> new.sistema or v_pedido.rol_dado is distinct from new.rol_del_equipo then
      raise exception 'El pedido no espera a esta persona en este sistema con este rol' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
comment on function control.equipo_de_pedido_coherente() is 'Un acceso por pedido solo entra mientras el pedido espera a la misma persona, en el sistema destino y con el rol dado; y no cambia de pedido, de persona ni de sistema (23514).';
create trigger equipo_de_pedido_coherente before insert or update on control.equipo_coddvisor
  for each row execute function control.equipo_de_pedido_coherente();
alter table control.equipo_coddvisor enable always trigger equipo_de_pedido_coherente;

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
