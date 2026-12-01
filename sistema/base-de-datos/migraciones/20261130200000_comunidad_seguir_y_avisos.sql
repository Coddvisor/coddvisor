-- La comunidad, etapa 3: seguir, «Lo que sigo», los avisos y lo que el correo del día necesita en la base.
-- reemplaza: comunidad.olvidar_perfil sortea también el número del correo de la persona, en la misma actualización de su fila de participante; lo demás queda igual (comunidad-etapa-3.md, secciones 6 y 12)
--
-- Sigue la propuesta aprobada de la etapa 3 (arquitectura/propuestas/comunidad-etapa-3.md,
-- unida en la #143 el 29-nov-2026, con sus cinco decisiones en el camino 1 desde
-- la #180 del 30-nov-2026), secciones 3 a 13, y su cambio de reglas (sección 18).
--
-- Nada queda encendido: todo lo que enciende algo (seguir, pedir el correo) falla
-- con la comunidad cerrada para escribir (CV322), que es como está hoy en todos
-- los países. Dejar de seguir y apagar el correo no fallan nunca. El correo del
-- día no sale: esta solicitud solo trae lo que la base guarda y sus puertas; la
-- pieza que manda llega en la solicitud del correo, sin conectar hasta que la
-- fundadora cree el servicio.
--
-- Qué trae:
--   * comunidad.seguimiento: lo que sigue cada persona (una pregunta, un espacio
--     o a alguien), por el número al azar de sus marcas, y hasta dónde lo vio;
--   * comunidad.visto_sin_firma: hasta dónde vio la autora, con su llave, las
--     respuestas de lo suyo sin firma. Sin cuenta;
--   * comunidad.consentimiento_de_correo: cada vez que alguien pide o apaga el
--     correo. Solo se anexa;
--   * comunidad.correo_del_dia, comunidad.corrida_del_correo y
--     comunidad.envio_de_correo: cada correo del día, el armado de cada país y
--     día, y lo que es del envío por cada servicio de correo;
--   * el número de cada respuesta en su hilo (comunidad.aporte.numero_en_el_hilo)
--     y el último del hilo (comunidad.hilo.ultimo_numero), con los de las
--     respuestas que ya existen, en el orden en que salieron. Lo pone un
--     disparador de la tabla, comunidad.numerar_en_el_hilo, y no
--     comunidad.al_nacer_un_aporte como decía la propuesta (sección 12): la regla
--     de la tabla exige el número desde que la respuesta nace, y así ningún
--     camino que cree una respuesta lo olvida. comunidad.al_nacer_un_aporte no
--     cambia: los avisos no se escriben ahí, se cuentan al leer;
--   * el número al azar del correo de cada persona (comunidad.participante.marcador_de_correo_id);
--   * la zona horaria principal de cada país (nucleo.pais.zona_horaria): ahí se
--     lee la hora del correo. La del Perú la carga el paquete del Perú;
--   * las puertas de la sección 12, y una más para leer: comunidad.mi_correo,
--     que dice cómo quedó la elección del correo de la persona («Avisos por
--     correo» la necesita para mostrar sus interruptores);
--   * identidad.correo_para_la_comunidad: la dirección de una cuenta activa, que
--     solo ejecuta el rol de la comunidad y solo llama comunidad.tomar_correos;
--   * los ajustes con que nace la etapa (sección 13).
--
-- Decisiones de esta migración (la explicación larga está en la propuesta):
--   * Los avisos no se escriben: se cuentan al leer. Publicar y responder no
--     tocan ninguna tabla de esta etapa; lo propio (las preguntas de los 500
--     aportes firmados más recientes de la cuenta) se sigue solo, sin fila.
--   * Lo visto de una pregunta es el número de una respuesta, no una hora: la
--     tanda publica con la hora de su tanda. Y cuándo la vio, para saber si la
--     elección cambió después (por eso visto_en vale también en las preguntas;
--     la propuesta lo guardaba solo en los espacios, y sin eso la elección no
--     tenía con qué compararse).
--   * Lo que sigue cada persona, y su correo, son tablas de control: la
--     aplicación no las lee. Ninguna puerta nueva escribe ni traba una fila que
--     lea la aplicación.
--   * La corrida del correo guarda hasta qué persona llegó el armado
--     (ultimo_marcador_de_correo_id): sin eso, una tanda de 500 personas sin
--     novedades devolvería 0 y el armado pararía antes de terminar. Es el número
--     al azar del correo de una persona: va marcado [personal].
--   * Las puertas de la cuenta que solo leen dejan marcada la transacción, y las
--     de la llave fallan si la encuentran así (CV324): las puertas con llave y
--     las de la cuenta nunca van en el mismo pedido (sección 5). Vale entre las
--     puertas de esta etapa: comunidad.mis_sin_firma y las de la etapa 2 que
--     leen por la cuenta (perfil_de_la_cuenta, descripcion_de) no cambian aquí,
--     porque el servicio ya las llama; lo cuida el servicio, y si hace falta en
--     la base, se reemplazan en la solicitud de las pantallas.
--   * anotar_correo no recibe «vencido» como resultado (la sección 12 lo
--     nombraba): lo vence un reintento que ya no cabe en su plazo, o la toma
--     siguiente.
--
-- Lo que no cubre, a la vista (la lista entera está en la sección 5 de la propuesta):
--   * los contadores de lectura de Postgres dicen cuánto leyó cada puerta: lo
--     cierra aislar la comunidad en otro proyecto, antes de abrir para escribir;
--   * quien lea lo reservado o una copia de respaldo une lo que sigue una
--     persona con su cuenta, también después de olvidarla, por las horas.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV334  destino_invalido          lo que se quiere seguir no existe, es de otro país, no está en circulación, es de quien sigue, o la página no lo firma con su nombre
--   CV335  demasiado_seguido         ya sigue a mano el tope de personas o de preguntas
--   CV336  opcion_invalida           la opción del correo, la clave de su texto o la versión del aviso de privacidad no tienen su forma
--   CV337  respuesta_invalida        lo que anota el servicio de correo no está en su lista, o le falta un dato
--   CV338  configuracion_invalida    el servicio de correo, su tope, la zona de su día o sus horas para reintentar no sirven
--   CV339  correo_terminado          un correo del día en un estado final no cambia
--   CV340  consentimiento_fuera_de_orden  la prueba del consentimiento nace antes que la anterior de la misma persona

grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;
-- Y del de identidad, para darle identidad.correo_para_la_comunidad: en
-- Supabase quien migra no es superusuario, y pasarle una función a otro rol
-- pide poder actuar como él, y que él pueda crear en su esquema. Se retira al
-- final, como en 20261129210000_aviso_de_privacidad_de_la_cuenta.sql.
grant coddvisor_identidad to current_user with set true, inherit false;
grant create on schema identidad to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- a. Lo que suma a las tablas que ya existen
-- ---------------------------------------------------------------------------
-- La hora del correo del día se lee en la zona horaria principal de cada país.
-- Vacía hasta que su paquete la cargue: sin ella, el correo de ese país no se arma.
alter table nucleo.pais add column zona_horaria text
  constraint pais_zona_horaria_forma check (zona_horaria ~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+)+$');

comment on column nucleo.pais.zona_horaria is 'La zona horaria principal del país (America/Lima): con ella se lee la hora del correo del día de la comunidad y a qué día pertenece. Vacía hasta que el paquete del país la cargue.';

-- El número al azar del correo de cada persona: lo citan sus correos del día y
-- las pruebas de su consentimiento, nunca el número de sus marcas. Olvidar lo
-- cambia junto con el de las marcas (sección 6).
alter table comunidad.participante add column marcador_de_correo_id uuid not null default gen_random_uuid();
alter table comunidad.participante add constraint participante_un_marcador_de_correo unique (marcador_de_correo_id);
alter table comunidad.participante add constraint participante_marcador_de_correo_al_azar
  check (substr(marcador_de_correo_id::text, 15, 1) = '4');
alter table comunidad.participante alter column marcador_de_correo_id set statistics 0;

comment on column comunidad.participante.marcador_de_correo_id is '[personal] El número al azar del correo de la persona: lo citan sus correos del día y las pruebas de su consentimiento. Lo sortea la base (UUID versión 4). Al olvidarla cambia por otro, junto con marcador_id: lo que sale de la base (el enlace de baja, lo que guarda el servicio de correo) ya no lleva a su fila.';

-- El número de cada respuesta en su hilo, en el orden en que sale: lo visto de
-- una pregunta es hasta qué número vio (sección 4). Las respuestas que ya
-- existen se numeran en el orden en que salieron.
alter table comunidad.aporte add column numero_en_el_hilo integer
  constraint aporte_numero_en_el_hilo_positivo check (numero_en_el_hilo > 0);

update comunidad.aporte a
   set numero_en_el_hilo = x.numero
  from (select r.id, row_number() over (partition by r.raiz_id order by r.publicado_en, r.creado_en, r.id) as numero
        from comunidad.aporte r
        where r.nivel > 0) x
 where a.id = x.id;

-- Numerar lo de ejemplo deja pendiente la revisión diferida que lo ata a su
-- edición (comunidad.atado_a_su_edicion): corre ya, y la tabla queda libre para
-- su regla nueva. Después vuelve a esperar al final de cada transacción. Va en
-- un bloque para que valga también si cada sentencia corre en su transacción.
do $$
begin
  set constraints comunidad.atado_a_su_edicion immediate;
  set constraints comunidad.atado_a_su_edicion deferred;
end
$$;

alter table comunidad.aporte add constraint aporte_numero_en_las_respuestas
  check ((nivel = 0) = (numero_en_el_hilo is null));
-- Dos respuestas de un hilo nunca tienen el mismo número. También es el índice
-- con que se cuentan las respuestas nuevas de cada pregunta que alguien sigue.
create unique index aporte_numero_en_el_hilo on comunidad.aporte (raiz_id, numero_en_el_hilo) where numero_en_el_hilo is not null;

comment on column comunidad.aporte.numero_en_el_hilo is 'El número de la respuesta en su hilo, en el orden en que salió, también lo que saca la tanda. Lo pone la base al nacer la respuesta (comunidad.numerar_en_el_hilo), con las filas del hilo trabadas. No se reusa: lo que sale de circulación deja un hueco. Vacío en la publicación.';

alter table comunidad.hilo add column ultimo_numero integer not null default 0
  constraint hilo_ultimo_numero_positivo check (ultimo_numero >= 0);

update comunidad.hilo h
   set ultimo_numero = x.ultimo
  from (select a.raiz_id, max(a.numero_en_el_hilo) as ultimo
        from comunidad.aporte a
        where a.numero_en_el_hilo is not null
        group by a.raiz_id) x
 where h.raiz_id = x.raiz_id;

comment on column comunidad.hilo.ultimo_numero is 'El número de la última respuesta del hilo, también la que salió de circulación. Lo sube comunidad.numerar_en_el_hilo, con las filas del hilo trabadas. Lo visto de una pregunta nunca pasa de aquí.';

-- Cada respuesta nace con su número: con las filas del hilo trabadas (las
-- mismas que suma responder, así dos respuestas a la vez se ponen en fila), el
-- siguiente al mayor entre sus filas y las respuestas que ya tienen número. Así
-- no depende de que las filas del hilo existan o estén al día. El número lo
-- pone la base, también en lo que saca la tanda y en lo que carga el equipo: el
-- que traiga la fila no cuenta.
create function comunidad.numerar_en_el_hilo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_de_las_filas integer;
  v_de_las_respuestas integer;
begin
  if new.nivel = 0 then
    new.numero_en_el_hilo := null;
    return new;
  end if;
  -- Volver a insertar lo que ya está (la copia de las guías y la carga del
  -- equipo lo hacen con «on conflict do nothing») no entra: no sube el número
  -- ni toca las filas del hilo, que lee la aplicación. La fila que choca lleva
  -- el número de la que ya está (la regla de la tabla se revisa antes que el
  -- choque) y se descarta.
  if exists (select 1 from comunidad.aporte a where a.id = new.id) then
    new.numero_en_el_hilo := coalesce((select a.numero_en_el_hilo from comunidad.aporte a where a.id = new.id), 1);
    return new;
  end if;
  select coalesce(max(f.ultimo_numero), 0) into v_de_las_filas
  from (select h.ultimo_numero from comunidad.hilo h where h.raiz_id = new.raiz_id order by h.id for no key update) f;
  -- Después del candado, para ver la respuesta que lo tenía.
  select coalesce(max(a.numero_en_el_hilo), 0) into v_de_las_respuestas
  from comunidad.aporte a where a.raiz_id = new.raiz_id and a.numero_en_el_hilo is not null;
  new.numero_en_el_hilo := greatest(v_de_las_filas, v_de_las_respuestas) + 1;
  update comunidad.hilo h set ultimo_numero = new.numero_en_el_hilo where h.raiz_id = new.raiz_id;
  return new;
end
$$;

comment on function comunidad.numerar_en_el_hilo() is 'Le pone a cada respuesta, al nacer, el siguiente número de su hilo, con las filas del hilo trabadas, y lo sube en ellas. La publicación no lleva número.';

create trigger numero_en_el_hilo before insert on comunidad.aporte
  for each row execute function comunidad.numerar_en_el_hilo();

-- ---------------------------------------------------------------------------
-- b. Lo reservado de esta etapa: tablas de control que la aplicación no lee
-- ---------------------------------------------------------------------------
-- Ninguna apunta con clave foránea a una tabla común ni a un catálogo (BD-03), y
-- ninguna a comunidad.participante: sus números cambian al olvidar.

-- Lo que sigue cada persona, por el número al azar de sus marcas.
create table comunidad.seguimiento (
  id uuid primary key,
  marcador_id uuid not null,
  tipo_codigo text not null check (tipo_codigo in ('pregunta', 'espacio', 'persona')),
  raiz_id uuid,
  pais_codigo text,
  espacio_codigo text,
  perfil_id uuid,
  esta_activo boolean not null,
  es_automatico boolean not null,
  visto_hasta_numero integer check (visto_hasta_numero >= 0),
  visto_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- Al azar: lo lleva la lista de lo que sigue, y no debe decir cuándo se siguió.
  constraint seguimiento_id_al_azar check (substr(id::text, 15, 1) = '4'),
  -- Un solo destino, el de su tipo.
  constraint seguimiento_un_destino check (
    (tipo_codigo = 'pregunta' and raiz_id is not null and pais_codigo is null and espacio_codigo is null and perfil_id is null)
    or (tipo_codigo = 'espacio' and raiz_id is null and pais_codigo is not null and espacio_codigo is not null and perfil_id is null)
    or (tipo_codigo = 'persona' and raiz_id is null and pais_codigo is null and espacio_codigo is null and perfil_id is not null)),
  -- Hasta qué número vio, solo en una pregunta; a una persona no se la «ve».
  constraint seguimiento_visto_por_tipo check (
    (tipo_codigo = 'pregunta' or visto_hasta_numero is null) and (tipo_codigo <> 'persona' or visto_en is null)),
  -- Lo que se sigue solo, por ser suyo, es siempre una pregunta.
  constraint seguimiento_automatico_en_preguntas check (not es_automatico or tipo_codigo = 'pregunta')
);

-- Un destino por persona. Las columnas de los otros tipos van vacías: sin «nulls
-- not distinct», dos filas con el mismo destino cabrían.
create unique index seguimiento_por_destino on comunidad.seguimiento
  (marcador_id, tipo_codigo, raiz_id, pais_codigo, espacio_codigo, perfil_id) nulls not distinct;

alter table comunidad.seguimiento alter column marcador_id set statistics 0;
alter table comunidad.seguimiento alter column tipo_codigo set statistics 0;
alter table comunidad.seguimiento alter column raiz_id set statistics 0;
alter table comunidad.seguimiento alter column pais_codigo set statistics 0;
alter table comunidad.seguimiento alter column espacio_codigo set statistics 0;
alter table comunidad.seguimiento alter column perfil_id set statistics 0;
alter table comunidad.seguimiento alter column esta_activo set statistics 0;
alter table comunidad.seguimiento alter column es_automatico set statistics 0;
alter table comunidad.seguimiento alter column visto_hasta_numero set statistics 0;
alter table comunidad.seguimiento alter column visto_en set statistics 0;

comment on table comunidad.seguimiento is 'Lo que sigue cada persona: una pregunta, un espacio o a alguien, por el número al azar de sus marcas y nunca por su cuenta, y hasta dónde lo vio. Dice qué le preocupa de su negocio: la aplicación no la puede leer. La fila nace cuando la persona sigue, deja de seguir o mira lo que sigue o escribió con su firma; nunca al publicar ni al responder, y nunca por algo que solo leyó.';
comment on column comunidad.seguimiento.id is 'Identificador al azar (UUID versión 4), sorteado por la base. Lo lleva la lista de lo que sigue para dejar de seguir a una persona, en vez del id de su perfil. Solo lo ve su dueña.';
comment on column comunidad.seguimiento.marcador_id is '[personal] El número al azar de la persona, el de sus marcas (comunidad.participante). Al olvidarla cambia, y lo que seguía queda sin dueño.';
comment on column comunidad.seguimiento.tipo_codigo is '[personal] pregunta (un hilo), espacio o persona.';
comment on column comunidad.seguimiento.raiz_id is '[personal] La publicación del hilo que sigue, si es pregunta. Lo comprueba la puerta: no hay clave foránea hacia lo común (BD-03).';
comment on column comunidad.seguimiento.pais_codigo is '[personal] El país del espacio que sigue, si es espacio.';
comment on column comunidad.seguimiento.espacio_codigo is '[personal] El espacio que sigue, si es espacio.';
comment on column comunidad.seguimiento.perfil_id is '[personal] El perfil de la persona que sigue, si es persona. La base lo saca de algo que ella escribió: las páginas nunca llevan el id de un perfil.';
comment on column comunidad.seguimiento.esta_activo is '[personal] Si lo sigue. Dejar de seguir lo apaga; no se borra. Lo propio que apagó queda apagado: responder otra vez no lo vuelve a seguir.';
comment on column comunidad.seguimiento.es_automatico is '[personal] Si lo sigue por ser suyo, sin haberlo seguido a mano. Solo en las preguntas. No cuenta en el tope de lo que se sigue a mano.';
comment on column comunidad.seguimiento.visto_hasta_numero is '[personal] En una pregunta: el número de la última respuesta que la página le mostró. Nunca retrocede ni pasa del último número del hilo.';
comment on column comunidad.seguimiento.visto_en is '[personal] En una pregunta, cuándo la vio por última vez: la elección que cambió después es nueva. En un espacio, cuándo vio por última vez lo que espera ayuda. Vacío en una persona.';
comment on column comunidad.seguimiento.creado_en is 'Cuándo nació la fila. Lo pone la base, y nadie más que las puertas lo lee.';
comment on column comunidad.seguimiento.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.seguimiento.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.seguimiento.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.seguimiento.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.seguimiento', 'control');
create trigger sello before insert or update on comunidad.seguimiento
  for each row execute function nucleo.sellar_fila();
create trigger identidad before update of id on comunidad.seguimiento
  for each row execute function nucleo.rechazar_cambio_de_identidad();

-- Hasta dónde vio la autora, con su llave, las respuestas de lo suyo sin firma.
-- Una fila por publicación, sin cuenta.
create table comunidad.visto_sin_firma (
  sin_firma_id uuid primary key references comunidad.sin_firma (id),
  visto_hasta_numero integer not null check (visto_hasta_numero >= 0),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null
);

alter table comunidad.visto_sin_firma alter column visto_hasta_numero set statistics 0;

comment on table comunidad.visto_sin_firma is 'Hasta dónde vio la autora, con su llave, las respuestas de lo que publicó sin firma. Una fila por publicación y sin cuenta: la escribe comunidad.ya_vi_lo_sin_firma, que no traba la fila de participante. La aplicación no la puede leer.';
comment on column comunidad.visto_sin_firma.sin_firma_id is 'La publicación sin firma: su fila reservada en comunidad.sin_firma.';
comment on column comunidad.visto_sin_firma.visto_hasta_numero is '[personal] El número de la última respuesta que vio la autora, con su llave. Nunca retrocede.';
comment on column comunidad.visto_sin_firma.creado_en is 'Cuándo miró por primera vez. Lo pone la base.';
comment on column comunidad.visto_sin_firma.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.visto_sin_firma.actualizado_en is 'La última vez que miró algo nuevo. Lo pone la base.';
comment on column comunidad.visto_sin_firma.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.visto_sin_firma.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.visto_sin_firma', 'control');
create trigger sello before insert or update on comunidad.visto_sin_firma
  for each row execute function nucleo.sellar_fila();

-- Cada correo del día: a qué persona, de qué día y de qué país, por qué opciones
-- y cómo va. No tiene columna para el texto ni para la dirección.
create table comunidad.correo_del_dia (
  id uuid primary key,
  marcador_de_correo_id uuid not null,
  pais_codigo text not null,
  fecha_del_resumen date not null,
  incluye_lo_suyo boolean not null,
  incluye_espera_ayuda boolean not null,
  estado_codigo text not null check (estado_codigo in ('por_mandar', 'tomado', 'mandado', 'no_sale', 'vencido', 'rechazado')),
  anterior_mandado_en timestamptz,
  toma_id uuid,
  tomado_hasta_en timestamptz,
  intentos integer not null check (intentos >= 0),
  proximo_intento_en timestamptz,
  vence_en timestamptz,
  proveedor_codigo text check (proveedor_codigo ~ '^[a-z][a-z0-9_]*$'),
  mandado_en timestamptz,
  mensaje_en_el_proveedor text check (char_length(mensaje_en_el_proveedor) between 1 and 200),
  ultimo_error_codigo text check (ultimo_error_codigo in ('no_responde', 'error_temporal', 'demasiados_pedidos',
    'sin_cupo_del_dia', 'sin_cupo_del_mes', 'no_lo_acepta', 'llave_con_otros_datos')),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- Al azar: va en el enlace de baja y es la llave que impide mandarlo dos veces.
  constraint correo_del_dia_id_al_azar check (substr(id::text, 15, 1) = '4'),
  -- Uno por persona y por día, como mucho.
  constraint correo_del_dia_uno_por_dia unique (marcador_de_correo_id, fecha_del_resumen),
  -- Se arma por una de sus opciones, al menos.
  constraint correo_del_dia_por_alguna_opcion check (incluye_lo_suyo or incluye_espera_ayuda),
  -- Tomado, con su ficha y su plazo; ningún otro estado los lleva.
  constraint correo_del_dia_tomado_con_su_ficha check ((estado_codigo = 'tomado') = (toma_id is not null and tomado_hasta_en is not null)),
  constraint correo_del_dia_ficha_completa check ((toma_id is null) = (tomado_hasta_en is null)),
  -- Mandado, con su servicio y su hora; solo mandado lleva la hora.
  constraint correo_del_dia_mandado_con_su_hora check ((estado_codigo = 'mandado') = (mandado_en is not null)),
  constraint correo_del_dia_mandado_por_su_servicio check (estado_codigo <> 'mandado' or proveedor_codigo is not null),
  constraint correo_del_dia_numero_del_proveedor check (mensaje_en_el_proveedor is null or estado_codigo = 'mandado'),
  -- El plazo nace con el primer intento, con el servicio al que va.
  constraint correo_del_dia_plazo_con_su_servicio check ((proveedor_codigo is null) = (vence_en is null))
);

-- Lo que toma comunidad.tomar_correos: primero a quien hace más tiempo que no recibe uno.
create index correo_del_dia_por_mandar on comunidad.correo_del_dia (anterior_mandado_en nulls first, id)
  where estado_codigo in ('por_mandar', 'tomado');
-- Lo que salió en el día del servicio de correo, para no pasar su tope.
create index correo_del_dia_mandado on comunidad.correo_del_dia (proveedor_codigo, mandado_en) where estado_codigo = 'mandado';
-- Lo que venció en el último día, para avisarle a la fundadora.
create index correo_del_dia_vencido on comunidad.correo_del_dia (actualizado_en) where estado_codigo = 'vencido';

alter table comunidad.correo_del_dia alter column marcador_de_correo_id set statistics 0;
alter table comunidad.correo_del_dia alter column fecha_del_resumen set statistics 0;
alter table comunidad.correo_del_dia alter column incluye_lo_suyo set statistics 0;
alter table comunidad.correo_del_dia alter column incluye_espera_ayuda set statistics 0;
alter table comunidad.correo_del_dia alter column anterior_mandado_en set statistics 0;
alter table comunidad.correo_del_dia alter column mandado_en set statistics 0;
alter table comunidad.correo_del_dia alter column mensaje_en_el_proveedor set statistics 0;

comment on table comunidad.correo_del_dia is 'Cada correo del día de la comunidad: a qué persona, por el número al azar de su correo, de qué día y de qué país, por cuál de sus opciones, y cómo va. No guarda el texto ni la dirección: el texto es uno solo del catálogo, y la dirección la da identidad al tomarlo. La aplicación no la puede leer.';
comment on column comunidad.correo_del_dia.id is 'Identificador al azar (UUID versión 4), sorteado por la base. Va en el enlace de baja y es la llave que impide que el servicio de correo lo mande dos veces.';
comment on column comunidad.correo_del_dia.marcador_de_correo_id is '[personal] La persona, por el número al azar de su correo (comunidad.participante.marcador_de_correo_id), nunca el de sus marcas. Al olvidarla cambia, y su correo ya no se encuentra.';
comment on column comunidad.correo_del_dia.pais_codigo is 'El país del perfil: de él salen la hora del correo y su día.';
comment on column comunidad.correo_del_dia.fecha_del_resumen is '[personal] El día del correo, en la zona horaria del país. Uno por persona y día. Dice qué días tuvo novedades.';
comment on column comunidad.correo_del_dia.incluye_lo_suyo is '[personal] Si se armó por «Cuando haya novedades en lo mío». No dice qué pasó: tomar revisa que la opción siga encendida.';
comment on column comunidad.correo_del_dia.incluye_espera_ayuda is '[personal] Si se armó por «Cuando una pregunta de los temas que sigo espere ayuda». No dice cuál.';
comment on column comunidad.correo_del_dia.estado_codigo is 'por_mandar, tomado, y los cuatro finales, que no cambian nunca más: mandado, no_sale (apagó el correo, la cuenta no está activa, dejó la comunidad o la olvidaron), vencido (no salió en su plazo, o se armó el siguiente de esa persona) y rechazado (el servicio de correo no lo aceptará nunca).';
comment on column comunidad.correo_del_dia.anterior_mandado_en is '[personal] Cuándo salió su correo anterior, copiado al armar este. Ordena la entrega: primero quien hace más tiempo que no recibe uno; vacío si nunca recibió uno, y entonces va primero.';
comment on column comunidad.correo_del_dia.toma_id is 'La ficha al azar de la toma que lo tiene. Anotar solo cambia la fila si sigue con esa ficha: una copia del servicio que se demoró no pisa a la que lo retomó.';
comment on column comunidad.correo_del_dia.tomado_hasta_en is 'Hasta cuándo es de esa toma. Después, otra lo puede tomar con otra ficha y la misma llave.';
comment on column comunidad.correo_del_dia.intentos is 'Cuántas veces se intentó mandar. La espera que pide el servicio de correo y el cupo agotado no cuentan.';
comment on column comunidad.correo_del_dia.proximo_intento_en is 'Cuándo se vuelve a intentar, cada vez más espaciado. Vacío si se puede intentar ya.';
comment on column comunidad.correo_del_dia.vence_en is 'Hasta cuándo se reintenta: el primer intento más las horas de la configuración del servicio de correo. Vacío hasta el primer intento. Armar el siguiente de esa persona lo vence antes, si no salió.';
comment on column comunidad.correo_del_dia.proveedor_codigo is 'A qué servicio de correo va, desde el primer intento. Los reintentos van solo a ese servicio, con la misma llave: otro no la conoce y mandaría otro.';
comment on column comunidad.correo_del_dia.mandado_en is '[personal] Cuándo lo aceptó el servicio de correo. Dice cuándo tuvo novedades.';
comment on column comunidad.correo_del_dia.mensaje_en_el_proveedor is '[personal] El número que le dio el servicio de correo (texto: el de otros servicios no es un UUID). Con la llave del servicio, lleva a la dirección.';
comment on column comunidad.correo_del_dia.ultimo_error_codigo is 'Lo último que respondió el servicio de correo, si falló: un código de una lista cerrada, nunca su texto, que suele nombrar la dirección.';
comment on column comunidad.correo_del_dia.creado_en is 'Cuándo se armó. Lo pone la base.';
comment on column comunidad.correo_del_dia.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.correo_del_dia.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.correo_del_dia.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.correo_del_dia.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.correo_del_dia', 'control');
create trigger sello before insert or update on comunidad.correo_del_dia
  for each row execute function nucleo.sellar_fila();
create trigger identidad before update of id on comunidad.correo_del_dia
  for each row execute function nucleo.rechazar_cambio_de_identidad();

-- Un correo en un estado final no cambia nunca más: un mandado que volviera a
-- «por mandar» saldría otra vez.
create function comunidad.rechazar_cambio_del_correo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if old.estado_codigo in ('mandado', 'no_sale', 'vencido', 'rechazado') then
    raise exception 'correo_terminado' using errcode = 'CV339';
  end if;
  return new;
end
$$;

comment on function comunidad.rechazar_cambio_del_correo() is 'Impide cambiar un correo del día que ya está en un estado final (mandado, no_sale, vencido o rechazado).';

create trigger terminado_no_cambia before update on comunidad.correo_del_dia
  for each row execute function comunidad.rechazar_cambio_del_correo();

-- Una fila por país y día: el corte del correo de ese día, y hasta dónde llegó
-- su armado. Ordena el armado: una sola copia del servicio a la vez.
create table comunidad.corrida_del_correo (
  pais_codigo text not null,
  fecha_del_resumen date not null,
  corte_en timestamptz not null,
  intentado_en timestamptz,
  ultimo_marcador_de_correo_id uuid,
  terminado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (pais_codigo, fecha_del_resumen)
);

alter table comunidad.corrida_del_correo alter column ultimo_marcador_de_correo_id set statistics 0;

comment on table comunidad.corrida_del_correo is 'El armado del correo del día de cada país y día: su corte, cuándo se intentó y hasta qué persona llegó. comunidad.armar_el_resumen la traba saltando la que otra copia ya tiene: arma una sola copia a la vez. La aplicación no la puede leer.';
comment on column comunidad.corrida_del_correo.pais_codigo is 'El país. Lo comprueba la puerta: no hay clave foránea hacia los catálogos (BD-03).';
comment on column comunidad.corrida_del_correo.fecha_del_resumen is 'El día, en la zona horaria del país.';
comment on column comunidad.corrida_del_correo.corte_en is 'El corte del correo de ese día: su hora, en la zona horaria del país. El correo cuenta solo lo que nació antes; lo que llega después entra al del día siguiente.';
comment on column comunidad.corrida_del_correo.intentado_en is 'Cuándo se intentó armar por última vez: así se empieza como mucho cada 10 minutos, lo diga la base y no cada copia del servicio.';
comment on column comunidad.corrida_del_correo.ultimo_marcador_de_correo_id is '[personal] Hasta qué persona llegó el armado, por el número al azar de su correo: las personas se recorren en ese orden, de a tandas. Vacío antes de la primera tanda.';
comment on column comunidad.corrida_del_correo.terminado_en is 'Cuándo ya no quedó nadie por revisar. Vacío mientras falta.';
comment on column comunidad.corrida_del_correo.creado_en is 'Cuándo se empezó. Lo pone la base.';
comment on column comunidad.corrida_del_correo.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.corrida_del_correo.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.corrida_del_correo.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.corrida_del_correo.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.corrida_del_correo', 'control');
create trigger sello before insert or update on comunidad.corrida_del_correo
  for each row execute function nucleo.sellar_fila();

-- Una fila por servicio de correo: lo que es del envío y no de un correo.
-- comunidad.tomar_correos la traba antes de tomar: una sola toma a la vez.
create table comunidad.envio_de_correo (
  proveedor_codigo text primary key check (proveedor_codigo ~ '^[a-z][a-z0-9_]*$'),
  sin_cupo_desde_en timestamptz,
  sin_cupo_hasta_en timestamptz,
  aviso_al_equipo_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint envio_de_correo_sin_cupo check ((sin_cupo_desde_en is null) = (sin_cupo_hasta_en is null))
);

comment on table comunidad.envio_de_correo is 'Lo que es del envío y no de un correo, una fila por servicio de correo: hasta cuándo no hay cupo y cuándo salió el último aviso a la fundadora. comunidad.tomar_correos la traba antes de tomar. No guarda nada de nadie. La aplicación no la puede leer.';
comment on column comunidad.envio_de_correo.proveedor_codigo is 'El servicio de correo, como lo nombra la configuración del servicio (resend).';
comment on column comunidad.envio_de_correo.sin_cupo_desde_en is 'Desde cuándo el servicio de correo dice que se acabó el cupo del día o del mes. Vacío si hay cupo.';
comment on column comunidad.envio_de_correo.sin_cupo_hasta_en is 'Hasta cuándo no se toma ningún correo, porque se acabó el cupo: el comienzo del día o del ciclo siguiente del servicio de correo. Vacío si hay cupo.';
comment on column comunidad.envio_de_correo.aviso_al_equipo_en is 'Cuándo salió el último correo del aviso a la fundadora, para mandarlo como mucho una vez al día del servicio de correo.';
comment on column comunidad.envio_de_correo.creado_en is 'Cuándo se usó por primera vez. Lo pone la base.';
comment on column comunidad.envio_de_correo.creado_por is 'Vacío: lo escriben las puertas de la comunidad.';
comment on column comunidad.envio_de_correo.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.envio_de_correo.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.envio_de_correo.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.envio_de_correo', 'control');
create trigger sello before insert or update on comunidad.envio_de_correo
  for each row execute function nucleo.sellar_fila();

-- Cada vez que alguien pide o apaga el correo: la prueba de que lo pidió
-- (Ley 29733). Solo se anexa, y vale la última fila de cada opción.
create table comunidad.consentimiento_de_correo (
  id uuid primary key,
  -- Con nombre: el que pone Postgres pasa del largo de BD-12.
  marcador_de_correo_id uuid constraint consentimiento_con_su_persona not null,
  finalidad_codigo text constraint consentimiento_con_su_finalidad not null
    check (finalidad_codigo in ('lo_suyo', 'espera_ayuda')),
  esta_dado boolean not null,
  texto_clave text not null check (texto_clave ~ '^[a-z][a-z0-9_]*([.][a-z0-9_]+)+$'),
  aviso_version text not null
    check (aviso_version ~ '^[a-z]{2}-[A-Z]{2}/[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])([.][1-9][0-9]*)?$'),
  canal_codigo text not null check (canal_codigo in ('comunidad', 'enlace_del_correo')),
  correo_del_dia_id uuid references comunidad.correo_del_dia (id),
  ocurrido_en timestamptz not null,
  constraint consentimiento_de_correo_id_al_azar check (substr(id::text, 15, 1) = '4'),
  -- Lo que llega por el enlace del correo es siempre un «no», y nombra su correo.
  constraint consentimiento_de_correo_enlace_solo_apaga check (
    (canal_codigo = 'enlace_del_correo') = (correo_del_dia_id is not null)
    and (canal_codigo <> 'enlace_del_correo' or not esta_dado))
);

create index consentimiento_de_correo_de_la_persona on comunidad.consentimiento_de_correo
  (marcador_de_correo_id, finalidad_codigo, ocurrido_en desc);
create index consentimiento_de_correo_del_enlace on comunidad.consentimiento_de_correo (correo_del_dia_id)
  where correo_del_dia_id is not null;

alter table comunidad.consentimiento_de_correo alter column marcador_de_correo_id set statistics 0;
alter table comunidad.consentimiento_de_correo alter column finalidad_codigo set statistics 0;
alter table comunidad.consentimiento_de_correo alter column esta_dado set statistics 0;
alter table comunidad.consentimiento_de_correo alter column ocurrido_en set statistics 0;

comment on table comunidad.consentimiento_de_correo is 'Cada vez que alguien pide o apaga el correo del día: para qué, sí o no, con qué texto y qué aviso de privacidad, desde dónde y cuándo. Es la prueba de que lo pidió (Ley 29733), y vale la última fila de cada opción. Solo se anexa. La aplicación no la puede leer.';
comment on column comunidad.consentimiento_de_correo.id is 'Identificador al azar (UUID versión 4), sorteado por la base: uno del servicio se habría podido anotar junto a la cuenta.';
comment on column comunidad.consentimiento_de_correo.marcador_de_correo_id is '[personal] La persona, por el número al azar de su correo, nunca el de sus marcas.';
comment on column comunidad.consentimiento_de_correo.finalidad_codigo is '[personal] Para qué: lo_suyo (cuando haya novedades en lo suyo) o espera_ayuda (cuando una pregunta de los temas que sigue espere ayuda).';
comment on column comunidad.consentimiento_de_correo.esta_dado is '[personal] Si lo pidió (sí) o lo apagó (no).';
comment on column comunidad.consentimiento_de_correo.texto_clave is 'La clave en el catálogo del texto que vio. Esos textos no se editan: cada cambio es una clave nueva, así la clave dice siempre qué leyó.';
comment on column comunidad.consentimiento_de_correo.aviso_version is 'La versión del aviso de privacidad de la comunidad vigente cuando lo pidió o lo apagó, como la guarda el sitio con cada pregunta (es-PE/2026-12-01).';
comment on column comunidad.consentimiento_de_correo.canal_codigo is 'Desde dónde: comunidad (con su cuenta) o enlace_del_correo (el enlace de baja de un correo, sin entrar).';
comment on column comunidad.consentimiento_de_correo.correo_del_dia_id is 'El correo desde cuyo enlace lo apagó, si fue así. Vacío si lo cambió en la comunidad.';
comment on column comunidad.consentimiento_de_correo.ocurrido_en is '[personal] Cuándo. La hora se toma después de trabar la fila de participante: la última fila es de verdad la última.';

select nucleo.preparar_tabla('comunidad.consentimiento_de_correo', 'control');
create trigger inmutable before update or delete on comunidad.consentimiento_de_correo
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.consentimiento_de_correo
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- Cada prueba nueva de una persona es posterior a la anterior: así la última
-- fila es la que vale, también si toca «Sí» y «Dejar de recibir» casi a la vez.
create function comunidad.exigir_consentimiento_en_orden() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if exists (select 1 from comunidad.consentimiento_de_correo c
             where c.marcador_de_correo_id = new.marcador_de_correo_id and c.ocurrido_en >= new.ocurrido_en) then
    raise exception 'consentimiento_fuera_de_orden' using errcode = 'CV340';
  end if;
  return new;
end
$$;

comment on function comunidad.exigir_consentimiento_en_orden() is 'Exige que cada prueba nueva del consentimiento de una persona sea posterior a la anterior (CV340).';

create trigger en_orden before insert on comunidad.consentimiento_de_correo
  for each row execute function comunidad.exigir_consentimiento_en_orden();

-- ---------------------------------------------------------------------------
-- c. Los números con que nace la etapa (sección 13)
-- ---------------------------------------------------------------------------
insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values
  -- La hora del país desde la que sale el correo del día: las 8 de la noche.
  ('PE', 'correo_hora_del_resumen', '2026-11-30 00:00:00-05', 20),
  -- Las horas sin respuesta con que una pregunta de sus espacios espera su ayuda.
  ('PE', 'horas_para_esperar_ayuda', '2026-11-30 00:00:00-05', 12),
  -- Cuántos correos del día pueden vencer en un día, en el país, antes de avisarle a la fundadora.
  ('PE', 'correo_vencidos_para_avisar', '2026-11-30 00:00:00-05', 10);

-- ---------------------------------------------------------------------------
-- d. Piezas que solo leen o calculan
-- ---------------------------------------------------------------------------
-- No corren con los permisos de su dueño: cada una lee con los permisos de
-- quien la llama, que es el rol de la comunidad desde una puerta.

-- La zona horaria principal de un país, o el error ajuste_faltante.
create function comunidad.zona_del_pais(p_pais text) returns text
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v text;
begin
  select p.zona_horaria into v from nucleo.pais p where p.codigo = p_pais;
  if v is null then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  return v;
end
$$;

comment on function comunidad.zona_del_pais(text) is 'La zona horaria principal de un país (nucleo.pais.zona_horaria), o el error ajuste_faltante (CV306) si no la tiene.';

-- El comienzo del día en que cae un instante, en una zona horaria.
create function comunidad.inicio_del_dia(p_zona text, p_instante timestamptz) returns timestamptz
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select (date_trunc('day', p_instante at time zone p_zona)) at time zone p_zona $$;

comment on function comunidad.inicio_del_dia(text, timestamptz) is 'El comienzo del día en que cae un instante, en una zona horaria: así se cuenta el día del país o el del servicio de correo.';

-- La única regla que decide si lo que alguien escribió se muestra con su nombre:
-- la usan las páginas, «Lo que sigo» y la puerta que sigue a una persona. Hoy,
-- todo lo firmado con un perfil que sigue en la comunidad. La decisión h de la
-- etapa 2 (decisión 5 de comunidad-etapa-4.md) cambia esta función y solo esta.
-- Lo de quien dejó la comunidad se muestra como «Alguien que dejó la comunidad».
create function comunidad.firma_a_la_vista(p_aporte comunidad.aporte) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select (p_aporte).autoria_codigo = 'perfil'
     and exists (select 1 from comunidad.perfil_reservado p where p.id = (p_aporte).perfil_id and p.archivado_en is null)
$$;

comment on function comunidad.firma_a_la_vista(comunidad.aporte) is 'Si lo que alguien escribió se muestra con su nombre: firmado con un perfil que sigue en la comunidad. Es la única regla, para las páginas, «Lo que sigo» y seguir a una persona.';

-- Lo propio de una cuenta: las preguntas de sus 500 aportes firmados más
-- recientes, con todos sus perfiles, y hasta qué número escribió en cada una (0
-- si solo la publicó). Lee por comunidad.aporte_del_perfil. Nunca mira lo sin
-- firma: el lazo no se usa por cuenta.
create function comunidad.preguntas_propias(p_cuenta uuid)
  returns table (raiz_id uuid, hasta_numero integer, ultimo_en timestamptz, la_publico boolean)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Lo propio se acota al leer: quien responde tres veces al día lleva unas
  -- 3 000 preguntas al tercer año (sección 3). Límite técnico con nombre.
  c_aportes_propios constant integer := 500;
begin
  return query
    with recientes as (
      select r.raiz_id, r.nivel, r.numero_en_el_hilo, r.publicado_en
      from comunidad.perfil_reservado p
      cross join lateral (
        select a.id, a.raiz_id, a.nivel, a.numero_en_el_hilo, a.publicado_en
        from comunidad.aporte a
        where a.perfil_id = p.id
        order by a.publicado_en desc
        limit c_aportes_propios) r
      where p.cuenta_id = p_cuenta
      order by r.publicado_en desc, r.id desc
      limit c_aportes_propios
    )
    select r.raiz_id, max(coalesce(r.numero_en_el_hilo, 0))::integer, max(r.publicado_en), bool_or(r.nivel = 0)
    from recientes r
    group by r.raiz_id;
end
$$;

comment on function comunidad.preguntas_propias(uuid) is 'Lo que una cuenta sigue por ser suyo: las preguntas de sus 500 aportes firmados más recientes, con todos sus perfiles, hasta qué número escribió en cada una y si la publicó. Nunca mira lo sin firma.';

-- Las preguntas que sigue una persona: las que sigue a mano y lo propio que no
-- apagó. Con lo visto de cada una: su fila, si la tiene, y lo último que
-- escribió, porque de lo suyo lo visto empieza ahí (sección 4).
create function comunidad.preguntas_que_sigue(p_cuenta uuid, p_marcador uuid)
  returns table (raiz_id uuid, seguimiento_id uuid, es_automatico boolean, visto_hasta_numero integer, visto_en timestamptz)
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  with propias as (
    select * from comunidad.preguntas_propias(p_cuenta)
  ),
  filas as (
    select s.id, s.raiz_id, s.esta_activo, s.es_automatico, s.visto_hasta_numero, s.visto_en
    from comunidad.seguimiento s
    where s.marcador_id = p_marcador and s.tipo_codigo = 'pregunta'
  )
  select coalesce(f.raiz_id, p.raiz_id), f.id, coalesce(f.es_automatico, true),
         greatest(f.visto_hasta_numero, p.hasta_numero),
         greatest(f.visto_en, p.ultimo_en)
  from filas f
  full join propias p on p.raiz_id = f.raiz_id
  -- Una fila automática y encendida vale solo mientras la pregunta siga en lo
  -- propio: si no, lo propio dejaría de tener su tope. Apagada, sigue sirviendo
  -- para que no vuelva sola.
  where coalesce(f.esta_activo, true)
    and (f.id is null or not f.es_automatico or p.raiz_id is not null)
$$;

comment on function comunidad.preguntas_que_sigue(uuid, uuid) is 'Las preguntas que sigue una persona, a mano o por ser suyas y sin apagar, con hasta qué número y desde cuándo las vio: lo mayor entre su fila y lo último que escribió en ellas.';

-- Las respuestas de otros en un hilo después de un número, en circulación, y la
-- última de ellas. Opcionalmente, solo las que nacieron en la base entre dos
-- instantes (el corte del correo del día). Lo propio se separa por los perfiles
-- de la cuenta, nunca por el lazo de lo sin firma.
create function comunidad.respuestas_de_otros(p_raiz uuid, p_despues_de integer, p_cuenta uuid, p_nacidas_despues_de timestamptz, p_nacidas_hasta timestamptz)
  returns table (cuantas integer, ultima_en timestamptz)
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select count(*)::integer, max(a.publicado_en)
  from comunidad.aporte a
  where a.raiz_id = p_raiz and a.numero_en_el_hilo > coalesce(p_despues_de, 0)
    and not comunidad.fuera_de_circulacion(a)
    and not (a.autoria_codigo = 'perfil'
             and exists (select 1 from comunidad.perfil_reservado p where p.id = a.perfil_id and p.cuenta_id = p_cuenta))
    and (p_nacidas_despues_de is null or a.creado_en > p_nacidas_despues_de)
    and (p_nacidas_hasta is null or a.creado_en <= p_nacidas_hasta)
$$;

comment on function comunidad.respuestas_de_otros(uuid, integer, uuid, timestamptz, timestamptz) is 'Cuántas respuestas de otros hay en un hilo después de un número, en circulación, y la hora de la última; si se piden, solo las que nacieron en la base entre dos instantes. Cuenta por número, nunca restando números: lo retirado deja huecos.';

-- Si la persona pidió el correo para una opción: su última prueba.
create function comunidad.correo_pedido(p_marcador_de_correo uuid, p_finalidad text) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select coalesce((select c.esta_dado from comunidad.consentimiento_de_correo c
                   where c.marcador_de_correo_id = p_marcador_de_correo and c.finalidad_codigo = p_finalidad
                   order by c.ocurrido_en desc limit 1), false)
$$;

comment on function comunidad.correo_pedido(uuid, text) is 'Si la persona pidió el correo del día para una opción (lo_suyo o espera_ayuda): lo dice su última prueba del consentimiento. Sin ninguna, no.';

-- Si una persona tiene novedades de lo suyo para el correo: respuestas de otros
-- en lo que sigue, o una elección nueva, que nacieron después del corte de su
-- último correo que salió y hasta el corte de hoy, y que no vio en la comunidad.
create function comunidad.hay_novedad_de_lo_suyo(p_cuenta uuid, p_marcador uuid, p_desde timestamptz, p_corte timestamptz) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select exists (
    select 1
    from comunidad.preguntas_que_sigue(p_cuenta, p_marcador) q
    join comunidad.aporte r on r.id = q.raiz_id
    left join comunidad.respuesta_elegida e on e.id = r.id
    left join comunidad.aporte x on x.id = e.respuesta_id
    where not comunidad.fuera_de_circulacion(r)
      and ((select n.cuantas from comunidad.respuestas_de_otros(r.id, q.visto_hasta_numero, p_cuenta, p_desde, p_corte) n) > 0
           or (e.respuesta_id is not null and e.elegida_en > coalesce(p_desde, '-infinity') and e.elegida_en <= p_corte
               and e.elegida_en > coalesce(q.visto_en, '-infinity')
               and x.autoria_codigo = 'perfil'
               and exists (select 1 from comunidad.perfil_reservado p where p.id = x.perfil_id and p.cuenta_id = p_cuenta))))
$$;

comment on function comunidad.hay_novedad_de_lo_suyo(uuid, uuid, timestamptz, timestamptz) is 'Si una persona tiene, para el correo del día, respuestas de otros en lo que sigue o su respuesta elegida, nacidas entre el corte de su último correo que salió y el de hoy, y no vistas en la comunidad.';

-- Si una pregunta de los espacios que sigue cumplió las horas sin respuesta
-- entre el corte de su último correo que salió y el de hoy, y después de la
-- última vez que vio sus avisos. Sin lo suyo.
create function comunidad.hay_espera_de_ayuda(p_cuenta uuid, p_marcador uuid, p_desde timestamptz, p_corte timestamptz) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
  select exists (
    select 1
    from comunidad.seguimiento s
    cross join lateral (select comunidad.ajuste_vigente(s.pais_codigo, 'horas_para_esperar_ayuda') as horas) a
    join comunidad.hilo h on h.pais_codigo = s.pais_codigo and h.espacio_codigo = s.espacio_codigo
    join comunidad.aporte r on r.id = h.raiz_id
    where s.marcador_id = p_marcador and s.tipo_codigo = 'espacio' and s.esta_activo and a.horas is not null
      and h.esta_en_circulacion and h.esta_sin_responder
      and h.publicado_en + make_interval(hours => a.horas) <= p_corte
      and h.publicado_en + make_interval(hours => a.horas) > coalesce(p_desde, '-infinity')
      and h.publicado_en + make_interval(hours => a.horas) > coalesce(s.visto_en, s.creado_en)
      and not (r.autoria_codigo = 'perfil'
               and exists (select 1 from comunidad.perfil_reservado p where p.id = r.perfil_id and p.cuenta_id = p_cuenta)))
$$;

comment on function comunidad.hay_espera_de_ayuda(uuid, uuid, timestamptz, timestamptz) is 'Si una pregunta de los espacios que sigue la persona, que no es suya, cumplió las horas sin respuesta del ajuste entre el corte de su último correo que salió y el de hoy, y después de la última vez que vio sus avisos.';

-- ---------------------------------------------------------------------------
-- e. Piezas internas de las puertas
-- ---------------------------------------------------------------------------
-- Las puertas de la cuenta que solo leen dejan la transacción marcada: una
-- puerta con llave que venga después en ella falla. Así las de la llave y las de
-- la cuenta nunca van en el mismo pedido (sección 5). Las que escriben ya lo
-- dejan anotado en la transacción, y las de la llave lo ven.
create function comunidad.marcar_que_va_por_cuenta() returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform set_config('coddvisor.va_por_cuenta', 'si', true);
end
$$;

comment on function comunidad.marcar_que_va_por_cuenta() is 'Falla (CV324) si en la transacción ya corrió una puerta que va sola, y la deja marcada: una puerta con llave que venga después en ella falla.';

-- Lo que va con la llave de lo sin firma, solo en su transacción y nunca después
-- de una puerta de la cuenta.
create function comunidad.exigir_transaccion_de_la_llave() returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if coalesce(current_setting('coddvisor.va_por_cuenta', true), '') = 'si' then
    raise exception 'transaccion_compartida' using errcode = 'CV324';
  end if;
  perform comunidad.exigir_transaccion_propia();
end
$$;

comment on function comunidad.exigir_transaccion_de_la_llave() is 'Falla (CV324) si la transacción ya escribió algo o ya corrió en ella una puerta de la cuenta, y la deja marcada: lo que va con la llave de lo sin firma va solo.';

-- Que el servicio de correo, su tope, la zona de su día y sus horas para
-- reintentar sirvan. Lo que es del servicio de correo y de su plan viene de la
-- configuración del servicio, no de la base (sección 13).
create function comunidad.exigir_configuracion_del_correo(p_proveedor text, p_tope integer, p_zona text, p_horas integer) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if p_proveedor is null or p_proveedor !~ '^[a-z][a-z0-9_]*$'
     or (p_tope is not null and p_tope <= 0)
     or (p_horas is not null and p_horas <= 0)
     or p_zona is null or p_zona !~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+)*$'
     or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona) then
    raise exception 'configuracion_invalida' using errcode = 'CV338';
  end if;
