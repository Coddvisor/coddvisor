-- El padrón de identificadores tributarios (R9 de Talento, solicitud 3, T24;
-- plan de R9, decisiones 7, 8 y 10): por país, 2 bits por número dentro de
-- cada tramo, en bloques de 32 768 números (8 KB). La base no sabe qué
-- significa cada valor: lo dice el paquete del país. Su contrato lo fijan
-- paquetes/base/pruebas/padron.test.ts y padron-permisos.test.ts.
--
-- La carga de cada día va entera en una transacción: toma la carga, sube solo
-- los bloques que cambiaron y la anota. Cortada a mitad, no queda nada de
-- ella y la siguiente la hace completa; quien pregunta mientras tanto lee el
-- padrón anterior entero. Por eso no hay cargas «en curso» guardadas.
--
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- El rol de la carga. Los roles son del clúster: se crea solo si falta, y si
-- ya existe se exige que no tenga permisos de más.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'coddvisor_padron') then
    create role coddvisor_padron nologin nosuperuser nobypassrls nocreatedb nocreaterole;
  elsif exists (select 1 from pg_catalog.pg_roles r
                where r.rolname = 'coddvisor_padron'
                  and (r.rolsuper or r.rolbypassrls or r.rolcanlogin or r.rolcreatedb or r.rolcreaterole
                       or r.rolreplication
                       or exists (select 1 from pg_catalog.pg_auth_members a where a.member = r.oid)
                       or exists (select 1 from pg_catalog.pg_auth_members a
                                  where a.roleid = r.oid and a.member <> current_user::regrole)
                       or exists (select 1 from pg_catalog.pg_shdepend d
                                  where d.refclassid = 'pg_catalog.pg_authid'::regclass and d.refobjid = r.oid
                                    and d.dbid in (0, (select oid from pg_catalog.pg_database
                                                       where datname = pg_catalog.current_database()))))) then
    raise exception 'El rol coddvisor_padron ya existe con permisos de más' using errcode = 'CV028';
  end if;
end
$$;
comment on role coddvisor_padron is 'Con este rol corre la carga del padrón: ejecuta las funciones de la carga y nada más. No entra, no se salta la seguridad por fila y no tiene permisos sobre ninguna tabla.';

-- ---------------------------------------------------------------------------
-- Las tablas.
-- ---------------------------------------------------------------------------
create table control.padron_bloque (
  pais_codigo text not null constraint padron_bloque_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  tramo text not null constraint padron_bloque_tramo_valido check (tramo ~ '^[0-9]{2}$'),
  bloque integer not null constraint padron_bloque_bloque_valido check (bloque between 0 and 3051),
  bits bytea not null constraint padron_bloque_bits_completo check (pg_catalog.octet_length(bits) = 8192),
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint padron_bloque_pkey primary key (pais_codigo, tramo, bloque),
  constraint padron_bloque_sin_quien check (creado_por is null and actualizado_por is null)
);
alter table control.padron_bloque alter column bits set statistics 0;
comment on table control.padron_bloque is 'El padrón de identificadores tributarios de cada país, como un mapa: 2 bits por número, 32 768 números por fila. Solo se guardan los bloques que tienen algún número. Lo escribe la carga de cada día (nucleo.padron_subir) y lo lee nucleo.situacion_en_padron. La copia de cada noche (T44, por construir) no debe llevar sus datos.';
comment on column control.padron_bloque.pais_codigo is 'El país del padrón, en ISO 3166-1 de dos letras.';
comment on column control.padron_bloque.tramo is 'La parte fija delante del número, que el país define: dos cifras.';
comment on column control.padron_bloque.bloque is 'Cuál bloque del tramo: el número dividido entre 32 768. El más alto es 3051, por las ocho cifras.';
comment on column control.padron_bloque.bits is '[personal] La situación de cada número del bloque, en 2 bits: el número 0 en los bits bajos del primer byte. 0 es «no está»; el resto lo define el país. Es de personas: en los tramos de personas naturales, cada número es el de una.';
comment on column control.padron_bloque.creado_en is 'Cuándo entró el bloque. Lo pone la base.';
comment on column control.padron_bloque.creado_por is 'Siempre vacío: lo escribe la carga, sin cuenta. Lo pone la base.';
comment on column control.padron_bloque.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.padron_bloque.actualizado_por is 'Siempre vacío: lo escribe la carga, sin cuenta. Lo pone la base.';
comment on column control.padron_bloque.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.padron_bloque', 'control');
select nucleo.prohibir_borrado('control.padron_bloque');
create trigger sello before insert or update on control.padron_bloque
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.padron_bloque enable always trigger sello;

