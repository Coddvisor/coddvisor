-- La puerta suspender_en_todos (T11 de arquitectura/funciones/2026-12-10-acceso-entre-sistemas;
-- RF-NEG-12, RF-TAL-06). Se apoya en 20261221110000_responder_pedido.sql. Solo agrega: una función, los
-- permisos por columna que usa y los sellos de la tabla del equipo, que ahora se edita desde una puerta.
--
--   * identidad.suspender_en_todos(op_id, cuenta): quien administra el equipo en el sistema en que se
--     abrió (parte «accesos» de equipo_puede, con su segundo paso) cierra de una vez todos los accesos
--     que una persona del equipo de ese sistema consiguió por pedido, en todos los sistemas. Cada acceso
--     cerrado queda inactivo, con su fin a la hora del reloj, y anotado con quién lo hizo y dónde.
--   * Los pedidos de la persona que seguían abiertos, y los que dieron los accesos cerrados, pasan a
--     cerrado: un acceso que se termina no deja un pedido abierto detrás.
--   * El piso no se suspende (RF-TAL-06): sus filas no se tocan. Nadie se suspende a sí mismo (CV113).
--   * Candados, en el orden de la familia: la operación y luego la persona (el mismo candado que el
--     disparador del rol vigente y que responder_pedido), y después las filas. Así suspender y aceptar
--     de la misma persona van en fila.
--
-- Errores (los mapea a texto T17): CV052 no administra el equipo en este sistema, CV051 op_id con otros
-- datos, CV101 la persona no tiene acceso en el sistema de quien suspende, CV113 nadie se suspende a sí
-- mismo; 22004 falta un dato.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- La tabla del equipo cambia de forma (sus sellos, abajo): se traba al empezar, como en las
-- migraciones anteriores del acceso entre sistemas.
lock table control.equipo_coddvisor in access exclusive mode;

-- ---------------------------------------------------------------------------
-- La tabla del equipo ya se edita desde una puerta (suspender): lleva los cinco sellos (BD-09).
-- Lo de antes de hoy no cambió, así que su actualizado_en es su creado_en.
-- ---------------------------------------------------------------------------
alter table control.equipo_coddvisor
  add column creado_por uuid,
  add column actualizado_en timestamptz,
  add column actualizado_por uuid,
  add column version integer not null default 1;
update control.equipo_coddvisor set actualizado_en = creado_en;
alter table control.equipo_coddvisor
  alter column actualizado_en set default pg_catalog.now(),
  alter column actualizado_en set not null;
comment on column control.equipo_coddvisor.creado_por is 'Quién dio el acceso, si actuó una cuenta abierta por el portero (vacío en el piso, que da una migración). Lo pone la base.';
comment on column control.equipo_coddvisor.actualizado_en is 'Cuándo cambió por última vez, por ejemplo al suspenderlo. Lo pone la base.';
comment on column control.equipo_coddvisor.actualizado_por is 'Quién lo cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.';
comment on column control.equipo_coddvisor.version is 'Sube en cada cambio. La pone la base.';
create trigger sello before insert or update on control.equipo_coddvisor
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.equipo_coddvisor enable always trigger sello;

-- ---------------------------------------------------------------------------
-- Lo que la puerta escribe (BD-14: solo lo que usa).
-- ---------------------------------------------------------------------------
grant update (estado, vigente_hasta) on control.equipo_coddvisor to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- La puerta.
-- ---------------------------------------------------------------------------
create function identidad.suspender_en_todos(p_op_id uuid, p_cuenta uuid) returns integer
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_acceso record;
  v_cerrados integer := 0;
begin
  if v_actor is null or v_sistema is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, suspende accesos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_cuenta is null then
    raise exception 'Suspender pide su op_id y la cuenta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', p_cuenta, 'sistema', v_sistema, 'suspende', true));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'suspender' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return (v_hecha.resultado ->> 'cerrados')::integer;
  end if;
  if p_cuenta = v_actor then
    raise exception 'Nadie se suspende a sí mismo' using errcode = 'CV113';
  end if;
  -- La persona va en fila con lo que acepta o cambia sus accesos.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || p_cuenta::text));
  if not identidad.es_del_equipo_en(p_cuenta, v_sistema) then
    raise exception 'La persona no tiene acceso en este sistema' using errcode = 'CV101';
  end if;

  -- Los accesos por pedido, en todos los sistemas. El piso no se toca.
  for v_acceso in
    select e.id, e.sistema, e.pedido_id, e.vigente_desde from control.equipo_coddvisor e
     where e.cuenta_id = p_cuenta and e.origen = 'pedido' and e.estado = 'activo'
       and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)
     order by e.sistema, e.id
     for update
  loop
    update control.equipo_coddvisor
       set estado = 'inactivo',
           vigente_hasta = case when v_acceso.vigente_desde < pg_catalog.clock_timestamp()
                                then pg_catalog.clock_timestamp() else vigente_hasta end
     where id = v_acceso.id;
    insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
      values (nucleo.uuid_nuevo(), 'suspension', v_actor, p_cuenta, v_acceso.sistema, null);
    v_cerrados := v_cerrados + 1;
  end loop;
  -- Los pedidos de la persona que siguen abiertos, o que dieron un acceso que se cerró, se cierran.
  update control.pedido_de_acceso p set situacion = 'cerrado'
   where p.cuenta_id = p_cuenta
     and (p.situacion in ('pendiente_destino', 'pendiente_persona')
          or (p.situacion = 'aceptado' and exists (
                select 1 from control.equipo_coddvisor e where e.pedido_id = p.id and e.estado <> 'activo')));

  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'suspender', v_huella, pg_catalog.jsonb_build_object('cerrados', v_cerrados));
  return v_cerrados;
end
$$;
comment on function identidad.suspender_en_todos(uuid, uuid) is 'Quien administra el equipo de Coddvisor en el sistema en que se abrió, con su segundo paso, cierra de una vez todos los accesos por pedido de una persona del equipo de ese sistema, en todos los sistemas, y cierra sus pedidos abiertos o ya cumplidos. Cada acceso cerrado queda anotado con quién y dónde. El piso no se toca; nadie se suspende a sí mismo (CV113); la persona tiene que tener acceso en el sistema de quien suspende (CV101). Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve cuántos accesos cerró.';

grant execute on function identidad.suspender_en_todos(uuid, uuid) to coddvisor_app;
select nucleo.preparar_puerta('identidad.suspender_en_todos(uuid, uuid)');
