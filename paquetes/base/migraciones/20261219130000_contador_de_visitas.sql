-- El contador de visitas de Talento (R13 de Talento, solicitud 2, RF-TAL-24).
-- Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo, filas H, I y K y
-- decisiones 1, 2 y 5. Crece tarea por tarea: los catálogos (T12), el contador
-- con la puerta que anota cada visita (T13) y las cifras del equipo (T15).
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
              or exists (select 1 from pg_catalog.unnest(o.dominios) a(d), pg_catalog.unnest(new.dominios) b(d)
                          where a.d = b.d or a.d like '%.' || b.d or b.d like '%.' || a.d)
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

-- Lo que la visita necesita siempre está: un origen sin enlace, uno del resto
-- y una página del resto, vigentes ahora. Si no, una visita se perdería en
-- silencio. Se revisa al cambiar el catálogo; una migración que reemplaza uno
-- de ellos pide «set constraints ... deferred» y lo revisa al confirmar.
create function empleo.catalogos_de_visita_completos() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
begin
  if not exists (select 1 from empleo.origen_de_visita o
                  where o.se_reconoce_por = 'sin_enlace' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                    and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.se_reconoce_por = 'el_resto' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.tipo_de_pagina t
                     where t.es_el_resto and t.estado = 'activo' and t.vigente_desde <= v_ahora
                       and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)) then
    raise exception 'El catálogo de visitas se quedaría sin el origen sin enlace, el del resto o la página del resto' using errcode = '23514';
  end if;
  return null;
end
$$;
comment on function empleo.catalogos_de_visita_completos() is 'Los catálogos de visitas tienen siempre, vigentes ahora, un origen sin enlace, uno del resto y una página del resto (23514). Se puede diferir hasta confirmar.';
create constraint trigger completos after insert or update on empleo.origen_de_visita
  deferrable initially immediate
  for each row execute function empleo.catalogos_de_visita_completos();
create constraint trigger completos after insert or update on empleo.tipo_de_pagina
  deferrable initially immediate
  for each row execute function empleo.catalogos_de_visita_completos();

-- ---------------------------------------------------------------------------
-- Lo que trae de fábrica: lo que muestra la maqueta del panel del equipo
-- ---------------------------------------------------------------------------
-- Se siembran juntos: la revisión de que estén completos espera al final de la siembra.
set constraints all deferred;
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
set constraints all immediate;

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

-- ---------------------------------------------------------------------------
-- Desde qué equipo: un catálogo con su nombre, como las páginas y los orígenes
-- ---------------------------------------------------------------------------
-- Cómo se reconoce cada uno en el navegador es técnico y vive en la ruta; qué
-- equipos se cuentan y cómo se llaman, aquí.
create table empleo.equipo_de_visita (
  codigo text not null constraint equipo_de_visita_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint equipo_de_visita_pkey primary key (codigo)
);
comment on table empleo.equipo_de_visita is 'Desde qué equipo llega una visita a Talento (RF-TAL-24): celular, computadora o tableta. El panel muestra su nombre del catálogo de textos.';
comment on column empleo.equipo_de_visita.codigo is 'El código estable del equipo: celular, computadora o tableta.';
comment on column empleo.equipo_de_visita.clave_de_texto is 'La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.';
comment on column empleo.equipo_de_visita.orden is 'En qué orden se muestran cuando empatan.';
comment on column empleo.equipo_de_visita.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.equipo_de_visita', 'catalogo');
select nucleo.prohibir_borrado('empleo.equipo_de_visita');
insert into empleo.equipo_de_visita (codigo, clave_de_texto, orden) values
  ('celular', 'talento.equipo.equipos.celular', 1),
  ('computadora', 'talento.equipo.equipos.computadora', 2),
  ('tableta', 'talento.equipo.equipos.tableta', 3);

