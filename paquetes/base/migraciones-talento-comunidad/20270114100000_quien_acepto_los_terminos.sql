-- R21 de Talento, solicitud 2, T18 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 5.
--
-- Quién aceptó los términos, qué versión y cuándo. Dos tablas, porque son dos
-- dueños: la parte de quien busca trabajo es de la persona, que puede pedir que
-- la olviden; la del negocio es un libro del negocio, y la acepta por él quien
-- publica.
--
-- Cuándo aceptó es creado_en en las dos: lo pone la base y nadie lo escribe. Por
-- eso no hay otra columna que pueda decir otra cosa.
--
-- Cada una apunta a su versión con tres columnas (la versión, su parte y desde
-- cuándo rige). Con la parte fija, la persona no acepta la del negocio ni al
-- revés; y con la fecha al lado, la tabla exige que ya regía.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La parte de quien busca trabajo (clase persona)
-- ---------------------------------------------------------------------------
create table empleo.terminos_aceptados (
  id uuid not null,
  cuenta_id uuid,
  terminos_version_id uuid not null,
  parte text not null,
  version_vigente_desde timestamptz not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint terminos_aceptados_pkey primary key (id),
  constraint terminos_aceptados_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint terminos_aceptados_version_fkey foreign key (terminos_version_id, parte, version_vigente_desde)
    references empleo.terminos_version (id, parte, vigente_desde) on delete restrict,
  constraint terminos_aceptados_parte_fija check (parte = 'persona'),
  constraint terminos_aceptados_ya_regia check (creado_en >= version_vigente_desde),
  constraint terminos_aceptados_olvido check ((olvidado_en is not null) = (cuenta_id is null))
);
comment on table empleo.terminos_aceptados is 'La parte de los términos que aceptó cada persona que busca trabajo (RF-TAL-34): una por cuenta y versión. La escribe solo empleo.aceptar_terminos_de_persona. Al olvidarla queda sin su cuenta y eliminado.';
comment on column empleo.terminos_aceptados.id is 'UUIDv7.';
comment on column empleo.terminos_aceptados.cuenta_id is 'La cuenta de quien aceptó. Vacía al olvidarla.';
comment on column empleo.terminos_aceptados.terminos_version_id is 'La versión que aceptó.';
comment on column empleo.terminos_aceptados.parte is 'Siempre persona: su llave no deja apuntar a una versión de la parte del negocio.';
comment on column empleo.terminos_aceptados.version_vigente_desde is 'Desde cuándo rige la versión que aceptó. Es la de la versión: lo exige su llave.';
comment on column empleo.terminos_aceptados.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.terminos_aceptados.creado_en is 'Cuándo aceptó. Lo pone la base.';
comment on column empleo.terminos_aceptados.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.terminos_aceptados.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('empleo.terminos_aceptados', 'persona');
-- Vale mientras no la olviden; olvidada, queda eliminada. No hay otro estado.
alter table empleo.terminos_aceptados add constraint terminos_aceptados_estado_y_olvido
  check (estado = case when olvidado_en is null then 'activo' else 'eliminado' end);
create unique index terminos_aceptados_una_por_version on empleo.terminos_aceptados (cuenta_id, terminos_version_id)
  where cuenta_id is not null;
create index terminos_aceptados_version on empleo.terminos_aceptados (terminos_version_id, parte, version_vigente_desde);
-- Qué versión aceptó no cambia.
create trigger lo_aceptado_no_cambia before update of terminos_version_id, parte, version_vigente_desde
  on empleo.terminos_aceptados for each row
  when ((old.terminos_version_id, old.parte, old.version_vigente_desde)
        is distinct from (new.terminos_version_id, new.parte, new.version_vigente_desde))
  execute function nucleo.rechazar_cambio_de_identidad();
alter table empleo.terminos_aceptados enable always trigger lo_aceptado_no_cambia;
grant select, insert, update on table empleo.terminos_aceptados to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- La parte del negocio (un libro)
-- ---------------------------------------------------------------------------
create table empleo.terminos_aceptados_por_negocio (
  tenant_id uuid not null,
  id uuid not null,
  terminos_version_id uuid not null,
  parte text not null,
  version_vigente_desde timestamptz not null,
  creado_en timestamptz not null,
  creado_por uuid,
  constraint terminos_aceptados_por_negocio_pkey primary key (tenant_id, id),
  constraint terminos_aceptados_por_negocio_una_por_version unique (tenant_id, terminos_version_id),
  constraint terminos_aceptados_por_negocio_negocio_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint terminos_aceptados_por_negocio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint terminos_aceptados_por_negocio_version_fkey foreign key (terminos_version_id, parte, version_vigente_desde)
    references empleo.terminos_version (id, parte, vigente_desde) on delete restrict,
  constraint terminos_aceptados_por_negocio_parte_fija check (parte = 'negocio'),
  constraint terminos_aceptados_por_negocio_ya_regia check (creado_en >= version_vigente_desde),
  constraint terminos_aceptados_por_negocio_quien check (creado_por is not null)
);
comment on table empleo.terminos_aceptados_por_negocio is 'La parte de los términos que aceptó cada negocio, con la cláusula de encargo de sus datos (RF-TAL-34): una por negocio y versión, y vale para todos sus integrantes. Libro: solo se anexa. La escribe solo empleo.aceptar_terminos_del_negocio.';
comment on column empleo.terminos_aceptados_por_negocio.tenant_id is 'El negocio que aceptó.';
comment on column empleo.terminos_aceptados_por_negocio.id is 'UUIDv7.';
comment on column empleo.terminos_aceptados_por_negocio.terminos_version_id is 'La versión que aceptó.';
comment on column empleo.terminos_aceptados_por_negocio.parte is 'Siempre negocio: su llave no deja apuntar a una versión de la parte de la persona.';
comment on column empleo.terminos_aceptados_por_negocio.version_vigente_desde is 'Desde cuándo rige la versión que aceptó. Es la de la versión: lo exige su llave.';
comment on column empleo.terminos_aceptados_por_negocio.creado_en is 'Cuándo aceptó. Lo pone la base.';
comment on column empleo.terminos_aceptados_por_negocio.creado_por is 'Quién aceptó por el negocio. Lo pone la base, y nunca falta.';

select nucleo.preparar_tabla('empleo.terminos_aceptados_por_negocio', 'libro');
create index terminos_aceptados_por_negocio_version on empleo.terminos_aceptados_por_negocio
  (terminos_version_id, parte, version_vigente_desde);
grant select, insert on table empleo.terminos_aceptados_por_negocio to coddvisor_puertas_empleo;
