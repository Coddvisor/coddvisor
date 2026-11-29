-- La comunidad, etapa 2: lo que carga el equipo.
--
-- Sigue la sección 10 de arquitectura/propuestas/comunidad-etapa-2.md y «Cómo
-- se publicaría» de comunidad-contenido-inicial.md, con las tres decisiones
-- que la fundadora tomó el 29-nov-2026 antes de construirla: una tabla de
-- fuentes para las varias guías de una respuesta, ediciones que se anexan
-- cuando el equipo rehace un texto, y la migración del sitio independiente del
-- libro de reclamaciones (esa va en su propia solicitud).
--
-- Qué trae:
--   * comunidad.guia_verificada (catálogo, solo se anexa): cada fecha en que
--     una guía del sitio se verificó contra la norma. La más reciente es la de
--     hoy: la respuesta de ejemplo que cita una anterior quedó para revisar.
--   * comunidad.fuente (común, solo se anexa): las guías de donde sale cada
--     edición de una respuesta de ejemplo, en orden y con la fecha de la guía
--     que se usó. De aquí sale «Sale de», y no del texto, que no lleva enlaces.
--   * comunidad.edicion (reservada, solo se anexa): cada texto que el equipo
--     escribió para una pregunta de ejemplo o su respuesta. El aporte lleva el de
--     la última y su número; los de antes quedan donde la aplicación no los lee.
--   * comunidad.copia_de_guia (reservada): de cada pregunta del sitio, la marca
--     del último cambio que se copió y si el sitio la dejó de publicar. Así una
--     lista vieja no pisa una corrección más nueva, y lo quitado no vuelve.
--   * Reglas nuevas de comunidad.aporte, de las fuentes y de la elección (ver
--     abajo) y las filas de comunidad.guia (nació vacía) con sus fechas: las 27
--     guías que publica hoy el sitio, armadas por
--     herramientas/comunidad/armar-carga.mjs desde los archivos del sitio.
--   * comunidad.cargar_del_equipo: carga o rehace una pregunta de ejemplo con
--     su respuesta. Solo la ejecuta el rol de la comunidad, que toma quien migra.
--   * comunidad.recibir_de_guia: la puerta firmada con que el servicio copia
--     una pregunta publicada de una guía, con su respuesta del equipo elegida.
--   * comunidad.quitar_de_guia: la puerta firmada con que el servicio saca de
--     circulación, con su respuesta, una pregunta que el sitio ya no publica (la
--     archivó, por ejemplo porque traía datos de una persona).
--
-- Decisiones de esta migración (la explicación larga está en la solicitud):
--   * cargar_del_equipo es del rol de la comunidad y no corre con los permisos
--     de su dueño: solo la ejecuta ese rol, y ese rol solo lo toma quien migra,
--     dentro de una migración (grant ... with set true, y se retira al final).
--     comunidad.reconstruir_conteo la ejecuta quien migra con su propio rol,
--     porque usa solo piezas de quien migra. Esta no puede: todo aporte nace por
--     comunidad.al_nacer_un_aporte, que es del rol de la comunidad, y en Supabase
--     quien migra no es superusuario ni hereda sus permisos (inherit false).
--   * Los ids de lo cargado salen de su origen y su clave (UUID versión 8, como
--     las filas de las listas): la misma pregunta da siempre el mismo id, así
--     cargar o copiar dos veces, o dos copias a la vez, chocan en la misma fila.
--   * El historial de lo que escribe el equipo es reservado. Si fuera común, un
--     texto que sale de circulación (la etapa 4 lo hará por orden legal) seguiría
--     a la vista en sus ediciones, que no se pueden borrar.
--   * Lo copiado de una guía no tiene historial: la pregunta y la respuesta se
--     reemplazan en su lugar, igual que en el sitio, que no guarda el texto de
--     antes al corregir una pregunta ni al cambiar una respuesta. Guardarlo aquí
--     dejaría lo que el sitio quitó (un DNI, por ejemplo).
--   * Cada copia firma la marca del último cambio de la pregunta en el sitio. Lo
--     que llega con una marca más vieja que la ya copiada no cambia el texto: solo
--     sube el «A mí también me pasa», que en el sitio solo crece. Lo que el sitio
--     dejó de publicar queda anotado aunque nunca se haya copiado, y no vuelve.
--   * Lo de ejemplo se guarda atado: una regla que la base revisa al terminar la
--     transacción exige que el aporte lleve el texto de su última edición y que la
--     respuesta tenga sus fuentes. Una guía que se verifica contra una norma se cita
--     siempre con su fecha. Una pregunta de ejemplo no tiene respuesta elegida.
--   * De la firma de una guía, un rol, un rubro o una región que la comunidad no
--     conoce no se copia: se calla; el tamaño, solo si se publica y acompaña algo
--     del negocio, como en el sitio. Mostrar menos nunca expone a la persona.
--   * Lo cargado y lo copiado siguen las reglas de texto de todos
--     (comunidad.exigir_texto). Lo que el sitio publica y no las cumple no se
--     copia: la puerta falla con su código, el servicio lo anota y sigue con las
--     demás, y entra cuando el equipo lo corrige en el sitio.
--
-- Lo que no cubre, a la vista:
--   * Las respuestas copiadas de una guía no se atan a la fecha de la guía: son
--     la respuesta del equipo a una persona, en un día, como en el sitio.
--   * Una guía nueva del sitio, o una fecha nueva de una guía, llega con una
--     migración nueva, armada por el mismo programa (que imprime solo lo que
--     falta). Mientras tanto, las preguntas de esa guía fallan con
--     guia_desconocida y la copia las intenta de nuevo cada hora.
--   * Mostrar «Sale de» y el aviso de la respuesta vieja en las páginas llega con
--     la solicitud del servicio.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV330  guia_desconocida   la guía no está en el catálogo de ese país, está archivada, o la fecha no es una en que se verificó
--   CV331  fuentes_invalidas  las guías y sus fechas no van de a pares, están vacías, repiten una guía o a una guía que se verifica le falta su fecha
--   CV332  carga_invalida     el código no tiene su forma, lo que ya está cargado con ese código es de otro espacio o de otra guía, o falta un dato de la copia
--   CV333  carga_desatada     lo de ejemplo no lleva el texto de su última edición, o su respuesta no tiene fuentes