end
$$;

comment on function comunidad.exigir_configuracion_del_correo(text, integer, text, integer) is 'Exige que el servicio de correo tenga su forma, que el tope y las horas para reintentar sean positivos y que la zona de su día exista. Si no, configuracion_invalida (CV338).';

-- Que la clave del texto y la versión del aviso de privacidad tengan su forma.
create function comunidad.exigir_texto_del_consentimiento(p_texto_clave text, p_aviso_version text) returns void
  language plpgsql immutable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if p_texto_clave is null or p_texto_clave !~ '^[a-z][a-z0-9_]*([.][a-z0-9_]+)+$'
     or p_aviso_version is null
     or p_aviso_version !~ '^[a-z]{2}-[A-Z]{2}/[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])([.][1-9][0-9]*)?$' then
    raise exception 'opcion_invalida' using errcode = 'CV336';
  end if;
end
$$;

comment on function comunidad.exigir_texto_del_consentimiento(text, text) is 'Exige que la clave del texto del catálogo y la versión del aviso de privacidad de una prueba del consentimiento tengan su forma. Si no, opcion_invalida (CV336).';

-- La hora de una prueba nueva del consentimiento: la de ahora, tomada después
-- del candado, y siempre posterior a la última de la persona, aunque el reloj
-- dé la misma (en la base en memoria mide en milésimas).
create function comunidad.hora_de_la_prueba(p_marcador_de_correo uuid) returns timestamptz
  language sql volatile
  set search_path = pg_catalog, pg_temp
  as $$
  select greatest(clock_timestamp(),
                  (select max(c.ocurrido_en) from comunidad.consentimiento_de_correo c
                   where c.marcador_de_correo_id = p_marcador_de_correo) + interval '1 microsecond')
