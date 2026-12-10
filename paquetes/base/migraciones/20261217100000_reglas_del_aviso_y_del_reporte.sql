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

lock table empleo.aviso in share row exclusive mode;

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
