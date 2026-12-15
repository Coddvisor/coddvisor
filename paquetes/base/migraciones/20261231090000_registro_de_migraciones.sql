-- El registro de las migraciones que llegaron a una base real (R9, T33; plan de
-- R9, decisión 11).
--
-- El migrador (paquetes/base/migrar.ts) anota aquí cada archivo que aplica, con
-- su huella, en la misma transacción que lo aplica. Así sabe qué es nuevo, y se
-- detiene si un archivo ya aplicado cambió (su huella no coincide), si una
-- migración nueva va antes de la última aplicada, o si la base trae una
-- migración que este repositorio no conoce: es la de otra base, la del sistema.
--
-- Esta es la primera migración que lo necesita: la base de Talento todavía no
-- recibió ninguna. En esa primera corrida el migrador aplica en UNA transacción
-- todo lo anterior más esta migración, y anota todo junto: nunca queda una base
-- a medias sin registro, que no sabría qué falta. Por eso esta migración va
-- después de las que había el 15-dic-2026 y de las que otras solicitudes
-- traían abiertas, y toda migración que llegue con una fecha anterior a la
-- suya se aplica en esa primera corrida; desde la segunda, cada archivo nuevo
-- va en su transacción y no puede llevar una fecha anterior.
--
-- La tabla vive en el plano de control (BD-16): no es de ningún negocio, y solo
-- la escribe quien migra. Se anexa como un libro: una fila no se edita, no se
-- borra y la tabla no se vacía, ni siquiera por quien migra. Si se pudiera
-- editar, alguien podría tapar la huella de una migración cambiada y el
-- migrador no lo notaría. Nadie más la lee ni la escribe: ni la aplicación, ni
-- los libros, ni las puertas.

set local lock_timeout = '1s';

create table control.migracion_aplicada (
  nombre text not null
    constraint migracion_aplicada_nombre_valido
    check (nombre ~ '^[0-9]{14}_[a-z0-9]+(_[a-z0-9]+)*\.sql$'),
  huella bytea not null
    constraint migracion_aplicada_huella_sha256 check (pg_catalog.octet_length(huella) = 32),
  aplicada_en timestamptz not null default pg_catalog.clock_timestamp(),
  rol_que_aplico text not null default current_user,
  constraint migracion_aplicada_pkey primary key (nombre)
);

comment on table control.migracion_aplicada is 'Las migraciones que el migrador aplicó a esta base, con su huella. Solo se anexa: el migrador la lee para saber qué es nuevo y se detiene si una huella no coincide o si la base trae una migración que el repositorio no conoce.';
comment on column control.migracion_aplicada.nombre is 'El nombre del archivo de la migración (AAAAMMDDHHMMSS_descripcion.sql). Único: una migración se aplica una vez.';
comment on column control.migracion_aplicada.huella is 'SHA-256 del archivo tal como se aplicó. Es la misma que guarda migraciones.candado.json.';
comment on column control.migracion_aplicada.aplicada_en is 'Cuándo se aplicó. Por defecto lo pone la base al anotarla: el migrador no lo escribe.';
comment on column control.migracion_aplicada.rol_que_aplico is 'El rol de la base con que se aplicó (el que migra). Por defecto lo pone la base al anotarla: el migrador no lo escribe.';

select nucleo.preparar_tabla('control.migracion_aplicada', 'control');

-- Un libro es siempre «activo» (BD-18): una migración anotada no se desactiva
-- ni se elimina, y el migrador no mira el estado al leerla.
alter table control.migracion_aplicada
  add constraint migracion_aplicada_siempre_activa check (estado = 'activo');

create trigger inmutable before update or delete on control.migracion_aplicada
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on control.migracion_aplicada
  for each statement execute function nucleo.rechazar_cambio_en_libro();
alter table control.migracion_aplicada enable always trigger inmutable;
alter table control.migracion_aplicada enable always trigger inmutable_al_vaciar;
