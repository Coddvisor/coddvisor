-- R21 de Talento, solicitud 4, T53 (RF-TAL-16, RNF-PRI-06). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 37 y decisión 25.
--
-- Una copia de la base devuelve también el acceso que se quitó después de
-- tomarla. Aquí se anota cada uno, por la huella de su fila, para volver a
-- quitarlo. Es una lista como control.olvido: solo se anexa, y vive también
-- fuera de la base. Quién escribe en ella va en las migraciones que siguen.
--
-- Errores propios: ninguno nuevo (CV002 al cambiarla, borrarla o vaciarla).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.acceso_retirado (
  id uuid not null,
  tipo text not null,
  resumen text not null constraint acceso_retirado_es_resumen check (resumen ~ '^[0-9a-f]{64}$'),
  como_quedo text not null,
  fecha_de_retiro date not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint acceso_retirado_pkey primary key (id),
  constraint acceso_retirado_como_quedo_de_su_tipo check (case tipo
    when 'membresia' then como_quedo in ('suspendida', 'de_baja', 'sin_rol')
    when 'equipo' then como_quedo = 'cerrado'
    when 'postulacion' then como_quedo = 'retirada'
    when 'entrevista' then como_quedo in ('cancelada_por_persona', 'cancelada_por_negocio', 'cancelada_por_coddvisor')
    when 'bloqueo' then como_quedo = 'bloqueado'
    else false end)
);
comment on table control.acceso_retirado is 'Cada vez que algo dejó de dar acceso a los datos de quienes postulan, o de dejar que un negocio les escriba, solo por el resumen (SHA-256) del id de su fila, para volver a quitarlo después de restaurar una copia (RF-TAL-16). La misma fila puede estar varias veces: dos bajas son dos entradas. Solo se anexa.';
comment on column control.acceso_retirado.id is 'UUIDv7: dice cuándo se anotó. La lista que vive fuera de la base lo lleva, y volver a olvidar lo reusa.';
comment on column control.acceso_retirado.tipo is 'Qué fila dejó de dar acceso: membresia (de un integrante), equipo (un lugar del equipo de Coddvisor), postulacion, entrevista o bloqueo.';
comment on column control.acceso_retirado.resumen is '[personal] SHA-256 en hexadecimal del id de la fila que se busca en la copia: la membresía, el lugar del equipo, la postulación o la entrevista; en un bloqueo, cada postulación de la persona a ese negocio. Es un dato personal seudónimo: quien lee esta lista y esas tablas, o tiene una copia, calcula la huella de cada fila y sabe a quién se le quitó el acceso, quién se retiró o quién bloqueó, y qué día.';
comment on column control.acceso_retirado.como_quedo is 'Cómo quedó. De una membresía: suspendida, de_baja o sin_rol (se archivó un rol suyo). De un lugar del equipo: cerrado. De una postulación: retirada. De una entrevista: cancelada_por_persona, cancelada_por_negocio o cancelada_por_coddvisor. De un bloqueo: bloqueado.';
comment on column control.acceso_retirado.fecha_de_retiro is 'El día, en UTC, en que el acceso deja de valer: el de hoy, o el del fin de un lugar del equipo, que puede ser futuro.';
comment on column control.acceso_retirado.creado_en is 'Cuándo se anotó.';

alter table control.acceso_retirado alter column resumen set statistics 0;

select nucleo.preparar_tabla('control.acceso_retirado', 'control');
alter table control.acceso_retirado
  add constraint acceso_retirado_siempre_activo check (estado = 'activo');

-- Solo se anexa, como control.olvido: si una entrada se pudiera cambiar, borrar
-- o apagar, restaurar una copia devolvería un acceso ya quitado.
create trigger inmutable before update or delete on control.acceso_retirado
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on control.acceso_retirado
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table control.acceso_retirado enable always trigger inmutable;
alter table control.acceso_retirado enable always trigger inmutable_al_vaciar;

-- Lo que ya se anotó de una fila se busca por su huella.
create index acceso_retirado_resumen on control.acceso_retirado (resumen);

-- Quien quita un acceso lo anota: las puertas de identidad (las membresías y el
-- equipo de Coddvisor) y las de empleo (las postulaciones, las entrevistas, los
-- bloqueos y volver a olvidar). La aplicación no la lee ni la escribe.
grant select, insert on control.acceso_retirado to coddvisor_puertas_identidad, coddvisor_puertas_empleo;
