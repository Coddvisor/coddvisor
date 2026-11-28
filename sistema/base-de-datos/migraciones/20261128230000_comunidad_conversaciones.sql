-- La comunidad, etapa 2: publicar, responder y «Me sirvió».
-- reemplaza: comunidad.olvidar_perfil olvida a la cuenta entera y no un solo perfil: vacía todos los perfiles de la cuenta y cambia su fila de participante, que suelta el número de sus marcas y bloquea lo que escribió sin firma; sus parámetros, lo que firma y lo que vacía de cada perfil quedan iguales (comunidad-etapa-2.md, sección 7, «Si pide borrar sus datos»)
--
-- Sigue la propuesta aprobada de la etapa 2
-- (arquitectura/propuestas/comunidad-etapa-2.md, unida en la #111 el
-- 28-nov-2026), secciones 4 a 8 y 13, y la regla nueva de BD-03 (sección 17).
-- Nada queda a la vista del público: la comunidad se abre para leer con una
-- fila de comunidad.apertura, en una migración que aprueba la fundadora.
--
-- Qué trae:
--   * comunidad.aporte: toda publicación y toda respuesta, en un árbol por hilo
--     de dos niveles. La base hace imposibles los estados de la sección 4;
--   * las proyecciones que se leen al mostrar: comunidad.hilo (las tres vistas)
--     y comunidad.conteo_de_aporte (a cuántas personas les sirvió cada aporte),
--     y comunidad.respuesta_elegida;
--   * lo reservado, que la aplicación no lee: comunidad.participante (una fila
--     por cuenta), comunidad.sin_firma (lo publicado sin firma), comunidad.marca
--     y comunidad.marca_en_hilo. Ninguna apunta con clave foránea a algo que la
--     aplicación lea (BD-03);
--   * los catálogos comunidad.apertura (desde cuándo se lee y se escribe en cada
--     país, solo se anexa) y comunidad.guia (nace vacío: lo llena la solicitud
--     de la carga del equipo);
--   * las puertas firmadas de la sección 6, menos las de la carga del equipo, y
--     comunidad.reconstruir_hilos, que rehace las proyecciones;
--   * los ajustes con que nace la etapa (sección 13).
--
-- Decisiones de esta migración (la explicación larga está en la solicitud):
--   * Las marcas no llevan id: su clave es el número al azar de la persona y lo
--     que marcó (o el hilo, en marca_en_hilo). Un id creado por el servicio
--     sería un dato que el servicio conoce y que, después de olvidar a la
--     persona, serviría para volver a unirla con sus marcas. La propuesta decía
--     un id de versión 8 para la marca en el hilo; sin id, sobra.
--   * El número al azar de las marcas lo sortea la base (gen_random_uuid): el
--     servicio no lo ve nunca.
--   * Olvidar cambia una sola fila, la del participante: el número de olvidos
--     sube y el número de sus marcas cambia por otro. Lo sin firma guarda el
--     número de olvidos con que se escribió: si ya no coincide, su lazo quedó
--     bloqueado. Así olvidar escribe lo mismo tenga la persona mucho o nada sin
--     firma, y nadie puede contar cuánto tenía (sección 7).
--   * Publicar usa el país del perfil: la persona escribe en la comunidad de su
--     país. Responder, en el país del hilo.
--   * Retirar deja el texto guardado, fuera de circulación y fuera de la
--     búsqueda: si se borra, y cuánto tiempo se guarda, lo decide el abogado
--     (comunidad-normas.md, P3). Lo que espera su tanda sí se vacía: nunca salió.
--   * Crear, cambiar y dejar un perfil no dependen de la apertura: no publican
--     nada.
--   * Las puertas de la carga del equipo (cargar_del_equipo y recibir_de_guia)
--     llegan con su solicitud, junto con las guías y las preguntas de ejemplo.
--     Esta trae las columnas y el catálogo que van a usar.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV310  sin_perfil             la cuenta no tiene un perfil vivo en la comunidad
--   CV311  espacio_invalido       el espacio no existe en ese país, está archivado o no admite lo que se publica
--   CV312  texto_invalido         el tipo no existe, o el texto es muy corto, muy largo o trae una dirección web
--   CV313  fuera_de_circulacion   lo que se responde, marca o elige no existe, no salió o ya no está en circulación
--   CV314  padre_invalido         lo que se responde no es de ese hilo o ya está en el último nivel
--   CV315  llave_invalida         la llave no es de nada sin firma de esta cuenta, o la persona pidió que la olviden
--   CV316  no_es_quien_pregunto   solo quien preguntó elige la respuesta, y solo en una pregunta
--   CV317  respuesta_no_elegible  la respuesta no es del primer nivel de esa pregunta, no está en circulación o es de quien preguntó
--   CV318  marca_propia           no se marca «Me sirvió» en lo que uno mismo firmó
--   CV319  identificador_usado    el id ya es de otro aporte o de otra fila reservada, con otros datos
--   CV320  demasiados_pedidos     se pidió por más llaves o más aportes que el tope de la puerta
--   CV321  caso_invalido          el caso trae un rubro, una región o un tamaño que no existe en ese país
--   CV322  comunidad_cerrada      la comunidad de ese país no está abierta para escribir
--   CV323  aporte_ajeno           lo que se quiere retirar no es de esa cuenta
--
-- Qué NO trae, a propósito (sección 16): corregir lo publicado, enlaces e
-- imágenes, los topes por día, los avisos y lo que cada persona sigue (etapa 3),
-- la recuperación del enlace por correo, ni borrar el lazo bloqueado al vencer
-- su plazo (comunidad.sin_firma.lazo_borrado_en nace vacío).

-- ---------------------------------------------------------------------------
-- Para entregar y reemplazar funciones de la comunidad
-- ---------------------------------------------------------------------------
-- Quien migra necesita poder actuar como el rol de la comunidad (Postgres 16 o
-- superior). Se retira al final.
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------------
-- Un espacio se cita con su tipo: así una clave foránea exige que el segundo
-- espacio sea de un rubro, o que una guía hable de un tema.
create unique index espacio_con_su_tipo on comunidad.espacio (pais_codigo, codigo, tipo_codigo);

-- Desde cuándo la comunidad de cada país se puede leer y desde cuándo escribir
-- (decisión de la fundadora del 28-nov-2026). Abrir es una fila nueva, en una
-- migración que aprueba la fundadora; cerrar, otra. Nada en el programa
-- pregunta por la etapa. Sin ninguna fila, el país está cerrado.
create table comunidad.apertura (
  pais_codigo text not null references nucleo.pais (codigo),
  vigente_desde_en timestamptz not null,
  permite_leer boolean not null,
  permite_escribir boolean not null,
  creado_en timestamptz not null default now(),
  primary key (pais_codigo, vigente_desde_en),
  -- Escribir sin poder leer no tiene sentido.
  constraint apertura_escribir_pide_leer check (permite_leer or not permite_escribir)
);

comment on table comunidad.apertura is 'Desde cuándo la comunidad de cada país se puede leer y desde cuándo escribir. Rige la fila más reciente cuyo instante ya llegó; sin ninguna, el país está cerrado. Solo se anexa.';
comment on column comunidad.apertura.pais_codigo is 'País al que se aplica.';
comment on column comunidad.apertura.vigente_desde_en is 'Desde qué instante rige. Rige hasta el instante de la fila siguiente del mismo país.';
comment on column comunidad.apertura.permite_leer is 'Si cualquiera puede leer la comunidad de ese país. Lo cumple el servicio: sin esto, cada página dice que abre pronto.';
comment on column comunidad.apertura.permite_escribir is 'Si las personas pueden publicar, responder, marcar y elegir. Lo cumple la base: toda puerta que escribe por una persona lo revisa (CV322). Las cargas del equipo no dependen de esto.';
comment on column comunidad.apertura.creado_en is 'Cuándo se cargó la fila.';

