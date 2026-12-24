-- R21 de Talento, solicitud 2, T17 (RF-TAL-34). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 4 y decisión 7.
--
-- Cada versión de los términos de Talento, por parte (quien busca trabajo o el
-- negocio) y por país. El texto vive en el catálogo de textos; aquí quedan su
-- número, desde cuándo rige, si es un cambio de fondo y su huella.
--
-- Nace vacía: la versión 1 de cada parte llega con los textos del abogado
-- (T99). Hasta entonces nada la usa y nadie tiene que aceptar nada.
--
-- El orden de una serie lo cuida un disparador al cargar, no una regla de la
-- tabla: mira las demás filas. Corre solo en sesiones normales, como
-- nace_enviada de la postulación (20270107120000): restaurar una copia de
-- respaldo mete las filas como estaban, en el orden en que la copia las trae
-- (una versión a la que se le cambió el estado sale al final), y con enable
-- always no se podría restaurar. Que una versión no cambie sí se cuida siempre.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table empleo.terminos_version (
  id uuid not null,
  parte text not null,
  pais_codigo text not null,
  numero integer not null,
  vigente_desde timestamptz not null,
  es_de_fondo boolean not null,
  huella text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint terminos_version_pkey primary key (id),
  constraint terminos_version_numero_unico unique (parte, pais_codigo, numero),
  constraint terminos_version_fecha_unica unique (parte, pais_codigo, vigente_desde),
  -- A esta llave apunta cada aceptación: la versión, su parte y su fecha a la vez.
  constraint terminos_version_y_su_parte unique (id, parte, vigente_desde),
  constraint terminos_version_parte_valida check (parte in ('persona', 'negocio')),
  constraint terminos_version_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  constraint terminos_version_numero_valido check (numero >= 1),
  constraint terminos_version_fecha_valida check (isfinite(vigente_desde)),
  constraint terminos_version_primera_de_fondo check (numero > 1 or es_de_fondo),
  constraint terminos_version_es_resumen check (huella ~ '^[0-9a-f]{64}$')
);
comment on table empleo.terminos_version is 'Cada versión de los términos de Coddvisor Talento (RF-TAL-34), por parte y por país. Rige la de fecha más reciente que ya llegó. El texto, tal como lo escribió el abogado, es un documento del catálogo de textos. Una versión no cambia después de nacer, salvo su estado: toda corrección es una versión nueva. La carga una migración.';
comment on column empleo.terminos_version.id is 'UUIDv7.';
comment on column empleo.terminos_version.parte is 'Quién la acepta: persona (quien busca trabajo) o negocio (quien publica, una vez por negocio).';
comment on column empleo.terminos_version.pais_codigo is 'El país donde rige, en ISO 3166-1 de dos letras.';
comment on column empleo.terminos_version.numero is 'El número de la versión en su serie (su parte y su país): 1, 2, 3, sin saltos.';
comment on column empleo.terminos_version.vigente_desde is 'Desde cuándo rige. Cada versión rige después de todas las anteriores de su serie: el número y la fecha van en el mismo orden. Puede ser futura, para avisar antes de un cambio de fondo.';
comment on column empleo.terminos_version.es_de_fondo is 'Si es un cambio de fondo: desde que rige, se pide aceptar otra vez. La versión 1 lo es siempre. Una corrección que no lo es no se vuelve a pedir.';
comment on column empleo.terminos_version.huella is 'SHA-256 en hexadecimal del documento de esa versión: si el texto cambia sin subir de versión, la prueba falla.';
comment on column empleo.terminos_version.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('empleo.terminos_version', 'catalogo');
select nucleo.prohibir_borrado('empleo.terminos_version');
grant select on table empleo.terminos_version to coddvisor_puertas_empleo;

-- Lo único que cambia de una versión es su estado.
create trigger inmutable before update on empleo.terminos_version for each row
  when ((old.id, old.parte, old.pais_codigo, old.numero, old.vigente_desde, old.es_de_fondo, old.huella, old.creado_en)
        is distinct from
        (new.id, new.parte, new.pais_codigo, new.numero, new.vigente_desde, new.es_de_fondo, new.huella, new.creado_en))
  execute function nucleo.rechazar_cambio_en_libro();
alter table empleo.terminos_version enable always trigger inmutable;

create function empleo.revisar_orden_de_los_terminos() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_numero integer;
  v_desde timestamptz;
begin
  -- Dos cargas de la misma serie, en fila: la segunda ve lo que dejó la primera.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.terminos|' || new.parte || '|' || new.pais_codigo, 0));
  -- Cuentan todas, también las que ya no están activas.
  select max(v.numero), max(v.vigente_desde) into v_numero, v_desde from empleo.terminos_version v
    where v.parte = new.parte and v.pais_codigo = new.pais_codigo;
  if new.numero <> coalesce(v_numero, 0) + 1 then
    raise exception 'La versión que sigue es la %, no la %', coalesce(v_numero, 0) + 1, new.numero using errcode = '23514';
  end if;
  if new.vigente_desde <= v_desde then
    raise exception 'Una versión nueva rige después de todas las anteriores de su serie' using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function empleo.revisar_orden_de_los_terminos() is 'Al cargar una versión de los términos: es la que sigue en su serie (su parte y su país, desde la 1 y sin saltos) y rige después de todas las anteriores, estén o no activas (23514 si no). Con un candado por serie, para que dos cargas a la vez no tomen el mismo lugar. Es el disparador en_orden de empleo.terminos_version.';
revoke all on function empleo.revisar_orden_de_los_terminos() from public;
create trigger en_orden before insert on empleo.terminos_version
  for each row execute function empleo.revisar_orden_de_los_terminos();
