-- La dirección de cada aviso y lo que puede salir de Talento (R19 de Talento,
-- T3; RF-TAL-31; plan de R19, decisiones 1 y 4). Su contrato lo fija
-- paquetes/base/pruebas/direccion-de-aviso.test.ts.
--
-- La dirección nace cuando un aviso entra por primera vez en
-- empleo.aviso_publicado y no cambia: la puerta de publicar reescribe esa fila,
-- no la vuelve a insertar.
--
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Se rellena lo ya publicado: se traba al empezar, así nadie publica en medio.
lock table empleo.aviso_publicado in share row exclusive mode;

-- ---------------------------------------------------------------------------
-- Lo que puede viajar en un enlace o en un cartel.
-- ---------------------------------------------------------------------------
create function empleo.puede_viajar(p_texto text) returns boolean
language sql immutable parallel safe
set search_path = pg_catalog, pg_temp
as $$
  -- Sin formas raras de escribir lo mismo (cifras de ancho completo, espacios duros).
  select coalesce(
    pg_catalog.btrim(t.v) <> ''
    -- 7 cifras o más, aunque las separen los espacios o signos que sean: se juntan antes de contar,
    -- porque así se juntan después en la dirección y en la cabecera. Una hora (8:00) corta.
    and pg_catalog.regexp_replace(
          pg_catalog.regexp_replace(t.v, '(?<![0-9])([01]?[0-9]|2[0-3]):[0-5][0-9](?![0-9])', ' h ', 'g'),
          '[^[:alnum:]]+', ' ', 'g') !~ '([0-9] ?){6}[0-9]'
    -- Un correo o una cuenta de una red.
    and t.v !~ '@'
    -- Cualquier dominio con camino (forms.gle/…), y sin él, las terminaciones conocidas.
    and t.v !~* '(https?:|www\.|wa\.me|[a-z0-9]\.[a-z]{2,}/|[a-z0-9]\.(com|pe|net|org|me|ly|io|app|info|biz|gl|co|link|site|online|store|xyz|ee|gle|be|gy|tv)($|[^a-z]))',
    false)
  from (select normalize(p_texto, nfkc) as v) t
$$;
comment on function empleo.puede_viajar(text) is 'Si un texto escrito por un negocio puede salir de Talento en un enlace o un cartel (RF-TAL-31): no, si está vacío o trae un celular o un documento (7 cifras o más), un correo, una cuenta o un enlace.';

-- El texto como va en una dirección: minúsculas, sin tildes, con guiones, cortado entre palabra y palabra.
create function empleo.en_direccion(p_texto text, p_largo integer) returns text
language sql immutable parallel safe
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.btrim(
    case when pg_catalog.length(s.v) <= p_largo or pg_catalog.substr(s.v, p_largo + 1, 1) = '-'
         then pg_catalog.left(s.v, p_largo)
         else pg_catalog.regexp_replace(pg_catalog.left(s.v, p_largo), '-[^-]*$', '') end,
    '-')
  from (select pg_catalog.btrim(pg_catalog.regexp_replace(
          pg_catalog.regexp_replace(normalize(pg_catalog.lower(coalesce(p_texto, '')), nfd), '[̀-ͯ]', '', 'g'),
          '[^a-z0-9]+', '-', 'g'), '-') as v) s
$$;
comment on function empleo.en_direccion(text, integer) is 'Un texto como se escribe en una dirección, de hasta p_largo letras.';