-- ---------------------------------------------------------------------------
-- El contador: una fila por hora y por combinación, que suma (T13, decisión 1)
-- ---------------------------------------------------------------------------
-- De clase control: no es de un negocio ni de una persona, y solo la escriben
-- y la leen puertas. No guarda a quién, ni qué aviso, ni la hora exacta de una
-- visita: solo cuántas entraron en esa hora del día del país.
create table control.visita_por_hora (
  pais_codigo text not null constraint visita_por_hora_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  dia date not null,
  hora smallint not null constraint visita_por_hora_hora_valida check (hora between 0 and 23),
  tipo_de_pagina_codigo text not null constraint visita_por_hora_tipo_valido check (tipo_de_pagina_codigo ~ '^[a-z][a-z_]*$'),
  origen_codigo text not null constraint visita_por_hora_origen_valido check (origen_codigo ~ '^[a-z][a-z_]*$'),
  equipo text not null constraint visita_por_hora_equipo_valido check (equipo ~ '^[a-z][a-z_]*$'),
  entradas integer not null constraint visita_por_hora_entradas_validas check (entradas >= 1),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint visita_por_hora_pkey primary key (pais_codigo, dia, hora, tipo_de_pagina_codigo, origen_codigo, equipo)
);
comment on table control.visita_por_hora is 'Cuántas visitas tuvo Talento en cada hora del día del país, por tipo de página, origen y equipo (RF-TAL-24, R13). Solo suma: no guarda a quién, ni qué aviso, ni la hora exacta de una visita. La escribe empleo.anotar_visita y la lee empleo.cifras_de_talento.';
comment on column control.visita_por_hora.pais_codigo is 'El país donde opera Talento, en ISO 3166-1 de dos letras. Su zona (pais.zona_horaria) dice el día y la hora.';
comment on column control.visita_por_hora.dia is 'El día, en la zona del país.';
comment on column control.visita_por_hora.hora is 'La hora del día, de 0 a 23, en la zona del país.';
comment on column control.visita_por_hora.tipo_de_pagina_codigo is 'El tipo de página, de empleo.tipo_de_pagina. Nunca qué aviso.';
comment on column control.visita_por_hora.origen_codigo is 'De dónde llegó, de empleo.origen_de_visita.';
comment on column control.visita_por_hora.equipo is 'Desde qué equipo, de empleo.equipo_de_visita.';
comment on column control.visita_por_hora.entradas is 'Cuántas visitas entraron en esa hora con esa combinación.';
comment on column control.visita_por_hora.creado_en is 'La hora en que entró la primera, sin minutos: el instante de una visita no se guarda. Lo pone la base.';
comment on column control.visita_por_hora.creado_por is 'Siempre vacío: se escribe sin cuenta. Lo pone la base.';
comment on column control.visita_por_hora.actualizado_en is 'La hora en que entró la última, sin minutos. Lo pone la base.';
comment on column control.visita_por_hora.actualizado_por is 'Siempre vacío: se escribe sin cuenta. Lo pone la base.';
comment on column control.visita_por_hora.version is 'Sube en cada visita sumada. La pone la base.';
select nucleo.preparar_tabla('control.visita_por_hora', 'control');
select nucleo.prohibir_borrado('control.visita_por_hora');
-- Los sellos (BD-09) solo dicen la hora: con una sola visita en la hora, el
-- instante del sello sería el de esa visita, y se cruzaría con los registros
-- del servidor (decisión 1).
create function empleo.sellar_visita() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.date_trunc('hour', pg_catalog.now());
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_en := pg_catalog.date_trunc('hour', pg_catalog.now());
  new.actualizado_por := null;
  return new;
end
$$;
comment on function empleo.sellar_visita() is 'Los sellos de control.visita_por_hora (BD-09), sin minutos ni quién: el instante de una visita no se guarda (RF-TAL-24, decisión 1).';
create trigger sello before insert or update on control.visita_por_hora
  for each row execute function empleo.sellar_visita();