create table control.padron_carga (
  id uuid not null,
  pais_codigo text not null constraint padron_carga_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  fecha_del_padron date not null,
  vigente_hasta date not null,
  huella text not null constraint padron_carga_huella_valida check (huella ~ '^[0-9a-f]{64}$'),
  filas integer not null constraint padron_carga_filas_validas check (filas > 0),
  sin_reconocer integer not null constraint padron_carga_sin_reconocer_valido check (sin_reconocer >= 0),
  publicado_en timestamptz not null,
  creado_en timestamptz not null default pg_catalog.clock_timestamp(),
  constraint padron_carga_pkey primary key (id),
  constraint padron_carga_vigencia_valida check (vigente_hasta >= fecha_del_padron)
);
create index padron_carga_ultima on control.padron_carga (pais_codigo, creado_en);
comment on table control.padron_carga is 'Cada carga del padrón que terminó, por país: de qué fecha era, hasta cuándo vale y cuántos números trajo. Solo se anexa; manda la última anotada, que es la que escribió los bloques. Una carga mala se retira cambiando su estado, en una migración: la consulta deja de responder hasta la carga siguiente. La copia de cada noche (T44, por construir) no debe llevar sus datos.';
comment on column control.padron_carga.id is 'UUIDv7, que pone quien carga: anotar dos veces la misma carga no la repite.';
comment on column control.padron_carga.pais_codigo is 'El país del padrón, en ISO 3166-1 de dos letras.';
comment on column control.padron_carga.fecha_del_padron is 'El día del padrón, en la fecha del país, según quien lo publica.';
comment on column control.padron_carga.vigente_hasta is 'El último día en que la consulta responde con él: la fecha del padrón más los días del país (parámetro padron.dias_de_vigencia).';
comment on column control.padron_carga.huella is 'La huella SHA-256 del archivo cargado: el mismo archivo dos veces no se carga.';
comment on column control.padron_carga.filas is 'Cuántos números trajo. La carga siguiente la usa para rechazar un archivo raro.';
comment on column control.padron_carga.sin_reconocer is 'Cuántos venían con un estado que el paquete del país no conoce. Ninguno de ellos se da por bueno.';
comment on column control.padron_carga.publicado_en is 'El momento en que se publicó el archivo, según quien lo publica: con dos del mismo día, el más viejo no entra.';
comment on column control.padron_carga.creado_en is 'Cuándo terminó la carga. La pone la base.';
select nucleo.preparar_tabla('control.padron_carga', 'control');
select nucleo.prohibir_borrado('control.padron_carga');

-- Solo se anexa: de una carga anotada solo cambia su estado, para retirarla.
create function nucleo.padron_carga_solo_cambia_estado() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if (to_jsonb(new) - 'estado') is distinct from (to_jsonb(old) - 'estado') then
    raise exception 'Una carga del padrón anotada no se edita: solo se retira' using errcode = 'CV183';
  end if;
  return new;
end
$$;
comment on function nucleo.padron_carga_solo_cambia_estado() is 'CV183 si se intenta cambiar de una carga anotada algo que no sea su estado.';
create trigger solo_cambia_estado before update on control.padron_carga
  for each row execute function nucleo.padron_carga_solo_cambia_estado();
alter table control.padron_carga enable always trigger solo_cambia_estado;

-- ---------------------------------------------------------------------------
-- Las funciones. Son puertas del núcleo: corren como coddvisor_puertas_nucleo,
-- el único con permiso sobre las tablas. nucleo.padron_trabar no es una puerta:
-- la llaman las que escriben.
-- ---------------------------------------------------------------------------
create function nucleo.padron_trabar(p_pais text) returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  -- Una carga a la vez por país: la segunda no espera, se niega. El candado se
  -- suelta al terminar la transacción, también si se corta.
  if not pg_try_advisory_xact_lock(hashtextextended('padron:' || p_pais, 0)) then
    raise exception 'Ya hay otra carga del padrón de % en curso', p_pais using errcode = 'CV180';
  end if;
