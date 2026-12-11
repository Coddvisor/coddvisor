-- Los catálogos del contador de visitas de Talento (R13 de Talento, solicitud
-- 2, T12, RF-TAL-24). Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo,
-- fila I y decisión 2.
--
-- Qué páginas se cuentan, de dónde llega una visita y qué navegador es un
-- robot son datos con fecha, no código: los cambia una migración que aprueba
-- un administrador del repositorio (RF-TAL-24, «De fábrica»). Las vigencias son
-- instantes, como las de los roles del equipo: no dependen de la zona de la
-- sesión. Nada se borra: cambiar es cerrar una vigencia y abrir otra.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Las páginas que se cuentan, por tipo y nunca por cada aviso
-- ---------------------------------------------------------------------------
create table empleo.tipo_de_pagina (
  codigo text not null constraint tipo_de_pagina_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint tipo_de_pagina_pkey primary key (codigo),
  constraint tipo_de_pagina_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table empleo.tipo_de_pagina is 'Los tipos de página de Talento que cuenta el contador de visitas (RF-TAL-24). Lo más visto se cuenta por tipo de página, nunca por cada aviso: «Un aviso» suma las visitas a todos.';
comment on column empleo.tipo_de_pagina.codigo is 'El código estable del tipo de página: portada, avisos, aviso, para_negocios, publicar_aviso u otra.';
comment on column empleo.tipo_de_pagina.clave_de_texto is 'La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.';
comment on column empleo.tipo_de_pagina.orden is 'En qué orden se muestran cuando empatan.';
comment on column empleo.tipo_de_pagina.vigente_desde is 'Desde cuándo se cuenta, como instante.';
comment on column empleo.tipo_de_pagina.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column empleo.tipo_de_pagina.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- De dónde llega una visita: por el dominio del enlace o por su marca
-- ---------------------------------------------------------------------------
create table empleo.origen_de_visita (
  codigo text not null constraint origen_de_visita_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  dominios text[] not null default '{}'
    constraint origen_de_visita_dominios_validos check (pg_catalog.array_to_string(dominios, ' ') ~ '^([a-z0-9.-]+( |$))*$'),
  marca text constraint origen_de_visita_marca_valida check (marca ~ '^[a-z][a-z0-9_]*$'),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint origen_de_visita_pkey primary key (codigo),
  constraint origen_de_visita_marca_unica unique (marca),
  constraint origen_de_visita_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table empleo.origen_de_visita is 'De dónde llega una visita a Talento (RF-TAL-24): la marca del enlace, si la trae (el cartel de la puerta), y si no, el dominio de la página de donde viene. Sin enlace de donde venga, es directo; un dominio que no está en la lista, otro sitio. Se mira en orden.';
comment on column empleo.origen_de_visita.codigo is 'El código estable del origen: directo, whatsapp, cartel, buscadores, facebook u otro_sitio.';
comment on column empleo.origen_de_visita.clave_de_texto is 'La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.';
comment on column empleo.origen_de_visita.orden is 'En qué orden se mira y se muestra.';
comment on column empleo.origen_de_visita.dominios is 'Los dominios de donde llega, en minúsculas y sin «www.»; también cuentan sus subdominios. Vacío si se reconoce de otra forma.';
comment on column empleo.origen_de_visita.marca is 'La marca que trae el enlace (como ?de=cartel), en minúsculas. Vacía si se reconoce por el dominio.';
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
comment on table empleo.patron_de_robot is 'Los textos que delatan a un robot en el navegador que dice un pedido (RF-TAL-24): si alguno aparece, la visita no se cuenta. Es la barrera del servidor; la del navegador descarta las recargas y los navegadores manejados por un programa.';
comment on column empleo.patron_de_robot.texto is 'El texto que se busca, en minúsculas, dentro del navegador en minúsculas. «bot/» y no «bot», para no confundir un celular cuya marca lo lleva.';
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
-- Lo que trae de fábrica: lo que muestra la maqueta del panel del equipo
-- ---------------------------------------------------------------------------
insert into empleo.tipo_de_pagina (codigo, clave_de_texto, orden, vigente_desde) values
  ('portada', 'talento.equipo.paginas.portada', 1, timestamptz '2026-12-01 00:00:00+00'),
  ('avisos', 'talento.equipo.paginas.avisos', 2, timestamptz '2026-12-01 00:00:00+00'),
  ('aviso', 'talento.equipo.paginas.aviso', 3, timestamptz '2026-12-01 00:00:00+00'),
  ('para_negocios', 'talento.equipo.paginas.para_negocios', 4, timestamptz '2026-12-01 00:00:00+00'),
  ('publicar_aviso', 'talento.equipo.paginas.publicar_aviso', 5, timestamptz '2026-12-01 00:00:00+00'),
  ('otra', 'talento.equipo.paginas.otra', 6, timestamptz '2026-12-01 00:00:00+00');

insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, marca, vigente_desde) values
  ('cartel', 'talento.equipo.origenes.cartel', 1, '{}', 'cartel', timestamptz '2026-12-01 00:00:00+00'),
  ('whatsapp', 'talento.equipo.origenes.whatsapp', 2, '{wa.me,whatsapp.com}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('facebook', 'talento.equipo.origenes.facebook', 3, '{facebook.com,fb.com,fb.me}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('buscadores', 'talento.equipo.origenes.buscadores', 4, '{google.com,google.com.pe,bing.com,duckduckgo.com,yahoo.com}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('directo', 'talento.equipo.origenes.directo', 5, '{}', null, timestamptz '2026-12-01 00:00:00+00'),
  ('otro_sitio', 'talento.equipo.origenes.otro_sitio', 6, '{}', null, timestamptz '2026-12-01 00:00:00+00');

insert into empleo.patron_de_robot (texto, vigente_desde) values
  ('bot/', timestamptz '2026-12-01 00:00:00+00'),
  ('bot;', timestamptz '2026-12-01 00:00:00+00'),
  ('crawler', timestamptz '2026-12-01 00:00:00+00'),
  ('spider', timestamptz '2026-12-01 00:00:00+00'),
  ('slurp', timestamptz '2026-12-01 00:00:00+00'),
  ('headlesschrome', timestamptz '2026-12-01 00:00:00+00'),
  ('lighthouse', timestamptz '2026-12-01 00:00:00+00'),
  ('facebookexternalhit', timestamptz '2026-12-01 00:00:00+00'),
  ('bingpreview', timestamptz '2026-12-01 00:00:00+00'),
  ('curl/', timestamptz '2026-12-01 00:00:00+00'),
  ('wget/', timestamptz '2026-12-01 00:00:00+00'),
  ('python-requests', timestamptz '2026-12-01 00:00:00+00'),
  ('go-http-client', timestamptz '2026-12-01 00:00:00+00');