select nucleo.preparar_tabla('comunidad.apertura', 'catalogo');
-- Solo se anexa, como un libro: ni se edita, ni se borra, ni se vacía.
create trigger inmutable before update or delete on comunidad.apertura
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.apertura
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- Las guías del sitio cuyas preguntas pasan a la comunidad. Nace vacío: lo
-- llena la solicitud de la carga del equipo, con la ruta de cada guía y el tema
-- donde quedan sus preguntas.
create table comunidad.guia (
  pais_codigo text not null references nucleo.pais (codigo),
  codigo text not null check (codigo ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ruta text not null check (ruta ~ '^/([a-z0-9]+(-[a-z0-9]+)*/)+$'),
  titulo text not null check (btrim(titulo) <> ''),
  espacio_codigo text not null,
  espacio_tipo_codigo text not null check (espacio_tipo_codigo = 'tema'),
  creado_en timestamptz not null default now(),
  archivado_en timestamptz,
  primary key (pais_codigo, codigo),
  constraint guia_una_por_ruta unique (pais_codigo, ruta),
  constraint guia_espacio_fk foreign key (pais_codigo, espacio_codigo, espacio_tipo_codigo)
    references comunidad.espacio (pais_codigo, codigo, tipo_codigo)
);

comment on table comunidad.guia is 'Cada guía del sitio cuyas preguntas se copian a la comunidad: su dirección, su título y el tema donde quedan. La carga una migración. Se archiva, no se borra.';
comment on column comunidad.guia.pais_codigo is 'País de la guía y de su tema.';
comment on column comunidad.guia.codigo is 'Código de la guía: el último tramo de su dirección en el sitio (cuanto-gana).';
comment on column comunidad.guia.ruta is 'Su dirección en el sitio, como la guarda el sitio con cada pregunta (/blog/cuanto-gana/).';
comment on column comunidad.guia.titulo is 'El título de la guía, como lo publica el sitio. Es contenido, no un texto de la pantalla.';
comment on column comunidad.guia.espacio_codigo is 'El tema de la comunidad donde quedan sus preguntas.';
comment on column comunidad.guia.espacio_tipo_codigo is 'Siempre tema: la clave foránea lo comprueba en el espacio.';
comment on column comunidad.guia.creado_en is 'Cuándo se cargó la guía.';
comment on column comunidad.guia.archivado_en is 'Desde cuándo el sitio ya no la publica. Vacío mientras la publica. Nunca se borra: las preguntas la citan.';

select nucleo.preparar_tabla('comunidad.guia', 'catalogo');

-- ---------------------------------------------------------------------------
-- La búsqueda en español, sin extensiones
-- ---------------------------------------------------------------------------
-- Sin tildes y en minúsculas, con la eñe. Las mayúsculas con tilde se pasan a
-- mano y antes de bajar a minúsculas: lower() solo conoce las letras sin tilde
-- cuando la base no tiene idioma.
create function comunidad.sin_tildes(p_texto text) returns text
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select lower(translate(p_texto,
    'ÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÇÑáàâäãéèêëíìîïóòôöõúùûüç',
    'aaaaaeeeeiiiiooooouuuucñaaaaaeeeeiiiiooooouuuuc'))
$$;

comment on function comunidad.sin_tildes(text) is 'El texto en minúsculas y sin tildes, con la eñe: «Crédito» es «credito», «Año» es «año».';

-- Las palabras de un texto, sin tildes y llevadas a su raíz en español.
create function comunidad.palabras_de(p_texto text) returns tsvector
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$ select to_tsvector('pg_catalog.spanish'::regconfig, comunidad.sin_tildes(p_texto)) $$;

comment on function comunidad.palabras_de(text) is 'Las palabras de un texto para la búsqueda: sin tildes y llevadas a su raíz en español.';

-- Lo que alguien escribe para buscar, igual de llevado a su raíz.
create function comunidad.para_buscar(p_texto text) returns tsquery
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$ select plainto_tsquery('pg_catalog.spanish'::regconfig, comunidad.sin_tildes(p_texto)) $$;

comment on function comunidad.para_buscar(text) is 'Lo que alguien escribe para buscar, sin tildes y llevado a su raíz en español: se compara con comunidad.aporte.busqueda.';

-- ---------------------------------------------------------------------------
-- Datos de todos: lo que se publica y se responde
-- ---------------------------------------------------------------------------
-- Un solo concepto para publicaciones y respuestas: comparten quién escribió,
-- el texto, la circulación y las marcas. Un árbol por hilo, de dos niveles: la
-- publicación (nivel 0), sus respuestas (1) y la respuesta a una respuesta (2).
create table comunidad.aporte (
  id uuid primary key,
  tipo_codigo text not null check (tipo_codigo in ('pregunta', 'corto', 'respuesta')),
  nivel smallint not null check (nivel between 0 and 2),
  raiz_id uuid not null,
  padre_id uuid,
  nivel_del_padre smallint,
  pais_codigo text not null references nucleo.pais (codigo),
  espacio_codigo text,
  espacio_tipo_codigo text,
  segundo_espacio_codigo text,
  segundo_espacio_tipo_codigo text,
  autoria_codigo text not null check (autoria_codigo in ('perfil', 'sin_firma', 'quien_pregunto', 'equipo', 'guia')),
  perfil_id uuid references comunidad.perfil (id),
  firma_de_guia_nombre text,
  firma_de_guia_rol_codigo text references comunidad.rol (codigo),
  firma_de_guia_rubro_codigo text references comunidad.rubro (codigo),
  firma_de_guia_region_codigo text,
  firma_de_guia_tamano_codigo text references comunidad.tamano (codigo),
  tambien_en_la_guia integer check (tambien_en_la_guia >= 0),
  -- Tope técnico: ningún ajuste de largo puede pasar de aquí.
  texto text not null check (char_length(texto) between 1 and 10000),
  busqueda tsvector generated always as (case when nivel = 0 then comunidad.palabras_de(texto) end) stored,
  origen_codigo text not null check (origen_codigo in ('comunidad', 'guia', 'contenido_inicial')),
  origen_clave text check (origen_clave ~ '^[a-z0-9]+([-/][a-z0-9]+)*$'),
  guia_codigo text,
  fecha_guia_verificada date,
  publicado_en timestamptz not null,
  retirado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- Lo que citan las claves foráneas de abajo y de las proyecciones.
  constraint aporte_con_su_pais unique (id, pais_codigo),
  constraint aporte_con_su_hilo_y_nivel unique (id, raiz_id, nivel),
  constraint aporte_con_su_tipo unique (id, tipo_codigo),
  -- Todo el hilo es del país de su publicación, y el padre es del mismo hilo y
  -- un nivel arriba.
  constraint aporte_raiz_fk foreign key (raiz_id, pais_codigo) references comunidad.aporte (id, pais_codigo),
  constraint aporte_padre_fk foreign key (padre_id, raiz_id, nivel_del_padre) references comunidad.aporte (id, raiz_id, nivel),
  constraint aporte_espacio_fk foreign key (pais_codigo, espacio_codigo, espacio_tipo_codigo)
    references comunidad.espacio (pais_codigo, codigo, tipo_codigo),
  constraint aporte_segundo_espacio_fk foreign key (pais_codigo, segundo_espacio_codigo, segundo_espacio_tipo_codigo)
    references comunidad.espacio (pais_codigo, codigo, tipo_codigo),
  constraint aporte_region_de_guia_fk foreign key (pais_codigo, firma_de_guia_region_codigo)
    references comunidad.region (pais_codigo, codigo),
  constraint aporte_guia_fk foreign key (pais_codigo, guia_codigo) references comunidad.guia (pais_codigo, codigo),
  -- La publicación es su propio hilo; una respuesta cuelga de un padre un nivel arriba.
  constraint aporte_raiz_de_la_publicacion check ((nivel = 0) = (raiz_id = id)),
  constraint aporte_padre_en_las_respuestas check ((nivel = 0) = (padre_id is null)),
  constraint aporte_nivel_del_padre check (nivel_del_padre is not distinct from (case when nivel > 0 then nivel - 1 end)),
  constraint aporte_tipo_por_nivel check ((nivel = 0) = (tipo_codigo in ('pregunta', 'corto'))),
  -- El espacio, solo en la publicación; el segundo, de un rubro junto a un tema.
  constraint aporte_espacio_en_la_publicacion check ((nivel = 0) = (espacio_codigo is not null)),
  constraint aporte_espacio_con_su_tipo check ((espacio_codigo is null) = (espacio_tipo_codigo is null)),
  constraint aporte_segundo_con_su_tipo check ((segundo_espacio_codigo is null) = (segundo_espacio_tipo_codigo is null)),
  constraint aporte_segundo_espacio check (segundo_espacio_codigo is null
    or (espacio_tipo_codigo = 'tema' and segundo_espacio_tipo_codigo = 'rubro')),
  -- Quién escribió. Lo sin firma va solo en un tema, sin segundo espacio: un
  -- espacio de rubro o de región diría lo que el caso achicado esconde.
  constraint aporte_perfil_si_firmo check ((autoria_codigo = 'perfil') = (perfil_id is not null)),
  constraint aporte_sin_firma_en_un_tema check (autoria_codigo <> 'sin_firma'
    or (nivel = 0 and espacio_tipo_codigo = 'tema' and segundo_espacio_codigo is null)),
  constraint aporte_quien_pregunto_responde check (autoria_codigo <> 'quien_pregunto' or nivel > 0),
  constraint aporte_guia_en_la_publicacion check (autoria_codigo <> 'guia' or (nivel = 0 and origen_codigo = 'guia')),
  constraint aporte_firma_de_guia check (autoria_codigo = 'guia' or (firma_de_guia_nombre is null
    and firma_de_guia_rol_codigo is null and firma_de_guia_rubro_codigo is null
    and firma_de_guia_region_codigo is null and firma_de_guia_tamano_codigo is null)),
  constraint aporte_tambien_en_la_guia check ((autoria_codigo = 'guia') = (tambien_en_la_guia is not null)),
  -- De dónde vino: lo de la comunidad lo escriben personas; lo cargado, el
  -- equipo o una guía, con su clave de origen.
  constraint aporte_origen_con_su_clave check ((origen_codigo = 'comunidad') = (origen_clave is null)),
  constraint aporte_origen_y_autoria check ((origen_codigo = 'comunidad') = (autoria_codigo in ('perfil', 'sin_firma', 'quien_pregunto'))),
  constraint aporte_contenido_inicial_del_equipo check (origen_codigo <> 'contenido_inicial' or autoria_codigo = 'equipo'),
  constraint aporte_guia_de_lo_cargado check (origen_codigo <> 'comunidad' or (guia_codigo is null and fecha_guia_verificada is null)),
  constraint aporte_retiro_despues check (retirado_en is null or retirado_en >= publicado_en)
);

-- El hilo entero, en orden: la página de una publicación.
create index aporte_del_hilo on comunidad.aporte (raiz_id, nivel, publicado_en, id);
-- Lo que publicó cada perfil, lo más nuevo primero.
create index aporte_del_perfil on comunidad.aporte (perfil_id, publicado_en desc) where perfil_id is not null;
-- Lo cargado se puede repetir: su clave de origen es única.
create unique index aporte_por_origen on comunidad.aporte (origen_codigo, origen_clave) where origen_clave is not null;
-- La búsqueda, solo sobre las publicaciones.
create index aporte_busqueda on comunidad.aporte using gin (busqueda) where busqueda is not null;

-- Los datos de la persona no dejan rastro en los resúmenes de la base (BD-17).
alter table comunidad.aporte alter column texto set statistics 0;
alter table comunidad.aporte alter column busqueda set statistics 0;
alter table comunidad.aporte alter column firma_de_guia_nombre set statistics 0;
alter table comunidad.aporte alter column firma_de_guia_rol_codigo set statistics 0;
alter table comunidad.aporte alter column firma_de_guia_rubro_codigo set statistics 0;
alter table comunidad.aporte alter column firma_de_guia_region_codigo set statistics 0;
alter table comunidad.aporte alter column firma_de_guia_tamano_codigo set statistics 0;

comment on table comunidad.aporte is 'Toda publicación (una pregunta o algo corto) y toda respuesta de la comunidad, en un árbol de dos niveles por hilo. La escriben solo las puertas de la comunidad. Nada se borra: lo retirado sale de circulación.';
comment on column comunidad.aporte.id is 'Identificador del aporte. Firmado: UUID versión 7, creado por el servicio. Sin firma o de «Quien preguntó»: versión 8, sacado del id de su fila reservada, para que no diga cuándo se escribió.';
comment on column comunidad.aporte.tipo_codigo is 'pregunta o corto (algo corto) en una publicación; respuesta en las demás.';
comment on column comunidad.aporte.nivel is '0 es la publicación, 1 una respuesta a ella y 2 la respuesta a una respuesta. Más hondo no se lee en un celular.';
comment on column comunidad.aporte.raiz_id is 'La publicación del hilo. En la publicación, su propio id.';
comment on column comunidad.aporte.padre_id is 'A qué responde: la publicación o una respuesta del primer nivel. Vacío en la publicación.';
comment on column comunidad.aporte.nivel_del_padre is 'El nivel del padre, copiado para que la clave foránea compruebe que está un nivel arriba.';
comment on column comunidad.aporte.pais_codigo is 'País del hilo: de él salen sus espacios, sus ajustes y su apertura.';
comment on column comunidad.aporte.espacio_codigo is 'El espacio de la publicación. Vacío en las respuestas.';
comment on column comunidad.aporte.espacio_tipo_codigo is 'El tipo de ese espacio, copiado para que la clave foránea lo compruebe.';
comment on column comunidad.aporte.segundo_espacio_codigo is 'El espacio de un rubro, si la publicación va también ahí. Solo junto a un tema, y nunca en lo sin firma.';
comment on column comunidad.aporte.segundo_espacio_tipo_codigo is 'El tipo del segundo espacio: siempre rubro.';
comment on column comunidad.aporte.autoria_codigo is 'perfil: firmado con un perfil. sin_firma: una publicación sin firma. quien_pregunto: quien publicó sin firma responde en su hilo. equipo: el equipo de Coddvisor. guia: una pregunta copiada de una guía, con la firma que mostraba el sitio.';
comment on column comunidad.aporte.perfil_id is 'El perfil que firmó, solo si la autoría es perfil.';
comment on column comunidad.aporte.firma_de_guia_nombre is '[personal] El nombre con que se presentó en la guía quien preguntó, tal como lo muestra la página del sitio. Vacío si preguntó sin firma o si no es de una guía.';
comment on column comunidad.aporte.firma_de_guia_rol_codigo is '[personal] Su rol, tal como lo muestra la página del sitio. Solo en lo copiado de una guía.';
comment on column comunidad.aporte.firma_de_guia_rubro_codigo is '[personal] Su rubro, tal como lo muestra la página del sitio. Solo en lo copiado de una guía.';
comment on column comunidad.aporte.firma_de_guia_region_codigo is '[personal] Su región, tal como la muestra la página del sitio. Solo en lo copiado de una guía.';
comment on column comunidad.aporte.firma_de_guia_tamano_codigo is '[personal] Su tamaño, solo si la página del sitio lo muestra. Solo en lo copiado de una guía.';
comment on column comunidad.aporte.tambien_en_la_guia is 'Cuántos tocaron «A mí también me pasa» en la guía. Solo en lo copiado de una guía. Nunca suma a «Me sirvió»: no tiene marcas detrás.';
comment on column comunidad.aporte.texto is '[personal] Lo que escribió: texto simple, sin enlaces. Su largo lo dicen los ajustes del país.';
comment on column comunidad.aporte.busqueda is '[personal] Las palabras de la publicación para la búsqueda, sin tildes y llevadas a su raíz. La calcula la base. Vacía en las respuestas.';
comment on column comunidad.aporte.origen_codigo is 'comunidad: lo escribió una persona. guia: se copió de una guía del sitio. contenido_inicial: una pregunta de ejemplo con que abre la comunidad.';
comment on column comunidad.aporte.origen_clave is 'La clave de lo cargado: el id de la pregunta en el sitio, o el código de la pregunta de ejemplo (planilla-01). Vacía en lo que escribió una persona.';
comment on column comunidad.aporte.guia_codigo is 'La guía de donde viene lo cargado. Vacía en lo que escribió una persona.';
comment on column comunidad.aporte.fecha_guia_verificada is 'La fecha en que el equipo verificó la guía de esa respuesta. Vacía en lo que escribió una persona.';
comment on column comunidad.aporte.publicado_en is 'Cuándo se vio por primera vez. En lo sin firma, la hora de su tanda, no la de cuando se escribió.';
comment on column comunidad.aporte.retirado_en is 'Cuándo su autor lo retiró. Queda «El autor retiró este texto», y las respuestas de los demás siguen. Vacío mientras está en circulación.';
comment on column comunidad.aporte.creado_en is 'Cuándo se escribió esta fila. Lo pone la base.';
comment on column comunidad.aporte.creado_por is 'Vacío: lo escriben las puertas de la comunidad, que no abren ningún negocio.';
comment on column comunidad.aporte.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.aporte.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.aporte.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.aporte', 'comun');

-- La respuesta que resolvió cada pregunta. Una fila por pregunta, que nace con
-- la primera elección.
create table comunidad.respuesta_elegida (
  id uuid primary key,
  tipo_codigo text not null check (tipo_codigo = 'pregunta'),
  respuesta_id uuid,
  nivel_de_la_respuesta smallint check (nivel_de_la_respuesta = 1),
  elegida_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- Se elige solo en una pregunta, y solo una respuesta del primer nivel de su hilo.
  constraint respuesta_elegida_pregunta_fk foreign key (id, tipo_codigo) references comunidad.aporte (id, tipo_codigo),
  constraint respuesta_elegida_respuesta_fk foreign key (respuesta_id, id, nivel_de_la_respuesta)
    references comunidad.aporte (id, raiz_id, nivel),
  constraint respuesta_elegida_completa check ((respuesta_id is null) = (nivel_de_la_respuesta is null)
    and (respuesta_id is null) = (elegida_en is null))
);

comment on table comunidad.respuesta_elegida is 'La respuesta que resolvió cada pregunta, elegida por quien preguntó. Una fila por pregunta. La escriben solo las puertas de la comunidad.';
comment on column comunidad.respuesta_elegida.id is 'La pregunta: el mismo id de su aporte.';
comment on column comunidad.respuesta_elegida.tipo_codigo is 'Siempre pregunta: la clave foránea exige que se elija solo en una pregunta.';
comment on column comunidad.respuesta_elegida.respuesta_id is 'La respuesta elegida, del primer nivel del mismo hilo. Vacía si quien preguntó la quitó o si salió de circulación.';
comment on column comunidad.respuesta_elegida.nivel_de_la_respuesta is 'Siempre 1 cuando hay respuesta: la clave foránea exige que sea del primer nivel.';
comment on column comunidad.respuesta_elegida.elegida_en is 'Cuándo se eligió. Vacío si no hay respuesta elegida.';
comment on column comunidad.respuesta_elegida.creado_en is 'Cuándo se eligió por primera vez. Lo pone la base.';
comment on column comunidad.respuesta_elegida.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.respuesta_elegida.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.respuesta_elegida.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.respuesta_elegida.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.respuesta_elegida', 'comun');

-- Lo que ordenan las tres vistas, por hilo y por espacio donde se ve. Es una
-- proyección: la mueven las puertas en la misma transacción que la respuesta,
-- la marca o el retiro, y comunidad.reconstruir_hilos la rehace.
create table comunidad.hilo (
  id uuid primary key,
  raiz_id uuid not null,
  pais_codigo text not null,
  espacio_codigo text not null,
  es_principal boolean not null,
  tipo_codigo text not null check (tipo_codigo in ('pregunta', 'corto')),
  publicado_en timestamptz not null,
  respuestas integer not null check (respuestas >= 0),
  personas integer not null check (personas >= 0),
  puntaje bigint not null,
  esta_en_circulacion boolean not null,
  esta_sin_responder boolean generated always as (tipo_codigo = 'pregunta' and respuestas = 0) stored,
  ultima_respuesta_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint hilo_por_espacio unique (raiz_id, espacio_codigo),
  constraint hilo_raiz_fk foreign key (raiz_id, pais_codigo) references comunidad.aporte (id, pais_codigo),
  constraint hilo_tipo_fk foreign key (raiz_id, tipo_codigo) references comunidad.aporte (id, tipo_codigo),
  constraint hilo_espacio_fk foreign key (pais_codigo, espacio_codigo) references comunidad.espacio (pais_codigo, codigo)
);

-- Una sola fila principal por hilo: las vistas de todo el país leen solo esa.
create unique index hilo_un_principal on comunidad.hilo (raiz_id) where es_principal;
-- Las tres vistas, en todo el país y en cada espacio, por cursor.
create index hilo_lo_nuevo on comunidad.hilo (pais_codigo, publicado_en desc, raiz_id desc)
  where esta_en_circulacion and es_principal;
create index hilo_lo_nuevo_en_el_espacio on comunidad.hilo (pais_codigo, espacio_codigo, publicado_en desc, raiz_id desc)
  where esta_en_circulacion;
create index hilo_lo_que_mas_sirvio on comunidad.hilo (pais_codigo, puntaje desc, raiz_id desc)
  where esta_en_circulacion and es_principal;
create index hilo_lo_que_mas_sirvio_en_el_espacio on comunidad.hilo (pais_codigo, espacio_codigo, puntaje desc, raiz_id desc)
  where esta_en_circulacion;
create index hilo_sin_responder on comunidad.hilo (pais_codigo, publicado_en desc, raiz_id desc)
  where esta_en_circulacion and es_principal and esta_sin_responder;
create index hilo_sin_responder_en_el_espacio on comunidad.hilo (pais_codigo, espacio_codigo, publicado_en desc, raiz_id desc)
  where esta_en_circulacion and esta_sin_responder;

comment on table comunidad.hilo is 'Lo que ordenan las listas, por hilo y por espacio donde se ve (uno o dos). Es una proyección: la mueven las puertas en la misma transacción que la respuesta, la marca o el retiro, y comunidad.reconstruir_hilos la rehace.';
comment on column comunidad.hilo.id is 'Identificador de la fila (UUID versión 8), sacado del hilo y su espacio: la misma combinación da siempre el mismo id.';
comment on column comunidad.hilo.raiz_id is 'La publicación del hilo.';
comment on column comunidad.hilo.pais_codigo is 'País del hilo.';
comment on column comunidad.hilo.espacio_codigo is 'El espacio donde se ve en esta fila.';
comment on column comunidad.hilo.es_principal is 'Si es el espacio principal de la publicación. Las listas de todo el país leen solo esta fila, para no mostrar un hilo dos veces.';
comment on column comunidad.hilo.tipo_codigo is 'pregunta o corto, el de la publicación.';
comment on column comunidad.hilo.publicado_en is 'Cuándo se publicó: ordena «Lo nuevo» y «Sin responder».';
comment on column comunidad.hilo.respuestas is 'Cuántas respuestas del primer nivel de otros tiene en circulación. Lo que responde quien preguntó no cuenta.';
comment on column comunidad.hilo.personas is 'A cuántas personas les sirvió algo del hilo. Cuenta personas, no marcas.';
comment on column comunidad.hilo.puntaje is 'El orden de «Lo que más sirvió»: diez veces más personas valen tantos días de novedad (ajuste dias_por_decena_de_puntaje). Cambia solo cuando alguien marca.';
comment on column comunidad.hilo.esta_en_circulacion is 'Si la publicación sigue en circulación. Fuera de circulación no sale en las listas.';
comment on column comunidad.hilo.esta_sin_responder is 'Si es una pregunta sin respuestas de otros. La calcula la base.';
comment on column comunidad.hilo.ultima_respuesta_en is 'La última vez que alguien respondió en el hilo, también quien preguntó. Vacío si nadie respondió.';
comment on column comunidad.hilo.creado_en is 'Cuándo se puso en la lista. Lo pone la base.';
comment on column comunidad.hilo.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.hilo.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.hilo.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.hilo.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.hilo', 'comun');

-- A cuántas personas les sirvió cada publicación y cada respuesta. Ordena las
-- respuestas de un hilo: lo que sirve sube. Va aparte del aporte para que una
-- marca no cambie la versión de lo que alguien escribió.
create table comunidad.conteo_de_aporte (
  id uuid primary key references comunidad.aporte (id),
  personas integer not null check (personas >= 0),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null
);

comment on table comunidad.conteo_de_aporte is 'A cuántas personas les sirvió cada publicación y cada respuesta. Es una proyección de las marcas: la mueve comunidad.marcar y la rehace comunidad.reconstruir_hilos. Nace con la primera marca.';
comment on column comunidad.conteo_de_aporte.id is 'El aporte: el mismo id de su fila en comunidad.aporte.';
comment on column comunidad.conteo_de_aporte.personas is 'Cuántas personas lo marcaron «Me sirvió» y no lo desmarcaron.';
comment on column comunidad.conteo_de_aporte.creado_en is 'Cuándo se marcó por primera vez. Lo pone la base.';
comment on column comunidad.conteo_de_aporte.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.conteo_de_aporte.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.conteo_de_aporte.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.conteo_de_aporte.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.conteo_de_aporte', 'comun');

-- ---------------------------------------------------------------------------
-- Lo reservado: tablas de control que la aplicación no lee
-- ---------------------------------------------------------------------------
-- Ninguna apunta con clave foránea a una tabla común ni a un catálogo (BD-03):
-- lo que necesitan de ahí lo comprueba la puerta, que lee sin trabar.

-- Una fila por cuenta que participa. Toda puerta que escribe por la cuenta la
-- traba primero: así olvidar y lo que la persona hace se ponen en fila.
create table comunidad.participante (
  cuenta_id uuid primary key references control.cuenta (id),
  marcador_id uuid not null unique,
  numero_de_olvidos integer not null check (numero_de_olvidos >= 0),
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint participante_olvidado check ((numero_de_olvidos = 0) = (olvidado_en is null))
);

comment on table comunidad.participante is 'Una fila por cuenta que participa en la comunidad: el número al azar con que se guardan sus marcas y cuántas veces pidió que la olviden. Toda puerta que escribe por la cuenta la traba primero. La aplicación no la puede leer.';
comment on column comunidad.participante.cuenta_id is 'La cuenta de la persona.';
comment on column comunidad.participante.marcador_id is 'El número al azar con que se guardan sus marcas, nunca su cuenta. Lo sortea la base y el servicio no lo ve. Al olvidarla cambia por otro: sus marcas siguen contando, sin nada que las una a ella.';
comment on column comunidad.participante.numero_de_olvidos is 'Cuántas veces pidió que la olviden. Lo sin firma escrito con un número menor tiene su lazo bloqueado.';
comment on column comunidad.participante.olvidado_en is 'La última vez que pidió que la olviden. Vacío si nunca lo pidió.';
comment on column comunidad.participante.creado_en is 'Cuándo participó por primera vez. Lo pone la base, y nadie más que las puertas lo lee.';
comment on column comunidad.participante.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.participante.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.participante.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.participante.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.participante', 'control');
create trigger sello before insert or update on comunidad.participante
  for each row execute function nucleo.sellar_fila();

-- Lo reservado de lo que se publica sin firma: una fila por publicación y por
-- cada respuesta de «Quien preguntó».
create table comunidad.sin_firma (
  id uuid primary key,
  cuenta_id uuid references control.cuenta (id),
  lazo_borrado_en timestamptz,
  olvidos_de_la_cuenta integer not null check (olvidos_de_la_cuenta >= 0),
  publicacion_id uuid references comunidad.sin_firma (id),
  huella_de_la_llave bytea check (octet_length(huella_de_la_llave) = 32),
  tipo_codigo text not null check (tipo_codigo in ('pregunta', 'corto', 'respuesta')),
  pais_codigo text not null,
  espacio_codigo text,
  padre_id uuid,
  caso_rubro_codigo text,
  caso_region_codigo text,
  caso_tamano_codigo text,
  caso_escalon_codigo text,
  texto text check (char_length(texto) between 1 and 10000),
  tanda_en timestamptz not null,
  aporte_id uuid,
  publicado_en timestamptz,
  anulado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- La publicación lleva la llave, su tema y su caso; la respuesta, su padre y
  -- la fila de su publicación, que guarda la llave.
  constraint sin_firma_publicacion_o_respuesta check (
    (tipo_codigo = 'respuesta' and publicacion_id is not null and padre_id is not null
      and huella_de_la_llave is null and espacio_codigo is null
      and caso_rubro_codigo is null and caso_region_codigo is null and caso_tamano_codigo is null
      and caso_escalon_codigo is null)
    or (tipo_codigo <> 'respuesta' and publicacion_id is null and padre_id is null
      and huella_de_la_llave is not null and espacio_codigo is not null)),
  -- Espera, sale o no sale: una sola cosa. Sale en su tanda, con su fila
  -- pública. El texto vive aquí solo mientras espera.
  constraint sin_firma_sale_con_su_aporte check ((aporte_id is null) = (publicado_en is null)),
  constraint sin_firma_sale_o_no_sale check (publicado_en is null or anulado_en is null),
  constraint sin_firma_sale_en_su_tanda check (publicado_en is null or publicado_en = tanda_en),
  constraint sin_firma_texto_mientras_espera check ((texto is not null) = (publicado_en is null and anulado_en is null)),
  -- El escalón del caso se guarda al salir.
  constraint sin_firma_escalon_al_salir check (caso_escalon_codigo is null or publicado_en is not null),
  -- Pierde la cuenta solo cuando se borra el lazo, al vencer su plazo legal.
  constraint sin_firma_lazo check ((cuenta_id is null) = (lazo_borrado_en is not null))
);

create unique index sin_firma_por_llave on comunidad.sin_firma (huella_de_la_llave) where huella_de_la_llave is not null;
create unique index sin_firma_por_aporte on comunidad.sin_firma (aporte_id) where aporte_id is not null;
create index sin_firma_de_la_publicacion on comunidad.sin_firma (publicacion_id) where publicacion_id is not null;
create index sin_firma_que_espera on comunidad.sin_firma (tanda_en, id) where publicado_en is null and anulado_en is null;

alter table comunidad.sin_firma alter column cuenta_id set statistics 0;
alter table comunidad.sin_firma alter column huella_de_la_llave set statistics 0;
alter table comunidad.sin_firma alter column caso_rubro_codigo set statistics 0;
alter table comunidad.sin_firma alter column caso_region_codigo set statistics 0;
alter table comunidad.sin_firma alter column caso_tamano_codigo set statistics 0;
alter table comunidad.sin_firma alter column texto set statistics 0;

comment on table comunidad.sin_firma is 'Lo reservado de lo que se publica sin firma: quién lo escribió, la huella de su llave, su caso y, mientras espera su tanda, su texto. La aplicación no la puede leer: la escriben y la leen solo las puertas de la comunidad.';
comment on column comunidad.sin_firma.id is 'Identificador de la fila reservada (UUID versión 7), creado por el servicio. Nunca se muestra: el id público sale de él.';
comment on column comunidad.sin_firma.cuenta_id is '[personal] La cuenta que lo escribió. Es el lazo: solo sale ante la orden de un juez, y se borra al vencer el plazo legal (decisión N7).';
comment on column comunidad.sin_firma.lazo_borrado_en is 'Cuándo se borró el lazo con la cuenta, al vencer su plazo legal. Vacío mientras el lazo existe.';
comment on column comunidad.sin_firma.olvidos_de_la_cuenta is 'Cuántas veces había pedido la persona que la olviden cuando lo escribió. Si ya pidió más, el lazo está bloqueado: nadie lo usa y no sale.';
comment on column comunidad.sin_firma.publicacion_id is 'En una respuesta de «Quien preguntó», la fila reservada de su publicación, que guarda la llave. Vacío en la publicación.';
comment on column comunidad.sin_firma.huella_de_la_llave is '[personal] La huella SHA-256 de la llave que inventó el navegador de la autora. Solo en la publicación. Con la llave, la autora elige la respuesta, responde y retira su texto.';
comment on column comunidad.sin_firma.tipo_codigo is 'pregunta o corto en la publicación; respuesta en lo que responde quien preguntó.';
comment on column comunidad.sin_firma.pais_codigo is 'País de la publicación, o del hilo de la respuesta. Lo comprueba la puerta: no hay clave foránea hacia los catálogos (BD-03).';
comment on column comunidad.sin_firma.espacio_codigo is 'El tema de la publicación. Vacío en las respuestas.';
comment on column comunidad.sin_firma.padre_id is 'En una respuesta, el aporte público al que responde. Vacío en la publicación.';
comment on column comunidad.sin_firma.caso_rubro_codigo is '[personal] El rubro del caso que contó la autora, si lo contó. Se muestra achicado, por comunidad.caso_de.';
comment on column comunidad.sin_firma.caso_region_codigo is '[personal] La región del caso, de su mismo país, si la contó. Se muestra achicada.';
comment on column comunidad.sin_firma.caso_tamano_codigo is '[personal] El tamaño del caso, si lo contó. Se muestra achicado, y un tamaño que no es visible nunca.';
comment on column comunidad.sin_firma.caso_escalon_codigo is 'El escalón con que se mostró el caso al salir. Después solo puede achicarse, nunca afinarse. Vacío si no hay caso o si ninguno alcanzaba.';
comment on column comunidad.sin_firma.texto is '[personal] El texto mientras espera su tanda. Al salir pasa a su fila pública y se vacía aquí; si no sale, también se vacía.';
comment on column comunidad.sin_firma.tanda_en is 'La tanda en que sale: la espera más un tramo al azar, de los ajustes del país, llevada a la tanda siguiente.';
comment on column comunidad.sin_firma.aporte_id is 'Su fila pública, cuando salió. Vacío mientras espera o si no sale.';
comment on column comunidad.sin_firma.publicado_en is 'Cuándo salió: la hora de su tanda. Vacío mientras espera o si no sale.';
comment on column comunidad.sin_firma.anulado_en is 'Cuándo se decidió que no sale: la autora lo retiró antes, pidió que la olviden, o su hilo o su padre salieron de circulación.';
comment on column comunidad.sin_firma.creado_en is 'Cuándo se escribió. Lo pone la base, y nadie más que las puertas lo lee.';
comment on column comunidad.sin_firma.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.sin_firma.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.sin_firma.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.sin_firma.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.sin_firma', 'control');
create trigger sello before insert or update on comunidad.sin_firma
  for each row execute function nucleo.sellar_fila();

-- Qué marcó «Me sirvió» cada persona, por su número al azar.
create table comunidad.marca (
  marcador_id uuid not null,
  aporte_id uuid not null,
  raiz_id uuid not null,
  esta_marcada boolean not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (marcador_id, aporte_id)
);

comment on table comunidad.marca is 'Qué marcó «Me sirvió» cada persona, guardado con su número al azar y nunca con su cuenta. La aplicación no la puede leer: lo que cada persona marca dice qué problemas tiene su negocio. Desmarcar no borra: cambia la marca.';
comment on column comunidad.marca.marcador_id is 'El número al azar de la persona (comunidad.participante). Después de olvidarla ya nada lo une a ella.';
comment on column comunidad.marca.aporte_id is 'Lo que marcó. Lo comprueba la puerta: no hay clave foránea hacia lo común (BD-03).';
comment on column comunidad.marca.raiz_id is 'El hilo de lo que marcó, para contar personas por hilo.';
comment on column comunidad.marca.esta_marcada is 'Si sigue marcada.';
comment on column comunidad.marca.creado_en is 'Cuándo marcó por primera vez. Lo pone la base.';
comment on column comunidad.marca.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.marca.actualizado_en is 'La última vez que marcó o desmarcó. Lo pone la base.';
comment on column comunidad.marca.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.marca.version is 'Sube en cada cambio.';

select nucleo.preparar_tabla('comunidad.marca', 'control');
create trigger sello before insert or update on comunidad.marca
  for each row execute function nucleo.sellar_fila();

-- Cuántas marcas vivas tiene cada persona en cada hilo: cuando pasa de 0 a 1,
-- el hilo suma una persona; de 1 a 0, la resta.
create table comunidad.marca_en_hilo (
  marcador_id uuid not null,
  raiz_id uuid not null,
  marcas integer not null check (marcas >= 0),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (marcador_id, raiz_id)
);

comment on table comunidad.marca_en_hilo is 'Cuántas marcas vivas tiene cada persona, por su número al azar, en cada hilo. Así el hilo cuenta personas y no marcas. La aplicación no la puede leer.';
comment on column comunidad.marca_en_hilo.marcador_id is 'El número al azar de la persona.';
comment on column comunidad.marca_en_hilo.raiz_id is 'El hilo donde marcó: el id de su publicación.';
comment on column comunidad.marca_en_hilo.marcas is 'Cuántas marcas vivas tiene la persona en el hilo.';
comment on column comunidad.marca_en_hilo.creado_en is 'Cuándo marcó por primera vez en el hilo. Lo pone la base.';
comment on column comunidad.marca_en_hilo.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.marca_en_hilo.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.marca_en_hilo.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.marca_en_hilo.version is 'Sube en cada cambio.';

select nucleo.preparar_tabla('comunidad.marca_en_hilo', 'control');
create trigger sello before insert or update on comunidad.marca_en_hilo
  for each row execute function nucleo.sellar_fila();

-- ---------------------------------------------------------------------------
-- Los números con que nace la etapa (sección 13)
-- ---------------------------------------------------------------------------
insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values
  -- Lo sin firma sale entre 30 minutos y 3 horas después, en tandas: la espera,
  -- más un tramo al azar, llevada a la tanda siguiente (decisión de la fundadora
  -- del 28-nov-2026).
  ('PE', 'sin_firma_espera_minutos', '2026-11-28 00:00:00-05', 30),
  ('PE', 'sin_firma_tramo_minutos', '2026-11-28 00:00:00-05', 120),
  ('PE', 'sin_firma_tanda_minutos', '2026-11-28 00:00:00-05', 30),
  -- Cada cuántos días de antigüedad un hilo necesita diez veces más personas
  -- para quedar igual de arriba en «Lo que más sirvió».
  ('PE', 'dias_por_decena_de_puntaje', '2026-11-28 00:00:00-05', 3),
  -- Los largos, en letras. Las preguntas del sitio tienen hasta 600, y sus
  -- respuestas del equipo hasta 3000.
  ('PE', 'largo_maximo_pregunta', '2026-11-28 00:00:00-05', 1000),
  ('PE', 'largo_maximo_corto', '2026-11-28 00:00:00-05', 500),
  ('PE', 'largo_maximo_respuesta', '2026-11-28 00:00:00-05', 3000),
  ('PE', 'largo_minimo', '2026-11-28 00:00:00-05', 10);

-- ---------------------------------------------------------------------------
-- Piezas que solo leen o calculan
-- ---------------------------------------------------------------------------
-- No corren con los permisos de su dueño: cada una lee con los permisos de
-- quien la llama.

-- Si la comunidad de un país se puede leer ahora. Sin fila, no.
create function comunidad.permite_leer(p_pais text) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select coalesce((select a.permite_leer from comunidad.apertura a
                   where a.pais_codigo = p_pais and a.vigente_desde_en <= now()
                   order by a.vigente_desde_en desc limit 1), false)
$$;

comment on function comunidad.permite_leer(text) is 'Si la comunidad de un país se puede leer ahora, según la fila de comunidad.apertura que rige. Sin fila, no.';

-- Si las personas pueden escribir ahora en la comunidad de un país. Sin fila, no.
create function comunidad.permite_escribir(p_pais text) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select coalesce((select a.permite_escribir from comunidad.apertura a
                   where a.pais_codigo = p_pais and a.vigente_desde_en <= now()
                   order by a.vigente_desde_en desc limit 1), false)
$$;

comment on function comunidad.permite_escribir(text) is 'Si las personas pueden escribir ahora en la comunidad de un país, según la fila de comunidad.apertura que rige. Sin fila, no.';

-- El puntaje de «Lo que más sirvió», entero para no usar decimales sueltos
-- (BD-07): cada tantos días de antigüedad, un hilo necesita diez veces más
-- personas para quedar igual de arriba. Una persona ya cuenta: se suma uno
-- antes de sacar el logaritmo.
create function comunidad.puntaje(p_personas integer, p_publicado_en timestamptz, p_dias integer) returns bigint
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select (floor(log((greatest(p_personas, 0) + 1)::numeric) * 1000000)
          + floor(extract(epoch from p_publicado_en) * 1000000 / (p_dias * 86400)))::bigint
$$;

comment on function comunidad.puntaje(integer, timestamptz, integer) is 'El puntaje de «Lo que más sirvió»: el logaritmo de las personas más uno, en millonésimas, más los días de novedad divididos por los días del ajuste. Diez veces más personas valen tantos días.';

-- El id de la fila de un hilo en un espacio: la misma combinación da siempre
-- el mismo, así dos puertas a la vez tocan la misma fila.
create function comunidad.id_de_hilo(p_raiz uuid, p_espacio text) returns uuid
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select encode(set_byte(set_byte(substr(h, 1, 16), 6, (get_byte(h, 6) & 15) | 128), 8, (get_byte(h, 8) & 63) | 128), 'hex')::uuid
  from (select sha256(convert_to('comunidad.hilo/1|', 'UTF8') || uuid_send(p_raiz) || convert_to('|' || p_espacio, 'UTF8')) as h) x
$$;

comment on function comunidad.id_de_hilo(uuid, text) is 'El id de la fila de un hilo en un espacio: un UUID versión 8 sacado del hilo y del espacio.';

-- El id público de lo sin firma: sale del id de su fila reservada, que solo
-- conocen las puertas, y no lleva la hora en que se escribió.
create function comunidad.id_publico_de_sin_firma(p_sin_firma uuid) returns uuid
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select encode(set_byte(set_byte(substr(h, 1, 16), 6, (get_byte(h, 6) & 15) | 128), 8, (get_byte(h, 8) & 63) | 128), 'hex')::uuid
  from (select sha256(convert_to('comunidad.aporte/sin_firma/1|', 'UTF8') || uuid_send(p_sin_firma)) as h) x
$$;

comment on function comunidad.id_publico_de_sin_firma(uuid) is 'El id público de algo sin firma: un UUID versión 8 sacado del id de su fila reservada. No dice cuándo se escribió.';

-- Si un aporte salió de circulación. Hoy, si su autor lo retiró. La etapa 4 le
-- suma lo oculto y lo retirado por orden legal, cambiando esta función y
-- comunidad.sacar_de_circulacion, las únicas que lo deciden.
create function comunidad.fuera_de_circulacion(p_aporte comunidad.aporte) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select (p_aporte).retirado_en is not null $$;

comment on function comunidad.fuera_de_circulacion(comunidad.aporte) is 'Si un aporte salió de circulación: hoy, si su autor lo retiró. Es la única que lo decide al leer.';

-- Si una respuesta cuenta como respuesta de otros, para «Sin responder» y para
-- el total: del primer nivel, y no de quien preguntó, ni con su perfil ni sin
-- firma. Se decide por la autoría, nunca por la cuenta reservada: la autora de
-- algo sin firma que responde con su perfil cuenta como otra persona.
create function comunidad.cuenta_como_respuesta(p_respuesta comunidad.aporte, p_raiz comunidad.aporte) returns boolean
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select (p_respuesta).nivel = 1
     and (p_respuesta).autoria_codigo <> 'quien_pregunto'
     and not ((p_raiz).autoria_codigo = 'perfil' and (p_respuesta).autoria_codigo = 'perfil'
              and (p_respuesta).perfil_id = (p_raiz).perfil_id)
$$;

comment on function comunidad.cuenta_como_respuesta(comunidad.aporte, comunidad.aporte) is 'Si una respuesta cuenta como de otros: del primer nivel y no de quien preguntó. Se decide por la autoría, nunca por la cuenta reservada.';

-- El escalón con que se muestra un caso: el primero, desde un orden, cuya
-- combinación comparten ahora al menos el mínimo de perfiles vivos. Vacío si no
-- hay caso o si ninguno alcanza.
create function comunidad.escalon_del_caso(p_pais text, p_rubro text, p_region text, p_tamano text, p_desde smallint) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select c.escalon_codigo
  from comunidad.combinaciones(p_pais, p_rubro, p_region, p_tamano) c
  join comunidad.conteo_descripcion n on n.id = c.conteo_id
  where (p_rubro is not null or p_region is not null or p_tamano is not null)
    and c.orden >= coalesce(p_desde, 0)
    and comunidad.queda_abierta(n.perfiles,
          comunidad.ajuste_vigente(p_pais, 'descripcion_minimo'),
          comunidad.ajuste_vigente(p_pais, 'descripcion_margen'),
          n.esta_abierta, n.cerrada_en)
  order by c.orden, c.escalon_codigo
  limit 1
$$;

comment on function comunidad.escalon_del_caso(text, text, text, text, smallint) is 'El escalón con que se muestra el caso de algo sin firma: el primero, desde un orden, cuya combinación comparten al menos el mínimo de perfiles vivos. Vacío si no hay caso o si ninguno alcanza.';

-- ---------------------------------------------------------------------------
-- Piezas internas de las puertas
-- ---------------------------------------------------------------------------
-- Las usan las puertas, que corren como coddvisor_comunidad. La aplicación no
-- las puede ejecutar.

-- El perfil vivo de una cuenta, leído sin trabarlo: Postgres anota quién trabó
-- cada fila, y una fila del perfil trabada por una puerta sin firma diría quién
-- la escribió.
create function comunidad.perfil_vivo(p_cuenta uuid) returns comunidad.perfil
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.perfil;
begin
  select * into v from comunidad.perfil p where p.cuenta_id = p_cuenta and p.archivado_en is null;
  if not found then
    raise exception 'sin_perfil' using errcode = 'CV310';
  end if;
  return v;
end
$$;

comment on function comunidad.perfil_vivo(uuid) is 'El perfil vivo de una cuenta, leído sin trabarlo, o el error sin_perfil (CV310).';

-- Que el tipo exista y el texto tenga el largo de los ajustes de su país y no
-- traiga una dirección web.
create function comunidad.exigir_texto(p_pais text, p_tipo text, p_texto text) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_minimo integer;
  v_maximo integer;
begin
  if p_tipo is null or p_tipo not in ('pregunta', 'corto', 'respuesta') then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
  v_minimo := comunidad.ajuste_vigente(p_pais, 'largo_minimo');
  v_maximo := comunidad.ajuste_vigente(p_pais, 'largo_maximo_' || p_tipo);
  if v_minimo is null or v_maximo is null then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  if p_texto is null or char_length(btrim(p_texto)) < v_minimo or char_length(p_texto) > v_maximo
     or p_texto ~* '(https?://|www\.)' then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
end
$$;

comment on function comunidad.exigir_texto(text, text, text) is 'Exige que el tipo exista y que el texto tenga el largo de los ajustes de su país, sin direcciones web. Si no, texto_invalido (CV312); sin ajuste, ajuste_faltante (CV306).';

-- El tipo de un espacio vivo de ese país, o error.
create function comunidad.tipo_de_espacio(p_pais text, p_espacio text) returns text
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tipo text;
begin
  select e.tipo_codigo into v_tipo from comunidad.espacio e
  where e.pais_codigo = p_pais and e.codigo = p_espacio and e.archivado_en is null;
  if v_tipo is null then
    raise exception 'espacio_invalido' using errcode = 'CV311';
  end if;
  return v_tipo;
end
$$;

comment on function comunidad.tipo_de_espacio(text, text) is 'El tipo de un espacio vivo de ese país, o el error espacio_invalido (CV311).';

-- La tanda en que sale algo sin firma escrito ahora: la espera, más un tramo
-- al azar, llevada a la tanda siguiente. Las tandas caen a una hora fija.
create function comunidad.hora_de_salida(p_pais text) returns timestamptz
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_espera integer := comunidad.ajuste_vigente(p_pais, 'sin_firma_espera_minutos');
  v_tramo integer := comunidad.ajuste_vigente(p_pais, 'sin_firma_tramo_minutos');
  v_tanda integer := comunidad.ajuste_vigente(p_pais, 'sin_firma_tanda_minutos');
  v_desde numeric;
begin
  if v_espera is null or v_tramo is null or v_tanda is null or v_tanda <= 0 then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  v_desde := extract(epoch from now()) + v_espera * 60 + floor(random() * (v_tramo * 60 + 1))::numeric;
  return to_timestamp((ceil(v_desde / (v_tanda * 60)) * (v_tanda * 60))::double precision);
end
$$;

comment on function comunidad.hora_de_salida(text) is 'La tanda en que sale algo sin firma escrito ahora: la espera y un tramo al azar de los ajustes del país, llevados a la tanda siguiente, que cae a una hora fija.';

-- La fila de participante de una cuenta, trabada: la crea si no existe. Toda
-- puerta que escribe por la cuenta la traba antes que cualquier otra fila.
create function comunidad.trabar_participante(p_cuenta uuid) returns comunidad.participante
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.participante;
begin
  insert into comunidad.participante (cuenta_id, marcador_id, numero_de_olvidos)
  values (p_cuenta, gen_random_uuid(), 0)
  on conflict (cuenta_id) do nothing;
  select * into v from comunidad.participante pa where pa.cuenta_id = p_cuenta for update;
  return v;
end
$$;

comment on function comunidad.trabar_participante(uuid) is 'Traba la fila de participante de una cuenta, y la crea con un número al azar si no existe. Va antes que cualquier otra fila.';

-- Pone un hilo nuevo en sus listas: una fila en su espacio y otra en el segundo.
create function comunidad.poner_en_las_listas(p_raiz comunidad.aporte) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_dias integer := comunidad.ajuste_vigente(p_raiz.pais_codigo, 'dias_por_decena_de_puntaje');
begin
  if v_dias is null or v_dias <= 0 then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  insert into comunidad.hilo (id, raiz_id, pais_codigo, espacio_codigo, es_principal, tipo_codigo, publicado_en,
                              respuestas, personas, puntaje, esta_en_circulacion)
  select comunidad.id_de_hilo(p_raiz.id, e.codigo), p_raiz.id, p_raiz.pais_codigo, e.codigo, e.es_principal,
         p_raiz.tipo_codigo, p_raiz.publicado_en, 0, 0, comunidad.puntaje(0, p_raiz.publicado_en, v_dias),
         not comunidad.fuera_de_circulacion(p_raiz)
  from (values (p_raiz.espacio_codigo, true), (p_raiz.segundo_espacio_codigo, false)) as e (codigo, es_principal)
  where e.codigo is not null
  order by 1;
end
$$;

comment on function comunidad.poner_en_las_listas(comunidad.aporte) is 'Pone una publicación nueva en las listas: una fila en su espacio y otra en el segundo, si lo tiene.';

-- Suma o resta una respuesta en todas las filas del hilo, y anota cuándo
-- respondió alguien. Las filas se tocan en el orden de su id.
create function comunidad.mover_respuestas(p_raiz uuid, p_cambio integer, p_cuando timestamptz) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v record;
begin
  for v in select h.id from comunidad.hilo h where h.raiz_id = p_raiz order by h.id loop
    update comunidad.hilo h
       set respuestas = greatest(h.respuestas + p_cambio, 0),
           ultima_respuesta_en = case when p_cuando is null then h.ultima_respuesta_en
                                      else greatest(coalesce(h.ultima_respuesta_en, p_cuando), p_cuando) end
     where h.id = v.id;
  end loop;
end
$$;

comment on function comunidad.mover_respuestas(uuid, integer, timestamptz) is 'Suma o resta respuestas en todas las filas de un hilo, y anota la última vez que alguien respondió. Toca las filas en el orden de su id.';

-- Mueve a cuántas personas les sirvió algo del hilo, y su puntaje, en todas
-- sus filas.
create function comunidad.mover_personas(p_raiz uuid, p_pais text, p_cambio integer) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v record;
  v_dias integer := comunidad.ajuste_vigente(p_pais, 'dias_por_decena_de_puntaje');
begin
  if v_dias is null or v_dias <= 0 then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  for v in select h.id from comunidad.hilo h where h.raiz_id = p_raiz order by h.id loop
    update comunidad.hilo h
       set personas = greatest(h.personas + p_cambio, 0),
           puntaje = comunidad.puntaje(greatest(h.personas + p_cambio, 0), h.publicado_en, v_dias)
     where h.id = v.id;
  end loop;
end
$$;

comment on function comunidad.mover_personas(uuid, text, integer) is 'Suma o resta personas a las que les sirvió algo del hilo, y rehace su puntaje, en todas sus filas.';

-- Lo que pasa cuando nace un aporte, venga de donde venga: la publicación entra
-- a las listas y la respuesta suma en su hilo. Todos los caminos que crean un
-- aporte la llaman. La etapa 3 suma aquí los avisos (sección 12).
create function comunidad.al_nacer_un_aporte(p_aporte comunidad.aporte) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_raiz comunidad.aporte;
begin
  if p_aporte.nivel = 0 then
    perform comunidad.poner_en_las_listas(p_aporte);
  else
    select * into v_raiz from comunidad.aporte a where a.id = p_aporte.raiz_id;
    perform comunidad.mover_respuestas(p_aporte.raiz_id,
      case when comunidad.cuenta_como_respuesta(p_aporte, v_raiz) then 1 else 0 end, p_aporte.publicado_en);
  end if;
end
$$;

comment on function comunidad.al_nacer_un_aporte(comunidad.aporte) is 'Lo que pasa cuando nace un aporte, venga de donde venga: la publicación entra a las listas y la respuesta suma en su hilo. Todos los caminos que crean un aporte la llaman.';

-- Pone o quita la respuesta elegida de una pregunta, ya revisado quién elige.
-- La respuesta: del primer nivel del mismo hilo, en circulación, que cuente como
-- de otros y que no sea de la cuenta que elige. Toda elección pasa por aquí,
-- también la que se quita al retirar la respuesta. La etapa 3 suma aquí sus
-- avisos (sección 12).
create function comunidad.poner_eleccion(p_pregunta comunidad.aporte, p_respuesta uuid, p_cuenta uuid) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_respuesta comunidad.aporte;
begin
  if p_respuesta is not null then
    select * into v_respuesta from comunidad.aporte a where a.id = p_respuesta;
    if not found or v_respuesta.raiz_id <> p_pregunta.id or v_respuesta.nivel <> 1
       or comunidad.fuera_de_circulacion(v_respuesta)
       or not comunidad.cuenta_como_respuesta(v_respuesta, p_pregunta)
       or (v_respuesta.autoria_codigo = 'perfil'
           and exists (select 1 from comunidad.perfil p where p.id = v_respuesta.perfil_id and p.cuenta_id = p_cuenta)) then
      raise exception 'respuesta_no_elegible' using errcode = 'CV317';
    end if;
  end if;
  insert into comunidad.respuesta_elegida as e (id, tipo_codigo, respuesta_id, nivel_de_la_respuesta, elegida_en)
  values (p_pregunta.id, 'pregunta', p_respuesta,
          case when p_respuesta is not null then 1 end, case when p_respuesta is not null then now() end)
  on conflict (id) do update
    set respuesta_id = excluded.respuesta_id, nivel_de_la_respuesta = excluded.nivel_de_la_respuesta, elegida_en = excluded.elegida_en
    where e.respuesta_id is distinct from excluded.respuesta_id;
end
$$;

comment on function comunidad.poner_eleccion(comunidad.aporte, uuid, uuid) is 'Pone o quita la respuesta elegida de una pregunta, ya revisado quién elige. Toda elección pasa por aquí.';

-- Saca un aporte de circulación: lo marca, apaga sus filas en las listas o
-- resta su respuesta, y quita la elección si era la respuesta elegida. Traba la
-- raíz del hilo para escribir: las puertas que responden, marcan o eligen la
-- traban para leer, así nunca queda algo retirado con una respuesta, una marca o
-- una elección nueva. Es la única que saca un aporte de circulación (aprendizaje
-- 10): hoy la usa el retiro; la etapa 4 la usará para ocultar y para lo retirado
-- por orden legal. Se puede repetir.
create function comunidad.sacar_de_circulacion(p_aporte uuid) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_raiz comunidad.aporte;
  v_fila record;
begin
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if not found then
    return;
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v.raiz_id for update;
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if comunidad.fuera_de_circulacion(v) then
    return;
  end if;

  update comunidad.aporte a set retirado_en = now() where a.id = p_aporte returning * into v;
  if v.nivel = 0 then
    for v_fila in select h.id from comunidad.hilo h where h.raiz_id = v.id order by h.id loop
      update comunidad.hilo h set esta_en_circulacion = false where h.id = v_fila.id;
    end loop;
  elsif comunidad.cuenta_como_respuesta(v, v_raiz) then
    perform comunidad.mover_respuestas(v.raiz_id, -1, null);
  end if;
  if exists (select 1 from comunidad.respuesta_elegida e where e.id = v.raiz_id and e.respuesta_id = v.id) then
    perform comunidad.poner_eleccion(v_raiz, null, null);
  end if;
end
$$;

comment on function comunidad.sacar_de_circulacion(uuid) is 'Saca un aporte de circulación: lo marca, apaga sus listas o resta su respuesta y quita la elección. Traba la raíz del hilo para escribir. Es la única que lo hace, y se puede repetir.';

-- Saca una fila reservada en su tanda, o decide que no sale: si la persona
-- pidió que la olviden después de escribirla, si el tema se archivó, o si el
-- hilo o el padre de la respuesta salieron de circulación. Se llama con la fila
-- trabada. Lee la fila de participante trabándola para leer: así un olvido en
-- curso termina antes.
create function comunidad.sacar_una(p comunidad.sin_firma) returns boolean
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_publicacion comunidad.sin_firma;
  v_raiz comunidad.aporte;
  v_padre comunidad.aporte;
  v_nuevo comunidad.aporte;
  v_id uuid := comunidad.id_publico_de_sin_firma(p.id);
  v_escalon text;
  v_sale boolean;
begin
  select * into v_participante from comunidad.participante pa where pa.cuenta_id = p.cuenta_id for share;
  v_sale := found and v_participante.numero_de_olvidos = p.olvidos_de_la_cuenta;

  if v_sale and p.tipo_codigo = 'respuesta' then
    select * into v_publicacion from comunidad.sin_firma s where s.id = p.publicacion_id;
    if v_publicacion.aporte_id is null then
      v_sale := false;
    else
      select * into v_raiz from comunidad.aporte a where a.id = v_publicacion.aporte_id for share;
      select * into v_padre from comunidad.aporte a where a.id = p.padre_id;
      v_sale := v_padre.id is not null and v_padre.raiz_id = v_raiz.id and v_padre.nivel < 2
                and not comunidad.fuera_de_circulacion(v_raiz) and not comunidad.fuera_de_circulacion(v_padre);
    end if;
  elsif v_sale then
    v_sale := exists (select 1 from comunidad.espacio e
                      where e.pais_codigo = p.pais_codigo and e.codigo = p.espacio_codigo
                        and e.tipo_codigo = 'tema' and e.archivado_en is null);
  end if;

  if not v_sale then
    update comunidad.sin_firma s set anulado_en = now(), texto = null where s.id = p.id;
    return false;
  end if;

  if p.tipo_codigo = 'respuesta' then
    insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo,
                                  autoria_codigo, texto, origen_codigo, publicado_en)
    values (v_id, 'respuesta', v_padre.nivel + 1, v_raiz.id, v_padre.id, v_padre.nivel, v_raiz.pais_codigo,
            'quien_pregunto', p.texto, 'comunidad', p.tanda_en)
    returning * into v_nuevo;
  else
    insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                  autoria_codigo, texto, origen_codigo, publicado_en)
    values (v_id, p.tipo_codigo, 0, v_id, p.pais_codigo, p.espacio_codigo, 'tema',
            'sin_firma', p.texto, 'comunidad', p.tanda_en)
    returning * into v_nuevo;
    v_escalon := comunidad.escalon_del_caso(p.pais_codigo, p.caso_rubro_codigo, p.caso_region_codigo, p.caso_tamano_codigo, null);
  end if;
  perform comunidad.al_nacer_un_aporte(v_nuevo);
  update comunidad.sin_firma s
     set aporte_id = v_id, publicado_en = p.tanda_en, texto = null, caso_escalon_codigo = v_escalon
   where s.id = p.id;
  return true;