-- ---------------------------------------------------------------------------
-- Para entregar funciones de la comunidad
-- ---------------------------------------------------------------------------
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema comunidad to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- Cuándo se verificó cada guía
-- ---------------------------------------------------------------------------
create table comunidad.guia_verificada (
  pais_codigo text not null,
  guia_codigo text not null,
  fecha_verificada date not null,
  creado_en timestamptz not null default now(),
  primary key (pais_codigo, guia_codigo, fecha_verificada),
  constraint guia_verificada_guia_fk foreign key (pais_codigo, guia_codigo) references comunidad.guia (pais_codigo, codigo)
);

comment on table comunidad.guia_verificada is 'Cada fecha en que el equipo verificó una guía del sitio contra la norma. La más reciente es la de hoy: una respuesta de ejemplo que cita una fecha anterior quedó para revisar. Una guía sin ninguna fila no se verifica contra una norma. La carga una migración. Solo se anexa.';
comment on column comunidad.guia_verificada.pais_codigo is 'País de la guía.';
comment on column comunidad.guia_verificada.guia_codigo is 'La guía, por su código en el catálogo.';
comment on column comunidad.guia_verificada.fecha_verificada is 'El día en que se verificó, como lo dice el sitio («verificada» de la guía).';
comment on column comunidad.guia_verificada.creado_en is 'Cuándo se cargó la fecha.';

select nucleo.preparar_tabla('comunidad.guia_verificada', 'catalogo');
create trigger inmutable before update or delete on comunidad.guia_verificada
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.guia_verificada
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- Una guía se cita con su tema: así lo copiado de una guía queda en el tema de su guía.
alter table comunidad.guia add constraint guia_con_su_tema unique (pais_codigo, codigo, espacio_codigo);

-- ---------------------------------------------------------------------------
-- Lo de ejemplo y lo copiado, en el aporte
-- ---------------------------------------------------------------------------
-- Hoy no hay ningún aporte cargado: todo vale desde el primero.
alter table comunidad.aporte add column numero_de_edicion integer check (numero_de_edicion >= 1);
comment on column comunidad.aporte.numero_de_edicion is 'En lo de ejemplo, el número de la edición cuyo texto lleva (la última, en comunidad.edicion). Vacío en lo demás.';

alter table comunidad.aporte add constraint aporte_edicion_de_lo_de_ejemplo
  check ((origen_codigo = 'contenido_inicial') = (numero_de_edicion is not null));
alter table comunidad.aporte add constraint aporte_guia_de_lo_copiado
  check (origen_codigo <> 'guia' or guia_codigo is not null);
alter table comunidad.aporte add constraint aporte_ejemplo_con_sus_fuentes
  check (origen_codigo <> 'contenido_inicial' or guia_codigo is null);
alter table comunidad.aporte add constraint aporte_fecha_en_las_fuentes
  check (fecha_guia_verificada is null);
-- La pregunta copiada de una guía va en el tema de su guía (las respuestas no tienen espacio).
alter table comunidad.aporte add constraint aporte_guia_en_su_tema_fk foreign key (pais_codigo, guia_codigo, espacio_codigo)
  references comunidad.guia (pais_codigo, codigo, espacio_codigo);
-- Lo que citan las fuentes: una respuesta de ejemplo, de su país.
alter table comunidad.aporte add constraint aporte_con_su_origen unique (id, pais_codigo, origen_codigo, nivel);

comment on column comunidad.aporte.guia_codigo is 'La guía del sitio donde se hizo la pregunta, en lo copiado de una guía (la pregunta y su respuesta). Vacía en lo que escribió una persona y en lo de ejemplo: las guías de una respuesta de ejemplo están en comunidad.fuente.';
comment on column comunidad.aporte.fecha_guia_verificada is 'Siempre vacía: la fecha de cada guía citada vive en comunidad.fuente, una por guía.';

-- ---------------------------------------------------------------------------
-- De qué guías sale cada edición de una respuesta de ejemplo
-- ---------------------------------------------------------------------------
create table comunidad.fuente (
  id uuid primary key,
  aporte_id uuid not null,
  pais_codigo text not null,
  origen_codigo text not null check (origen_codigo = 'contenido_inicial'),
  nivel smallint not null check (nivel = 1),
  numero_de_edicion integer not null check (numero_de_edicion >= 1),
  orden smallint not null check (orden >= 1),
  guia_codigo text not null,
  fecha_guia_verificada date,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint fuente_una_por_orden unique (aporte_id, numero_de_edicion, orden),
  constraint fuente_una_por_guia unique (aporte_id, numero_de_edicion, guia_codigo),
  -- Solo una respuesta de ejemplo tiene fuentes, y son guías de su país.
  constraint fuente_aporte_fk foreign key (aporte_id, pais_codigo, origen_codigo, nivel)
    references comunidad.aporte (id, pais_codigo, origen_codigo, nivel),
  constraint fuente_guia_fk foreign key (pais_codigo, guia_codigo) references comunidad.guia (pais_codigo, codigo),
  -- La fecha es una en que esa guía se verificó de verdad.
  constraint fuente_fecha_fk foreign key (pais_codigo, guia_codigo, fecha_guia_verificada)
    references comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada)
);

comment on table comunidad.fuente is 'Las guías del sitio de donde sale cada edición de una respuesta de ejemplo, en el orden en que se citan y con la fecha de la guía que se usó. De aquí sale «Sale de»: el texto no lleva enlaces. Las de la edición que lleva el aporte son las vigentes. Si la guía tiene una fecha más nueva, la respuesta quedó para revisar. Solo se anexa.';
comment on column comunidad.fuente.id is 'Identificador: UUID versión 8, sacado del aporte, de la edición y del orden.';
comment on column comunidad.fuente.aporte_id is 'La respuesta de ejemplo.';
comment on column comunidad.fuente.pais_codigo is 'País de la respuesta y de la guía: la clave foránea exige que sean el mismo.';
comment on column comunidad.fuente.origen_codigo is 'Siempre contenido_inicial: la clave foránea exige que la respuesta sea de ejemplo.';
comment on column comunidad.fuente.nivel is 'Siempre 1: la clave foránea exige que sea una respuesta, no la pregunta.';
comment on column comunidad.fuente.numero_de_edicion is 'La edición de esa respuesta a la que pertenece.';
comment on column comunidad.fuente.orden is 'En qué orden se cita: 1 es la primera.';
comment on column comunidad.fuente.guia_codigo is 'La guía citada.';
comment on column comunidad.fuente.fecha_guia_verificada is 'La fecha de la guía con que se escribió la respuesta. Vacía solo si la guía no se verifica contra una norma (no tiene ninguna fecha).';
comment on column comunidad.fuente.creado_en is 'Cuándo se cargó. Lo pone la base.';
comment on column comunidad.fuente.creado_por is 'Vacío: la escriben las funciones de la comunidad, que no abren ningún negocio.';
comment on column comunidad.fuente.actualizado_en is 'Igual a creado_en: una fuente no cambia.';
comment on column comunidad.fuente.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.fuente.version is 'Siempre 1: una fuente no cambia.';

