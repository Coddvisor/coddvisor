-- Los catálogos del contador de visitas de Talento (R13 de Talento, solicitud
-- 2, T12, RF-TAL-24). Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo,
-- fila I y decisión 2.
--
-- Qué páginas se cuentan, de dónde llega una visita y qué navegador es un
-- robot son datos con fecha, no código: los cambia una migración que aprueba
-- un administrador del repositorio (RF-TAL-24, «De fábrica»). Las vigencias son
-- instantes, como las de los roles del equipo: no dependen de la zona de la
-- sesión. Nada se borra: cambiar es cerrar una vigencia y abrir otra con el
-- mismo código, y un disparador no deja que dos vigencias se crucen.
--
-- Errores propios: ninguno nuevo. Lo que rompe una regla falla con 23514, y
-- dos vigencias que se cruzan, con 23P01.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Las páginas que se cuentan, por tipo y nunca por cada aviso
-- ---------------------------------------------------------------------------
create table empleo.tipo_de_pagina (
  codigo text not null constraint tipo_de_pagina_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  es_el_resto boolean not null default false,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint tipo_de_pagina_pkey primary key (codigo, vigente_desde),
  constraint tipo_de_pagina_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table empleo.tipo_de_pagina is 'Los tipos de página de Talento que cuenta el contador de visitas (RF-TAL-24). Lo más visto se cuenta por tipo de página, nunca por cada aviso: «Un aviso» suma las visitas a todos. Cambiar uno es cerrar su vigencia y abrir otra con el mismo código.';
comment on column empleo.tipo_de_pagina.codigo is 'El código estable del tipo de página: portada, avisos, aviso, para_negocios, publicar_aviso u otra.';
comment on column empleo.tipo_de_pagina.clave_de_texto is 'La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.';
comment on column empleo.tipo_de_pagina.orden is 'En qué orden se muestran cuando empatan.';
comment on column empleo.tipo_de_pagina.es_el_resto is 'Si es el tipo de toda página que no es de otro: a lo sumo uno vigente. Así el código no nombra cuál es.';
comment on column empleo.tipo_de_pagina.vigente_desde is 'Desde cuándo se cuenta, como instante.';
comment on column empleo.tipo_de_pagina.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column empleo.tipo_de_pagina.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- De dónde llega una visita: por la marca del enlace, por el dominio de donde
-- viene, sin enlace (directo) o el resto (otro sitio)
-- ---------------------------------------------------------------------------
create table empleo.origen_de_visita (
  codigo text not null constraint origen_de_visita_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  se_reconoce_por text not null default 'dominio'
    constraint origen_de_visita_se_reconoce_por_valido check (se_reconoce_por in ('marca', 'dominio', 'sin_enlace', 'el_resto')),
  dominios text[] not null default '{}',
  marca text constraint origen_de_visita_marca_valida check (marca ~ '^[a-z][a-z0-9_]*$'),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint origen_de_visita_pkey primary key (codigo, vigente_desde),
  -- Cada dominio, uno por uno: ni vacío, ni nulo, ni con espacios, con al
  -- menos un punto (un dominio de primer nivel se tragaría a todos) y sin «www.».
  constraint origen_de_visita_dominios_validos check (
    pg_catalog.array_position(dominios, null) is null
    and pg_catalog.cardinality(dominios)
        = pg_catalog.cardinality(pg_catalog.string_to_array(pg_catalog.array_to_string(dominios, ' '), ' '))
    and pg_catalog.array_to_string(dominios, ' ') ~ '^(([a-z0-9-]+\.)+[a-z0-9-]+( |$))*$'
    and pg_catalog.array_to_string(dominios, ' ') !~ '(^| )www\.'),
  -- Cómo se reconoce dice qué lleva: la marca, sus dominios, o ninguno de los dos.
  constraint origen_de_visita_reconocible check (
    (se_reconoce_por = 'marca') = (marca is not null)
    and (se_reconoce_por = 'dominio') = (pg_catalog.cardinality(dominios) > 0)),
  constraint origen_de_visita_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table empleo.origen_de_visita is 'De dónde llega una visita a Talento (RF-TAL-24). Se reconoce primero por la marca del enlace (el cartel de la puerta), después por el dominio de donde viene; sin enlace de donde venga es el origen sin_enlace, y cualquier otro dominio, el_resto. Un dominio, una marca o cada una de esas dos formas es de un solo origen a la vez. Cambiar uno es cerrar su vigencia y abrir otra con el mismo código.';
comment on column empleo.origen_de_visita.codigo is 'El código estable del origen: cartel, whatsapp, facebook, buscadores, directo u otro_sitio.';
comment on column empleo.origen_de_visita.clave_de_texto is 'La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.';
comment on column empleo.origen_de_visita.orden is 'En qué orden se muestran cuando empatan. No decide cuál reconoce: un dominio es de un solo origen a la vez.';
comment on column empleo.origen_de_visita.se_reconoce_por is 'Cómo se reconoce: marca (la que trae el enlace), dominio (de la página de donde viene), sin_enlace (no viene de ninguna) o el_resto (viene de un dominio que no es de otro origen). Así el código no nombra cuál es directo ni cuál otro sitio.';
comment on column empleo.origen_de_visita.dominios is 'Los dominios de donde llega, en minúsculas y sin «www.»; también cuentan sus subdominios. Incluye el nombre de la app cuando el celular lo da como referente (com.whatsapp). Vacío si no se reconoce por dominio.';
comment on column empleo.origen_de_visita.marca is 'La marca que trae el enlace (como ?de=cartel), en minúsculas. Vacía si no se reconoce por marca.';
comment on column empleo.origen_de_visita.vigente_desde is 'Desde cuándo rige, como instante.';
comment on column empleo.origen_de_visita.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column empleo.origen_de_visita.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- Qué navegador es un robot: un texto que se busca en lo que dice el pedido
-- ---------------------------------------------------------------------------
create table empleo.patron_de_robot (
  texto text not null constraint patron_de_robot_texto_valido check (texto = pg_catalog.lower(texto) and pg_catalog.length(texto) >= 3),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint patron_de_robot_pkey primary key (texto, vigente_desde),
  constraint patron_de_robot_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table empleo.patron_de_robot is 'Los textos que delatan a un robot en el navegador que dice un pedido (RF-TAL-24): si alguno aparece, la visita no se cuenta. Es la barrera del servidor; la del navegador descarta las recargas y los navegadores manejados por un programa. Un pedido sin navegador tampoco se cuenta, pero eso no es un texto: lo decide la puerta.';
comment on column empleo.patron_de_robot.texto is 'El texto que se busca, en minúsculas, dentro del navegador en minúsculas. «bot/», «bot;» y «bot-», y no «bot» solo ni «bot » con espacio, para no confundir un celular cuya marca lo lleva (CUBOT KINGKONG).';
comment on column empleo.patron_de_robot.vigente_desde is 'Desde cuándo se busca, como instante.';
comment on column empleo.patron_de_robot.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column empleo.patron_de_robot.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('empleo.tipo_de_pagina', 'catalogo');
select nucleo.preparar_tabla('empleo.origen_de_visita', 'catalogo');
select nucleo.preparar_tabla('empleo.patron_de_robot', 'catalogo');
select nucleo.prohibir_borrado('empleo.tipo_de_pagina');
select nucleo.prohibir_borrado('empleo.origen_de_visita');
select nucleo.prohibir_borrado('empleo.patron_de_robot');

-- ---------------------------------------------------------------------------
-- Dos vigencias no se cruzan. Son disparadores y no restricciones de
-- exclusión por la misma razón que en los roles del equipo (btree_gist deja
-- en el esquema público funciones que no son nuestras); el candado por
-- catálogo evita que dos migraciones a la vez pasen la revisión.
-- ---------------------------------------------------------------------------
create function empleo.tipo_de_pagina_sin_cruces() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.tipo_de_pagina'));
  if new.estado = 'activo' and exists (
       select 1 from empleo.tipo_de_pagina t
       where t.estado = 'activo' and (t.codigo, t.vigente_desde) <> (new.codigo, new.vigente_desde)
         and pg_catalog.tstzrange(t.vigente_desde, t.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)
         and (t.codigo = new.codigo or (t.es_el_resto and new.es_el_resto))) then
    raise exception 'El tipo de página % se cruza con otra vigencia: el mismo código, o dos que son el resto', new.codigo
      using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function empleo.tipo_de_pagina_sin_cruces() is 'Un tipo de página no tiene dos vigencias activas que se cruzan, y a lo sumo uno vigente es el resto (23P01).';
create trigger sin_cruces before insert or update on empleo.tipo_de_pagina
  for each row execute function empleo.tipo_de_pagina_sin_cruces();

create function empleo.origen_de_visita_sin_cruces() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.origen_de_visita'));
  if new.estado = 'activo' and exists (
       select 1 from empleo.origen_de_visita o
       where o.estado = 'activo' and (o.codigo, o.vigente_desde) <> (new.codigo, new.vigente_desde)
         and pg_catalog.tstzrange(o.vigente_desde, o.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)
         and (o.codigo = new.codigo
              or o.dominios && new.dominios
              or o.marca = new.marca
              or (new.se_reconoce_por in ('sin_enlace', 'el_resto') and o.se_reconoce_por = new.se_reconoce_por))) then
    raise exception 'El origen % se cruza con otra vigencia: el mismo código, un dominio o una marca de otro, o una segunda forma sin enlace o del resto', new.codigo
      using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function empleo.origen_de_visita_sin_cruces() is 'Un origen no tiene dos vigencias activas que se cruzan, y un dominio, una marca, el origen sin enlace y el del resto son de un solo origen a la vez (23P01).';
create trigger sin_cruces before insert or update on empleo.origen_de_visita
  for each row execute function empleo.origen_de_visita_sin_cruces();

create function empleo.patron_de_robot_sin_cruces() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.patron_de_robot|' || new.texto));
  if new.estado = 'activo' and exists (
       select 1 from empleo.patron_de_robot p
       where p.estado = 'activo' and p.texto = new.texto and p.vigente_desde <> new.vigente_desde
         and pg_catalog.tstzrange(p.vigente_desde, p.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'El patrón de robot % ya tiene otra vigencia que se cruza con esta', new.texto
      using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function empleo.patron_de_robot_sin_cruces() is 'Un patrón de robot no tiene dos vigencias activas que se cruzan (23P01): cerrar una no deja la otra viva.';
create trigger sin_cruces before insert or update on empleo.patron_de_robot
  for each row execute function empleo.patron_de_robot_sin_cruces();

-- ---------------------------------------------------------------------------
-- Lo que trae de fábrica: lo que muestra la maqueta del panel del equipo
-- ---------------------------------------------------------------------------
insert into empleo.tipo_de_pagina (codigo, clave_de_texto, orden, es_el_resto, vigente_desde) values
  ('portada', 'talento.equipo.paginas.portada', 1, false, timestamptz '2026-12-01 00:00:00+00'),
  ('avisos', 'talento.equipo.paginas.avisos', 2, false, timestamptz '2026-12-01 00:00:00+00'),
  ('aviso', 'talento.equipo.paginas.aviso', 3, false, timestamptz '2026-12-01 00:00:00+00'),
  ('para_negocios', 'talento.equipo.paginas.para_negocios', 4, false, timestamptz '2026-12-01 00:00:00+00'),
  ('publicar_aviso', 'talento.equipo.paginas.publicar_aviso', 5, false, timestamptz '2026-12-01 00:00:00+00'),
  ('otra', 'talento.equipo.paginas.otra', 6, true, timestamptz '2026-12-01 00:00:00+00');

insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, se_reconoce_por, dominios, marca, vigente_desde) values
  ('cartel', 'talento.equipo.origenes.cartel', 1, 'marca', '{}', 'cartel', timestamptz '2026-12-01 00:00:00+00'),
  ('whatsapp', 'talento.equipo.origenes.whatsapp', 2, 'dominio', '{wa.me,whatsapp.com,com.whatsapp,com.whatsapp.w4b}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('facebook', 'talento.equipo.origenes.facebook', 3, 'dominio', '{facebook.com,fb.com,fb.me,com.facebook.katana,com.facebook.lite}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('buscadores', 'talento.equipo.origenes.buscadores', 4, 'dominio', '{google.com,google.com.pe,bing.com,duckduckgo.com,yahoo.com,com.google.android.googlequicksearchbox}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('directo', 'talento.equipo.origenes.directo', 5, 'sin_enlace', '{}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('otro_sitio', 'talento.equipo.origenes.otro_sitio', 6, 'el_resto', '{}', null, timestamptz '2026-12-01 00:00:00+00');

insert into empleo.patron_de_robot (texto, vigente_desde)
  select t, timestamptz '2026-12-01 00:00:00+00' from pg_catalog.unnest(array[
    -- Los robots que se nombran a sí mismos: Googlebot/, bingbot/, AdsBot-Google,
    -- DuckDuckBot-Https, Slackbot-LinkExpanding, y por su nombre TelegramBot y TwitterBot.
    'bot/', 'bot;', 'bot-', 'telegrambot', 'twitterbot', '-google', 'google-',
    'crawler', 'spider', 'slurp', 'headlesschrome', 'lighthouse',
    'facebookexternalhit', 'bingpreview',
    -- Los programas que llaman directo a la ruta.
    'curl/', 'wget/', 'python-', 'go-http-client', 'axios/', 'node-fetch', 'scrapy',
    'postman', 'httpx', 'okhttp']) as x(t);
