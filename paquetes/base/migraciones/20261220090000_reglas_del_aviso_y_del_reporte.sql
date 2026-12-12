-- Los cimientos de la base, solicitud 3 (R10 de Talento, RF-TAL-06, RF-TAL-07).
-- Plan: arquitectura/talento/rondas/r10-cimientos-de-la-base.
--
-- Dos reglas del aviso pasan a ser reglas de su tabla: uno rechazado dice con
-- qué motivo, y uno publicado o pausado tiene sus dos fechas. Hoy solo las
-- cumplen las puertas; así las cumple la base aunque un camino nuevo se
-- equivoque.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Traba de una vez, antes de cambiar nada, cada tabla que la migración toca:
-- quitar una clave foránea toma el bloqueo total de la tabla que la tiene y
-- de la que apunta, y la exclusión del plan, el de plan_del_negocio. Si una está ocupada, la migración se deshace al segundo y
-- se reintenta; si las consigue todas, nadie queda a mitad de camino.
lock table empleo.aviso, empleo.aviso_publicado, empleo.motivo_de_reporte, empleo.mensaje,
  control.reporte_de_aviso, control.reportes_del_dia, control.revision_del_equipo,
  control.reporte_contado_de_cuenta, configuracion.plan_del_negocio in access exclusive mode;

alter table empleo.aviso
  add constraint aviso_rechazado_con_motivo
  check (situacion <> 'rechazado' or motivo_del_equipo is not null);
alter table empleo.aviso
  add constraint aviso_con_sus_fechas
  check (situacion not in ('publicado', 'pausado') or (publicado_en is not null and vence_en is not null));

-- Olvidar a una persona recorre sus mensajes por cuenta: sin este índice, la
-- clave hacia la cuenta los busca de a uno (BD-11). Parcial: la cuenta queda
-- vacía al olvidarla y esas filas no se buscan por ella.
create index mensaje_de_la_cuenta on empleo.mensaje (cuenta_id) where cuenta_id is not null;

-- La cuenta de quien reportó un aviso es un dato de una persona (BD-13):
-- lleva la marca y no guarda estadísticas. El texto sigue siendo el de antes.
comment on column control.reporte_de_aviso.cuenta_id is '[personal] La cuenta de quien reportó, si entró. Vacía si reportó sin entrar o si se olvidó a la persona. Cuenta el tope por cuenta (talento.reportes_por_cuenta_al_dia); el equipo nunca la ve.';
comment on column control.reporte_contado_de_cuenta.cuenta_id is '[personal] La cuenta que reportó. Vacía si se olvidó a la persona o si ya pasó el día que cuenta para su tope. El equipo nunca la ve.';
alter table control.reporte_de_aviso alter column cuenta_id set statistics 0;
alter table control.reporte_contado_de_cuenta alter column cuenta_id set statistics 0;

-- Un reporte no deja marca en lo que lee el negocio (RF-TAL-17, BD-03). Una
-- clave foránea traba la fila a la que apunta y Postgres anota en ella qué
-- transacción la trabó: la aplicación, que lee el aviso, su cara y los motivos,
-- vería cuándo alguien reportó. La puerta ya valida lo que validaban las
-- claves: anotar_reporte responde 22023 con un motivo fuera de la lista y CV043
-- con un aviso que no está a la vista. Nada se borra, así que ninguna
-- referencia puede quedar colgando.
-- contraer: seis claves foráneas del reporte hacia el aviso, su cara pública y los motivos; la puerta valida lo mismo y la clave deja una marca de escritura legible.
alter table control.reporte_de_aviso drop constraint reporte_de_aviso_aviso_fkey;
alter table control.reporte_de_aviso drop constraint reporte_de_aviso_publicado_fkey;
alter table control.reporte_de_aviso drop constraint reporte_de_aviso_motivo_fkey;
alter table control.reportes_del_dia drop constraint reportes_del_dia_aviso_fkey;
alter table control.reportes_del_dia drop constraint reportes_del_dia_motivo_fkey;
alter table control.revision_del_equipo drop constraint revision_del_equipo_aviso_fkey;

-- Los tramos del plan de un negocio no se cruzan (RF-TAL-05, decisión 7 del
-- plan de R10). Hoy solo se impedía que hubiera dos abiertos; un tramo de enero
-- y otro del 15 de enero al 15 de febrero convivían, y la base elegía uno sin
-- regla. La exclusión con btree_gist lo impide en la tabla. Cuando llegan dos
-- guardados que se cruzan, el segundo espera al primero y recibe 23P01; si los
-- dos anotan en el mismo instante, cada uno puede esperar al otro y la base
-- rompe uno con 40P01: quien cobra reintenta. btree_gist va en el esquema
-- extensions: Supabase tiene ese esquema y la extensión disponible, sin
-- instalarla, y en una base de prueba el esquema se crea aquí. Lo que trae la
-- extensión no es nuestro y el verificador lo revisa con su propia lista
-- (EXTENSIONES_DE_LA_BASE).
create schema if not exists extensions;
-- Si btree_gist ya estaba en otro esquema, create extension if not exists solo
-- avisaría y la dejaría ahí, distinta de la foto: se detiene en voz alta.
do $$
begin
  if exists (select 1 from pg_catalog.pg_extension e join pg_catalog.pg_namespace n on n.oid = e.extnamespace
             where e.extname = 'btree_gist' and n.nspname <> 'extensions') then
    raise exception 'btree_gist ya está instalada fuera del esquema extensions: muévala con alter extension btree_gist set schema extensions antes de migrar';
  end if;
end
$$;
create extension if not exists btree_gist with schema extensions;
alter table configuracion.plan_del_negocio
  add constraint plan_del_negocio_sin_cruces
  exclude using gist (tenant_id with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&)
  where (estado = 'activo');
-- contraer: plan_del_negocio_uno_abierto sobra, porque dos tramos abiertos del mismo negocio siempre se cruzan y la exclusión ya los rechaza.
drop index configuracion.plan_del_negocio_uno_abierto;