$$;

comment on function comunidad.hora_de_la_prueba(uuid) is 'La hora de una prueba nueva del consentimiento: la de ahora, tomada después de trabar la fila de participante, y siempre posterior a la última de la persona.';

-- Lo que vence de una persona al armar su correo nuevo: el del día anterior que
-- no salió. Uno tomado que todavía puede estar saliendo no se toca.
create function comunidad.vencer_el_anterior(p_marcador_de_correo uuid, p_fecha date) returns void
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v record;
begin
  for v in select d.id from comunidad.correo_del_dia d
           where d.marcador_de_correo_id = p_marcador_de_correo and d.fecha_del_resumen < p_fecha
             and (d.estado_codigo = 'por_mandar' or (d.estado_codigo = 'tomado' and d.tomado_hasta_en <= now()))
           order by d.id
           for no key update loop
    update comunidad.correo_del_dia d set estado_codigo = 'vencido', toma_id = null, tomado_hasta_en = null where d.id = v.id;
  end loop;
end
$$;

comment on function comunidad.vencer_el_anterior(uuid, date) is 'Vence los correos de días anteriores de una persona que no salieron, al armar el nuevo, que incluye sus novedades. Uno tomado cuya toma no venció no se toca: puede estar saliendo.';

-- ---------------------------------------------------------------------------
-- f. Seguir
-- ---------------------------------------------------------------------------
-- Sigue o deja de seguir una pregunta, un espacio o a quien escribió un aporte,
-- con el estado que se quiere: seguir lo que ya sigue no hace nada, y un doble
-- toque deja una sola fila. Dejar de seguir no borra: apaga la fila, y no falla
-- nunca (ni con el país cerrado, ni sin perfil). Seguir pide la cuenta activa,
-- un perfil vivo y su país abierto para escribir (CV322).
--   * pregunta: p_aporte es la publicación o cualquier aporte de su hilo. Lo
--     propio ya se sigue sin fila; dejarlo deja una fila apagada, para que
--     responder otra vez no lo vuelva a seguir.
--   * espacio: p_espacio, del país de su perfil.
--   * persona: p_aporte es algo que ella escribió, y la base busca su perfil,
--     con la misma regla de firma de las páginas (comunidad.firma_a_la_vista).
--     Para dejar de seguirla, p_seguimiento es el id de su fila (lo da la lista
--     de lo que sigue) o, desde la página, p_aporte.
-- Devuelve el id de la fila, o vacío si no hay fila (lo propio sin apagar).
-- Firma «comunidad_seguir»: cuenta, tipo, aporte, espacio y fila (vacíos si no
-- vienen) y «si» o «no».
create function comunidad.seguir(p_cuenta uuid, p_tipo text, p_aporte uuid, p_espacio text, p_seguimiento uuid, p_activo boolean, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Para que «Lo que sigo» salga rápido (sección 13). Lo propio no cuenta.
  c_personas_a_mano constant integer := 200;
  c_preguntas_a_mano constant integer := 500;
  v_participante comunidad.participante;
  v_perfil comunidad.perfil_reservado;
  v_aporte comunidad.aporte;
  v_raiz comunidad.aporte;
  v_fila comunidad.seguimiento;
  v_tipo_espacio text;
  v_ultimo integer;
  v_id uuid;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_seguir',
    array[uuid_send(p_cuenta), convert_to(p_tipo, 'UTF8'), coalesce(uuid_send(p_aporte), ''::bytea),
          coalesce(convert_to(p_espacio, 'UTF8'), ''::bytea), coalesce(uuid_send(p_seguimiento), ''::bytea),
          convert_to(case p_activo when true then 'si' when false then 'no' end, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_tipo not in ('pregunta', 'espacio', 'persona') then
    raise exception 'destino_invalido' using errcode = 'CV334';
  end if;

  -- Dejar de seguir: nunca falla.
  if not p_activo then
    v_participante := comunidad.trabar_participante(p_cuenta);
    if p_seguimiento is not null then
      update comunidad.seguimiento s set esta_activo = false
       where s.id = p_seguimiento and s.marcador_id = v_participante.marcador_id and s.tipo_codigo = p_tipo and s.esta_activo;
      return (select s.id from comunidad.seguimiento s where s.id = p_seguimiento and s.marcador_id = v_participante.marcador_id);
    end if;
    if p_tipo = 'espacio' then
      for v_fila in select * from comunidad.seguimiento s
                    where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'espacio'
                      and s.espacio_codigo = p_espacio and s.esta_activo
                    order by s.id loop
        update comunidad.seguimiento s set esta_activo = false where s.id = v_fila.id;
        v_id := v_fila.id;
      end loop;
      return v_id;
    end if;
    select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
    if not found then
      return null;
    end if;
    if p_tipo = 'persona' then
      if v_aporte.perfil_id is null then
        return null;
      end if;
      update comunidad.seguimiento s set esta_activo = false
       where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'persona' and s.perfil_id = v_aporte.perfil_id
         and s.esta_activo
       returning s.id into v_id;
      return coalesce(v_id, (select s.id from comunidad.seguimiento s where s.marcador_id = v_participante.marcador_id
                                and s.tipo_codigo = 'persona' and s.perfil_id = v_aporte.perfil_id));
    end if;
    select * into v_fila from comunidad.seguimiento s
    where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'pregunta' and s.raiz_id = v_aporte.raiz_id;
    if found then
      update comunidad.seguimiento s set esta_activo = false where s.id = v_fila.id and s.esta_activo;
      return v_fila.id;
    end if;
    -- Lo propio se sigue sin fila: apagarlo deja una, para que no vuelva solo.
    if exists (select 1 from comunidad.preguntas_propias(p_cuenta) x where x.raiz_id = v_aporte.raiz_id) then
      v_id := gen_random_uuid();
      insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, raiz_id, esta_activo, es_automatico)
      values (v_id, v_participante.marcador_id, 'pregunta', v_aporte.raiz_id, false, true);
      return v_id;
    end if;
    return null;
  end if;

  -- Seguir: pide lo mismo que escribir.
  if not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  v_perfil := comunidad.perfil_vivo(p_cuenta);
  if not comunidad.permite_escribir(v_perfil.pais_codigo) then
    raise exception 'comunidad_cerrada' using errcode = 'CV322';
  end if;

  if p_tipo = 'espacio' then
    v_tipo_espacio := comunidad.tipo_de_espacio(v_perfil.pais_codigo, p_espacio);
    select * into v_fila from comunidad.seguimiento s
    where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'espacio'
      and s.pais_codigo = v_perfil.pais_codigo and s.espacio_codigo = p_espacio;
    if v_fila.id is not null then
      if not v_fila.esta_activo then
        update comunidad.seguimiento s set esta_activo = true, visto_en = now() where s.id = v_fila.id;
      end if;
      return v_fila.id;
    end if;
    v_id := gen_random_uuid();
    insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, pais_codigo, espacio_codigo, esta_activo, es_automatico, visto_en)
    values (v_id, v_participante.marcador_id, 'espacio', v_perfil.pais_codigo, p_espacio, true, false, now());
    return v_id;
  end if;

  -- Una pregunta o una persona salen de un aporte, leído sin trabar.
  select * into v_aporte from comunidad.aporte a where a.id = p_aporte;
  if not found then
    raise exception 'destino_invalido' using errcode = 'CV334';
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_aporte.raiz_id;
  if v_raiz.pais_codigo <> v_perfil.pais_codigo or comunidad.fuera_de_circulacion(v_raiz) then
    raise exception 'destino_invalido' using errcode = 'CV334';
  end if;

  if p_tipo = 'persona' then
    -- Solo desde algo que las páginas firman con su nombre, en circulación, y
    -- nunca a una misma: se sigue a un perfil, no a una cuenta.
    if comunidad.fuera_de_circulacion(v_aporte) or not comunidad.firma_a_la_vista(v_aporte)
       or exists (select 1 from comunidad.perfil_reservado p where p.id = v_aporte.perfil_id and p.cuenta_id = p_cuenta) then
      raise exception 'destino_invalido' using errcode = 'CV334';
    end if;
    select * into v_fila from comunidad.seguimiento s
    where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'persona' and s.perfil_id = v_aporte.perfil_id;
    if v_fila.id is not null and v_fila.esta_activo then
      return v_fila.id;
    end if;
    if (select count(*) from comunidad.seguimiento s
        where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'persona' and s.esta_activo) >= c_personas_a_mano then
      raise exception 'demasiado_seguido' using errcode = 'CV335';
    end if;
    if v_fila.id is not null then
      update comunidad.seguimiento s set esta_activo = true where s.id = v_fila.id;
      return v_fila.id;
    end if;
    v_id := gen_random_uuid();
    insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, perfil_id, esta_activo, es_automatico)
    values (v_id, v_participante.marcador_id, 'persona', v_aporte.perfil_id, true, false);
    return v_id;
  end if;

  -- Una pregunta.
  select * into v_fila from comunidad.seguimiento s
  where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'pregunta' and s.raiz_id = v_raiz.id;
  if v_fila.id is not null and v_fila.esta_activo then
    return v_fila.id;
  end if;
  -- Lo propio sin fila ya se sigue: no hace nada.
  if v_fila.id is null and exists (select 1 from comunidad.preguntas_propias(p_cuenta) x where x.raiz_id = v_raiz.id) then
    return null;
  end if;
  if (select count(*) from comunidad.seguimiento s
      where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'pregunta' and s.esta_activo
        and not s.es_automatico) >= c_preguntas_a_mano then
    raise exception 'demasiado_seguido' using errcode = 'CV335';
  end if;
  -- Lo que la página le muestra al seguir ya lo vio.
  select h.ultimo_numero into v_ultimo from comunidad.hilo h where h.raiz_id = v_raiz.id and h.es_principal;
  if v_fila.id is not null then
    update comunidad.seguimiento s
       set esta_activo = true, es_automatico = false,
           visto_hasta_numero = greatest(coalesce(s.visto_hasta_numero, 0), coalesce(v_ultimo, 0)), visto_en = now()
     where s.id = v_fila.id;
    return v_fila.id;
  end if;
  v_id := gen_random_uuid();
  insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, raiz_id, esta_activo, es_automatico, visto_hasta_numero, visto_en)
  values (v_id, v_participante.marcador_id, 'pregunta', v_raiz.id, true, false, coalesce(v_ultimo, 0), now());
  return v_id;
