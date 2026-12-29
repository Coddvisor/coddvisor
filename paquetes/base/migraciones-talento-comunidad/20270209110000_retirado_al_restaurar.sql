-- R21 de Talento, solicitud 11, T113 (RF-TAL-17, RF-TAL-25). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 40 y decisión 26.
--
-- Al restaurar una copia, un aviso que el equipo ya había retirado se vuelve a
-- retirar. Quién lo decidió se perdió con la copia y no se inventa a nadie: el
-- caso lleva un motivo propio, el único con que se resuelve sin decir quién, y
-- solo si control.acceso_retirado tiene una entrada de ese aviso.
--
-- contraer: una regla nueva en control.revision_del_equipo. La cumple toda fila de
-- hoy: ninguna tiene ese motivo, que nace aquí.
--
-- Errores propios: ninguno nuevo (23514 y CV002).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into empleo.motivo_del_equipo (codigo, clave_de_texto, orden, estado) values
  ('retirado_al_restaurar', 'talento.motivos_del_equipo.retirado_al_restaurar', 5, 'inactivo');
comment on table empleo.motivo_del_equipo is 'La lista cerrada de motivos con que el equipo de Coddvisor rechaza o retira un aviso (RF-TAL-06, RF-TAL-17). Se cambia cambiando el requerimiento. El equipo elige solo los activos. retirado_al_restaurar no lo elige nadie: lo pone la base al volver a retirar un aviso después de restaurar una copia (R21), y el negocio lee su texto.';

create function control.acceso_ya_retirado(p_tipo text, p_fila uuid, p_desde timestamptz default null) returns boolean
language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (select 1 from control.acceso_retirado a
                  where a.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_fila::text, 'UTF8')), 'hex')
                    and a.tipo = p_tipo
                    -- El id de una entrada es un UUIDv7: empieza con el milisegundo en que se anotó.
                    and (p_desde is null
                         or a.id >= pg_catalog.rpad(pg_catalog.lpad(pg_catalog.to_hex(
                              pg_catalog.floor(extract(epoch from p_desde) * 1000)::bigint), 12, '0'), 32, '0')::uuid))
$$;
comment on function control.acceso_ya_retirado(text, uuid, timestamptz) is 'Si a esa fila se le quitó alguna vez un acceso de ese tipo (RF-TAL-16): si control.acceso_retirado tiene una entrada con la huella de su id, anotada desde ese momento si se da uno. No dice que siga quitado: después pudo volver a tenerlo. La aplicación no la ejecuta.';
revoke execute on function control.acceso_ya_retirado(text, uuid, timestamptz) from public;
grant execute on function control.acceso_ya_retirado(text, uuid, timestamptz) to coddvisor_puertas_empleo;

-- reemplaza: empleo.resolver_dice_quien(), de migraciones/20261228120000_palabras_de_la_cola.sql.
-- Mismo cuerpo; suma la excepción de restaurar una copia, que un caso resuelto no
-- toma ni deja su motivo, y que no vuelve a quedar por decidir.
create or replace function empleo.resolver_dice_quien() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
       and new.resuelto_por is null then
      raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Resolver, o cambiar lo resuelto, dice quién. Una sola excepción: lo que se
  -- vuelve a quitar al restaurar una copia, que estaba por decidir y ya se había
  -- retirado. Lo dice la entrada de ese aviso, no quien lo pide.
  if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
     and new.resuelto_por is null
     and old.situacion is distinct from new.situacion
     and not (old.situacion = 'pendiente' and new.situacion in ('rechazada', 'retirada_por_el_equipo')
              and new.motivo_codigo is not distinct from 'retirado_al_restaurar'
              and control.acceso_ya_retirado('aviso', new.aviso_id)) then
    raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
  end if;
  if old.situacion <> 'pendiente' then
    -- Un caso resuelto no vuelve a quedar por decidir: desde ahí podría resolverse
    -- otra vez como vuelto a quitar. Lo nuevo de un aviso entra en otro caso.
    if new.situacion = 'pendiente' then
      raise exception 'Un caso ya resuelto no vuelve a quedar por decidir' using errcode = 'CV002';
    end if;
    -- Un caso resuelto no cambia de persona ni recupera la que perdió.
    if new.resuelto_por is not null and new.resuelto_por is distinct from old.resuelto_por then
      raise exception 'Un caso ya resuelto no cambia quién lo resolvió' using errcode = 'CV002';
    end if;
    -- Tampoco toma ni deja el motivo de restaurar: uno al que los años le
    -- vaciaron quién parecería vuelto a quitar, y uno vuelto a quitar parecería
    -- decidido por alguien.
    if (new.motivo_codigo is not distinct from 'retirado_al_restaurar')
       <> (old.motivo_codigo is not distinct from 'retirado_al_restaurar') then
      raise exception 'Un caso ya resuelto no toma ni deja el motivo de restaurar una copia' using errcode = 'CV002';
    end if;
    -- Y la pierde solo pasados los años de la política, sin cambiar qué ni cuándo.
    if old.resuelto_por is not null and new.resuelto_por is null
       and ((new.situacion, new.resuelto_en, new.motivo_codigo)
              is distinct from (old.situacion, old.resuelto_en, old.motivo_codigo)
            or old.resuelto_en >= pg_catalog.now() - pg_catalog.make_interval(
                 years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'))) then
      raise exception 'Un caso resuelto pierde quién solo pasados los años de la política' using errcode = 'CV002';
    end if;
  end if;
  return new;
end
$$;
comment on function empleo.resolver_dice_quien() is 'Resolver un caso de la cola, al crearlo o al cambiarlo, dice quién; un caso resuelto no cambia de persona, y la pierde solo pasados los años de talento.anios_con_nombre_en_lo_anotado, sin recuperarla (R13). Una excepción (R21, RF-TAL-17): al restaurar una copia, un caso por decidir de un aviso que ya se había retirado se resuelve sin quién con el motivo retirado_al_restaurar, si control.acceso_retirado tiene una entrada de ese aviso; un caso ya resuelto ni toma ni deja ese motivo, ni vuelve a quedar por decidir.';

alter table control.revision_del_equipo
  add constraint revision_del_equipo_al_restaurar_sin_quien
  check (motivo_codigo is distinct from 'retirado_al_restaurar' or resuelto_por is null);
comment on column control.revision_del_equipo.resuelto_por is 'La cuenta del equipo que la resolvió, o la de quien cerró el aviso en el negocio. Vacía mientras está por decidir. Un caso resuelto la tiene vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13): sigue diciendo qué y cuándo. Y también al restaurar una copia (R21): con el motivo retirado_al_restaurar, porque el aviso ya se había retirado y quién lo decidió se perdió con la copia, o si el aviso se cerró al volver a olvidar su local.';
