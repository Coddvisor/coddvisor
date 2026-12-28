-- R34 de Talento, solicitud 2, T8 a T10 (RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r34-cerrar-no-evita-el-retiro.
--
-- El equipo decide sobre lo que se reportó. Un negocio cerraba su aviso,
-- borraba la frase por la que lo reportaron, y el equipo leía un aviso limpio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- En el orden en que las toma quien reporta: ningún reporte entra entre el
-- relleno de abajo y las funciones nuevas.
lock table control.revision_del_equipo, control.reporte_de_aviso in share row exclusive mode;

-- ---------------------------------------------------------------------------
-- T8. Qué versiones tocó cada caso (decisión 6)
-- ---------------------------------------------------------------------------
-- El texto ya está en empleo.aviso_version, que no se edita: aquí va solo cuál.
-- Dos marcas que esta tabla no puede dejar:
--   * Quién reportó. control.reporte_contado_de_cuenta guarda la cuenta y la
--     hora, a propósito sin el aviso. Con la misma hora aquí, las dos filas se
--     podrían juntar: los sellos guardan solo el día, y nunca una cuenta.
--   * Que hay un reporte. Una clave hacia empleo.aviso_version marcaría una
--     fila que el negocio lee (BD-03, reporte-sin-marcas.test.ts): no la lleva.
create table control.version_del_caso (
  revision_id uuid not null,
  numero_de_version integer not null
    constraint version_del_caso_numero_valido check (numero_de_version >= 1),
  papel text not null
    constraint version_del_caso_papel_valido check (papel in ('publicada', 'aceptada')),
  creado_en timestamptz not null
    constraint version_del_caso_sin_hora check ((creado_en at time zone 'UTC')::time = time '00:00'),
  creado_por uuid
    constraint version_del_caso_sin_quien check (creado_por is null),
  constraint version_del_caso_pkey primary key (revision_id, numero_de_version, papel),
  constraint version_del_caso_revision_fkey foreign key (revision_id)
    references control.revision_del_equipo (id) on delete restrict
);
comment on table control.version_del_caso is 'Qué versiones de su aviso tocaron los reportes de un caso (RF-TAL-17): la que estaba a la vista al reportar y, si reportó quien postuló, la que aceptó, cuando es otra. El texto está en empleo.aviso_version. Nunca dice quién reportó, cuántos ni a qué hora. Solo se anexa. La escribe empleo.anotar_reporte y la lee empleo.leer_caso; la aplicación no la lee.';
comment on column control.version_del_caso.revision_id is 'El caso de la cola del equipo.';
comment on column control.version_del_caso.numero_de_version is 'El número de la versión del aviso (empleo.aviso_version.numero).';
comment on column control.version_del_caso.papel is 'publicada: la que estaba a la vista, o la última que lo estuvo, cuando se reportó. aceptada: la que aceptó al postular quien reportó, si es otra.';
comment on column control.version_del_caso.creado_en is 'El día (UTC) en que se anotó, sin la hora: con ella se podría saber quién reportó. Lo pone la base.';
comment on column control.version_del_caso.creado_por is 'Siempre vacío: el caso no dice quién reportó, y una regla lo exige. Lo pone la base.';

select nucleo.preparar_tabla('control.version_del_caso', 'control');
alter table control.version_del_caso
  add constraint version_del_caso_siempre_activa check (estado = 'activo');

create function empleo.sellar_version_del_caso() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.creado_por := null;
  return new;
end
$$;
comment on function empleo.sellar_version_del_caso() is 'Los sellos de control.version_del_caso (BD-09), sin la hora ni quién: con ellos se podría saber quién reportó (RF-TAL-17).';
create trigger sello before insert on control.version_del_caso
  for each row execute function empleo.sellar_version_del_caso();
create trigger inmutable before update or delete on control.version_del_caso
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on control.version_del_caso
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table control.version_del_caso enable always trigger inmutable;
alter table control.version_del_caso enable always trigger inmutable_al_vaciar;

grant select, insert on control.version_del_caso to coddvisor_puertas_empleo;

-- Los reportes que ya existen: cada uno guardó la versión que estaba a la vista.
-- Lo que solo se contó pasado el tope del día no la guardó, y no se inventa.
insert into control.version_del_caso (revision_id, numero_de_version, papel)
  select distinct r.revision_id, r.numero_de_version, 'publicada' from control.reporte_de_aviso r;