select nucleo.preparar_tabla('comunidad.fuente', 'comun');
create trigger inmutable before update or delete on comunidad.fuente
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.fuente
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- ---------------------------------------------------------------------------
-- Lo reservado: las ediciones del equipo y la copia de las guías
-- ---------------------------------------------------------------------------
-- No apuntan con clave foránea a nada que la aplicación lea (BD-03): lo que
-- necesitan lo comprueban las funciones y la regla que la base revisa al final.
create table comunidad.edicion (
  aporte_id uuid not null,
  numero integer not null check (numero >= 1),
  texto text not null check (char_length(texto) between 1 and 10000),
  cargada_en timestamptz not null default now(),
  primary key (aporte_id, numero)
);

comment on table comunidad.edicion is 'Cada texto que el equipo escribió para una pregunta de ejemplo o su respuesta. El aporte lleva el de la última y su número. Va donde la aplicación no lo lee: si el aporte sale de circulación, sus textos de antes no quedan a la vista. Solo se anexa.';
comment on column comunidad.edicion.aporte_id is 'La pregunta o la respuesta de ejemplo. Lo escriben la carga del equipo: no hay clave foránea hacia lo común (BD-03).';
comment on column comunidad.edicion.numero is 'La primera es 1. La de número más alto es la que lleva el aporte.';
comment on column comunidad.edicion.texto is '[no personal] Lo que escribió el equipo en esta edición: un caso inventado, sin nombres. Texto simple, sin enlaces.';
comment on column comunidad.edicion.cargada_en is 'Cuándo se cargó esta edición.';

select nucleo.preparar_tabla('comunidad.edicion', 'control');
create trigger inmutable before update or delete on comunidad.edicion
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.edicion
  for each statement execute function nucleo.rechazar_cambio_en_libro();

create table comunidad.copia_de_guia (
  pais_codigo text not null,
  pregunta_del_sitio_id uuid not null,
  cambiada_en timestamptz,
  quitada_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  primary key (pais_codigo, pregunta_del_sitio_id),
  constraint copia_de_guia_algo check (cambiada_en is not null or quitada_en is not null)
);

comment on table comunidad.copia_de_guia is 'De cada pregunta del sitio que la copia tocó: la marca del último cambio que se copió y si el sitio la dejó de publicar. Lo que llega con una marca más vieja no pisa lo copiado, y lo quitado no vuelve. La escriben solo las puertas de la copia.';
comment on column comunidad.copia_de_guia.pais_codigo is 'País de la comunidad que copia.';
comment on column comunidad.copia_de_guia.pregunta_del_sitio_id is 'El id de la pregunta en el sitio: el mismo que guarda el aporte como su clave de origen.';
comment on column comunidad.copia_de_guia.cambiada_en is 'El último cambio de la pregunta en el sitio que ya se copió, como lo dice el sitio. Vacío si se quitó sin haberse copiado.';
comment on column comunidad.copia_de_guia.quitada_en is 'Desde cuándo el sitio ya no la publica. Vacío mientras la publica. Una vez lleno, no se vacía.';
comment on column comunidad.copia_de_guia.creado_en is 'Cuándo se copió o se quitó por primera vez. Lo pone la base.';
comment on column comunidad.copia_de_guia.creado_por is 'Vacío: la escriben las puertas de la comunidad.';
comment on column comunidad.copia_de_guia.actualizado_en is 'Última modificación. Lo pone la base.';
comment on column comunidad.copia_de_guia.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.copia_de_guia.version is 'Sube en cada modificación.';

select nucleo.preparar_tabla('comunidad.copia_de_guia', 'control');
create trigger sello before insert or update on comunidad.copia_de_guia
  for each row execute function nucleo.sellar_fila();

-- ---------------------------------------------------------------------------
-- Las guías del sitio, hoy
-- ---------------------------------------------------------------------------
-- Armado por: node herramientas/comunidad/armar-carga.mjs guias PE
insert into comunidad.guia (pais_codigo, codigo, ruta, titulo, espacio_codigo, espacio_tipo_codigo) values
  ('PE', 'anotar-ventas', '/blog/anotar-ventas/', 'Cómo anotar las ventas de su bodega o de su negocio de comida', 'caja', 'tema'),
  ('PE', 'boleta-o-factura', '/blog/boleta-o-factura/', '¿Boleta o factura? Qué hacer cuando le piden factura', 'sunat', 'tema'),
  ('PE', 'bonos-movilidad', '/blog/bonos-movilidad/', 'Bonos y movilidad: cómo darlos sin que se vuelvan sueldo', 'planilla', 'tema'),
  ('PE', 'cuanto-gana', '/blog/cuanto-gana/', '¿Cuánto gana de verdad su negocio? La cuenta con su cuaderno', 'finanzas', 'tema'),
  ('PE', 'declarar-en-cero', '/blog/declarar-en-cero/', 'Cómo declarar en cero, y cuándo no hace falta', 'sunat', 'tema'),
  ('PE', 'feriado-trabajado', '/blog/feriado-trabajado/', '¿Cuánto se paga por trabajar un feriado? El pago triple, explicado', 'planilla', 'tema'),
  ('PE', 'horas-extra', '/blog/horas-extra/', 'Horas extra: cómo se pagan el 25 % y el 35 %', 'planilla', 'tema'),
  ('PE', 'inventario-talla-color', '/blog/inventario-talla-color/', 'Inventario de ropa por talla y color: qué tallas reponer', 'inventario', 'tema'),
  ('PE', 'liquidacion', '/blog/liquidacion/', 'Liquidación de beneficios: qué pagar a quien se va', 'planilla', 'tema'),
  ('PE', 'lista-clientes', '/blog/lista-clientes/', 'Su lista de clientes en Excel, con el permiso de la ley', 'marketing', 'tema'),
  ('PE', 'medio-tiempo', '/blog/medio-tiempo/', '¿Medio tiempo o tiempo completo? Lo que cuesta cada jornada', 'planilla', 'tema'),
  ('PE', 'poner-precio', '/blog/poner-precio/', 'Cómo ponerle precio a lo que vende, sin perder plata', 'finanzas', 'tema'),
  ('PE', 'remype', '/blog/remype/', 'REMYPE: cómo saber si su negocio está inscrito y qué cambia', 'planilla', 'tema'),
  ('PE', 'seguro-vida-ley', '/blog/seguro-vida-ley/', '¿Es obligatorio el Seguro Vida Ley desde el primer día, también en una microempresa?', 'planilla', 'tema'),
  ('PE', 'subsidio-microempresas', '/blog/subsidio-microempresas/', 'Subsidio de S/ 100 para microempresas: quién lo recibe', 'planilla', 'tema'),
  ('PE', 'sueldo-minimo', '/blog/sueldo-minimo/', 'Sueldo mínimo S/ 1,230: qué ajustar en su planilla', 'planilla', 'tema'),
  ('PE', 'sueldos-billetera', '/blog/sueldos-billetera/', '¿Puede pagar sueldos por Yape o Plin? Lo que exige la ley', 'planilla', 'tema'),
  ('PE', 't-registro', '/blog/t-registro/', 'Cómo registrar a una persona en planilla (T-Registro), el mismo día que empieza', 'planilla', 'tema'),
  ('PE', 'vender-mas-cliente', '/blog/vender-mas-cliente/', 'Cómo vender más en su tienda de ropa: empiece por su cliente', 'marketing', 'tema'),
  ('PE', 'ventas-cliente', '/blog/ventas-cliente/', 'Lo que sus ventas le dicen de su cliente', 'marketing', 'tema'),
  ('PE', 'yape-plin', '/blog/yape-plin/', '¿SUNAT ve sus cobros por Yape y Plin? Lo que debe saber', 'caja', 'tema'),
  ('PE', 'cierre-de-caja', '/herramientas/cierre-de-caja/', 'Cómo hacer el cierre de caja de su tienda, paso a paso', 'caja', 'tema'),
  ('PE', 'costo-real-de-un-integrante', '/herramientas/costo-real-de-un-integrante/', '¿Cuánto cuesta un integrante en planilla? Costo real por mes', 'planilla', 'tema'),
  ('PE', 'cts', '/herramientas/cts/', 'CTS de mayo: cuánto depositar y cómo calcularla', 'planilla', 'tema'),
  ('PE', 'gratificacion', '/herramientas/gratificacion/', 'Gratificación de diciembre: cuánto pagar según su régimen', 'planilla', 'tema'),
  ('PE', 'igv', '/herramientas/igv/', 'Cómo calcular el IGV de una venta, con boleta o con factura', 'sunat', 'tema'),
  ('PE', 'vacaciones', '/herramientas/vacaciones/', 'Vacaciones de su equipo: cuántos días y cuánto pagar', 'planilla', 'tema');