-- ---------------------------------------------------------------------------
-- La dirección.
-- ---------------------------------------------------------------------------
create table empleo.direccion_de_aviso (
  id uuid not null,
  codigo text not null constraint direccion_de_aviso_codigo_valido check (codigo ~ '^[2-9a-hjkmnp-z]{6}$'),
  palabras text not null constraint direccion_de_aviso_palabras_validas check (palabras ~ '^([a-z0-9]+(-[a-z0-9]+)*)?$'),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint direccion_de_aviso_pkey primary key (id),
  constraint direccion_de_aviso_codigo_unico unique (codigo),
  constraint direccion_de_aviso_aviso_fkey foreign key (id) references empleo.aviso_publicado (id) on delete restrict,
  constraint direccion_de_aviso_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint direccion_de_aviso_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
alter table empleo.direccion_de_aviso alter column palabras set statistics 0;
comment on table empleo.direccion_de_aviso is 'La dirección que se lee de cada aviso publicado, /aviso/<palabras>-<código> (RF-TAL-31). Se busca solo por el código; las palabras son para leerla. Nace con el aviso y no cambia.';
comment on column empleo.direccion_de_aviso.id is 'El id del aviso publicado.';
comment on column empleo.direccion_de_aviso.codigo is '6 letras y cifras al azar, sin 0, o, 1, l ni i.';
comment on column empleo.direccion_de_aviso.palabras is '[personal] El puesto y el distrito del primer día en que se publicó, solo lo que puede viajar; si el puesto no puede, el oficio.';
comment on column empleo.direccion_de_aviso.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.direccion_de_aviso.creado_por is 'Quién publicó. Lo pone la base.';
comment on column empleo.direccion_de_aviso.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.direccion_de_aviso.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column empleo.direccion_de_aviso.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('empleo.direccion_de_aviso', 'comun');

create function empleo.poner_direccion(p_aviso uuid, p_puesto text, p_distrito text, p_oficio text) returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_letras constant text := '23456789abcdefghjkmnpqrstuvwxyz';
  v_palabras text;
  v_codigo text;
  v_azar bytea;
begin
  v_palabras := case when empleo.puede_viajar(p_puesto) then empleo.en_direccion(p_puesto, 28) else '' end;
  if v_palabras = '' then
    v_palabras := case when p_oficio = 'otro' then 'personal' else empleo.en_direccion(p_oficio, 28) end;
  end if;
  -- El distrito entra si puede viajar, solo y junto a lo anterior: dos mitades de un número no.
  if empleo.puede_viajar(p_distrito)
     and empleo.puede_viajar(pg_catalog.replace(
           pg_catalog.concat_ws('-', nullif(v_palabras, ''), empleo.en_direccion(p_distrito, 22)), '-', ' ')) then
    v_palabras := pg_catalog.concat_ws('-', nullif(v_palabras, ''), nullif(empleo.en_direccion(p_distrito, 22), ''));
  end if;

  for i in 1..20 loop
    v_azar := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    select pg_catalog.string_agg(pg_catalog.substr(v_letras, pg_catalog.get_byte(v_azar, n) % pg_catalog.length(v_letras) + 1, 1), '' order by n)
      into strict v_codigo from pg_catalog.generate_series(0, 5) n;
    insert into empleo.direccion_de_aviso (id, codigo, palabras) values (p_aviso, v_codigo, v_palabras)
      on conflict (codigo) do nothing;
    if found then
      return;
    end if;
  end loop;
  raise exception 'No se halló un código libre para la dirección del aviso' using errcode = 'CV190';
end
$$;
comment on function empleo.poner_direccion(uuid, text, text, text) is 'Le pone su dirección a un aviso publicado, con un código libre (CV190 si no halla uno en 20 intentos). La llaman el disparador de empleo.aviso_publicado y la migración que la crea.';

create function empleo.direccion_al_publicar() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  perform empleo.poner_direccion(new.id, new.puesto, new.distrito, new.oficio_codigo);
  return null;
end
$$;
comment on function empleo.direccion_al_publicar() is 'El disparador que le da su dirección a un aviso cuando se publica por primera vez.';
create trigger direccion after insert on empleo.aviso_publicado
  for each row execute function empleo.direccion_al_publicar();
alter table empleo.aviso_publicado enable always trigger direccion;

-- Publican las puertas de empleo: su rol agrega la dirección, y nada más.
grant select, insert on empleo.direccion_de_aviso to coddvisor_puertas_empleo;
grant execute on function
  empleo.puede_viajar(text),
  empleo.en_direccion(text, integer),
  empleo.poner_direccion(uuid, text, text, text),
  empleo.direccion_al_publicar()
  to coddvisor_puertas_empleo;
-- El servidor decide con la misma regla lo que muestra en el enlace.
grant execute on function empleo.puede_viajar(text) to coddvisor_app;

-- Lo ya publicado.
select empleo.poner_direccion(p.id, p.puesto, p.distrito, p.oficio_codigo)
  from empleo.aviso_publicado p order by p.publicado_en, p.id;
