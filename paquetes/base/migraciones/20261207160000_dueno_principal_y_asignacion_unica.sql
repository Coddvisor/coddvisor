-- Lo que corrigió la segunda vuelta de la revisión adversaria de R1. Solo
-- agrega. Lo explica arquitectura/modulos/identidad.md.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- RF-NEG-04: el dueño principal es la membresía principal activa con su
-- asignación del rol dueno, activa y en todo el negocio. Quitarle, eliminarle
-- o achicarle esa asignación en un negocio activo se frena al confirmar, como
-- ya se frenaba quitarle la membresía.
-- ---------------------------------------------------------------------------
-- reemplaza: identidad.quedan_duenos (20261207140000_identidad.sql). Misma
-- firma; además de la membresía principal activa exige su asignación activa
-- del rol dueno sin local. Antes no miraba identidad.asignacion.
create or replace function identidad.quedan_duenos(p_tenant uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (select 1 from identidad.membresia m
                   join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id
                   where m.tenant_id = p_tenant and m.principal and m.situacion = 'activa' and m.estado = 'activo'
                     and a.rol_codigo = 'dueno' and a.establecimiento_id is null and a.estado = 'activo')
  $$;
comment on function identidad.quedan_duenos(uuid) is 'Si el negocio sigue con su dueño principal: la membresía principal activa, con su asignación activa del rol dueno en todo el negocio. La usan la revisión del final de la transacción y las puertas que quitan o ceden.';

create constraint trigger sin_principal after insert or update on identidad.asignacion
  deferrable initially deferred for each row execute function identidad.revisar_principal();
alter table identidad.asignacion enable always trigger sin_principal;

-- ---------------------------------------------------------------------------
-- RF-NEG-05: la misma asignación (membresía, rol y local, o sin local) no se
-- anota dos veces mientras no esté eliminada. Sin local cuenta como un valor:
-- dos asignaciones en todo el negocio también chocan.
-- ---------------------------------------------------------------------------
create unique index asignacion_unica on identidad.asignacion (tenant_id, membresia_id, rol_codigo, establecimiento_id)
  nulls not distinct where estado <> 'eliminado';