alter table control.visita_por_hora enable always trigger sello;

-- La puerta de empleo escribe el contador y lee los catálogos.
grant select (pais_codigo, dia, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas, estado),
  insert (pais_codigo, dia, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas),
  update (entradas)
  on control.visita_por_hora to coddvisor_puertas_empleo;
grant select on empleo.tipo_de_pagina, empleo.origen_de_visita, empleo.patron_de_robot, empleo.equipo_de_visita
  to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- empleo.anotar_visita: suma una visita en su fila, en una transacción corta
-- ---------------------------------------------------------------------------
create function empleo.anotar_visita(p_pais text, p_tipo_de_pagina text, p_origen text, p_equipo text, p_navegador text)
  returns boolean
  language plpgsql security definer
  set search_path = ''
  set lock_timeout = '200ms'
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_zona text;
  v_local timestamp;
  v_tipo text;
begin
  -- Un robot, o un pedido que no dice su navegador, no se cuenta.
  if p_navegador is null or pg_catalog.btrim(p_navegador) = '' or exists (
       select 1 from empleo.patron_de_robot p
        where p.estado = 'activo' and p.vigente_desde <= v_ahora
          and (p.vigente_hasta is null or v_ahora < p.vigente_hasta)
          and pg_catalog.strpos(pg_catalog.lower(p_navegador), p.texto) > 0) then
    return false;
  end if;
  -- Una página que el catálogo vigente no tiene se cuenta en la página del resto.
  select t.codigo into v_tipo from empleo.tipo_de_pagina t
   where t.estado = 'activo' and t.vigente_desde <= v_ahora and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)
     and (t.codigo = p_tipo_de_pagina or t.es_el_resto)
   order by (t.codigo = p_tipo_de_pagina) desc
   limit 1;
  -- El origen y el equipo salen de sus catálogos; lo demás es un dato inválido.
  if v_tipo is null
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.codigo = p_origen and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.equipo_de_visita q where q.codigo = p_equipo and q.estado = 'activo') then
    raise exception 'La página, el origen o el equipo de la visita no están en el catálogo' using errcode = '22023';
  end if;
  -- El día y la hora son los del país, con la zona que rige en la fecha del
  -- país (03, «la fecha del hecho»; sin una, CV040): la de la fecha UTC da el
  -- día del país, y con ese día se lee la zona que rige.
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone 'UTC')::date)).valor;
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone v_zona)::date)).valor;
  v_local := v_ahora at time zone v_zona;
  insert into control.visita_por_hora as v (pais_codigo, dia, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
    values (p_pais, v_local::date, pg_catalog.date_part('hour', v_local)::smallint, v_tipo, p_origen, p_equipo, 1)
    on conflict (pais_codigo, dia, hora, tipo_de_pagina_codigo, origen_codigo, equipo)
    do update set entradas = v.entradas + 1;
  return true;
end
$$;
comment on function empleo.anotar_visita(text, text, text, text, text) is 'Suma una visita a Talento en su fila de control.visita_por_hora, en la hora del día del país (pais.zona_horaria; sin ella, CV040), y devuelve si contó (RF-TAL-24). Un robot (empleo.patron_de_robot) o un pedido sin navegador no se cuentan: devuelve falso. Una página fuera del catálogo vigente se cuenta en la página del resto; un origen o un equipo fuera del catálogo, 22023. La zona es la que rige en la fecha del país. No recibe a quién ni qué aviso. Espera un candado a lo sumo 200 ms: una visita que no se pudo anotar se pierde. La llama la ruta pública de visitas, sin cuenta.';
select nucleo.preparar_puerta('empleo.anotar_visita(text, text, text, text, text)');
grant execute on function empleo.anotar_visita(text, text, text, text, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Las cifras del equipo, en vivo y en la zona del país (T15, decisión 5)
-- ---------------------------------------------------------------------------
-- Contar las postulaciones por período pide un índice por cuándo se enviaron.
create index postulacion_enviada on empleo.postulacion (enviada_en);

create function empleo.cifras_de_talento(p_pais text, p_desde date, p_hasta date, p_unidad text)
  returns jsonb
  language plpgsql security definer
  set search_path = ''
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_inicio timestamptz;
  v_fin timestamptz;
  v_paso interval;
  v_tope integer;
  v_resultado jsonb;
begin
  -- Solo una persona del equipo abierta en Talento cuyo rol ve las cifras, con
  -- su segundo paso: un rol de otro sistema no llega a las de Talento (como la
  -- cola, 20261219100000_la_cola_exige_talento.sql).
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('cifras') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve las cifras' using errcode = 'CV052';
  end if;
  -- Por día, hasta un año; por hora, hasta una semana.
  v_tope := case p_unidad when 'dia' then 366 when 'hora' then 6 end;
  if v_tope is null or p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > v_tope then
    raise exception 'Las cifras se piden por día (hasta un año) o por hora (hasta una semana), de una fecha a otra' using errcode = '22023';
  end if;
  -- El período en instantes, para que el índice por enviada_en sirva: cada
  -- borde con la zona que regía ese día (03, «la fecha del hecho»).
  v_inicio := p_desde::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_desde)).valor;
  v_fin := (p_hasta + 1)::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_hasta)).valor;
  v_paso := case p_unidad when 'dia' then interval '1 day' else interval '1 hour' end;

  -- Las postulaciones son de cada persona: se leen sin negocio, solo para sumar.
  perform nucleo.abrir_puerta_sin_negocio('empleo.cifras_de_talento');
  with dias as (
    -- Cada día del país con su zona de ese día, y sus bordes en instantes.
    select d::date as dia, z.valor as zona,
           d::timestamp at time zone z.valor as desde, (d::date + 1)::timestamp at time zone z.valor as hasta
      from pg_catalog.generate_series(p_desde::timestamp, p_hasta::timestamp, interval '1 day') d
      cross join lateral nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', d::date) z),
  -- Los días seguidos con la misma zona, en un solo tramo: casi siempre uno,
  -- así cada postulación se une a pocos tramos y no a cada día.
  tramos as (
    select t.zona, pg_catalog.min(t.desde) as desde, pg_catalog.max(t.hasta) as hasta
      from (select x.zona, x.desde, x.hasta,
                   x.dia - (pg_catalog.row_number() over (partition by x.zona order by x.dia))::integer as grupo
              from dias x) t
     group by t.zona, t.grupo),
  periodos as (
    select g as inicio
      from pg_catalog.generate_series(p_desde::timestamp, (p_hasta + 1)::timestamp - v_paso, v_paso) g),
  visitas as (
    select case p_unidad when 'dia' then v.dia::timestamp else v.dia + pg_catalog.make_interval(hours => v.hora) end as inicio,
           v.tipo_de_pagina_codigo, v.origen_codigo, v.equipo, v.entradas
      from control.visita_por_hora v
     where v.pais_codigo = p_pais and v.dia between p_desde and p_hasta and v.estado = 'activo'),
  -- Cada suma por período, de una sola pasada; la serie solo las junta.
  visitas_por_periodo as (
    select v.inicio, sum(v.entradas)::integer as n from visitas v group by v.inicio),
  postulaciones as (
    select pg_catalog.date_trunc(case p_unidad when 'dia' then 'day' else 'hour' end, p.enviada_en at time zone z.zona) as inicio,
           exists (select 1 from empleo.postulacion_evento e
                    where e.postulacion_id = p.id and e.quien = 'negocio' and e.estado = 'activo'
                      and e.ocurrido_en <= p.vence_en) as a_tiempo
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      join tramos z on p.enviada_en >= z.desde and p.enviada_en < z.hasta
     where p.enviada_en >= v_inicio and p.enviada_en < v_fin and a.pais_codigo = p_pais
       and p.estado = 'activo' and a.estado = 'activo'),
  postulaciones_por_periodo as (
    select x.inicio, count(*)::integer as n, (count(*) filter (where x.a_tiempo))::integer as a_tiempo
      from postulaciones x group by x.inicio),
  serie as (
    select pg_catalog.jsonb_build_object(
             'inicio', pg_catalog.to_char(r.inicio, case p_unidad when 'dia' then 'YYYY-MM-DD' else 'YYYY-MM-DD"T"HH24:00' end),
             'visitas', coalesce(v.n, 0),
             'postulaciones', coalesce(x.n, 0),
             'respondidasATiempo', coalesce(x.a_tiempo, 0)
           ) as fila, r.inicio
      from periodos r
      left join visitas_por_periodo v on v.inicio = r.inicio
      left join postulaciones_por_periodo x on x.inicio = r.inicio),
  avisos as (
    select a.situacion, d.negocio_id
      from empleo.aviso_publicado a
      join control.aviso_publicado_de d on d.aviso_publicado_id = a.id
     where a.pais_codigo = p_pais and a.vence_en > v_ahora and a.estado = 'activo')
  select pg_catalog.jsonb_build_object(
    'serie', coalesce((select pg_catalog.jsonb_agg(s.fila order by s.inicio) from serie s), '[]'::jsonb),
    'paginas', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.tipo_de_pagina_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'origenes', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                            from (select v.origen_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'equipos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.equipo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    -- Los negocios que publicaron en el país y cuya última consulta del RUC lo dio activo y habido.
    'negociosVerificados', (select count(*)::integer from (
        select distinct on (vn.negocio_id) vn.situacion
          from control.verificacion_negocio vn
         where vn.estado = 'activo'
           and vn.negocio_id in (select d.negocio_id from control.aviso_publicado_de d
                                   join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
                                  where a.pais_codigo = p_pais and a.estado = 'activo')
         order by vn.negocio_id, vn.consultado_en desc, vn.id desc) u
       where u.situacion = 'activo_y_habido'),
    'avisosAbiertos', (select count(*)::integer from avisos a where a.situacion = 'visible'),
    'avisosPausados', (select count(*)::integer from avisos a where a.situacion = 'pausado'))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.cifras_de_talento(text, date, date, text) is 'Las cifras de Talento que ve el equipo (RF-TAL-24), en vivo y en la zona del país que regía cada día (pais.zona_horaria; sin ella, CV040): la serie por día o por hora de desde a hasta (visitas, postulaciones por enviada_en y respondidas a tiempo, con la primera respuesta del negocio antes de su vence_en), lo más visto, de dónde llegan y desde qué equipo, y lo de ahora: negocios verificados (los que publicaron en el país y cuya última consulta del RUC lo dio activo y habido) y avisos abiertos y pausados. Solo sumas, de lo activo (BD-18): ningún nombre ni id de un negocio, un aviso o una persona. No anota nada. Solo una persona del equipo abierta en Talento cuyo rol ve las cifras, con su segundo paso (CV052). Por día hasta un año y por hora hasta una semana (22023). Lee las postulaciones sin negocio, solo para sumar.';
select nucleo.preparar_puerta('empleo.cifras_de_talento(text, date, date, text)');
grant execute on function empleo.cifras_de_talento(text, date, date, text) to coddvisor_app;

-- La cuarta puerta que abre sin negocio, a la vista en su comentario (BD-14).
comment on function nucleo.abrir_puerta_sin_negocio(text) is 'Abre la puerta firmada sin negocio: mientras está abierta, la puerta ve todas las filas de las tablas de la persona. Solo la abren las puertas de la lista APERTURAS_SIN_NEGOCIO del revisor (retirar, olvidar, anonimizar y las cifras del equipo, que solo suman), que la cierran antes de devolver. No depende del contexto: vale aunque la puerta vuelva a firmar otro.';