end
$$;
comment on function nucleo.padron_trabar(text) is 'Toma el candado de la carga del padrón de un país hasta el fin de la transacción. Si otra carga lo tiene, CV180.';

create function nucleo.padron_tomar_la_carga(p_pais text)
returns table (fecha_del_padron date, huella text, filas integer)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
begin
  perform nucleo.padron_trabar(p_pais);
  return query
    select c.fecha_del_padron,
           -- Si la última se retiró, los bloques son suyos: ninguna huella vale
           -- y el mismo archivo bueno de antes se vuelve a cargar.
           case when c.creado_en = (select max(u.creado_en) from control.padron_carga u where u.pais_codigo = p_pais)
                then c.huella else '' end,
           c.filas
      from control.padron_carga c
     where c.pais_codigo = p_pais and c.estado = 'activo'
     order by c.creado_en desc
     limit 1;
end
$$;
comment on function nucleo.padron_tomar_la_carga(text) is 'Lo primero de una carga: toma el candado del país (si otra carga lo tiene, CV180) y dice la última activa que terminó, o nada; su huella viene vacía si después hubo una retirada.';

create function nucleo.padron_huellas(p_pais text)
returns table (tramo text, bloque integer, huella text)
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select b.tramo, b.bloque, md5(b.bits)
    from control.padron_bloque b
   where b.pais_codigo = p_pais
   order by b.tramo, b.bloque
$$;
comment on function nucleo.padron_huellas(text) is 'La huella MD5 de cada bloque guardado de un país, para que la carga suba solo los que cambiaron. No es una protección: solo compara.';

create function nucleo.padron_subir(p_pais text, p_tramos text[], p_bloques integer[], p_bits bytea)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuantos integer := coalesce(cardinality(p_tramos), 0);
begin
  if p_bits is null or v_cuantos <> coalesce(cardinality(p_bloques), 0)
     or octet_length(p_bits) <> v_cuantos * 8192 then
    raise exception 'Los tramos, los bloques y los bits no cuadran' using errcode = 'CV182';
  end if;
  perform nucleo.padron_trabar(p_pais);
  insert into control.padron_bloque (pais_codigo, tramo, bloque, bits)
    select p_pais, u.tramo, u.bloque, substring(p_bits from ((u.i - 1) * 8192 + 1)::integer for 8192)
      from unnest(p_tramos, p_bloques) with ordinality as u(tramo, bloque, i)
  on conflict (pais_codigo, tramo, bloque) do update set bits = excluded.bits
    where control.padron_bloque.bits is distinct from excluded.bits;
  get diagnostics v_cuantos = row_count;
  return v_cuantos;
end
$$;
comment on function nucleo.padron_subir(text, text[], integer[], bytea) is 'Guarda bloques del padrón de un país: p_bits son los bloques seguidos, de 8192 bytes, en el orden de p_tramos y p_bloques. Devuelve cuántos cambiaron. CV182 si no cuadran.';

create function nucleo.padron_anotar_carga(
  p_id uuid, p_pais text, p_fecha_del_padron date, p_huella text, p_filas integer, p_sin_reconocer integer,
  p_publicado_en timestamptz)
returns date
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_hoy date;
  v_ultima date;
  v_publicado timestamptz;
  v_hasta date;
begin
  perform nucleo.padron_trabar(p_pais);
  select c.vigente_hasta into v_hasta from control.padron_carga c where c.id = p_id;
  if found then
    return v_hasta;
  end if;
  v_hoy := (now() at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (now() at time zone 'UTC')::date)).valor)::date;
  select max(c.fecha_del_padron), max(c.publicado_en) into v_ultima, v_publicado
    from control.padron_carga c where c.pais_codigo = p_pais and c.estado = 'activo';
  -- Ni hacia atrás ni del futuro: una fecha rara alargaría o acortaría lo que
  -- vale el padrón. Un día de margen, por la hora de quien lo publica.
  if p_fecha_del_padron is null or p_fecha_del_padron > v_hoy + 1 or p_fecha_del_padron < v_ultima
     or p_publicado_en < v_publicado then
    raise exception 'El padrón de % con fecha % es más viejo que el cargado o de un día que no llegó', p_pais, p_fecha_del_padron
      using errcode = 'CV181';
  end if;
  v_hasta := p_fecha_del_padron
    + (nucleo.parametro_vigente(p_pais, 'padron.dias_de_vigencia', p_fecha_del_padron)).valor::integer;
  insert into control.padron_carga (id, pais_codigo, fecha_del_padron, vigente_hasta, huella, filas, sin_reconocer, publicado_en)
    values (p_id, p_pais, p_fecha_del_padron, v_hasta, p_huella, p_filas, p_sin_reconocer, p_publicado_en);
  return v_hasta;