insert into comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada) values
  ('PE', 'anotar-ventas', '2026-11-28'),
  ('PE', 'boleta-o-factura', '2026-11-22'),
  ('PE', 'bonos-movilidad', '2026-11-21'),
  ('PE', 'cuanto-gana', '2026-11-28'),
  ('PE', 'declarar-en-cero', '2026-11-22'),
  ('PE', 'feriado-trabajado', '2026-11-21'),
  ('PE', 'horas-extra', '2026-11-21'),
  ('PE', 'inventario-talla-color', '2026-11-22'),
  ('PE', 'liquidacion', '2026-11-22'),
  ('PE', 'lista-clientes', '2026-11-25'),
  ('PE', 'medio-tiempo', '2026-11-21'),
  ('PE', 'poner-precio', '2026-11-28'),
  ('PE', 'remype', '2026-11-19'),
  ('PE', 'seguro-vida-ley', '2026-11-21'),
  ('PE', 'subsidio-microempresas', '2026-11-22'),
  ('PE', 'sueldo-minimo', '2026-11-22'),
  ('PE', 'sueldos-billetera', '2026-11-22'),
  ('PE', 't-registro', '2026-11-21'),
  ('PE', 'vender-mas-cliente', '2026-11-24'),
  ('PE', 'ventas-cliente', '2026-11-28'),
  ('PE', 'yape-plin', '2026-11-22'),
  ('PE', 'costo-real-de-un-integrante', '2026-11-21'),
  ('PE', 'cts', '2026-11-21'),
  ('PE', 'gratificacion', '2026-11-19'),
  ('PE', 'igv', '2026-11-19'),
  ('PE', 'vacaciones', '2026-11-24');

-- ---------------------------------------------------------------------------
-- Piezas
-- ---------------------------------------------------------------------------
-- El id de lo cargado, sacado de su origen y de su clave: la misma pregunta da
-- siempre el mismo id, en cualquier base.
create function comunidad.id_de_lo_cargado(p_origen text, p_clave text) returns uuid
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select encode(set_byte(set_byte(substr(h, 1, 16), 6, (get_byte(h, 6) & 15) | 128), 8, (get_byte(h, 8) & 63) | 128), 'hex')::uuid
  from (select sha256(convert_to('comunidad.aporte/1|' || p_origen || '|' || p_clave, 'UTF8')) as h) x
$$;

comment on function comunidad.id_de_lo_cargado(text, text) is 'El id de un aporte cargado por el equipo o copiado de una guía: un UUID versión 8 sacado de su origen y de su clave.';

-- El id de una fuente: de su respuesta, su edición y su orden.
create function comunidad.id_de_fuente(p_aporte uuid, p_numero integer, p_orden integer) returns uuid
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select encode(set_byte(set_byte(substr(h, 1, 16), 6, (get_byte(h, 6) & 15) | 128), 8, (get_byte(h, 8) & 63) | 128), 'hex')::uuid
  from (select sha256(convert_to('comunidad.fuente/1|', 'UTF8') || uuid_send(p_aporte) || int4send(p_numero) || int4send(p_orden)) as h) x
$$;

comment on function comunidad.id_de_fuente(uuid, integer, integer) is 'El id de una fuente: un UUID versión 8 sacado de su respuesta, su edición y su orden.';

-- Exige que las guías y sus fechas vayan de a pares, sin repetir una guía, que
-- cada una sea viva en ese país, que su fecha sea una en que se verificó, y que
-- la lleve si la guía se verifica contra una norma.
create function comunidad.exigir_fuentes(p_pais text, p_guias text[], p_fechas date[]) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if p_guias is null or p_fechas is null or cardinality(p_guias) = 0 or cardinality(p_guias) <> cardinality(p_fechas)
     or array_position(p_guias, null) is not null
     or (select count(distinct g) from unnest(p_guias) g) <> cardinality(p_guias) then
    raise exception 'fuentes_invalidas' using errcode = 'CV331';
  end if;
  if exists (select 1 from unnest(p_guias) g
             where not exists (select 1 from comunidad.guia x
                               where x.pais_codigo = p_pais and x.codigo = g and x.archivado_en is null))
     or exists (select 1 from unnest(p_guias, p_fechas) as f (g, d)
                where d is not null
                  and not exists (select 1 from comunidad.guia_verificada v
                                  where v.pais_codigo = p_pais and v.guia_codigo = f.g and v.fecha_verificada = f.d)) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  if exists (select 1 from unnest(p_guias, p_fechas) as f (g, d)
             where d is null
               and exists (select 1 from comunidad.guia_verificada v where v.pais_codigo = p_pais and v.guia_codigo = f.g)) then
    raise exception 'fuentes_invalidas' using errcode = 'CV331';
  end if;