end
$$;

comment on function comunidad.sacar_una(comunidad.sin_firma) is 'Saca una fila reservada en su tanda, con su fila pública y la hora de la tanda, o decide que no sale. Se llama con la fila trabada.';

-- ---------------------------------------------------------------------------
-- a. Publicar, con firma
-- ---------------------------------------------------------------------------
-- Una pregunta o algo corto, firmado con el perfil vivo de la cuenta, en un
-- espacio de su país y, si es un tema, también en el de un rubro. Se puede
-- repetir: el mismo id con lo mismo devuelve lo que ya está.
-- Firma «comunidad_publicar»: aporte, cuenta, tipo, espacio, segundo espacio
-- (vacío si no hay) y texto.
create function comunidad.publicar(p_aporte uuid, p_cuenta uuid, p_tipo text, p_espacio text, p_segundo_espacio text, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil;
  v_tipo_espacio text;
  v_tipo_segundo text;
  v_previo comunidad.aporte;
  v_nuevo comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_publicar',
    array[uuid_send(p_aporte), uuid_send(p_cuenta), convert_to(p_tipo, 'UTF8'), convert_to(p_espacio, 'UTF8'),
          coalesce(convert_to(p_segundo_espacio, 'UTF8'), ''::bytea), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.aporte a where a.id = p_aporte;
  if found then
    if v_previo.perfil_id is distinct from v_perfil.id or v_previo.nivel <> 0 or v_previo.texto <> p_texto then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return p_aporte;
  end if;

  if not comunidad.permite_escribir(v_perfil.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if p_tipo not in ('pregunta', 'corto') then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
  perform comunidad.exigir_texto(v_perfil.pais_codigo, p_tipo, p_texto);
  v_tipo_espacio := comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_espacio);
  if p_segundo_espacio is not null then
    v_tipo_segundo := comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_segundo_espacio);
    if v_tipo_espacio <> 'tema' or v_tipo_segundo <> 'rubro' then
      raise exception 'espacio_invalido' using errcode = 'CV311';
    end if;
  end if;

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, perfil_id, texto,
                                origen_codigo, publicado_en)
  values (p_aporte, p_tipo, 0, p_aporte, v_perfil.pais_codigo, p_espacio, v_tipo_espacio, p_segundo_espacio, v_tipo_segundo,
          'perfil', v_perfil.id, p_texto, 'comunidad', now())
  returning * into v_nuevo;
  perform comunidad.al_nacer_un_aporte(v_nuevo);
  return p_aporte;