end
$$;
comment on function nucleo.padron_anotar_carga(uuid, text, date, text, integer, integer, timestamptz) is 'Lo último de una carga: anota de qué fecha es el padrón y hasta cuándo vale. CV181 si es más viejo que el cargado o de un día que no llegó; CV040 si el país no tiene sus días. Repetida con el mismo id, no anota dos veces.';

create function nucleo.situacion_en_padron(p_pais text, p_tramo text, p_numero integer)
returns smallint
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_hasta date;
  v_estado text;
  v_bits bytea;
begin
  if p_numero is null or p_numero < 0 or p_numero > 99999999 then
    raise exception 'El número % no cabe en el padrón', p_numero using errcode = '22023';
  end if;
  -- Las dos lecturas ven lo mismo: una carga que termina entre ellas no se ve
  -- (la función es stable).
  select c.vigente_hasta, c.estado into v_hasta, v_estado
    from control.padron_carga c
   where c.pais_codigo = p_pais
   order by c.creado_en desc
   limit 1;
  -- Retirada, sus bloques no valen: no responde hasta la carga siguiente.
  if not found or v_estado <> 'activo' then
    return null;
  end if;
  if (now() at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (now() at time zone 'UTC')::date)).valor)::date > v_hasta then
    return null;
  end if;
  select b.bits into v_bits
    from control.padron_bloque b
   where b.pais_codigo = p_pais and b.tramo = p_tramo and b.bloque = p_numero / 32768;
  if not found then
    return 0;
  end if;
  return (get_byte(v_bits, (p_numero % 32768) / 4) >> ((p_numero % 4) * 2)) & 3;
end
$$;
comment on function nucleo.situacion_en_padron(text, text, integer) is 'La situación de un número en el padrón de su país: los 2 bits (0, no está), o null si no hay un padrón vigente. Es lo único del padrón que llega a la aplicación y a los trabajos.';

grant usage on schema nucleo to coddvisor_padron, coddvisor_trabajos;
grant select, insert, update on control.padron_bloque to coddvisor_puertas_nucleo;
grant select, insert on control.padron_carga to coddvisor_puertas_nucleo;
revoke execute on function nucleo.padron_carga_solo_cambia_estado() from public;
grant select on nucleo.parametro_legal to coddvisor_puertas_nucleo;
grant execute on function nucleo.parametro_vigente(text, text, date) to coddvisor_puertas_nucleo;

revoke execute on function nucleo.padron_trabar(text) from public;
grant execute on function nucleo.padron_trabar(text) to coddvisor_puertas_nucleo;

select nucleo.preparar_puerta('nucleo.padron_tomar_la_carga(text)');
select nucleo.preparar_puerta('nucleo.padron_huellas(text)');
select nucleo.preparar_puerta('nucleo.padron_subir(text, text[], integer[], bytea)');
select nucleo.preparar_puerta('nucleo.padron_anotar_carga(uuid, text, date, text, integer, integer, timestamptz)');
select nucleo.preparar_puerta('nucleo.situacion_en_padron(text, text, integer)');

grant execute on function
  nucleo.padron_tomar_la_carga(text),
  nucleo.padron_huellas(text),
  nucleo.padron_subir(text, text[], integer[], bytea),
  nucleo.padron_anotar_carga(uuid, text, date, text, integer, integer, timestamptz)
  to coddvisor_padron;
grant execute on function nucleo.situacion_en_padron(text, text, integer)
  to coddvisor_app, coddvisor_trabajos;