end
$$;

comment on function comunidad.exigir_fuentes(text, text[], date[]) is 'Falla con fuentes_invalidas (CV331) si las guías y sus fechas no van de a pares, están vacías, repiten una guía o a una guía que se verifica le falta su fecha; y con guia_desconocida (CV330) si una guía no es viva en ese país o su fecha no es una en que se verificó.';

-- La misma regla en la tabla: una guía que se verifica se cita con su fecha.
create function comunidad.revisar_fecha_de_la_fuente() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if new.fecha_guia_verificada is null
     and exists (select 1 from comunidad.guia_verificada v where v.pais_codigo = new.pais_codigo and v.guia_codigo = new.guia_codigo) then
    raise exception 'fuentes_invalidas' using errcode = 'CV331';
  end if;
  return new;
end
$$;

comment on function comunidad.revisar_fecha_de_la_fuente() is 'Falla con fuentes_invalidas (CV331) si una fuente cita sin fecha una guía que se verifica contra una norma.';

create trigger fecha_de_la_guia before insert on comunidad.fuente
  for each row execute function comunidad.revisar_fecha_de_la_fuente();

-- Al terminar la transacción, lo de ejemplo está atado: el aporte lleva el
-- número y el texto de su última edición (o ningún texto, si salió de
-- circulación), y una respuesta en circulación tiene sus fuentes en esa
-- edición. Se revisa al final porque la carga escribe el aporte, la edición y
-- las fuentes una detrás de otra.
create function comunidad.exigir_lo_de_ejemplo_atado(p_aporte uuid) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_ultima comunidad.edicion;
begin
  select * into v from comunidad.aporte a where a.id = p_aporte;
  if not found or v.origen_codigo <> 'contenido_inicial' then
    raise exception 'carga_desatada' using errcode = 'CV333';
  end if;
  select * into v_ultima from comunidad.edicion e where e.aporte_id = v.id order by e.numero desc limit 1;
  if v_ultima.numero is distinct from v.numero_de_edicion
     or (v.texto is not null and v.texto <> v_ultima.texto)
     or (v.nivel = 1 and v.texto is not null
         and not exists (select 1 from comunidad.fuente f where f.aporte_id = v.id and f.numero_de_edicion = v.numero_de_edicion)) then
    raise exception 'carga_desatada' using errcode = 'CV333';
  end if;
end
$$;

comment on function comunidad.exigir_lo_de_ejemplo_atado(uuid) is 'Falla con carga_desatada (CV333) si un aporte de ejemplo no lleva el número y el texto de su última edición, o si es una respuesta en circulación sin fuentes en esa edición.';

create function comunidad.revisar_aporte_de_ejemplo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform comunidad.exigir_lo_de_ejemplo_atado(new.id);
  return null;
end
$$;

create function comunidad.revisar_lo_que_cuelga_de_ejemplo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform comunidad.exigir_lo_de_ejemplo_atado(new.aporte_id);
  return null;
end
$$;

comment on function comunidad.revisar_aporte_de_ejemplo() is 'Al final de la transacción, revisa que el aporte de ejemplo siga atado a su edición y a sus fuentes.';
comment on function comunidad.revisar_lo_que_cuelga_de_ejemplo() is 'Al final de la transacción, revisa que el aporte de una edición o una fuente nueva siga atado a ellas.';

create constraint trigger atado_a_su_edicion after insert or update on comunidad.aporte
  deferrable initially deferred
  for each row when (new.origen_codigo = 'contenido_inicial')
  execute function comunidad.revisar_aporte_de_ejemplo();
create constraint trigger atada_a_su_aporte after insert on comunidad.edicion
  deferrable initially deferred
  for each row execute function comunidad.revisar_lo_que_cuelga_de_ejemplo();
create constraint trigger atada_a_su_aporte after insert on comunidad.fuente
  deferrable initially deferred
  for each row execute function comunidad.revisar_lo_que_cuelga_de_ejemplo();

-- Una pregunta de ejemplo no tiene respuesta elegida: nadie preguntó de verdad.
create function comunidad.revisar_eleccion_de_ejemplo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if new.respuesta_id is not null
     and exists (select 1 from comunidad.aporte a where a.id = new.id and a.origen_codigo = 'contenido_inicial') then
    raise exception 'respuesta_no_elegible' using errcode = 'CV317';
  end if;
  return new;
end
$$;

comment on function comunidad.revisar_eleccion_de_ejemplo() is 'Falla con respuesta_no_elegible (CV317) si se elige una respuesta en una pregunta de ejemplo.';

create trigger sin_eleccion_en_lo_de_ejemplo before insert or update on comunidad.respuesta_elegida
  for each row execute function comunidad.revisar_eleccion_de_ejemplo();

-- Pone el texto del equipo en un aporte de ejemplo, con sus fuentes si es la
-- respuesta. Si la última edición ya dice lo mismo, no hace nada. Si no, anexa
-- otra edición, con sus fuentes, y el aporte toma su texto y su número. Lo que
-- salió de circulación no cambia. Se llama con la raíz del hilo trabada.
create function comunidad.poner_texto_del_equipo(p_aporte uuid, p_texto text, p_guias text[], p_fechas date[]) returns integer
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_ultima comunidad.edicion;
  v_iguales boolean := true;
  v_numero integer;
begin
  select * into v from comunidad.aporte a where a.id = p_aporte for update;
  select * into v_ultima from comunidad.edicion e where e.aporte_id = p_aporte order by e.numero desc limit 1;
  if comunidad.fuera_de_circulacion(v) then
    return v_ultima.numero;
  end if;
  if v.nivel = 1 then
    select coalesce(array_agg(f.guia_codigo order by f.orden), '{}') = p_guias
           and coalesce(array_agg(f.fecha_guia_verificada order by f.orden), '{}') is not distinct from p_fechas
      into v_iguales
      from comunidad.fuente f where f.aporte_id = p_aporte and f.numero_de_edicion = v_ultima.numero;
  end if;
  if v_ultima.texto = p_texto and v_iguales then
    return v_ultima.numero;
  end if;

  v_numero := v_ultima.numero + 1;
  insert into comunidad.edicion (aporte_id, numero, texto) values (p_aporte, v_numero, p_texto);
  if v.nivel = 1 then
    insert into comunidad.fuente (id, aporte_id, pais_codigo, origen_codigo, nivel, numero_de_edicion, orden, guia_codigo, fecha_guia_verificada)
    select comunidad.id_de_fuente(p_aporte, v_numero, f.orden::integer), p_aporte, v.pais_codigo, 'contenido_inicial', 1, v_numero, f.orden, f.g, f.d
    from unnest(p_guias, p_fechas) with ordinality as f (g, d, orden)
    order by f.orden;
  end if;
  update comunidad.aporte a set texto = p_texto, numero_de_edicion = v_numero where a.id = p_aporte;
  return v_numero;