end
$$;

comment on function comunidad.seguir(uuid, text, uuid, text, uuid, boolean, bigint, integer, bytea) is 'Puerta: sigue o deja de seguir una pregunta, un espacio o a quien escribió un aporte, con el estado que se quiere. Seguir pide la cuenta activa, un perfil vivo y el país abierto para escribir; dejar de seguir no falla nunca. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- g. «Ya lo vi»
-- ---------------------------------------------------------------------------
-- Anota hasta dónde vio una pregunta, con el número de la última respuesta que
-- le mostró la página, o, sin pregunta, que vio los avisos de sus espacios.
-- Solo en lo que sigue o escribió con su firma: lo que solo leyó no deja
-- ninguna fila. Lo visto nunca retrocede ni pasa del último número del hilo.
-- Nunca falla por la apertura: no enciende nada.
-- Firma «comunidad_ya_lo_vi»: cuenta, pregunta y número (vacíos si no vienen).
create function comunidad.ya_lo_vi(p_cuenta uuid, p_raiz uuid, p_hasta integer, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_fila comunidad.seguimiento;
  v_ultimo integer;
  v_hasta integer;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_ya_lo_vi',
    array[uuid_send(p_cuenta), coalesce(uuid_send(p_raiz), ''::bytea), coalesce(int4send(p_hasta), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  v_participante := comunidad.trabar_participante(p_cuenta);

  if p_raiz is null then
    for v_fila in select * from comunidad.seguimiento s
                  where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'espacio' and s.esta_activo
                  order by s.id loop
      update comunidad.seguimiento s set visto_en = now() where s.id = v_fila.id;
    end loop;
    return;
  end if;

  if p_hasta is null or p_hasta < 0 then
    raise exception 'destino_invalido' using errcode = 'CV334';
  end if;
  select h.ultimo_numero into v_ultimo from comunidad.hilo h where h.raiz_id = p_raiz and h.es_principal;
  if v_ultimo is null then
    return;
  end if;
  v_hasta := least(p_hasta, v_ultimo);

  select * into v_fila from comunidad.seguimiento s
  where s.marcador_id = v_participante.marcador_id and s.tipo_codigo = 'pregunta' and s.raiz_id = p_raiz;
  if found then
    if v_fila.esta_activo then
      update comunidad.seguimiento s
         set visto_hasta_numero = greatest(coalesce(s.visto_hasta_numero, 0), v_hasta), visto_en = now()
       where s.id = v_fila.id;
    end if;
    return;
  end if;
  if exists (select 1 from comunidad.preguntas_propias(p_cuenta) x where x.raiz_id = p_raiz) then
    insert into comunidad.seguimiento (id, marcador_id, tipo_codigo, raiz_id, esta_activo, es_automatico, visto_hasta_numero, visto_en)
    values (gen_random_uuid(), v_participante.marcador_id, 'pregunta', p_raiz, true, true, v_hasta, now());
  end if;
end
$$;

comment on function comunidad.ya_lo_vi(uuid, uuid, integer, bigint, integer, bytea) is 'Puerta: anota hasta qué número vio una pregunta que sigue o escribió con su firma, o que vio los avisos de sus espacios. Lo que solo leyó no deja fila. Lo visto nunca retrocede ni pasa del último número del hilo.';

-- ---------------------------------------------------------------------------
-- h. Lo que sigue, «Lo que sigo» y los avisos: solo leen
-- ---------------------------------------------------------------------------
-- Lo que sigue la persona, también lo propio, para verlo y dejar de seguir, de
-- 20 en 20 desde p_desde. De cada persona da el id de su fila y su aporte más
-- reciente que las páginas firman, nunca el id de su perfil.
-- Firma «comunidad_mis_seguimientos»: cuenta y desde (su número).
create function comunidad.mis_seguimientos(p_cuenta uuid, p_desde integer, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (seguimiento_id uuid, tipo_codigo text, raiz_id uuid, pais_codigo text, espacio_codigo text,
                 aporte_id uuid, es_automatico boolean)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  c_por_pagina constant integer := 20;
  v_marcador uuid;
begin
  perform comunidad.marcar_que_va_por_cuenta();
  perform portero.exigir_firma_de_comunidad('comunidad_mis_seguimientos',
    array[uuid_send(p_cuenta), int4send(p_desde)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_desde is null or p_desde < 0 then
    raise exception 'demasiados_pedidos' using errcode = 'CV320';
  end if;
  select pa.marcador_id into v_marcador from comunidad.participante pa where pa.cuenta_id = p_cuenta;

  return query
    with todo as (
      select s.id, s.tipo_codigo, null::uuid as raiz, null::text as pais, null::text as espacio,
             (select a.id from comunidad.aporte a
              where a.perfil_id = s.perfil_id and not comunidad.fuera_de_circulacion(a) and comunidad.firma_a_la_vista(a)
              order by a.publicado_en desc limit 1) as aporte,
             false as automatico, 1 as orden, s.creado_en as en
      from comunidad.seguimiento s
      where s.marcador_id = v_marcador and s.tipo_codigo = 'persona' and s.esta_activo
      union all
      select s.id, s.tipo_codigo, null, s.pais_codigo, s.espacio_codigo, null, false, 2, s.creado_en
      from comunidad.seguimiento s
      where s.marcador_id = v_marcador and s.tipo_codigo = 'espacio' and s.esta_activo
      union all
      -- Ordenada por algo que no cambia entre una página y otra: ver una
      -- pregunta mueve su visto_en.
      select q.seguimiento_id, 'pregunta', q.raiz_id, null, null, null, q.es_automatico, 3,
             '-infinity'::timestamptz
      from comunidad.preguntas_que_sigue(p_cuenta, v_marcador) q
    )
    select t.id, t.tipo_codigo, t.raiz, t.pais, t.espacio, t.aporte, t.automatico
    from todo t
    order by t.orden, t.en desc, t.raiz, t.id
    offset p_desde
    limit c_por_pagina;
end
$$;

comment on function comunidad.mis_seguimientos(uuid, integer, bigint, integer, bytea) is 'Puerta: lo que sigue la persona, también lo propio, de 20 en 20: personas, espacios y preguntas. De cada persona da el id de su fila y su aporte más reciente que las páginas firman, nunca el id de su perfil. Solo lee.';

-- Los hilos de «Lo que sigo», lo más nuevo primero, de 20 en 20 por cursor (la
-- hora y el hilo del último que vio): lo nuevo de sus espacios, lo que firmaron
-- las personas que sigue y las preguntas que sigue con respuestas nuevas. De
-- una persona sale solo lo que las páginas firman con su nombre. Lee como mucho
-- 20 filas por índice de cada cosa que sigue. No lee lo sin firma.
-- Firma «comunidad_lo_que_sigo»: cuenta, hora (en microsegundos desde 1970) e
-- hilo del cursor (vacíos en la primera página).
create function comunidad.lo_que_sigo(p_cuenta uuid, p_antes_en timestamptz, p_antes_raiz uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (raiz_id uuid, aporte_id uuid, motivo_codigo text, ocurrido_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  c_por_pagina constant integer := 20;
  v_marcador uuid;
  v_antes_en timestamptz := coalesce(p_antes_en, 'infinity'::timestamptz);
  v_antes_raiz uuid := coalesce(p_antes_raiz, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid);
begin
  perform comunidad.marcar_que_va_por_cuenta();
  perform portero.exigir_firma_de_comunidad('comunidad_lo_que_sigo',
    array[uuid_send(p_cuenta),
          coalesce(int8send((extract(epoch from p_antes_en) * 1000000)::bigint), ''::bytea),
          coalesce(uuid_send(p_antes_raiz), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  select pa.marcador_id into v_marcador from comunidad.participante pa where pa.cuenta_id = p_cuenta;

  return query
    with espacios as (
      select h.raiz_id, null::uuid as aporte, 'espacio'::text as motivo, h.publicado_en as en
      from comunidad.seguimiento s
      cross join lateral (
        select x.raiz_id, x.publicado_en
        from comunidad.hilo x
        where x.pais_codigo = s.pais_codigo and x.espacio_codigo = s.espacio_codigo and x.esta_en_circulacion
          and (x.publicado_en, x.raiz_id) < (v_antes_en, v_antes_raiz)
        order by x.publicado_en desc, x.raiz_id desc
        limit c_por_pagina) h
      where s.marcador_id = v_marcador and s.tipo_codigo = 'espacio' and s.esta_activo
    ),
    personas as (
      select a.raiz_id, a.id as aporte, 'persona'::text as motivo, a.publicado_en as en
      from comunidad.seguimiento s
      cross join lateral (
        select x.id, x.raiz_id, x.publicado_en
        from comunidad.aporte x
        join comunidad.aporte r on r.id = x.raiz_id
        where x.perfil_id = s.perfil_id and x.publicado_en <= v_antes_en
          and (x.publicado_en, x.raiz_id) < (v_antes_en, v_antes_raiz)
          and not comunidad.fuera_de_circulacion(x) and not comunidad.fuera_de_circulacion(r)
          and comunidad.firma_a_la_vista(x)
        order by x.publicado_en desc
        limit c_por_pagina) a
      where s.marcador_id = v_marcador and s.tipo_codigo = 'persona' and s.esta_activo
    ),
    preguntas_todas as (
      select q.raiz_id, null::uuid as aporte, 'pregunta'::text as motivo, n.ultima_en as en
      from comunidad.preguntas_que_sigue(p_cuenta, v_marcador) q
      join comunidad.aporte r on r.id = q.raiz_id
      cross join lateral comunidad.respuestas_de_otros(q.raiz_id, q.visto_hasta_numero, p_cuenta, null, null) n
      where not comunidad.fuera_de_circulacion(r) and n.cuantas > 0
    ),
    preguntas as (
      select * from preguntas_todas g where (g.en, g.raiz_id) < (v_antes_en, v_antes_raiz)
    ),
    todo as (
      select * from espacios union all select * from personas union all select * from preguntas
    ),
    -- Un hilo una sola vez en toda la lista, con su motivo más reciente: el que
    -- ya salió en una página anterior por un motivo más nuevo no vuelve por uno
    -- más viejo. La hora más nueva de cada candidato se mira en todos sus
    -- motivos, sin el cursor.
    candidatos as (
      select distinct t.raiz_id from todo t
    ),
    mas_nuevo as (
      select c.raiz_id,
             greatest(
               (select max(h.publicado_en) from comunidad.hilo h
                join comunidad.seguimiento s on s.pais_codigo = h.pais_codigo and s.espacio_codigo = h.espacio_codigo
                where h.raiz_id = c.raiz_id and h.esta_en_circulacion
                  and s.marcador_id = v_marcador and s.tipo_codigo = 'espacio' and s.esta_activo),
               (select max(x.publicado_en) from comunidad.aporte x
                join comunidad.seguimiento s on s.perfil_id = x.perfil_id
                where x.raiz_id = c.raiz_id and not comunidad.fuera_de_circulacion(x) and comunidad.firma_a_la_vista(x)
                  and s.marcador_id = v_marcador and s.tipo_codigo = 'persona' and s.esta_activo),
               (select max(g.en) from preguntas_todas g where g.raiz_id = c.raiz_id)) as en
      from candidatos c
    ),
    uno as (
      select distinct on (t.raiz_id) t.raiz_id, t.aporte, t.motivo, t.en
      from todo t
      join mas_nuevo m on m.raiz_id = t.raiz_id and m.en = t.en
      order by t.raiz_id, t.motivo
    )
    select u.raiz_id, u.aporte, u.motivo, u.en
    from uno u
    order by u.en desc, u.raiz_id desc
    limit c_por_pagina;
end
$$;

comment on function comunidad.lo_que_sigo(uuid, timestamptz, uuid, bigint, integer, bytea) is 'Puerta: los hilos de «Lo que sigo», lo más nuevo primero, de 20 en 20 por cursor: lo nuevo de los espacios que sigue, lo que firmaron las personas que sigue y las preguntas que sigue con respuestas nuevas. De una persona, solo lo que las páginas firman con su nombre. Solo lee y no lee lo sin firma.';

-- Los avisos de la persona: cada pregunta que sigue con respuestas de otros
-- desde la última que vio, o con una elección nueva (y si eligieron la suya);
-- es lo único que cuenta el número de arriba. Aparte, hasta 20 preguntas de los
-- espacios que sigue que cumplieron las horas sin respuesta desde la última vez
-- que vio sus avisos. Lo propio no es novedad. Nunca mira el lazo de lo sin
-- firma: eso lo suma el navegador, con sus llaves.
-- Firma «comunidad_mis_avisos»: cuenta.
create function comunidad.mis_avisos(p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (tipo_codigo text, raiz_id uuid, respuestas_nuevas integer, es_eleccion_nueva boolean, es_la_suya boolean,
                 ocurrido_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  c_esperan_ayuda constant integer := 20;
  v_marcador uuid;
begin
  perform comunidad.marcar_que_va_por_cuenta();
  perform portero.exigir_firma_de_comunidad('comunidad_mis_avisos', array[uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  select pa.marcador_id into v_marcador from comunidad.participante pa where pa.cuenta_id = p_cuenta;

  return query
    with preguntas as (
      select q.raiz_id, n.cuantas, n.ultima_en,
             (e.respuesta_id is not null and e.elegida_en > coalesce(q.visto_en, '-infinity'::timestamptz)
              -- Quien pregunta eligió ella misma.
              and not (r.autoria_codigo = 'perfil'
                       and exists (select 1 from comunidad.perfil_reservado p where p.id = r.perfil_id and p.cuenta_id = p_cuenta)))
               as eleccion,
             coalesce(x.autoria_codigo = 'perfil'
                      and exists (select 1 from comunidad.perfil_reservado p where p.id = x.perfil_id and p.cuenta_id = p_cuenta), false)
               as suya,
             e.elegida_en
      from comunidad.preguntas_que_sigue(p_cuenta, v_marcador) q
      join comunidad.aporte r on r.id = q.raiz_id
      cross join lateral comunidad.respuestas_de_otros(q.raiz_id, q.visto_hasta_numero, p_cuenta, null, null) n
      left join comunidad.respuesta_elegida e on e.id = r.id
      left join comunidad.aporte x on x.id = e.respuesta_id
      where not comunidad.fuera_de_circulacion(r)
    ),
    esperan as (
      select distinct on (h.raiz_id) h.raiz_id, h.publicado_en + make_interval(hours => h.horas) as en
      from comunidad.seguimiento s
      cross join lateral (
        select x.raiz_id, x.publicado_en, a.horas
        from (select comunidad.ajuste_vigente(s.pais_codigo, 'horas_para_esperar_ayuda') as horas) a
        join comunidad.hilo x on x.pais_codigo = s.pais_codigo and x.espacio_codigo = s.espacio_codigo
        where a.horas is not null and x.esta_en_circulacion and x.esta_sin_responder
          and x.publicado_en <= now() - make_interval(hours => a.horas)
          and x.publicado_en > coalesce(s.visto_en, s.creado_en) - make_interval(hours => a.horas)
        order by x.publicado_en desc, x.raiz_id desc
        limit c_esperan_ayuda) h
      join comunidad.aporte r on r.id = h.raiz_id
      where s.marcador_id = v_marcador and s.tipo_codigo = 'espacio' and s.esta_activo
        and not (r.autoria_codigo = 'perfil'
                 and exists (select 1 from comunidad.perfil_reservado p where p.id = r.perfil_id and p.cuenta_id = p_cuenta))
      order by h.raiz_id, en desc
    )
    (select 'pregunta'::text, p.raiz_id, p.cuantas, p.eleccion, p.eleccion and p.suya,
            greatest(p.ultima_en, case when p.eleccion then p.elegida_en end)
     from preguntas p
     where p.cuantas > 0 or p.eleccion
     order by 6 desc, 2 desc)
    union all
    (select 'espera_ayuda'::text, w.raiz_id, 0, false, false, w.en
     from esperan w
     order by w.en desc, w.raiz_id desc
     limit c_esperan_ayuda);
end
$$;

comment on function comunidad.mis_avisos(uuid, bigint, integer, bytea) is 'Puerta: las preguntas que sigue con respuestas de otros desde la última que vio o con una elección nueva (y si eligieron la suya), y aparte hasta 20 preguntas de sus espacios que esperan ayuda. Lo propio no es novedad. Nunca mira lo sin firma. Solo lee.';

-- ---------------------------------------------------------------------------
-- i. Lo sin firma, con su llave
-- ---------------------------------------------------------------------------
-- Con las llaves del navegador (hasta 50) y la misma cuenta, cuántas respuestas
-- de otros hay en cada publicación suya sin firma desde la última que vio. Solo
-- lo que salió, no se retiró y no está bloqueado: compara los olvidos, como
-- comunidad.mis_sin_firma. Va sola en su transacción, y nunca con una puerta de
-- la cuenta (CV324). Solo lee.
-- Firma «comunidad_novedades_sin_firma»: cuenta y cada llave, en orden.
create function comunidad.novedades_sin_firma(p_cuenta uuid, p_llaves bytea[], p_vence bigint, p_numero integer, p_firma bytea)
  returns table (aporte_id uuid, respuestas_nuevas integer, ultimo_numero integer)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- Las llaves que guarda un navegador y se piden juntas, como mis_sin_firma.
  c_tope constant integer := 50;
begin
  perform comunidad.exigir_transaccion_de_la_llave();
  perform portero.exigir_firma_de_comunidad('comunidad_novedades_sin_firma',
    array[uuid_send(p_cuenta)] || coalesce(p_llaves, array[]::bytea[]), p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if coalesce(cardinality(p_llaves), 0) > c_tope then
    raise exception 'demasiados_pedidos' using errcode = 'CV320';
  end if;

  return query
    select s.aporte_id,
           (select count(*)::integer from comunidad.aporte a
            where a.raiz_id = s.aporte_id and a.numero_en_el_hilo > coalesce(v.visto_hasta_numero, 0)
              and a.autoria_codigo <> 'quien_pregunto' and not comunidad.fuera_de_circulacion(a)
              and not (a.autoria_codigo = 'perfil'
                       and exists (select 1 from comunidad.perfil_reservado p where p.id = a.perfil_id and p.cuenta_id = p_cuenta))),
           h.ultimo_numero
    from comunidad.sin_firma s
    join comunidad.participante pa on pa.cuenta_id = s.cuenta_id
    join comunidad.aporte r on r.id = s.aporte_id
    join comunidad.hilo h on h.raiz_id = s.aporte_id and h.es_principal
    left join comunidad.visto_sin_firma v on v.sin_firma_id = s.id
    where s.huella_de_la_llave in (select sha256(k.llave) from unnest(p_llaves) as k (llave))
      and s.cuenta_id = p_cuenta and s.olvidos_de_la_cuenta = pa.numero_de_olvidos
      and s.publicacion_id is null and s.aporte_id is not null and s.retiro_en is null
      and not comunidad.fuera_de_circulacion(r)
    order by s.aporte_id;
end
$$;

comment on function comunidad.novedades_sin_firma(uuid, bytea[], bigint, integer, bytea) is 'Puerta: con las llaves del navegador y la misma cuenta, cuántas respuestas de otros hay en cada publicación suya sin firma desde la última que vio. Solo lo que no está bloqueado. Va sola y nunca con una puerta de la cuenta. Solo lee.';

-- Con la llave y la misma cuenta, anota el número de la última respuesta que
-- vio la autora en lo suyo sin firma, solo en lo que ya salió y no está
-- bloqueado. No traba la fila de participante y lee lo sin firma sin trabarlo:
-- la tanda traba primero lo sin firma (sección 12). Su clave foránea toma el
-- candado más suave sobre lo sin firma, que convive con el de la tanda. Va sola
-- en su transacción, y nunca con una puerta de la cuenta (CV324). Nunca
-- retrocede ni pasa del último número del hilo.
-- Firma «comunidad_ya_vi_sin_firma»: cuenta, llave y número.
create function comunidad.ya_vi_lo_sin_firma(p_cuenta uuid, p_llave bytea, p_hasta integer, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_publicacion comunidad.sin_firma;
  v_olvidos integer;
  v_ultimo integer;
begin
  perform comunidad.exigir_transaccion_de_la_llave();
  perform portero.exigir_firma_de_comunidad('comunidad_ya_vi_sin_firma',
    array[uuid_send(p_cuenta), p_llave, int4send(p_hasta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_hasta is null or p_hasta < 0 then
    raise exception 'destino_invalido' using errcode = 'CV334';
  end if;

  select * into v_publicacion from comunidad.sin_firma s where s.huella_de_la_llave = sha256(p_llave);
  select pa.numero_de_olvidos into v_olvidos from comunidad.participante pa where pa.cuenta_id = p_cuenta;
  if v_publicacion.id is null or v_publicacion.cuenta_id is distinct from p_cuenta
     or v_publicacion.olvidos_de_la_cuenta is distinct from v_olvidos then
    raise exception 'llave_invalida' using errcode = 'CV315';
  end if;
  if v_publicacion.aporte_id is null or v_publicacion.retiro_en is not null then
    return;
  end if;
  select h.ultimo_numero into v_ultimo from comunidad.hilo h where h.raiz_id = v_publicacion.aporte_id and h.es_principal;
  if v_ultimo is null then
    return;
  end if;

  insert into comunidad.visto_sin_firma as v (sin_firma_id, visto_hasta_numero)
  values (v_publicacion.id, least(p_hasta, v_ultimo))
  on conflict (sin_firma_id) do update set visto_hasta_numero = excluded.visto_hasta_numero
    where v.visto_hasta_numero < excluded.visto_hasta_numero;
end
$$;

comment on function comunidad.ya_vi_lo_sin_firma(uuid, bytea, integer, bigint, integer, bytea) is 'Puerta: con la llave y la misma cuenta, anota hasta qué número vio la autora las respuestas de lo suyo sin firma, si salió y no está bloqueado. No traba la fila de participante ni lo sin firma. Va sola y nunca con una puerta de la cuenta.';

-- ---------------------------------------------------------------------------
-- j. El correo: pedirlo, apagarlo y ver cómo quedó
-- ---------------------------------------------------------------------------
-- Pide o apaga el correo del día para una opción, y anexa la prueba: para qué,
-- sí o no, con qué texto, con qué aviso de privacidad, desde la comunidad. La
-- primera respuesta se anota siempre, también «Ahora no»; después, solo lo que
-- cambia. Pedirlo pide la cuenta activa, un perfil vivo y su país abierto para
-- escribir (CV322); apagarlo funciona siempre. La hora se toma después de trabar
-- la fila de participante.
-- Firma «comunidad_poner_correo»: cuenta, opción, «si» o «no», clave del texto y
-- versión del aviso.
create function comunidad.poner_correo(p_cuenta uuid, p_finalidad text, p_dado boolean, p_texto_clave text, p_aviso_version text, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_participante comunidad.participante;
  v_perfil comunidad.perfil_reservado;
  v_antes boolean;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_poner_correo',
    array[uuid_send(p_cuenta), convert_to(p_finalidad, 'UTF8'),
          convert_to(case p_dado when true then 'si' when false then 'no' end, 'UTF8'),
          convert_to(p_texto_clave, 'UTF8'), convert_to(p_aviso_version, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_finalidad not in ('lo_suyo', 'espera_ayuda') then
    raise exception 'opcion_invalida' using errcode = 'CV336';
  end if;
  perform comunidad.exigir_texto_del_consentimiento(p_texto_clave, p_aviso_version);
  if p_dado and not identidad.cuenta_activa(p_cuenta) then
    raise exception 'cuenta_inactiva' using errcode = 'CV301';
  end if;
  v_participante := comunidad.trabar_participante(p_cuenta);
  if p_dado then
    v_perfil := comunidad.perfil_vivo(p_cuenta);
    if not comunidad.permite_escribir(v_perfil.pais_codigo) then
      raise exception 'comunidad_cerrada' using errcode = 'CV322';
    end if;
  end if;

  select c.esta_dado into v_antes from comunidad.consentimiento_de_correo c
  where c.marcador_de_correo_id = v_participante.marcador_de_correo_id and c.finalidad_codigo = p_finalidad
  order by c.ocurrido_en desc limit 1;
  if v_antes is not distinct from p_dado then
    return p_dado;
  end if;
  insert into comunidad.consentimiento_de_correo (id, marcador_de_correo_id, finalidad_codigo, esta_dado, texto_clave,
                                                  aviso_version, canal_codigo, ocurrido_en)
  values (gen_random_uuid(), v_participante.marcador_de_correo_id, p_finalidad, p_dado, p_texto_clave,
          p_aviso_version, 'comunidad', comunidad.hora_de_la_prueba(v_participante.marcador_de_correo_id));
  return p_dado;
end
$$;

comment on function comunidad.poner_correo(uuid, text, boolean, text, text, bigint, integer, bytea) is 'Puerta: pide o apaga el correo del día para una opción y anexa la prueba del consentimiento. Pedirlo pide la cuenta activa, un perfil vivo y el país abierto para escribir; apagarlo no falla nunca. Se puede repetir.';

-- Cómo quedó la elección del correo de la persona, por opción: si lo pidió y si
-- ya se le preguntó. Sin ninguna prueba, no se le preguntó.
-- Firma «comunidad_mi_correo»: cuenta.
create function comunidad.mi_correo(p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (finalidad_codigo text, esta_dado boolean)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_marcador uuid;
begin
  perform comunidad.marcar_que_va_por_cuenta();
  perform portero.exigir_firma_de_comunidad('comunidad_mi_correo', array[uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  select pa.marcador_de_correo_id into v_marcador from comunidad.participante pa where pa.cuenta_id = p_cuenta;
  return query
    select distinct on (c.finalidad_codigo) c.finalidad_codigo, c.esta_dado
    from comunidad.consentimiento_de_correo c
    where c.marcador_de_correo_id = v_marcador
    order by c.finalidad_codigo, c.ocurrido_en desc;
end
$$;

comment on function comunidad.mi_correo(uuid, bigint, integer, bytea) is 'Puerta: cómo quedó la elección del correo de la persona, por opción (lo_suyo, espera_ayuda). Una opción sin fila todavía no se le preguntó. Solo lee.';

-- Apaga el correo de la persona de un correo del día, desde su enlace, sin
-- entrar: anexa un «no» por cada opción que tenía encendida y aparta sus
-- correos por mandar. Solo apaga, nunca enciende. No pide la cuenta activa, ni
-- un perfil, ni la comunidad abierta. Si la persona ya no tiene ese número
-- (pidió que la olviden), no hace nada. Va sola en su transacción (CV324).
-- Devuelve si encontró a quién apagar.
-- Firma «comunidad_apagar_por_enlace»: correo, clave del texto y versión del aviso.
create function comunidad.apagar_correo_por_enlace(p_correo uuid, p_texto_clave text, p_aviso_version text, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_marcador uuid;
  v_cuenta uuid;
  v_participante comunidad.participante;
  v_finalidad text;
  v_fila record;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_apagar_por_enlace',
    array[uuid_send(p_correo), convert_to(p_texto_clave, 'UTF8'), convert_to(p_aviso_version, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  perform comunidad.exigir_texto_del_consentimiento(p_texto_clave, p_aviso_version);

  select d.marcador_de_correo_id into v_marcador from comunidad.correo_del_dia d where d.id = p_correo;
  if v_marcador is null then
    return false;
  end if;
  select pa.cuenta_id into v_cuenta from comunidad.participante pa where pa.marcador_de_correo_id = v_marcador;
  if v_cuenta is null then
    return false;
  end if;
  select * into v_participante from comunidad.participante pa where pa.cuenta_id = v_cuenta for update;
  -- Olvidada mientras tanto: su número cambió, y el enlace ya no lleva a ella.
  if v_participante.marcador_de_correo_id <> v_marcador then
    return false;
  end if;

  foreach v_finalidad in array array['espera_ayuda', 'lo_suyo'] loop
    if comunidad.correo_pedido(v_marcador, v_finalidad) then
      insert into comunidad.consentimiento_de_correo (id, marcador_de_correo_id, finalidad_codigo, esta_dado, texto_clave,
                                                      aviso_version, canal_codigo, correo_del_dia_id, ocurrido_en)
      values (gen_random_uuid(), v_marcador, v_finalidad, false, p_texto_clave, p_aviso_version, 'enlace_del_correo',
              p_correo, comunidad.hora_de_la_prueba(v_marcador));
    end if;
  end loop;

  -- Lo que esperaba ya no sale. Lo tomado puede estar saliendo: como mucho, ese.
  for v_fila in select d.id from comunidad.correo_del_dia d
                where d.marcador_de_correo_id = v_marcador and d.estado_codigo = 'por_mandar'
                order by d.id
                for no key update loop
    update comunidad.correo_del_dia d set estado_codigo = 'no_sale' where d.id = v_fila.id;
  end loop;
  return true;
end
$$;

comment on function comunidad.apagar_correo_por_enlace(uuid, text, text, bigint, integer, bytea) is 'Puerta: apaga el correo de la persona de un correo del día, desde su enlace y sin entrar: anexa un no por cada opción encendida y aparta sus correos por mandar. Solo apaga. Va sola en su transacción.';

-- ---------------------------------------------------------------------------
-- k. El correo del día: armar, tomar y anotar
-- ---------------------------------------------------------------------------
-- Arma el correo del día de un país, desde su hora y una sola copia a la vez:
-- toma el candado de aviso del país y del día y traba la fila de su corrida, o
-- sigue sin esperar si otra copia los tiene. Recorre a las personas en el orden de su número del correo, de 500 en
-- 500, y anota un correo a quien pidió el correo, tiene un perfil vivo en ese
-- país y tiene novedades hasta el corte de hoy, desde el corte de su último
-- correo que salió. Vence el del día anterior que no salió. No lee lo sin firma.
-- La primera llamada de cada vez (p_primera) se intenta como mucho cada 10
-- minutos. Devuelve a cuántas personas revisó: el servicio la llama hasta que
-- devuelva 0. Va sola en su transacción (CV324).
-- Firma «comunidad_armar_el_resumen»: país y «si» o «no».
create function comunidad.armar_el_resumen(p_pais text, p_primera boolean, p_vence bigint, p_numero integer, p_firma bytea) returns integer
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  c_personas_por_llamada constant integer := 500;
  c_minutos_entre_intentos constant integer := 10;
  v_zona text;
  v_hora integer;
  v_fecha date;
  v_corte timestamptz;
  v_corrida comunidad.corrida_del_correo;
  v_persona record;
  v_revisadas integer := 0;
  v_ultimo uuid;
  v_lo_suyo boolean;
  v_espera boolean;
  v_desde timestamptz;
  v_anterior timestamptz;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_armar_el_resumen',
    array[convert_to(p_pais, 'UTF8'), convert_to(case p_primera when true then 'si' when false then 'no' end, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  v_zona := comunidad.zona_del_pais(p_pais);
  v_hora := comunidad.ajuste_vigente(p_pais, 'correo_hora_del_resumen');
  if v_hora is null or v_hora > 23 then
    raise exception 'ajuste_faltante' using errcode = 'CV306';
  end if;
  v_fecha := (now() at time zone v_zona)::date;
  v_corte := (v_fecha::timestamp + make_interval(hours => v_hora)) at time zone v_zona;
  if now() < v_corte then
    return 0;
  end if;

  -- Una sola copia a la vez, y la otra sigue sin esperar. Saltar la fila trabada
  -- no alcanza el primer día: crear la fila espera a la otra copia que la está
  -- creando. Por eso primero un candado de aviso del país y el día, que se
  -- intenta sin esperar.
  if not pg_try_advisory_xact_lock(hashtextextended('comunidad.corrida_del_correo:' || p_pais || ':' || v_fecha::text, 0)) then
    return 0;
  end if;
  insert into comunidad.corrida_del_correo (pais_codigo, fecha_del_resumen, corte_en)
  values (p_pais, v_fecha, v_corte)
  on conflict (pais_codigo, fecha_del_resumen) do nothing;
  select * into v_corrida from comunidad.corrida_del_correo c
  where c.pais_codigo = p_pais and c.fecha_del_resumen = v_fecha
  for no key update skip locked;
  if not found or v_corrida.terminado_en is not null then
    return 0;
  end if;
  if p_primera and v_corrida.intentado_en > now() - make_interval(mins => c_minutos_entre_intentos) then
    return 0;
  end if;

  for v_persona in
    select pa.cuenta_id, pa.marcador_id, pa.marcador_de_correo_id
    from comunidad.participante pa
    where v_corrida.ultimo_marcador_de_correo_id is null or pa.marcador_de_correo_id > v_corrida.ultimo_marcador_de_correo_id
    order by pa.marcador_de_correo_id
    limit c_personas_por_llamada
  loop
    v_revisadas := v_revisadas + 1;
    v_ultimo := v_persona.marcador_de_correo_id;
    v_lo_suyo := comunidad.correo_pedido(v_persona.marcador_de_correo_id, 'lo_suyo');
    v_espera := comunidad.correo_pedido(v_persona.marcador_de_correo_id, 'espera_ayuda');
    continue when not (v_lo_suyo or v_espera);
    continue when not exists (select 1 from comunidad.perfil_reservado p
                              where p.cuenta_id = v_persona.cuenta_id and p.archivado_en is null and p.pais_codigo = p_pais);
    continue when exists (select 1 from comunidad.correo_del_dia d
                          where d.marcador_de_correo_id = v_persona.marcador_de_correo_id
                            and (d.fecha_del_resumen >= v_fecha
                                 or (d.estado_codigo = 'tomado' and d.tomado_hasta_en > now())));
    -- Desde el corte de su último correo que salió: uno que venció no cuenta.
    select c.corte_en, d.mandado_en into v_desde, v_anterior
    from comunidad.correo_del_dia d
    join comunidad.corrida_del_correo c on c.pais_codigo = d.pais_codigo and c.fecha_del_resumen = d.fecha_del_resumen
    where d.marcador_de_correo_id = v_persona.marcador_de_correo_id and d.estado_codigo = 'mandado'
    order by d.fecha_del_resumen desc
    limit 1;
    if not found then
      v_desde := null;
      v_anterior := null;
    end if;
    v_lo_suyo := v_lo_suyo and comunidad.hay_novedad_de_lo_suyo(v_persona.cuenta_id, v_persona.marcador_id, v_desde, v_corte);
    v_espera := v_espera and comunidad.hay_espera_de_ayuda(v_persona.cuenta_id, v_persona.marcador_id, v_desde, v_corte);
    continue when not (v_lo_suyo or v_espera);

    perform comunidad.vencer_el_anterior(v_persona.marcador_de_correo_id, v_fecha);
    insert into comunidad.correo_del_dia (id, marcador_de_correo_id, pais_codigo, fecha_del_resumen, incluye_lo_suyo,
                                          incluye_espera_ayuda, estado_codigo, anterior_mandado_en, intentos)
    values (gen_random_uuid(), v_persona.marcador_de_correo_id, p_pais, v_fecha, v_lo_suyo, v_espera, 'por_mandar', v_anterior, 0)
    on conflict (marcador_de_correo_id, fecha_del_resumen) do nothing;
  end loop;

  update comunidad.corrida_del_correo c
     set intentado_en = now(),
         ultimo_marcador_de_correo_id = coalesce(v_ultimo, c.ultimo_marcador_de_correo_id),
         terminado_en = case when v_revisadas < c_personas_por_llamada then now() end
   where c.pais_codigo = p_pais and c.fecha_del_resumen = v_fecha;
  return v_revisadas;
end
$$;

comment on function comunidad.armar_el_resumen(text, boolean, bigint, integer, bytea) is 'Puerta: arma el correo del día de un país desde su hora, una sola copia a la vez, de 500 personas por llamada en el orden de su número del correo. Cuenta solo lo que nació hasta el corte de hoy, vence el del día anterior que no salió y no lee lo sin firma. Devuelve a cuántas revisó. Va sola en su transacción.';

-- Entrega hasta 50 correos por mandar, con su dirección (que lee identidad), la
-- ficha de la toma y su plazo, primero a quien hace más tiempo que no recibe
-- uno. Traba la fila del envío: no entrega nada mientras otra toma no venció o
-- no hay cupo, ni más que el tope del día del servicio de correo. Aparta los que
-- ya no salen: revisa las opciones por las que se armó cada uno, la cuenta
-- activa y el perfil vivo. Vence lo que pasó su plazo o espera a otro servicio.
-- Nunca traba participante: toma saltando lo que otra transacción tiene. Va sola
-- en su transacción (CV324). Lo del servicio de correo (su tope, su día y las
-- horas para reintentar) viene de la configuración del servicio.
-- Firma «comunidad_tomar_correos»: servicio, tope, zona del día y horas.
create function comunidad.tomar_correos(p_proveedor text, p_tope_del_dia integer, p_zona_del_dia text, p_horas_para_reintentar integer, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (correo_id uuid, direccion text, toma_id uuid, tomado_hasta_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  c_por_toma constant integer := 50;
  c_minutos_de_la_toma constant integer := 5;
  v_envio comunidad.envio_de_correo;
  v_cupo integer;
  v_toma uuid := gen_random_uuid();
  v_hasta timestamptz := now() + make_interval(mins => c_minutos_de_la_toma);
  v_correo comunidad.correo_del_dia;
  v_cuenta uuid;
  v_direccion text;
  v_dados integer := 0;
  v_vencido record;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_tomar_correos',
    array[convert_to(p_proveedor, 'UTF8'), int4send(p_tope_del_dia), convert_to(p_zona_del_dia, 'UTF8'),
          int4send(p_horas_para_reintentar)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  perform comunidad.exigir_configuracion_del_correo(p_proveedor, coalesce(p_tope_del_dia, 0), p_zona_del_dia, coalesce(p_horas_para_reintentar, 0));

  insert into comunidad.envio_de_correo (proveedor_codigo) values (p_proveedor) on conflict (proveedor_codigo) do nothing;
  select * into v_envio from comunidad.envio_de_correo e where e.proveedor_codigo = p_proveedor for no key update;
  if v_envio.sin_cupo_hasta_en > now() then
    return;
  end if;
  if exists (select 1 from comunidad.correo_del_dia d where d.estado_codigo = 'tomado' and d.tomado_hasta_en > now()) then
    return;
  end if;
  v_cupo := least(c_por_toma, p_tope_del_dia - (
    select count(*)::integer from comunidad.correo_del_dia d
    where d.estado_codigo = 'mandado' and d.proveedor_codigo = p_proveedor
      and d.mandado_en >= comunidad.inicio_del_dia(p_zona_del_dia, now())));
  if v_cupo <= 0 then
    return;
  end if;

  -- Lo que pasó su plazo, o espera un reintento con otro servicio: un reintento
  -- va siempre al mismo servicio, con la misma llave.
  for v_vencido in select d.id from comunidad.correo_del_dia d
                   where (d.estado_codigo = 'por_mandar' or (d.estado_codigo = 'tomado' and d.tomado_hasta_en <= now()))
                     and (d.vence_en <= now() or d.proveedor_codigo <> p_proveedor)
                   order by d.id
                   for no key update skip locked loop
    update comunidad.correo_del_dia d set estado_codigo = 'vencido', toma_id = null, tomado_hasta_en = null where d.id = v_vencido.id;
  end loop;

  for v_correo in
    select d.* from comunidad.correo_del_dia d
    where (d.estado_codigo = 'por_mandar' or (d.estado_codigo = 'tomado' and d.tomado_hasta_en <= now()))
      and (d.proximo_intento_en is null or d.proximo_intento_en <= now())
    order by d.anterior_mandado_en nulls first, d.id
    for no key update skip locked
  loop
    exit when v_dados >= v_cupo;
    select pa.cuenta_id into v_cuenta from comunidad.participante pa where pa.marcador_de_correo_id = v_correo.marcador_de_correo_id;
    v_direccion := null;
    if v_cuenta is not null
       and ((v_correo.incluye_lo_suyo and comunidad.correo_pedido(v_correo.marcador_de_correo_id, 'lo_suyo'))
            or (v_correo.incluye_espera_ayuda and comunidad.correo_pedido(v_correo.marcador_de_correo_id, 'espera_ayuda')))
       and exists (select 1 from comunidad.perfil_reservado p where p.cuenta_id = v_cuenta and p.archivado_en is null) then
      v_direccion := identidad.correo_para_la_comunidad(v_cuenta);
    end if;
    if v_direccion is null then
      update comunidad.correo_del_dia d set estado_codigo = 'no_sale', toma_id = null, tomado_hasta_en = null where d.id = v_correo.id;
      continue;
    end if;
    update comunidad.correo_del_dia d
       set estado_codigo = 'tomado', toma_id = v_toma, tomado_hasta_en = v_hasta,
           proveedor_codigo = coalesce(d.proveedor_codigo, p_proveedor),
           vence_en = coalesce(d.vence_en, now() + make_interval(hours => p_horas_para_reintentar))
     where d.id = v_correo.id;
    correo_id := v_correo.id;
    direccion := v_direccion;
    toma_id := v_toma;
    tomado_hasta_en := v_hasta;
    return next;
    v_dados := v_dados + 1;
  end loop;
end
$$;

comment on function comunidad.tomar_correos(text, integer, text, integer, bigint, integer, bytea) is 'Puerta: entrega hasta 50 correos por mandar, con su dirección, la ficha de la toma y su plazo, primero a quien hace más tiempo que no recibe uno. Una sola toma a la vez, nunca sin cupo ni más que el tope del día. Aparta los que ya no salen. Va sola en su transacción.';

-- Anota, con la ficha de su toma, lo que respondió el servicio de correo:
--   * mandado: lo aceptó (con su número, si lo dio; sin él si la llave ya se
--     usó con otros datos: puede faltar un correo, nunca sobra uno);
--   * reintento: un error que puede pasar; vuelve a «por mandar», cada vez más
--     espaciado, hasta su plazo;
--   * rechazado: no lo aceptará nunca;
--   * espera: pidió esperar; vuelve a «por mandar» sin contar un intento;
--   * sin_cupo: se acabó el cupo del día o del mes; vuelve a «por mandar» sin
--     contar un intento, y pausa las tomas hasta p_sin_cupo_hasta.
-- Si la ficha ya no es la vigente, no cambia nada y devuelve falso. Va sola en
-- su transacción (CV324).
-- Firma «comunidad_anotar_correo»: correo, ficha, resultado, error, número del
-- servicio y hasta cuándo no hay cupo, en segundos desde 1970 (vacíos si no vienen).
create function comunidad.anotar_correo(p_correo uuid, p_toma uuid, p_resultado text, p_error text, p_mensaje text, p_sin_cupo_hasta bigint, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  -- El reintento se espacia: 1, 2, 4... minutos, hasta una hora.
  c_minutos_maximos constant integer := 60;
  v comunidad.correo_del_dia;
  v_proximo timestamptz;
  v_hasta timestamptz;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_anotar_correo',
    array[uuid_send(p_correo), uuid_send(p_toma), convert_to(p_resultado, 'UTF8'),
          coalesce(convert_to(p_error, 'UTF8'), ''::bytea), coalesce(convert_to(p_mensaje, 'UTF8'), ''::bytea),
          coalesce(int8send(p_sin_cupo_hasta), ''::bytea)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if p_resultado not in ('mandado', 'reintento', 'rechazado', 'espera', 'sin_cupo')
     or (p_resultado = 'mandado' and p_error is not null and p_error <> 'llave_con_otros_datos')
     or (p_resultado in ('reintento', 'rechazado')
         and (p_error is null or p_error not in ('no_responde', 'error_temporal', 'no_lo_acepta', 'llave_con_otros_datos')))
     or (p_resultado = 'espera' and p_error is distinct from 'demasiados_pedidos')
     or (p_resultado = 'sin_cupo'
         and (p_error is null or p_error not in ('sin_cupo_del_dia', 'sin_cupo_del_mes') or p_sin_cupo_hasta is null))
     or (p_mensaje is not null and (p_resultado <> 'mandado' or char_length(p_mensaje) not between 1 and 200)) then
    raise exception 'respuesta_invalida' using errcode = 'CV337';
  end if;

  -- Sin cupo: la fila del envío se traba primero, después el correo, como en
  -- tomar_correos; y se pausa solo si la ficha es la vigente.
  if p_resultado = 'sin_cupo' then
    perform 1 from comunidad.envio_de_correo e
    where e.proveedor_codigo = (select d.proveedor_codigo from comunidad.correo_del_dia d where d.id = p_correo)
    for no key update;
  end if;

  select * into v from comunidad.correo_del_dia d
  where d.id = p_correo and d.toma_id = p_toma and d.estado_codigo = 'tomado'
  for no key update;
  if not found then
    return false;
  end if;

  if p_resultado = 'sin_cupo' then
    v_hasta := to_timestamp(p_sin_cupo_hasta);
    update comunidad.envio_de_correo e
       set sin_cupo_desde_en = case when e.sin_cupo_hasta_en > now() then e.sin_cupo_desde_en else now() end,
           sin_cupo_hasta_en = greatest(v_hasta, now())
     where e.proveedor_codigo = v.proveedor_codigo;
  end if;

  if p_resultado = 'mandado' then
    update comunidad.correo_del_dia d
       set estado_codigo = 'mandado', mandado_en = now(), mensaje_en_el_proveedor = p_mensaje, intentos = d.intentos + 1,
           ultimo_error_codigo = p_error, toma_id = null, tomado_hasta_en = null, proximo_intento_en = null
     where d.id = v.id;
  elsif p_resultado = 'rechazado' then
    update comunidad.correo_del_dia d
       set estado_codigo = 'rechazado', intentos = d.intentos + 1, ultimo_error_codigo = p_error,
           toma_id = null, tomado_hasta_en = null, proximo_intento_en = null
     where d.id = v.id;
  elsif p_resultado = 'reintento' then
    v_proximo := now() + make_interval(mins => least(c_minutos_maximos, power(2, least(v.intentos, 10))::integer));
    update comunidad.correo_del_dia d
       set estado_codigo = case when d.vence_en <= v_proximo then 'vencido' else 'por_mandar' end,
           intentos = d.intentos + 1, ultimo_error_codigo = p_error, toma_id = null, tomado_hasta_en = null,
           proximo_intento_en = case when d.vence_en <= v_proximo then null else v_proximo end
     where d.id = v.id;
  else
    -- La espera y el cupo agotado no cuentan como intento ni mueven el plazo.
    update comunidad.correo_del_dia d
       set estado_codigo = 'por_mandar', ultimo_error_codigo = p_error, toma_id = null, tomado_hasta_en = null,
           proximo_intento_en = null
     where d.id = v.id;
  end if;
  return true;
end
$$;

comment on function comunidad.anotar_correo(uuid, uuid, text, text, text, bigint, bigint, integer, bytea) is 'Puerta: con la ficha de su toma, anota lo que respondió el servicio de correo (mandado, reintento, rechazado, espera o sin cupo). Si la ficha ya no es la vigente, no cambia nada. La espera y el cupo agotado no cuentan como intento; el cupo agotado pausa las tomas. Va sola en su transacción.';

-- ---------------------------------------------------------------------------
-- l. El aviso a la fundadora cuando el correo deja de salir
-- ---------------------------------------------------------------------------
-- Qué casos están abiertos y desde cuándo, sin datos de nadie (sección 7):
--   * sin_cupo: el servicio de correo dijo que se acabó el cupo del día o del mes;
--   * tope_lleno: el tope del día se llenó dos días seguidos del servicio de correo;
--   * vencidos: en las últimas 24 horas vencieron, en un país, más correos que su
--     ajuste correo_vencidos_para_avisar.
-- Va sola en su transacción (CV324). Solo lee.
-- Firma «comunidad_casos_del_correo»: servicio, tope y zona del día.
create function comunidad.casos_del_correo(p_proveedor text, p_tope_del_dia integer, p_zona_del_dia text, p_vence bigint, p_numero integer, p_firma bytea)
  returns table (caso_codigo text, desde_en timestamptz)
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_hoy timestamptz;
  v_ayer timestamptz;
  v_anteayer timestamptz;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_casos_del_correo',
    array[convert_to(p_proveedor, 'UTF8'), int4send(p_tope_del_dia), convert_to(p_zona_del_dia, 'UTF8')],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  perform comunidad.exigir_configuracion_del_correo(p_proveedor, coalesce(p_tope_del_dia, 0), p_zona_del_dia, null);
  v_hoy := comunidad.inicio_del_dia(p_zona_del_dia, now());
  v_ayer := comunidad.inicio_del_dia(p_zona_del_dia, v_hoy - interval '1 hour');
  v_anteayer := comunidad.inicio_del_dia(p_zona_del_dia, v_ayer - interval '1 hour');

  return query
    with dias as (
      select x.desde, x.hasta,
             (select count(*) from comunidad.correo_del_dia d
              where d.estado_codigo = 'mandado' and d.proveedor_codigo = p_proveedor
                and d.mandado_en >= x.desde and d.mandado_en < x.hasta) >= p_tope_del_dia as lleno
      from (values (v_anteayer, v_ayer), (v_ayer, v_hoy), (v_hoy, 'infinity'::timestamptz)) as x (desde, hasta)
    ),
    llenos as (
      select min(a.desde) as desde
      from dias a join dias b on b.desde = a.hasta
      where a.lleno and b.lleno
    )
    select 'sin_cupo'::text, e.sin_cupo_desde_en
    from comunidad.envio_de_correo e
    where e.proveedor_codigo = p_proveedor and e.sin_cupo_hasta_en > now()
    union all
    select 'tope_lleno'::text, l.desde from llenos l where l.desde is not null
    union all
    select 'vencidos'::text, min(v.desde)
    from (select d.pais_codigo, min(d.actualizado_en) as desde, count(*) as cuantos
          from comunidad.correo_del_dia d
          where d.estado_codigo = 'vencido' and d.actualizado_en > now() - interval '24 hours'
          group by d.pais_codigo) v
    where v.cuantos > coalesce(comunidad.ajuste_vigente(v.pais_codigo, 'correo_vencidos_para_avisar'), 2147483647)
    having count(*) > 0;
end
$$;

comment on function comunidad.casos_del_correo(text, integer, text, bigint, integer, bytea) is 'Puerta: qué casos del aviso a la fundadora están abiertos y desde cuándo (sin cupo, el tope lleno dos días seguidos, demasiados vencidos en un día), sin datos de nadie. Va sola en su transacción. Solo lee.';

-- Anota que sale el correo del aviso a la fundadora, como mucho una vez por día
-- del servicio de correo: devuelve verdadero si toca mandarlo (y lo anota) y
-- falso si ya salió hoy. Lo anotado primero y lo mandado después. Va sola en su
-- transacción (CV324).
-- Firma «comunidad_anotar_aviso»: servicio y zona del día.
create function comunidad.anotar_aviso(p_proveedor text, p_zona_del_dia text, p_vence bigint, p_numero integer, p_firma bytea) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.envio_de_correo;
begin
  perform comunidad.exigir_transaccion_propia();
  perform portero.exigir_firma_de_comunidad('comunidad_anotar_aviso',
    array[convert_to(p_proveedor, 'UTF8'), convert_to(p_zona_del_dia, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  perform comunidad.exigir_configuracion_del_correo(p_proveedor, null, p_zona_del_dia, null);

  insert into comunidad.envio_de_correo (proveedor_codigo) values (p_proveedor) on conflict (proveedor_codigo) do nothing;
  select * into v from comunidad.envio_de_correo e where e.proveedor_codigo = p_proveedor for no key update;
  if v.aviso_al_equipo_en >= comunidad.inicio_del_dia(p_zona_del_dia, now()) then
    return false;
  end if;
  update comunidad.envio_de_correo e set aviso_al_equipo_en = now() where e.proveedor_codigo = p_proveedor;
  return true;
end
$$;

comment on function comunidad.anotar_aviso(text, text, bigint, integer, bytea) is 'Puerta: anota que sale el correo del aviso a la fundadora, como mucho una vez por día del servicio de correo. Devuelve si toca mandarlo. Va sola en su transacción.';

-- ---------------------------------------------------------------------------
-- m. En identidad: la dirección de una cuenta, solo para tomar los correos
-- ---------------------------------------------------------------------------
-- La comunidad no lee control.cuenta ni guarda ninguna dirección: la da
-- identidad, en el momento de mandar, solo si la cuenta está activa. Solo la
-- ejecuta el rol de la comunidad, y solo la llama comunidad.tomar_correos (lo
-- revisa el verificador). La dirección viaja en la respuesta de la toma y no se
-- escribe en ninguna tabla de la comunidad.
create function identidad.correo_para_la_comunidad(p_cuenta uuid) returns text
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
  as $$ select c.correo from control.cuenta c where c.id = p_cuenta and c.estado = 'activa' $$;

comment on function identidad.correo_para_la_comunidad(uuid) is 'La dirección de correo de una cuenta, solo si está activa; vacía si no. Solo la ejecuta el rol de la comunidad, y solo la llama comunidad.tomar_correos, para entregar los correos del día.';

-- ---------------------------------------------------------------------------
-- n. Lo que es del rol de la comunidad, reemplazado actuando como él
-- ---------------------------------------------------------------------------
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_comunidad;

-- Olvidar a la cuenta entera: lo de la etapa 2 (y su decisión g), y además, en
-- la misma actualización de su fila de participante, el número de su correo
-- cambia por otro: el enlace de baja de un correo viejo y lo que guarda el
-- servicio de correo ya no llevan a ella. Sigue escribiendo siempre lo mismo.
create or replace function comunidad.olvidar_perfil(p_perfil uuid, p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_perfil comunidad.perfil_reservado;
  v_antes comunidad.perfil_reservado;
  v_despues comunidad.perfil_reservado;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_olvidar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_perfil from comunidad.perfil_reservado p where p.id = p_perfil;
  if not found or (v_perfil.olvidado_en is null and v_perfil.cuenta_id <> p_cuenta) then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;

  -- La fila de la persona primero, como en toda puerta que actúa por su cuenta.
  perform comunidad.trabar_participante(p_cuenta);
  if not exists (select 1 from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta) then
    return;
  end if;
  update comunidad.participante pa
     set numero_de_olvidos = pa.numero_de_olvidos + 1, fecha_del_ultimo_olvido = (now() at time zone 'UTC')::date,
         marcador_id = gen_random_uuid(), marcador_de_correo_id = gen_random_uuid()
   where pa.cuenta_id = p_cuenta;

  for v_antes in select * from comunidad.perfil_reservado p where p.cuenta_id = p_cuenta order by p.id for update loop
    update comunidad.perfil_reservado p
       set cuenta_id = null, nombre_visible = null, rol_codigo = null, rubro_codigo = null,
           region_codigo = null, tamano_codigo = null, normas_version = null, descripcion_cambiada_en = null,
           archivado_en = coalesce(p.archivado_en, now()), olvidado_en = now()
     where p.id = v_antes.id
     returning * into v_despues;
    perform comunidad.mover_conteo(v_antes, v_despues);
  end loop;
end
$$;

comment on function comunidad.olvidar_perfil(uuid, uuid, bigint, integer, bytea) is 'Puerta: la persona pide borrar sus datos (Ley 29733). Olvida a la cuenta firmada entera: vacía todos sus perfiles vivos y cambia su fila de participante, que suelta sus marcas, lo que seguía y su correo, y bloquea lo sin firma. No falla para quien tiene el derecho y se puede repetir.';

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- o. Permisos y dueños
-- ---------------------------------------------------------------------------
-- La lista cerrada del rol de la comunidad, tabla por tabla. Lo reservado de
-- esta etapa, para sus puertas; del plano de control fuera de lo suyo, nada: de
-- una cuenta, si está activa y su dirección, por las funciones de identidad.
grant select, insert, update on table comunidad.seguimiento to coddvisor_comunidad;
grant select, insert, update on table comunidad.visto_sin_firma to coddvisor_comunidad;
grant select, insert on table comunidad.consentimiento_de_correo to coddvisor_comunidad;
grant select, insert, update on table comunidad.correo_del_dia to coddvisor_comunidad;
grant select, insert, update on table comunidad.corrida_del_correo to coddvisor_comunidad;
grant select, insert, update on table comunidad.envio_de_correo to coddvisor_comunidad;

revoke all on function comunidad.numerar_en_el_hilo() from public;
revoke all on function comunidad.rechazar_cambio_del_correo() from public;
revoke all on function comunidad.exigir_consentimiento_en_orden() from public;
revoke all on function comunidad.zona_del_pais(text) from public;
revoke all on function comunidad.inicio_del_dia(text, timestamptz) from public;
revoke all on function comunidad.firma_a_la_vista(comunidad.aporte) from public;
revoke all on function comunidad.preguntas_propias(uuid) from public;
revoke all on function comunidad.preguntas_que_sigue(uuid, uuid) from public;
revoke all on function comunidad.respuestas_de_otros(uuid, integer, uuid, timestamptz, timestamptz) from public;
revoke all on function comunidad.correo_pedido(uuid, text) from public;
revoke all on function comunidad.hay_novedad_de_lo_suyo(uuid, uuid, timestamptz, timestamptz) from public;
revoke all on function comunidad.hay_espera_de_ayuda(uuid, uuid, timestamptz, timestamptz) from public;
revoke all on function comunidad.marcar_que_va_por_cuenta() from public;
revoke all on function comunidad.exigir_transaccion_de_la_llave() from public;
revoke all on function comunidad.exigir_configuracion_del_correo(text, integer, text, integer) from public;
revoke all on function comunidad.exigir_texto_del_consentimiento(text, text) from public;
revoke all on function comunidad.hora_de_la_prueba(uuid) from public;
revoke all on function comunidad.vencer_el_anterior(uuid, date) from public;
revoke all on function comunidad.seguir(uuid, text, uuid, text, uuid, boolean, bigint, integer, bytea) from public;
revoke all on function comunidad.ya_lo_vi(uuid, uuid, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.mis_seguimientos(uuid, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.lo_que_sigo(uuid, timestamptz, uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.mis_avisos(uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.novedades_sin_firma(uuid, bytea[], bigint, integer, bytea) from public;
revoke all on function comunidad.ya_vi_lo_sin_firma(uuid, bytea, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.poner_correo(uuid, text, boolean, text, text, bigint, integer, bytea) from public;
revoke all on function comunidad.mi_correo(uuid, bigint, integer, bytea) from public;
revoke all on function comunidad.apagar_correo_por_enlace(uuid, text, text, bigint, integer, bytea) from public;
revoke all on function comunidad.armar_el_resumen(text, boolean, bigint, integer, bytea) from public;
revoke all on function comunidad.tomar_correos(text, integer, text, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.anotar_correo(uuid, uuid, text, text, text, bigint, bigint, integer, bytea) from public;
revoke all on function comunidad.casos_del_correo(text, integer, text, bigint, integer, bytea) from public;
revoke all on function comunidad.anotar_aviso(text, text, bigint, integer, bytea) from public;
revoke all on function identidad.correo_para_la_comunidad(uuid) from public;

-- Lo que solo lee o calcula, para las puertas.
grant execute on function comunidad.zona_del_pais(text) to coddvisor_comunidad;
grant execute on function comunidad.inicio_del_dia(text, timestamptz) to coddvisor_comunidad;
grant execute on function comunidad.firma_a_la_vista(comunidad.aporte) to coddvisor_comunidad;
grant execute on function comunidad.preguntas_propias(uuid) to coddvisor_comunidad;
grant execute on function comunidad.preguntas_que_sigue(uuid, uuid) to coddvisor_comunidad;
grant execute on function comunidad.respuestas_de_otros(uuid, integer, uuid, timestamptz, timestamptz) to coddvisor_comunidad;
grant execute on function comunidad.correo_pedido(uuid, text) to coddvisor_comunidad;
grant execute on function comunidad.hay_novedad_de_lo_suyo(uuid, uuid, timestamptz, timestamptz) to coddvisor_comunidad;
grant execute on function comunidad.hay_espera_de_ayuda(uuid, uuid, timestamptz, timestamptz) to coddvisor_comunidad;
grant execute on function comunidad.marcar_que_va_por_cuenta() to coddvisor_comunidad;
grant execute on function comunidad.exigir_transaccion_de_la_llave() to coddvisor_comunidad;
grant execute on function comunidad.exigir_configuracion_del_correo(text, integer, text, integer) to coddvisor_comunidad;
grant execute on function comunidad.exigir_texto_del_consentimiento(text, text) to coddvisor_comunidad;
grant execute on function comunidad.hora_de_la_prueba(uuid) to coddvisor_comunidad;
grant execute on function identidad.correo_para_la_comunidad(uuid) to coddvisor_comunidad;

-- Las puertas, para el servicio.
grant execute on function comunidad.seguir(uuid, text, uuid, text, uuid, boolean, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.ya_lo_vi(uuid, uuid, integer, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.mis_seguimientos(uuid, integer, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.lo_que_sigo(uuid, timestamptz, uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.mis_avisos(uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.novedades_sin_firma(uuid, bytea[], bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.ya_vi_lo_sin_firma(uuid, bytea, integer, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.poner_correo(uuid, text, boolean, text, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.mi_correo(uuid, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.apagar_correo_por_enlace(uuid, text, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.armar_el_resumen(text, boolean, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.tomar_correos(text, integer, text, integer, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.anotar_correo(uuid, uuid, text, text, text, bigint, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.casos_del_correo(text, integer, text, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.anotar_aviso(text, text, bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad. Fuera de
-- Supabase esos roles no existen. Va antes de cambiar los dueños, y solo sobre
-- lo que todavía es de quien migra, como en la #117.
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
        union all
        select 'identidad.correo_para_la_comunidad(uuid)'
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
alter function identidad.correo_para_la_comunidad(uuid) owner to coddvisor_identidad;
alter function comunidad.vencer_el_anterior(uuid, date) owner to coddvisor_comunidad;
alter function comunidad.seguir(uuid, text, uuid, text, uuid, boolean, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.ya_lo_vi(uuid, uuid, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.mis_seguimientos(uuid, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.lo_que_sigo(uuid, timestamptz, uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.mis_avisos(uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.novedades_sin_firma(uuid, bytea[], bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.ya_vi_lo_sin_firma(uuid, bytea, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.poner_correo(uuid, text, boolean, text, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.mi_correo(uuid, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.apagar_correo_por_enlace(uuid, text, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.armar_el_resumen(text, boolean, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.tomar_correos(text, integer, text, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.anotar_correo(uuid, uuid, text, text, text, bigint, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.casos_del_correo(text, integer, text, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.anotar_aviso(text, text, bigint, integer, bytea) owner to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
revoke create on schema identidad from coddvisor_identidad;
revoke coddvisor_identidad from current_user;