end
$$;

comment on function comunidad.publicar(uuid, uuid, text, text, text, text, bigint, integer, bytea) is 'Puerta: publica una pregunta o algo corto firmado con el perfil vivo de la cuenta, y lo pone en las listas. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- b. Publicar sin firma
-- ---------------------------------------------------------------------------
-- Lo mismo, sin firma y solo en un tema: queda esperando su tanda en lo
-- reservado, y no toca ninguna fila que la aplicación lea. Quien lo escribe lo
-- ve enseguida con comunidad.mis_sin_firma; los demás, en su tanda. El caso es
-- opcional. La llave la inventa el navegador y aquí llega solo su huella. Se
-- puede repetir con el mismo id.
-- Firma «comunidad_publicar_sin_firma»: fila reservada, cuenta, tipo, espacio,
-- huella de la llave, rubro, región y tamaño del caso (vacíos si no vienen) y
-- texto.
create function comunidad.publicar_sin_firma(p_sin_firma uuid, p_cuenta uuid, p_tipo text, p_espacio text, p_huella bytea, p_caso_rubro text, p_caso_region text, p_caso_tamano text, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_perfil comunidad.perfil;
  v_previo comunidad.sin_firma;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_publicar_sin_firma',
    array[uuid_send(p_sin_firma), uuid_send(p_cuenta), convert_to(p_tipo, 'UTF8'), convert_to(p_espacio, 'UTF8'), p_huella,
          coalesce(convert_to(p_caso_rubro, 'UTF8'), ''::bytea), coalesce(convert_to(p_caso_region, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_caso_tamano, 'UTF8'), ''::bytea), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.sin_firma s where s.id = p_sin_firma;
  if found then
    if v_previo.cuenta_id is distinct from p_cuenta or v_previo.huella_de_la_llave is distinct from p_huella then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return;
  end if;

  if not comunidad.permite_escribir(v_perfil.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if p_tipo not in ('pregunta', 'corto') then
    raise exception 'texto_invalido' using errcode = 'CV312';
  end if;
  perform comunidad.exigir_texto(v_perfil.pais_codigo, p_tipo, p_texto);
  if comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_espacio) <> 'tema' then
    raise exception 'espacio_invalido' using errcode = 'CV311';
  end if;
  if (p_caso_rubro is not null and not exists (select 1 from comunidad.rubro r where r.codigo = p_caso_rubro))
     or (p_caso_region is not null and not exists (select 1 from comunidad.region r
                                                   where r.pais_codigo = v_perfil.pais_codigo and r.codigo = p_caso_region))
     or (p_caso_tamano is not null and not exists (select 1 from comunidad.tamano t where t.codigo = p_caso_tamano)) then
    raise exception 'caso_invalido' using errcode = 'CV321';
  end if;
  if octet_length(p_huella) <> 32 or exists (select 1 from comunidad.sin_firma s where s.huella_de_la_llave = p_huella) then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;

  begin
    insert into comunidad.sin_firma (id, cuenta_id, olvidos_de_la_cuenta, huella_de_la_llave, tipo_codigo, pais_codigo,
                                     espacio_codigo, caso_rubro_codigo, caso_region_codigo, caso_tamano_codigo, texto, tanda_en)
    values (p_sin_firma, p_cuenta, v_participante.numero_de_olvidos, p_huella, p_tipo, v_perfil.pais_codigo,
            p_espacio, p_caso_rubro, p_caso_region, p_caso_tamano, p_texto, comunidad.hora_de_salida(v_perfil.pais_codigo));
  exception when unique_violation then
    -- Otra llamada usó a la vez el mismo id o la misma llave.
    raise exception 'llave_invalida' using errcode = 'CV315';
  end;
end
$$;

comment on function comunidad.publicar_sin_firma(uuid, uuid, text, text, bytea, text, text, text, text, bigint, integer, bytea) is 'Puerta: deja esperando su tanda, en lo reservado, una pregunta o algo corto sin firma, solo en un tema, con su caso si lo contó. No toca ninguna fila que la aplicación lea. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- c. Responder, con firma
-- ---------------------------------------------------------------------------
-- Una respuesta firmada a la publicación o a una respuesta del primer nivel, en
-- un hilo en circulación. Traba la raíz del hilo para leer, como todas las
-- puertas que responden, marcan o eligen. Se puede repetir con el mismo id.
-- Firma «comunidad_responder»: aporte, cuenta, padre y texto.
create function comunidad.responder(p_aporte uuid, p_cuenta uuid, p_padre uuid, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil;
  v_padre comunidad.aporte;
  v_raiz comunidad.aporte;
  v_previo comunidad.aporte;
  v_nueva comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_responder',
    array[uuid_send(p_aporte), uuid_send(p_cuenta), uuid_send(p_padre), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_previo from comunidad.aporte a where a.id = p_aporte;
  if found then
    if v_previo.perfil_id is distinct from v_perfil.id or v_previo.padre_id is distinct from p_padre or v_previo.texto <> p_texto then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return p_aporte;
  end if;

  select * into v_padre from comunidad.aporte a where a.id = p_padre;
  if not found then
    raise exception 'padre_invalido' using errcode = 'CV314';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_padre.raiz_id for share;
  if v_padre.nivel >= 2 then
    raise exception 'padre_invalido' using errcode = 'CV314';
  end if;
  if not comunidad.permite_escribir(v_raiz.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  select * into v_padre from comunidad.aporte a where a.id = p_padre;
  if comunidad.fuera_de_circulacion(v_raiz) or comunidad.fuera_de_circulacion(v_padre) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  perform comunidad.exigir_texto(v_raiz.pais_codigo, 'respuesta', p_texto);

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                perfil_id, texto, origen_codigo, publicado_en)
  values (p_aporte, 'respuesta', v_padre.nivel + 1, v_raiz.id, p_padre, v_padre.nivel, v_raiz.pais_codigo, 'perfil',
          v_perfil.id, p_texto, 'comunidad', now())
  returning * into v_nueva;
  perform comunidad.al_nacer_un_aporte(v_nueva);
  return p_aporte;
end
$$;

comment on function comunidad.responder(uuid, uuid, uuid, text, bigint, integer, bytea) is 'Puerta: responde con el perfil vivo de la cuenta a la publicación o a una respuesta del primer nivel de un hilo en circulación. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- d. Responder como «Quien preguntó»
-- ---------------------------------------------------------------------------
-- Quien publicó sin firma responde en su hilo, con su llave y desde la misma
-- cuenta, si no pidió que la olviden: así alguien que vio el enlace no puede
-- responder como ella. Espera su tanda en lo reservado, como la publicación, y
-- no traba ninguna fila que la aplicación lea: la circulación se vuelve a
-- revisar al salir. Se puede repetir con el mismo id.
-- Firma «comunidad_responder_quien_pregunto»: fila reservada, cuenta, llave,
-- padre y texto.
create function comunidad.responder_como_quien_pregunto(p_sin_firma uuid, p_cuenta uuid, p_llave bytea, p_padre uuid, p_texto text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_publicacion comunidad.sin_firma;
  v_previo comunidad.sin_firma;
  v_raiz comunidad.aporte;
  v_padre comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_responder_quien_pregunto',
    array[uuid_send(p_sin_firma), uuid_send(p_cuenta), p_llave, uuid_send(p_padre), convert_to(p_texto, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  perform comunidad.perfil_vivo(p_cuenta);

  select * into v_publicacion from comunidad.sin_firma s where s.huella_de_la_llave = sha256(p_llave);
  if not found or v_publicacion.cuenta_id is distinct from p_cuenta
     or v_publicacion.olvidos_de_la_cuenta <> v_participante.numero_de_olvidos then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;

  select * into v_previo from comunidad.sin_firma s where s.id = p_sin_firma;
  if found then
    if v_previo.publicacion_id is distinct from v_publicacion.id or v_previo.padre_id is distinct from p_padre then
      raise exception 'identificador_usado' using errcode = 'CV319';
    end if;
    return;
  end if;

  if v_publicacion.aporte_id is null then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_publicacion.aporte_id;
  select * into v_padre from comunidad.aporte a where a.id = p_padre;
  if not found or v_padre.raiz_id <> v_raiz.id or v_padre.nivel >= 2 then
    raise exception 'padre_invalido' using errcode = 'CV314';
  end if;
  if comunidad.fuera_de_circulacion(v_raiz) or comunidad.fuera_de_circulacion(v_padre) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  if not comunidad.permite_escribir(v_raiz.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  perform comunidad.exigir_texto(v_raiz.pais_codigo, 'respuesta', p_texto);

  insert into comunidad.sin_firma (id, cuenta_id, olvidos_de_la_cuenta, publicacion_id, tipo_codigo, pais_codigo,
                                   padre_id, texto, tanda_en)
  values (p_sin_firma, p_cuenta, v_participante.numero_de_olvidos, v_publicacion.id, 'respuesta', v_raiz.pais_codigo,
          p_padre, p_texto, comunidad.hora_de_salida(v_raiz.pais_codigo));
end
$$;

comment on function comunidad.responder_como_quien_pregunto(uuid, uuid, bytea, uuid, text, bigint, integer, bytea) is 'Puerta: quien publicó sin firma responde en su hilo, con su llave y desde la misma cuenta. Espera su tanda en lo reservado. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- e. «Me sirvió»
-- ---------------------------------------------------------------------------
-- Recibe el estado que se quiere, no un cambio: marcar lo marcado no hace nada,
-- así un doble toque no cuenta dos veces. Lo propio firmado no se marca; lo
-- propio sin firma sí, y cuenta, porque si no el total delataría a la autora.
-- Desmarcar se puede aunque el aporte haya salido de circulación. Guarda la
-- marca con el número al azar de la persona, nunca con su cuenta.
-- Firma «comunidad_marcar»: cuenta, aporte y «si» o «no».
create function comunidad.marcar(p_cuenta uuid, p_aporte uuid, p_marcada boolean, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_aporte comunidad.aporte;
  v_raiz comunidad.aporte;
  v_antes boolean;
  v_cambio integer;
  v_marcas integer;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_marcar',
    array[uuid_send(p_cuenta), uuid_send(p_aporte), convert_to(case p_marcada when true then 'si' when false then 'no' end, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  perform comunidad.perfil_vivo(p_cuenta);

  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if not found then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_aporte.raiz_id for share;
  if not comunidad.permite_escribir(v_raiz.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if p_marcada then
    if comunidad.fuera_de_circulacion(v_raiz) or comunidad.fuera_de_circulacion(v_aporte) then
      raise exception 'fuera_de_circulacion' using errcode = 'CV313';
    end if;
    if v_aporte.autoria_codigo = 'perfil'
       and exists (select 1 from comunidad.perfil p where p.id = v_aporte.perfil_id and p.cuenta_id = p_cuenta) then
      raise exception 'marca_propia' using errcode = 'CV318';
    end if;
  end if;

  select m.esta_marcada into v_antes from comunidad.marca m
  where m.marcador_id = v_participante.marcador_id and m.aporte_id = p_aporte;
  if coalesce(v_antes, false) = p_marcada then
    return p_marcada;
  end if;
  if v_antes is null then
    insert into comunidad.marca (marcador_id, aporte_id, raiz_id, esta_marcada)
    values (v_participante.marcador_id, p_aporte, v_raiz.id, true);
  else
    update comunidad.marca m set esta_marcada = p_marcada
     where m.marcador_id = v_participante.marcador_id and m.aporte_id = p_aporte;
  end if;
  v_cambio := case when p_marcada then 1 else -1 end;

  -- Cuántas marcas vivas tiene la persona en el hilo: de 0 a 1, el hilo suma una
  -- persona; de 1 a 0, la resta.
  insert into comunidad.marca_en_hilo as e (marcador_id, raiz_id, marcas)
  values (v_participante.marcador_id, v_raiz.id, greatest(v_cambio, 0))
  on conflict (marcador_id, raiz_id) do update set marcas = greatest(e.marcas + v_cambio, 0)
  returning e.marcas into v_marcas;

  insert into comunidad.conteo_de_aporte as c (id, personas) values (p_aporte, greatest(v_cambio, 0))
  on conflict (id) do update set personas = greatest(c.personas + v_cambio, 0);

  if (v_cambio = 1 and v_marcas = 1) or (v_cambio = -1 and v_marcas = 0) then
    perform comunidad.mover_personas(v_raiz.id, v_raiz.pais_codigo, v_cambio);
  end if;
  return p_marcada;
end
$$;

comment on function comunidad.marcar(uuid, uuid, boolean, bigint, integer, bytea) is 'Puerta: marca o desmarca «Me sirvió», con el estado que se quiere. Mueve el total del aporte y, si cambia, las personas y el puntaje del hilo. Lo propio firmado no se marca.';

-- ---------------------------------------------------------------------------
-- f. Elegir la respuesta que resolvió
-- ---------------------------------------------------------------------------
-- Quien preguntó con su perfil elige, cambia o quita la respuesta.
-- Firma «comunidad_elegir»: cuenta, pregunta y respuesta (vacía para quitarla).
create function comunidad.elegir(p_cuenta uuid, p_pregunta uuid, p_respuesta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil;
  v_pregunta comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_elegir',
    array[uuid_send(p_cuenta), uuid_send(p_pregunta), coalesce(uuid_send(p_respuesta), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);

  select * into v_pregunta from comunidad.aporte a where a.id = p_pregunta and a.nivel = 0 for share;
  if not found or v_pregunta.tipo_codigo <> 'pregunta' or v_pregunta.autoria_codigo <> 'perfil'
     or v_pregunta.perfil_id <> v_perfil.id then
    raise exception 'no_es_quien_pregunto' using errcode = 'CV316';
  end if;
  if not comunidad.permite_escribir(v_pregunta.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if comunidad.fuera_de_circulacion(v_pregunta) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  perform comunidad.poner_eleccion(v_pregunta, p_respuesta, p_cuenta);
end
$$;

comment on function comunidad.elegir(uuid, uuid, uuid, bigint, integer, bytea) is 'Puerta: quien preguntó con su perfil elige, cambia o quita la respuesta que resolvió su pregunta.';

-- Lo mismo para una pregunta sin firma, con su llave y desde la misma cuenta.
-- Firma «comunidad_elegir_sin_firma»: cuenta, llave y respuesta (vacía para
-- quitarla).
create function comunidad.elegir_sin_firma(p_cuenta uuid, p_llave bytea, p_respuesta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_publicacion comunidad.sin_firma;
  v_pregunta comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_elegir_sin_firma',
    array[uuid_send(p_cuenta), p_llave, coalesce(uuid_send(p_respuesta), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  perform comunidad.perfil_vivo(p_cuenta);

  select * into v_publicacion from comunidad.sin_firma s where s.huella_de_la_llave = sha256(p_llave);
  if not found or v_publicacion.cuenta_id is distinct from p_cuenta
     or v_publicacion.olvidos_de_la_cuenta <> v_participante.numero_de_olvidos then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;
  if v_publicacion.tipo_codigo <> 'pregunta' then
    raise exception 'no_es_quien_pregunto' using errcode = 'CV316';
  end if;
  if v_publicacion.aporte_id is null then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  select * into v_pregunta from comunidad.aporte a where a.id = v_publicacion.aporte_id for share;
  if not comunidad.permite_escribir(v_pregunta.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;
  if comunidad.fuera_de_circulacion(v_pregunta) then
    raise exception 'fuera_de_circulacion' using errcode = 'CV313';
  end if;
  perform comunidad.poner_eleccion(v_pregunta, p_respuesta, p_cuenta);
end
$$;

comment on function comunidad.elegir_sin_firma(uuid, bytea, uuid, bigint, integer, bytea) is 'Puerta: quien preguntó sin firma elige, cambia o quita la respuesta, con su llave y desde la misma cuenta.';

-- ---------------------------------------------------------------------------
-- g. Retirar
-- ---------------------------------------------------------------------------
-- El autor retira lo que firmó. No pide la cuenta activa, ni un perfil vivo, ni
-- la comunidad abierta: retirar su texto es su derecho. Se puede repetir.
-- Firma «comunidad_retirar»: cuenta y aporte.
create function comunidad.retirar(p_cuenta uuid, p_aporte uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_aporte comunidad.aporte;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_retirar',
    array[uuid_send(p_cuenta), uuid_send(p_aporte)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if not found or v_aporte.autoria_codigo <> 'perfil'
     or not exists (select 1 from comunidad.perfil p where p.id = v_aporte.perfil_id and p.cuenta_id = p_cuenta) then
    raise exception 'aporte_ajeno' using errcode = 'CV323';
  end if;
  perform comunidad.trabar_participante(p_cuenta);
  perform comunidad.sacar_de_circulacion(p_aporte);
end
$$;

comment on function comunidad.retirar(uuid, uuid, bigint, integer, bytea) is 'Puerta: el autor retira lo que firmó. Queda «El autor retiró este texto». No falla para quien tiene el derecho y se puede repetir.';

-- La autora retira lo sin firma con su llave sola: la publicación o una de sus
-- respuestas como «Quien preguntó». Si espera, no sale y su texto se vacía; si
-- salió, se retira. Funciona aunque haya pedido que la olviden: retirar su texto
-- es su derecho, y la llave no necesita el lazo. Se puede repetir.
-- Firma «comunidad_retirar_sin_firma»: llave y fila reservada.
create function comunidad.retirar_sin_firma(p_llave bytea, p_sin_firma uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_publicacion comunidad.sin_firma;
  v comunidad.sin_firma;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_retirar_sin_firma',
    array[p_llave, uuid_send(p_sin_firma)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_publicacion from comunidad.sin_firma s where s.huella_de_la_llave = sha256(p_llave) for no key update;
  if not found then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;
  if p_sin_firma = v_publicacion.id then
    v := v_publicacion;
  else
    select * into v from comunidad.sin_firma s where s.id = p_sin_firma and s.publicacion_id = v_publicacion.id for no key update;
    if not found then
      raise exception 'llave_invalida' using errcode = 'CV315';
    end if;
  end if;

  if v.publicado_en is null and v.anulado_en is null then
    update comunidad.sin_firma s set anulado_en = now(), texto = null where s.id = v.id;
  elsif v.publicado_en is not null then
    -- Lo que espera de sus respuestas no saldrá: la tanda vuelve a revisar la
    -- circulación del hilo antes de sacarlo.
    perform comunidad.sacar_de_circulacion(v.aporte_id);
  end if;
end
$$;

comment on function comunidad.retirar_sin_firma(bytea, uuid, bigint, integer, bytea) is 'Puerta: la autora retira lo sin firma con su llave sola, aunque haya pedido que la olviden. Si espera, no sale; si salió, se retira. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- h. Lo sin firma de quien lo escribió
-- ---------------------------------------------------------------------------
-- Con las llaves que guarda el navegador, dice qué es de esta cuenta y cómo
-- está: la publicación y sus respuestas, con el texto de lo que espera. Así la
-- autora lo ve al instante. Sin llave no hay nada que preguntar: ninguna puerta
-- responde distinto según la cuenta sea o no la autora de algo sin firma. Lo de
-- antes de pedir que la olviden ya no sale aquí.
-- Firma «comunidad_mis_sin_firma»: cuenta y cada llave, en orden.
create function comunidad.mis_sin_firma(p_cuenta uuid, p_llaves bytea[], p_vence bigint, p_numero integer, p_firma bytea)
  returns table (sin_firma_id uuid, publicacion_id uuid, tipo_codigo text, estado_codigo text, aporte_id uuid,
                 espacio_codigo text, padre_id uuid, texto text,
                 caso_rubro_codigo text, caso_region_codigo text, caso_tamano_codigo text)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Las llaves que guarda un navegador y se piden juntas.
  c_tope constant integer := 50;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_mis_sin_firma',
    array[uuid_send(p_cuenta)] || coalesce(p_llaves, array[]::bytea[]), p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if coalesce(cardinality(p_llaves), 0) > c_tope then
    raise exception 'demasiados_pedidos' using errcode = 'CV320';
  end if;

  return query
    with mias as (
      select s.* from comunidad.sin_firma s
      join comunidad.participante pa on pa.cuenta_id = s.cuenta_id
      where s.huella_de_la_llave in (select sha256(k.llave) from unnest(p_llaves) as k (llave))
        and s.cuenta_id = p_cuenta and s.olvidos_de_la_cuenta = pa.numero_de_olvidos
    ),
    todas as (
      select m.* from mias m
      union all
      select r.* from comunidad.sin_firma r join mias m on r.publicacion_id = m.id
    )
    select t.id, t.publicacion_id, t.tipo_codigo,
           case when t.publicado_en is not null then 'salio' when t.anulado_en is not null then 'no_sale' else 'espera' end,
           t.aporte_id, t.espacio_codigo, t.padre_id, t.texto,
           t.caso_rubro_codigo, t.caso_region_codigo, t.caso_tamano_codigo
    from todas t
    order by t.creado_en, t.id;
end
$$;

comment on function comunidad.mis_sin_firma(uuid, bytea[], bigint, integer, bytea) is 'Puerta: con las llaves del navegador, lo sin firma de esta cuenta y cómo está, con el texto de lo que espera su tanda. Tope de llaves por llamada.';

-- ---------------------------------------------------------------------------
-- i. Sacar la tanda
-- ---------------------------------------------------------------------------
-- El servicio la llama antes de mostrar una página, en su propia transacción,
-- aparte del pedido de la persona: saca lo sin firma cuya tanda ya llegó. Dos
-- llamadas a la vez no sacan lo mismo dos veces: cada una salta lo que la otra
-- tiene trabado. Devuelve cuántas cosas salieron; si llega al tope, quedan más y
-- se vuelve a llamar.
-- Firma «comunidad_sacar_la_tanda»: ningún campo.
create function comunidad.sacar_la_tanda(p_vence bigint, p_numero integer, p_firma bytea) returns integer
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Lo que saca una llamada, como mucho.
  c_tope constant integer := 200;
  v comunidad.sin_firma;
  v_salieron integer := 0;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_sacar_la_tanda', array[]::bytea[], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  for v in
    select * from comunidad.sin_firma s
    where s.publicado_en is null and s.anulado_en is null and s.tanda_en <= now()
    order by s.tanda_en, s.id
    limit c_tope
    for no key update skip locked
  loop
    if comunidad.sacar_una(v) then
      v_salieron := v_salieron + 1;
    end if;
  end loop;
  return v_salieron;
end
$$;

comment on function comunidad.sacar_la_tanda(bigint, integer, bytea) is 'Puerta: saca lo sin firma cuya tanda ya llegó, en una transacción aparte del pedido de la persona. Dos llamadas a la vez no sacan lo mismo dos veces. Devuelve cuántas cosas salieron.';

-- ---------------------------------------------------------------------------
-- j. El caso de lo sin firma, achicado
-- ---------------------------------------------------------------------------
-- Lee lo reservado y devuelve solo lo que se puede mostrar del caso de cada
-- publicación sin firma pedida: el escalón que rige ahora, que nunca es más fino
-- que el que tuvo al salir. Un tamaño que no es visible no se muestra nunca. Sin
-- caso, o si ningún escalón alcanza, no devuelve fila.
-- Firma «comunidad_caso_de»: cada aporte, en orden.
create function comunidad.caso_de(p_aportes uuid[], p_vence bigint, p_numero integer, p_firma bytea)
  returns table (aporte_id uuid, rubro_codigo text, rubro_amplio_codigo text, region_codigo text, tamano_codigo text)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Las publicaciones de una página de la comunidad, como en descripcion_de.
  c_tope constant integer := 100;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_caso_de',
    coalesce((select array_agg(uuid_send(u.id) order by u.orden) from unnest(p_aportes) with ordinality as u (id, orden)), array[]::bytea[]),
    p_vence, p_numero, p_firma);
  if coalesce(cardinality(p_aportes), 0) > c_tope then
    raise exception 'demasiados_pedidos' using errcode = 'CV320';
  end if;

  return query
    select s.aporte_id, c.rubro_codigo, c.rubro_amplio_codigo, c.region_codigo,
           case when t.es_visible then c.tamano_codigo end
    from comunidad.sin_firma s
    join comunidad.escalon f on f.pais_codigo = s.pais_codigo and f.codigo = s.caso_escalon_codigo
    cross join lateral (
      select x.rubro_codigo, x.rubro_amplio_codigo, x.region_codigo, x.tamano_codigo
      from comunidad.combinaciones(s.pais_codigo, s.caso_rubro_codigo, s.caso_region_codigo, s.caso_tamano_codigo) x
      join comunidad.conteo_descripcion n on n.id = x.conteo_id
      where x.orden >= f.orden
        and comunidad.queda_abierta(n.perfiles,
              comunidad.ajuste_vigente(s.pais_codigo, 'descripcion_minimo'),
              comunidad.ajuste_vigente(s.pais_codigo, 'descripcion_margen'),
              n.esta_abierta, n.cerrada_en)
      order by x.orden, x.escalon_codigo
      limit 1
    ) c
    left join comunidad.tamano t on t.codigo = c.tamano_codigo
    where s.aporte_id = any (p_aportes) and s.tipo_codigo <> 'respuesta';
end
$$;

comment on function comunidad.caso_de(uuid[], bigint, integer, bytea) is 'Puerta: lo que se puede mostrar del caso de cada publicación sin firma pedida, achicado con el escalón que rige ahora y nunca más fino que al salir. Tope de aportes por llamada.';

-- ---------------------------------------------------------------------------
-- k. Olvidar a la cuenta entera
-- ---------------------------------------------------------------------------
-- La función es del rol de la comunidad: solo él puede reemplazarla. Quien
-- migra actúa como él y después vuelve a ser quien era.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_comunidad;

-- La persona pide borrar sus datos (Ley 29733). Se olvida la cuenta entera, no
-- un perfil: todos sus perfiles se vacían como en la etapa 1, y su fila de
-- participante cambia. Sus marcas siguen contando con un número que ya nada une
-- a ella; lo que escribió sin firma queda con el lazo bloqueado, y lo que
-- esperaba su tanda no sale. Olvidar escribe lo mismo tenga la persona mucho o
-- nada: nadie puede contar cuánto tenía.
-- No puede fallar para quien tiene el derecho (requisito 6): no pide que la
-- cuenta esté activa, no necesita ningún ajuste, no borra ninguna fila y se
-- puede repetir. Solo se niega a quien no es la cuenta del perfil.
-- Firma «comunidad_olvidar_perfil»: perfil y cuenta.
create or replace function comunidad.olvidar_perfil(p_perfil uuid, p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil;
  v_antes comunidad.perfil;
  v_despues comunidad.perfil;
begin
  perform portero.exigir_firma_de_comunidad('comunidad_olvidar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_perfil from comunidad.perfil p where p.id = p_perfil;
  if not found then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;
  if v_perfil.olvidado_en is not null then
    return;
  end if;
  if v_perfil.cuenta_id <> p_cuenta then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;

  -- La fila de la persona primero, como en toda puerta que actúa por su cuenta.
  perform comunidad.trabar_participante(p_cuenta);
  select * into v_perfil from comunidad.perfil p where p.id = p_perfil;
  if v_perfil.olvidado_en is not null then
    return;
  end if;
  update comunidad.participante pa
     set numero_de_olvidos = pa.numero_de_olvidos + 1, olvidado_en = now(), marcador_id = gen_random_uuid()
   where pa.cuenta_id = p_cuenta;

  for v_antes in select * from comunidad.perfil p where p.cuenta_id = p_cuenta order by p.id for update loop
    update comunidad.perfil p
       set cuenta_id = null, nombre_visible = null, rol_codigo = null, rubro_codigo = null,
           region_codigo = null, tamano_codigo = null, normas_version = null, descripcion_cambiada_en = null,
           archivado_en = coalesce(p.archivado_en, now()), olvidado_en = now()
     where p.id = v_antes.id
     returning * into v_despues;
    perform comunidad.mover_conteo(v_antes, v_despues);
  end loop;
end
$$;

comment on function comunidad.olvidar_perfil(uuid, uuid, bigint, integer, bytea) is 'Puerta: la persona pide borrar sus datos (Ley 29733). Olvida a la cuenta entera: vacía todos sus perfiles y cambia su fila de participante, que suelta sus marcas y bloquea lo sin firma. No falla para quien tiene el derecho y se puede repetir.';

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Rehacer las proyecciones
-- ---------------------------------------------------------------------------
-- Rehace desde lo de verdad (los aportes y las marcas) la marca en el hilo, el
-- total de cada aporte y las filas de las listas, y pone las que falten. Lo
-- corre quien migra: después de cambiar dias_por_decena_de_puntaje, para no
-- mezclar escalas, y si una revisión encuentra que no coinciden. Mientras corre,
-- las puertas que escriben esperan. Usa solo piezas que quien migra puede
-- ejecutar.
create function comunidad.reconstruir_hilos() returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_pais text;
begin
  lock table comunidad.aporte, comunidad.marca, comunidad.marca_en_hilo, comunidad.conteo_de_aporte, comunidad.hilo
    in share row exclusive mode;

  select h.pais_codigo into v_pais from comunidad.hilo h
  where coalesce(comunidad.ajuste_vigente(h.pais_codigo, 'dias_por_decena_de_puntaje'), 0) <= 0
  limit 1;
  if found then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;

  -- Cuántas marcas vivas tiene cada persona en cada hilo.
  insert into comunidad.marca_en_hilo as e (marcador_id, raiz_id, marcas)
  select m.marcador_id, m.raiz_id, (count(*) filter (where m.esta_marcada))::integer
  from comunidad.marca m
  group by m.marcador_id, m.raiz_id
  order by 1, 2
  on conflict (marcador_id, raiz_id) do update set marcas = excluded.marcas
    where e.marcas is distinct from excluded.marcas;
  update comunidad.marca_en_hilo e set marcas = 0
   where e.marcas <> 0
     and not exists (select 1 from comunidad.marca m where m.marcador_id = e.marcador_id and m.raiz_id = e.raiz_id and m.esta_marcada);

  -- A cuántas personas les sirvió cada aporte.
  insert into comunidad.conteo_de_aporte as c (id, personas)
  select m.aporte_id, (count(*) filter (where m.esta_marcada))::integer
  from comunidad.marca m
  group by m.aporte_id
  order by 1
  on conflict (id) do update set personas = excluded.personas
    where c.personas is distinct from excluded.personas;
  update comunidad.conteo_de_aporte c set personas = 0
   where c.personas <> 0
     and not exists (select 1 from comunidad.marca m where m.aporte_id = c.id and m.esta_marcada);

  -- Las filas de las listas que falten.
  insert into comunidad.hilo (id, raiz_id, pais_codigo, espacio_codigo, es_principal, tipo_codigo, publicado_en,
                              respuestas, personas, puntaje, esta_en_circulacion)
  select comunidad.id_de_hilo(a.id, e.codigo), a.id, a.pais_codigo, e.codigo, e.es_principal, a.tipo_codigo,
         a.publicado_en, 0, 0, 0, true
  from comunidad.aporte a
  cross join lateral (values (a.espacio_codigo, true), (a.segundo_espacio_codigo, false)) as e (codigo, es_principal)
  where a.nivel = 0 and e.codigo is not null
    and not exists (select 1 from comunidad.hilo h where h.raiz_id = a.id and h.espacio_codigo = e.codigo)
  order by 1;

  -- Lo que cuenta cada fila, desde los aportes y las marcas.
  update comunidad.hilo h
     set respuestas = x.respuestas, personas = x.personas,
         puntaje = comunidad.puntaje(x.personas, h.publicado_en, comunidad.ajuste_vigente(h.pais_codigo, 'dias_por_decena_de_puntaje')),
         esta_en_circulacion = x.en_circulacion, ultima_respuesta_en = x.ultima
    from (
      select r.id as raiz_id,
             (select count(*) from comunidad.aporte a
               where a.raiz_id = r.id and a.nivel = 1 and not comunidad.fuera_de_circulacion(a)
                 and comunidad.cuenta_como_respuesta(a, r))::integer as respuestas,
             (select count(*) from comunidad.marca_en_hilo e where e.raiz_id = r.id and e.marcas > 0)::integer as personas,
             not comunidad.fuera_de_circulacion(r) as en_circulacion,
             (select max(a.publicado_en) from comunidad.aporte a where a.raiz_id = r.id and a.nivel > 0) as ultima
      from comunidad.aporte r
      where r.nivel = 0
    ) x
   where h.raiz_id = x.raiz_id
     and (h.respuestas, h.personas, h.esta_en_circulacion, h.ultima_respuesta_en,
          h.puntaje) is distinct from
         (x.respuestas, x.personas, x.en_circulacion, x.ultima,
          comunidad.puntaje(x.personas, h.publicado_en, comunidad.ajuste_vigente(h.pais_codigo, 'dias_por_decena_de_puntaje')));
end
$$;

comment on function comunidad.reconstruir_hilos() is 'Rehace desde los aportes y las marcas la marca en el hilo, el total de cada aporte y las filas de las listas. La corre quien migra: después de cambiar dias_por_decena_de_puntaje y si una revisión encuentra que no coinciden.';

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
-- La lista cerrada del rol de la comunidad, tabla por tabla. Ninguna tabla de un
-- negocio. Del plano de control, solo sus tablas reservadas.
grant select, insert, update on table comunidad.aporte to coddvisor_comunidad;
grant select, insert, update on table comunidad.respuesta_elegida to coddvisor_comunidad;
grant select, insert, update on table comunidad.hilo to coddvisor_comunidad;
grant select, insert, update on table comunidad.conteo_de_aporte to coddvisor_comunidad;
grant select, insert, update on table comunidad.participante to coddvisor_comunidad;
grant select, insert, update on table comunidad.sin_firma to coddvisor_comunidad;
grant select, insert, update on table comunidad.marca to coddvisor_comunidad;
grant select, insert, update on table comunidad.marca_en_hilo to coddvisor_comunidad;
grant select on table comunidad.espacio to coddvisor_comunidad;
grant select on table comunidad.region to coddvisor_comunidad;
grant select on table comunidad.tamano to coddvisor_comunidad;
grant select on table comunidad.apertura to coddvisor_comunidad;

revoke all on function comunidad.sin_tildes(text) from public;
revoke all on function comunidad.palabras_de(text) from public;
revoke all on function comunidad.para_buscar(text) from public;
revoke all on function comunidad.permite_leer(text) from public;
revoke all on function comunidad.permite_escribir(text) from public;
revoke all on function comunidad.puntaje(integer, timestamptz, integer) from public;
revoke all on function comunidad.id_de_hilo(uuid, text) from public;
revoke all on function comunidad.id_publico_de_sin_firma(uuid) from public;
revoke all on function comunidad.fuera_de_circulacion(comunidad.aporte) from public;
revoke all on function comunidad.cuenta_como_respuesta(comunidad.aporte, comunidad.aporte) from public;
revoke all on function comunidad.escalon_del_caso(text, text, text, text, smallint) from public;
revoke all on function comunidad.perfil_vivo(uuid) from public;
revoke all on function comunidad.exigir_texto(text, text, text) from public;
revoke all on function comunidad.tipo_de_espacio(text, text) from public;
revoke all on function comunidad.hora_de_salida(text) from public;
revoke all on function comunidad.trabar_participante(uuid) from public;
revoke all on function comunidad.poner_en_las_listas(comunidad.aporte) from public;
revoke all on function comunidad.mover_respuestas(uuid, integer, timestamptz) from public;
revoke all on function comunidad.mover_personas(uuid, text, integer) from public;
revoke all on function comunidad.al_nacer_un_aporte(comunidad.aporte) from public;
revoke all on function comunidad.poner_eleccion(comunidad.aporte, uuid, uuid) from public;
revoke all on function comunidad.sacar_de_circulacion(uuid) from public;
revoke all on function comunidad.sacar_una(comunidad.sin_firma) from public;
revoke all on function comunidad.publicar(uuid, uuid, text, text, text, text, bigint, integer, bytea) from public;
revoke all on function comunidad.publicar_sin_firma(uuid, uuid, text, text, bytea, text, text, text, text, bigint, integer, bytea) from public;
revoke all on function comunidad.responder(uuid, uuid, uuid, text, bigint, integer, bytea) from public;
revoke all on function comunidad.responder_como_quien_pregunto(uuid, uuid, bytea, uuid, text, bigint, integer, bytea) from public;
revoke all on function comunidad.marcar(uuid, uuid, boolean, bigint, integer, bytea) from public;
revoke all on function comunidad.elegir(uuid, uuid, uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.elegir_sin_firma(uuid, bytea, uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.retirar(uuid, uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.retirar_sin_firma(bytea, uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.mis_sin_firma(uuid, bytea[], bigint, integer, bytea) from public;
revoke all on function comunidad.sacar_la_tanda(bigint, integer, bytea) from public;
revoke all on function comunidad.caso_de(uuid[], bigint, integer, bytea) from public;
revoke all on function comunidad.reconstruir_hilos() from public;

-- Lo que solo lee: la búsqueda y la apertura también para el servicio, que arma
-- las páginas; lo demás, para las puertas. La generada de la búsqueda la calcula
-- el rol que escribe el aporte.
grant execute on function comunidad.sin_tildes(text) to coddvisor_app, coddvisor_comunidad;
grant execute on function comunidad.palabras_de(text) to coddvisor_app, coddvisor_comunidad;
grant execute on function comunidad.para_buscar(text) to coddvisor_app, coddvisor_comunidad;
grant execute on function comunidad.permite_leer(text) to coddvisor_app, coddvisor_comunidad;
grant execute on function comunidad.permite_escribir(text) to coddvisor_app, coddvisor_comunidad;
grant execute on function comunidad.puntaje(integer, timestamptz, integer) to coddvisor_comunidad;
grant execute on function comunidad.id_de_hilo(uuid, text) to coddvisor_comunidad;
grant execute on function comunidad.id_publico_de_sin_firma(uuid) to coddvisor_comunidad;
grant execute on function comunidad.fuera_de_circulacion(comunidad.aporte) to coddvisor_comunidad;
grant execute on function comunidad.cuenta_como_respuesta(comunidad.aporte, comunidad.aporte) to coddvisor_comunidad;
grant execute on function comunidad.escalon_del_caso(text, text, text, text, smallint) to coddvisor_comunidad;
grant execute on function comunidad.perfil_vivo(uuid) to coddvisor_comunidad;
grant execute on function comunidad.exigir_texto(text, text, text) to coddvisor_comunidad;
grant execute on function comunidad.tipo_de_espacio(text, text) to coddvisor_comunidad;
grant execute on function comunidad.hora_de_salida(text) to coddvisor_comunidad;

-- Las puertas, para el servicio.
grant execute on function comunidad.publicar(uuid, uuid, text, text, text, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.publicar_sin_firma(uuid, uuid, text, text, bytea, text, text, text, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.responder(uuid, uuid, uuid, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.responder_como_quien_pregunto(uuid, uuid, bytea, uuid, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.marcar(uuid, uuid, boolean, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.elegir(uuid, uuid, uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.elegir_sin_firma(uuid, bytea, uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.retirar(uuid, uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.retirar_sin_firma(bytea, uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.mis_sin_firma(uuid, bytea[], bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.sacar_la_tanda(bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.caso_de(uuid[], bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad. Fuera de
-- Supabase esos roles no existen. Va antes de cambiar los dueños, y solo sobre
-- lo que todavía es de quien migra: en Supabase quien migra no es superusuario y
-- no puede tocar los permisos de una función que ya es de otro rol.
do $$
declare
  v_rol text;
  v_objeto text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      for v_objeto in
        select p.oid::regprocedure::text
        from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'comunidad' and p.proowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
      loop
        execute format('revoke all on function %s from %I', v_objeto, v_rol);
      end loop;
      for v_objeto in
        select format('%I.%I', n.nspname, c.relname)
        from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'comunidad' and c.relkind in ('r', 'p')
      loop
        execute format('revoke all on table %s from %I', v_objeto, v_rol);
      end loop;
    end if;
  end loop;
end
$$;

-- Al final, y no antes: después de cambiar de dueño, quien migra ya no puede
-- tocar los permisos de la función.
alter function comunidad.trabar_participante(uuid) owner to coddvisor_comunidad;
alter function comunidad.poner_en_las_listas(comunidad.aporte) owner to coddvisor_comunidad;
alter function comunidad.mover_respuestas(uuid, integer, timestamptz) owner to coddvisor_comunidad;
alter function comunidad.mover_personas(uuid, text, integer) owner to coddvisor_comunidad;
alter function comunidad.al_nacer_un_aporte(comunidad.aporte) owner to coddvisor_comunidad;
alter function comunidad.poner_eleccion(comunidad.aporte, uuid, uuid) owner to coddvisor_comunidad;
alter function comunidad.sacar_de_circulacion(uuid) owner to coddvisor_comunidad;
alter function comunidad.sacar_una(comunidad.sin_firma) owner to coddvisor_comunidad;
alter function comunidad.publicar(uuid, uuid, text, text, text, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.publicar_sin_firma(uuid, uuid, text, text, bytea, text, text, text, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.responder(uuid, uuid, uuid, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.responder_como_quien_pregunto(uuid, uuid, bytea, uuid, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.marcar(uuid, uuid, boolean, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.elegir(uuid, uuid, uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.elegir_sin_firma(uuid, bytea, uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.retirar(uuid, uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.retirar_sin_firma(bytea, uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.mis_sin_firma(uuid, bytea[], bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.sacar_la_tanda(bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.caso_de(uuid[], bigint, integer, bytea) owner to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