end
$$;

comment on function comunidad.poner_texto_del_equipo(uuid, text, text[], date[]) is 'Pone el texto del equipo en un aporte de ejemplo, con sus fuentes si es la respuesta: si cambió, anexa una edición y el aporte toma su texto y su número; si no, nada. Lo que salió de circulación no cambia. Devuelve la edición vigente.';

-- Lo que se puede copiar de la firma de una guía: un código que la comunidad
-- no conoce se calla.
create function comunidad.rol_conocido(p_rol text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select r.codigo from comunidad.rol r where r.codigo = p_rol $$;

create function comunidad.rubro_conocido(p_rubro text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select r.codigo from comunidad.rubro r where r.codigo = p_rubro $$;

create function comunidad.region_conocida(p_pais text, p_region text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select r.codigo from comunidad.region r where r.pais_codigo = p_pais and r.codigo = p_region $$;

-- El tamaño, solo si se publica.
create function comunidad.tamano_que_se_publica(p_tamano text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select t.codigo from comunidad.tamano t where t.codigo = p_tamano and t.es_visible $$;

comment on function comunidad.rol_conocido(text) is 'El rol, si la comunidad lo conoce; si no, vacío.';
comment on function comunidad.rubro_conocido(text) is 'El rubro, si la comunidad lo conoce; si no, vacío.';
comment on function comunidad.region_conocida(text, text) is 'La región de ese país, si la comunidad la conoce; si no, vacía.';
comment on function comunidad.tamano_que_se_publica(text) is 'El tamaño, si la comunidad lo conoce y lo publica; si no, vacío.';

-- ---------------------------------------------------------------------------
-- a. Lo que carga el equipo: las preguntas de ejemplo
-- ---------------------------------------------------------------------------
-- Carga una pregunta de ejemplo con la respuesta del equipo, firmadas «Equipo
-- de Coddvisor», en su tema y, si nombra un rubro, también en el de ese rubro.
-- La respuesta no queda elegida: nadie preguntó de verdad. Se publican con la
-- hora real de la primera carga. Se puede repetir: con lo mismo no hace nada;
-- con otro texto u otras fuentes anexa una edición, sin cambiar la dirección,
-- la hora ni sus «Me sirvió». No depende de que la comunidad esté abierta.
-- Solo la ejecuta el rol de la comunidad, que toma quien migra en la migración
-- que carga.
create function comunidad.cargar_del_equipo(p_pais text, p_codigo text, p_espacio text, p_segundo_espacio text, p_pregunta text, p_respuesta text, p_guias text[], p_fechas date[]) returns uuid
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_pregunta uuid;
  v_respuesta uuid;
  v_tipo_espacio text;
  v_tipo_segundo text;
  v_raiz comunidad.aporte;
  v_nuevo comunidad.aporte;
begin
  if p_codigo is null or p_codigo !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  perform comunidad.exigir_texto(p_pais, 'pregunta', p_pregunta);
  perform comunidad.exigir_texto(p_pais, 'respuesta', p_respuesta);
  perform comunidad.exigir_fuentes(p_pais, p_guias, p_fechas);
  v_tipo_espacio := comunidad.tipo_de_espacio(p_pais, p_espacio);
  if v_tipo_espacio <> 'tema' then
    raise exception 'espacio_invalido' using errcode = 'CV311';
  end if;
  if p_segundo_espacio is not null then
    v_tipo_segundo := comunidad.tipo_de_espacio(p_pais, p_segundo_espacio);
    if v_tipo_segundo <> 'rubro' then
      raise exception 'espacio_invalido' using errcode = 'CV311';
    end if;
  end if;

  v_pregunta := comunidad.id_de_lo_cargado('contenido_inicial', p_codigo);
  v_respuesta := comunidad.id_de_lo_cargado('contenido_inicial', p_codigo || '/respuesta');

  -- Nace con su edición 1, en la misma transacción.
  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, texto,
                                configuracion_de_busqueda, origen_codigo, origen_clave, numero_de_edicion, publicado_en)
  values (v_pregunta, 'pregunta', 0, v_pregunta, p_pais, p_espacio, v_tipo_espacio, p_segundo_espacio, v_tipo_segundo,
          'equipo', p_pregunta, comunidad.busqueda_de(p_pais), 'contenido_inicial', p_codigo, 1, now())
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    insert into comunidad.edicion (aporte_id, numero, texto) values (v_pregunta, 1, p_pregunta);
    perform comunidad.al_nacer_un_aporte(v_nuevo);
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_pregunta for update;
  if (v_raiz.pais_codigo, v_raiz.espacio_codigo, v_raiz.segundo_espacio_codigo, v_raiz.origen_codigo, v_raiz.origen_clave)
       is distinct from (p_pais, p_espacio, p_segundo_espacio, 'contenido_inicial', p_codigo) then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  v_nuevo := null;
  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                autoria_de_la_raiz_codigo, texto, configuracion_de_busqueda, origen_codigo, origen_clave,
                                numero_de_edicion, publicado_en)
  values (v_respuesta, 'respuesta', 1, v_pregunta, v_pregunta, 0, p_pais, 'equipo', 'equipo', p_respuesta,
          comunidad.busqueda_de(p_pais), 'contenido_inicial', p_codigo || '/respuesta', 1, greatest(now(), v_raiz.publicado_en))
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    insert into comunidad.edicion (aporte_id, numero, texto) values (v_respuesta, 1, p_respuesta);
    insert into comunidad.fuente (id, aporte_id, pais_codigo, origen_codigo, nivel, numero_de_edicion, orden, guia_codigo, fecha_guia_verificada)
    select comunidad.id_de_fuente(v_respuesta, 1, f.orden::integer), v_respuesta, p_pais, 'contenido_inicial', 1, 1, f.orden, f.g, f.d
    from unnest(p_guias, p_fechas) with ordinality as f (g, d, orden)
    order by f.orden;
    perform comunidad.al_nacer_un_aporte(v_nuevo);
  end if;

  perform comunidad.poner_texto_del_equipo(v_pregunta, p_pregunta, '{}', '{}');
  perform comunidad.poner_texto_del_equipo(v_respuesta, p_respuesta, p_guias, p_fechas);
  return v_pregunta;
end
$$;

comment on function comunidad.cargar_del_equipo(text, text, text, text, text, text, text[], date[]) is 'Carga o rehace una pregunta de ejemplo con la respuesta del equipo y sus guías. Se puede repetir: con otro texto u otras guías anexa una edición. Solo la ejecuta el rol de la comunidad, que toma quien migra.';

-- ---------------------------------------------------------------------------
-- b. Recibir una pregunta de una guía
-- ---------------------------------------------------------------------------
-- Copia una pregunta que el sitio publica, con su respuesta del equipo, que
-- queda elegida: ahí sí preguntó una persona. Queda en el tema de su guía, con
-- la firma como la muestra la página del sitio y su «A mí también me pasa»
-- aparte. Se puede repetir: con una marca de cambio más nueva que la copiada,
-- reemplaza el texto, la firma y la respuesta, sin guardar lo de antes, como el
-- sitio; con una igual o más vieja, solo sube el «A mí también me pasa». Lo que
-- el sitio dejó de publicar no vuelve. No depende de que la comunidad esté
-- abierta para escribir. Firma «comunidad_recibir_de_guia»: la pregunta, el
-- país, la ruta de la guía, el texto, el nombre, el rol, el rubro, la región y
-- el tamaño (vacíos si no vienen), la respuesta, cuándo se publicó y cuándo
-- cambió por última vez en el sitio, en milisegundos, y el «A mí también me pasa».
create function comunidad.recibir_de_guia(p_pregunta uuid, p_pais text, p_ruta text, p_texto text, p_firma_nombre text, p_firma_rol text, p_firma_rubro text, p_firma_region text, p_firma_tamano text, p_respuesta text, p_publicada_ms bigint, p_cambiada_ms bigint, p_tambien integer, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_guia comunidad.guia;
  v_id uuid;
  v_respuesta uuid;
  v_clave text := p_pregunta::text;
  v_publicada timestamptz;
  v_cambiada timestamptz;
  v_copia comunidad.copia_de_guia;
  v_nuevo comunidad.aporte;
  v_raiz comunidad.aporte;
  v_nombre text;
  v_rol text;
  v_rubro text;
  v_region text;
  v_tamano text;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_recibir_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), convert_to(p_ruta, 'UTF8'), convert_to(p_texto, 'UTF8'),
          coalesce(convert_to(p_firma_nombre, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_rol, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_rubro, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_region, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_tamano, 'UTF8'), ''::bytea), convert_to(p_respuesta, 'UTF8'),
          int8send(p_publicada_ms), int8send(p_cambiada_ms), int4send(p_tambien)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_guia from comunidad.guia g where g.pais_codigo = p_pais and g.ruta = p_ruta and g.archivado_en is null;
  if not found then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  perform comunidad.exigir_texto(p_pais, 'pregunta', p_texto);
  perform comunidad.exigir_texto(p_pais, 'respuesta', p_respuesta);
  if p_tambien is null or p_tambien < 0 or p_publicada_ms is null or p_cambiada_ms is null or p_cambiada_ms < p_publicada_ms then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  -- Nunca en el futuro: la hora del sitio no manda sobre la de la base.
  v_publicada := least(to_timestamp(p_publicada_ms / 1000.0), now());
  v_cambiada := to_timestamp(p_cambiada_ms / 1000.0);
  v_nombre := nullif(btrim(p_firma_nombre), '');
  v_rol := comunidad.rol_conocido(p_firma_rol);
  v_rubro := comunidad.rubro_conocido(p_firma_rubro);
  v_region := comunidad.region_conocida(p_pais, p_firma_region);
  -- El tamaño acompaña a algo del negocio, como en el sitio.
  v_tamano := case when coalesce(v_rol, v_rubro, v_region) is not null then comunidad.tamano_que_se_publica(p_firma_tamano) end;

  -- Primero lo de la copia: dos copias de la misma pregunta, o una copia y un
  -- quitar, se ponen en fila aquí.
  insert into comunidad.copia_de_guia (pais_codigo, pregunta_del_sitio_id, cambiada_en) values (p_pais, p_pregunta, v_cambiada)
  on conflict (pais_codigo, pregunta_del_sitio_id) do nothing;
  select * into v_copia from comunidad.copia_de_guia c where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta for update;

  v_id := comunidad.id_de_lo_cargado('guia', v_clave);
  v_respuesta := comunidad.id_de_lo_cargado('guia', v_clave || '/respuesta');
  if v_copia.quitada_en is not null then
    return v_id;
  end if;

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                autoria_codigo, firma_de_guia_nombre, firma_de_guia_rol_codigo, firma_de_guia_rubro_codigo,
                                firma_de_guia_region_codigo, firma_de_guia_tamano_codigo, tambien_en_la_guia, texto,
                                configuracion_de_busqueda, origen_codigo, origen_clave, guia_codigo, publicado_en)
  values (v_id, 'pregunta', 0, v_id, p_pais, v_guia.espacio_codigo, 'tema', 'guia', v_nombre, v_rol, v_rubro, v_region, v_tamano,
          p_tambien, p_texto, comunidad.busqueda_de(p_pais), 'guia', v_clave, v_guia.codigo, v_publicada)
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    perform comunidad.al_nacer_un_aporte(v_nuevo);
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_id for update;
  if v_raiz.pais_codigo <> p_pais or v_raiz.guia_codigo <> v_guia.codigo then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  if comunidad.fuera_de_circulacion(v_raiz) then
    return v_id;
  end if;

  if v_nuevo.id is null and v_cambiada > v_copia.cambiada_en then
    -- Un cambio más nuevo en el sitio: lo de antes se reemplaza, sin guardarlo.
    update comunidad.aporte a
       set texto = p_texto, firma_de_guia_nombre = v_nombre, firma_de_guia_rol_codigo = v_rol,
           firma_de_guia_rubro_codigo = v_rubro, firma_de_guia_region_codigo = v_region,
           firma_de_guia_tamano_codigo = v_tamano, tambien_en_la_guia = greatest(a.tambien_en_la_guia, p_tambien)
     where a.id = v_id
       and (a.texto, a.firma_de_guia_nombre, a.firma_de_guia_rol_codigo, a.firma_de_guia_rubro_codigo,
            a.firma_de_guia_region_codigo, a.firma_de_guia_tamano_codigo, a.tambien_en_la_guia)
           is distinct from (p_texto, v_nombre, v_rol, v_rubro, v_region, v_tamano, greatest(a.tambien_en_la_guia, p_tambien));
    update comunidad.aporte a set texto = p_respuesta
     where a.id = v_respuesta and a.texto is distinct from p_respuesta and a.retirado_en is null;
    update comunidad.copia_de_guia c set cambiada_en = v_cambiada
     where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta;
  elsif v_nuevo.id is null and p_tambien > v_raiz.tambien_en_la_guia then
    -- Una lista igual o más vieja: solo lo que en el sitio solo crece.
    update comunidad.aporte a set tambien_en_la_guia = p_tambien where a.id = v_id;
  end if;

  v_nuevo := null;
  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                autoria_de_la_raiz_codigo, texto, configuracion_de_busqueda, origen_codigo, origen_clave,
                                guia_codigo, publicado_en)
  values (v_respuesta, 'respuesta', 1, v_id, v_id, 0, p_pais, 'equipo', 'guia', p_respuesta, comunidad.busqueda_de(p_pais),
          'guia', v_clave || '/respuesta', v_guia.codigo, v_raiz.publicado_en)
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    perform comunidad.al_nacer_un_aporte(v_nuevo);
    perform comunidad.poner_eleccion(v_raiz, v_respuesta, null);
  end if;
  return v_id;
end
$$;

comment on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) is 'Puerta: copia o pone al día una pregunta que el sitio publica, con su respuesta del equipo elegida, en el tema de su guía. Lo más nuevo reemplaza, sin guardar lo de antes; lo más viejo no pisa. Lo que el sitio dejó de publicar no vuelve.';

-- ---------------------------------------------------------------------------
-- c. Quitar una pregunta que el sitio ya no publica
-- ---------------------------------------------------------------------------
-- El sitio archivó la pregunta (spam, datos de una persona, repetida...): sale
-- de circulación en la comunidad con la respuesta del equipo, y sus textos pasan
-- a lo reservado. Queda anotado aunque nunca se haya copiado, para que una copia
-- con una lista vieja no la traiga. Se puede repetir. Firma
-- «comunidad_quitar_de_guia»: la pregunta y el país.
create function comunidad.quitar_de_guia(p_pregunta uuid, p_pais text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
  v_respuesta uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text || '/respuesta');
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_quitar_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if not exists (select 1 from comunidad.guia g where g.pais_codigo = p_pais) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;

  insert into comunidad.copia_de_guia (pais_codigo, pregunta_del_sitio_id, quitada_en) values (p_pais, p_pregunta, now())
  on conflict (pais_codigo, pregunta_del_sitio_id) do nothing;
  perform 1 from comunidad.copia_de_guia c where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta for update;
  update comunidad.copia_de_guia c set quitada_en = now()
   where c.pais_codigo = p_pais and c.pregunta_del_sitio_id = p_pregunta and c.quitada_en is null;

  if exists (select 1 from comunidad.aporte a where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia') then
    perform comunidad.sacar_de_circulacion(v_respuesta);
    perform comunidad.sacar_de_circulacion(v_id);
  end if;
end
$$;

comment on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) is 'Puerta: saca de circulación, con su respuesta, la pregunta de una guía que el sitio ya no publica, y lo anota aunque no se haya copiado. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant select on table comunidad.guia to coddvisor_comunidad;
grant select on table comunidad.guia_verificada to coddvisor_comunidad;
grant select, insert on table comunidad.fuente to coddvisor_comunidad;
grant select, insert on table comunidad.edicion to coddvisor_comunidad;
grant select, insert, update on table comunidad.copia_de_guia to coddvisor_comunidad;

revoke all on function comunidad.id_de_lo_cargado(text, text) from public;
revoke all on function comunidad.id_de_fuente(uuid, integer, integer) from public;
revoke all on function comunidad.exigir_fuentes(text, text[], date[]) from public;
revoke all on function comunidad.revisar_fecha_de_la_fuente() from public;
revoke all on function comunidad.exigir_lo_de_ejemplo_atado(uuid) from public;
revoke all on function comunidad.revisar_aporte_de_ejemplo() from public;
revoke all on function comunidad.revisar_lo_que_cuelga_de_ejemplo() from public;
revoke all on function comunidad.revisar_eleccion_de_ejemplo() from public;
revoke all on function comunidad.poner_texto_del_equipo(uuid, text, text[], date[]) from public;
revoke all on function comunidad.rol_conocido(text) from public;
revoke all on function comunidad.rubro_conocido(text) from public;
revoke all on function comunidad.region_conocida(text, text) from public;
revoke all on function comunidad.tamano_que_se_publica(text) from public;
revoke all on function comunidad.cargar_del_equipo(text, text, text, text, text, text, text[], date[]) from public;
revoke all on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) from public;

-- Las piezas que solo leen o calculan, para el rol de la comunidad. Las
-- revisiones de las tablas corren con los permisos de quien escribe: solo el rol
-- de la comunidad y quien migra escriben estas tablas.
grant execute on function comunidad.id_de_lo_cargado(text, text) to coddvisor_comunidad;
grant execute on function comunidad.id_de_fuente(uuid, integer, integer) to coddvisor_comunidad;
grant execute on function comunidad.exigir_fuentes(text, text[], date[]) to coddvisor_comunidad;
grant execute on function comunidad.exigir_lo_de_ejemplo_atado(uuid) to coddvisor_comunidad;
grant execute on function comunidad.rol_conocido(text) to coddvisor_comunidad;
grant execute on function comunidad.rubro_conocido(text) to coddvisor_comunidad;
grant execute on function comunidad.region_conocida(text, text) to coddvisor_comunidad;
grant execute on function comunidad.tamano_que_se_publica(text) to coddvisor_comunidad;

-- Las puertas, para el servicio.
grant execute on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) to coddvisor_app;
grant execute on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) to coddvisor_app;

-- Ninguno de los roles de la API de Supabase usa la comunidad (como en la
-- migración de la etapa 2): solo sobre lo que todavía es de quien migra.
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

-- Al final: después de cambiar de dueño, quien migra ya no toca sus permisos.
alter function comunidad.poner_texto_del_equipo(uuid, text, text[], date[]) owner to coddvisor_comunidad;
alter function comunidad.cargar_del_equipo(text, text, text, text, text, text, text[], date[]) owner to coddvisor_comunidad;
alter function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, bigint, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) owner to coddvisor_comunidad;

revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
