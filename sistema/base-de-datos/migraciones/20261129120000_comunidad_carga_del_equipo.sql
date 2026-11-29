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
--     hoy. Así se sabe qué respuesta del equipo quedó vieja: la que cita una
--     fecha anterior.
--   * comunidad.edicion (común, solo se anexa): cada texto que el equipo
--     escribió para un aporte suyo. El aporte lleva siempre el de la última, y
--     el de antes no se borra.
--   * comunidad.fuente (común, solo se anexa): las guías de donde sale cada
--     edición de una respuesta de ejemplo, en orden y con la fecha de la guía
--     que se usó. De aquí sale «Sale de», y no del texto, que no lleva enlaces.
--   * Tres reglas nuevas de comunidad.aporte: lo copiado de una guía dice de
--     qué guía vino; lo de ejemplo no, porque sus guías están en sus fuentes; y
--     la fecha de una guía vive solo en las fuentes.
--   * Las filas de comunidad.guia (nació vacía) y sus fechas: las 27 guías que
--     publica hoy el sitio, armadas por herramientas/comunidad/armar-carga.mjs
--     desde los archivos del sitio.
--   * comunidad.cargar_del_equipo: carga o rehace una pregunta de ejemplo con
--     su respuesta. Solo la ejecuta quien migra, actuando como el rol de la
--     comunidad (ver abajo por qué).
--   * comunidad.recibir_de_guia: la puerta firmada con que el servicio copia
--     una pregunta publicada de una guía, con su respuesta del equipo elegida.
--   * comunidad.quitar_de_guia: la puerta firmada con que el servicio saca de
--     circulación una pregunta que el sitio ya no publica (la archivó, por
--     ejemplo porque traía datos de una persona).
--
-- Decisiones de esta migración (la explicación larga está en la solicitud):
--   * cargar_del_equipo es del rol de la comunidad y no corre con los permisos
--     de su dueño: solo la ejecuta ese rol, y ese rol solo lo toma quien migra,
--     dentro de una migración (grant ... with set true, y se retira al final).
--     comunidad.reconstruir_conteo la ejecuta quien migra con su propio rol,
--     porque usa solo piezas que son de quien migra. Esta no puede: crear un
--     aporte pasa por comunidad.al_nacer_un_aporte, que es del rol de la
--     comunidad, y en Supabase quien migra no es superusuario ni hereda los
--     permisos de ese rol (inherit false). Así todo aporte nace por el mismo
--     camino, también lo del equipo, y la etapa 3 suma ahí sus avisos.
--   * Los ids de lo cargado salen de su origen y su clave (UUID versión 8, como
--     las filas de las listas): la misma pregunta da siempre el mismo id, así
--     cargar o copiar dos veces, o dos copias a la vez, chocan en la misma fila
--     y no duplican nada.
--   * Lo del equipo nace con su primera edición. Si se carga el mismo código con
--     otro texto o con otras fuentes, nace otra edición y el aporte toma su
--     texto: la misma dirección, sus «Me sirvió» y lo de antes guardado.
--   * El texto de una pregunta de una guía lo escribió una persona. Si el sitio
--     lo corrige (para quitarle un dato, por ejemplo), la copia toma el texto
--     nuevo y no guarda el de antes, igual que el sitio
--     (public.sitio_corregir_pregunta no guarda el texto anterior, a propósito).
--     Guardarlo aquí dejaría a la vista lo que el sitio quitó.
--   * Una pregunta que el sitio dejó de publicar sale de circulación, y su texto
--     pasa a lo reservado. Si el sitio la vuelve a publicar, la copia no la
--     resucita: lo que salió de circulación no vuelve (comunidad.sacar_de_circulacion).
--   * De la firma de una guía, un rol, un rubro, una región o un tamaño que la
--     comunidad no conoce no se copia: se calla. Mostrar menos de una persona
--     nunca la expone; fallar dejaría sin copiar toda su pregunta.
--   * Lo cargado sigue las mismas reglas de texto que lo de una persona
--     (comunidad.exigir_texto): el largo del país y sin direcciones web.
--
-- Lo que no cubre, a la vista:
--   * Una guía nueva del sitio, o una fecha nueva de una guía, llega a la
--     comunidad con una migración nueva, armada por el mismo programa. Mientras
--     tanto, recibir_de_guia falla con guia_desconocida para las preguntas de esa
--     guía, y la copia las intenta de nuevo cada hora: no se pierde nada.
--   * Mostrar «Sale de» y el aviso de la respuesta vieja en las páginas llega con
--     la solicitud del servicio. Aquí queda lo que esas páginas van a leer.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV330  guia_desconocida   la guía no está en el catálogo de ese país, está archivada, o la fecha no es una en que se verificó
--   CV331  fuentes_invalidas  las guías y sus fechas no van de a pares, están vacías o repiten una guía
--   CV332  carga_invalida     el código no tiene su forma, o lo que ya está cargado con ese código es de otro espacio o de otra guía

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

comment on table comunidad.guia_verificada is 'Cada fecha en que el equipo verificó una guía del sitio contra la norma. La más reciente es la de hoy: una respuesta del equipo que cita una fecha anterior quedó para revisar. La carga una migración. Solo se anexa.';
comment on column comunidad.guia_verificada.pais_codigo is 'País de la guía.';
comment on column comunidad.guia_verificada.guia_codigo is 'La guía, por su código en el catálogo.';
comment on column comunidad.guia_verificada.fecha_verificada is 'El día en que se verificó, como lo dice el sitio («verificada» de la guía).';
comment on column comunidad.guia_verificada.creado_en is 'Cuándo se cargó la fecha.';

select nucleo.preparar_tabla('comunidad.guia_verificada', 'catalogo');
create trigger inmutable before update or delete on comunidad.guia_verificada
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.guia_verificada
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- ---------------------------------------------------------------------------
-- Las ediciones de lo que escribe el equipo
-- ---------------------------------------------------------------------------
create table comunidad.edicion (
  id uuid primary key,
  aporte_id uuid not null,
  autoria_codigo text not null check (autoria_codigo = 'equipo'),
  numero integer not null check (numero >= 1),
  -- Tope técnico, el mismo del aporte.
  texto text not null check (char_length(texto) between 1 and 10000),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint edicion_una_por_numero unique (aporte_id, numero),
  -- Solo lo que firma el equipo tiene ediciones.
  constraint edicion_aporte_fk foreign key (aporte_id, autoria_codigo) references comunidad.aporte (id, autoria_codigo)
);

comment on table comunidad.edicion is 'Cada texto que el equipo escribió para un aporte suyo (una pregunta de ejemplo, su respuesta o la respuesta de una pregunta de una guía). El aporte lleva el texto de la última; las de antes quedan. La escriben solo la carga del equipo y la copia de las guías. Solo se anexa.';
comment on column comunidad.edicion.id is 'Identificador de la edición: UUID versión 8, sacado del aporte y del número.';
comment on column comunidad.edicion.aporte_id is 'El aporte del equipo.';
comment on column comunidad.edicion.autoria_codigo is 'Siempre equipo: la clave foránea exige que el aporte sea del equipo.';
comment on column comunidad.edicion.numero is 'La primera es 1. La de número más alto es la que se muestra.';
comment on column comunidad.edicion.texto is '[no personal] Lo que escribió el equipo en esta edición. Texto simple, sin enlaces.';
comment on column comunidad.edicion.creado_en is 'Cuándo se cargó esta edición. Lo pone la base.';
comment on column comunidad.edicion.creado_por is 'Vacío: la escriben las funciones de la comunidad, que no abren ningún negocio.';
comment on column comunidad.edicion.actualizado_en is 'Igual a creado_en: una edición no cambia.';
comment on column comunidad.edicion.actualizado_por is 'Vacío, por lo mismo que creado_por.';
comment on column comunidad.edicion.version is 'Siempre 1: una edición no cambia.';

select nucleo.preparar_tabla('comunidad.edicion', 'comun');
create trigger inmutable before update or delete on comunidad.edicion
  for each row execute function nucleo.rechazar_cambio_en_libro();
create trigger inmutable_al_vaciar before truncate on comunidad.edicion
  for each statement execute function nucleo.rechazar_cambio_en_libro();

-- ---------------------------------------------------------------------------
-- De qué guías sale cada edición
-- ---------------------------------------------------------------------------
create table comunidad.fuente (
  id uuid primary key,
  aporte_id uuid not null,
  numero_de_edicion integer not null,
  orden smallint not null check (orden >= 1),
  pais_codigo text not null,
  guia_codigo text not null,
  fecha_guia_verificada date,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint fuente_una_por_orden unique (aporte_id, numero_de_edicion, orden),
  constraint fuente_una_por_guia unique (aporte_id, numero_de_edicion, guia_codigo),
  constraint fuente_edicion_fk foreign key (aporte_id, numero_de_edicion) references comunidad.edicion (aporte_id, numero),
  constraint fuente_guia_fk foreign key (pais_codigo, guia_codigo) references comunidad.guia (pais_codigo, codigo),
  -- La fecha es una en que esa guía se verificó de verdad. Vacía si la guía no es legal.
  constraint fuente_fecha_fk foreign key (pais_codigo, guia_codigo, fecha_guia_verificada)
    references comunidad.guia_verificada (pais_codigo, guia_codigo, fecha_verificada)
);

comment on table comunidad.fuente is 'Las guías del sitio de donde sale cada edición de una respuesta del equipo, en el orden en que se citan y con la fecha de la guía que se usó. De aquí sale «Sale de»: el texto no lleva enlaces. Si la guía tiene una fecha más nueva, la respuesta quedó para revisar. Solo se anexa.';
comment on column comunidad.fuente.id is 'Identificador: UUID versión 8, sacado del aporte, de la edición y del orden.';
comment on column comunidad.fuente.aporte_id is 'La respuesta del equipo.';
comment on column comunidad.fuente.numero_de_edicion is 'La edición de esa respuesta a la que pertenece.';
comment on column comunidad.fuente.orden is 'En qué orden se cita: 1 es la primera.';
comment on column comunidad.fuente.pais_codigo is 'País de la guía.';
comment on column comunidad.fuente.guia_codigo is 'La guía citada.';
comment on column comunidad.fuente.fecha_guia_verificada is 'La fecha de la guía con que se escribió la respuesta. Vacía si la guía no se verifica contra una norma.';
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
-- Tres reglas nuevas de lo publicado
-- ---------------------------------------------------------------------------
-- Hoy no hay ningún aporte cargado: las tres valen desde el primero.
alter table comunidad.aporte add constraint aporte_guia_de_lo_copiado
  check (origen_codigo <> 'guia' or guia_codigo is not null);
alter table comunidad.aporte add constraint aporte_ejemplo_con_sus_fuentes
  check (origen_codigo <> 'contenido_inicial' or guia_codigo is null);
alter table comunidad.aporte add constraint aporte_fecha_en_las_fuentes
  check (fecha_guia_verificada is null);

comment on column comunidad.aporte.guia_codigo is 'La guía del sitio donde se hizo la pregunta, en lo copiado de una guía (la pregunta y su respuesta). Vacía en lo que escribió una persona y en lo de ejemplo: las guías de una respuesta de ejemplo están en comunidad.fuente.';
comment on column comunidad.aporte.fecha_guia_verificada is 'Siempre vacía: la fecha de cada guía citada vive en comunidad.fuente, una por guía.';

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

-- El id de una fila que cuelga de un aporte (una edición o una fuente).
create function comunidad.id_de_lo_que_cuelga(p_tabla text, p_aporte uuid, p_numero integer, p_orden integer) returns uuid
  language sql immutable
  set search_path = pg_catalog, pg_temp
  as $$
  select encode(set_byte(set_byte(substr(h, 1, 16), 6, (get_byte(h, 6) & 15) | 128), 8, (get_byte(h, 8) & 63) | 128), 'hex')::uuid
  from (select sha256(convert_to('comunidad.' || p_tabla || '/1|', 'UTF8') || uuid_send(p_aporte)
                      || int4send(p_numero) || int4send(p_orden)) as h) x
$$;

comment on function comunidad.id_de_lo_que_cuelga(text, uuid, integer, integer) is 'El id de una edición o de una fuente: un UUID versión 8 sacado de su tabla, su aporte, su número y su orden.';

-- Exige que las guías y sus fechas vayan de a pares, sin repetir una guía, y
-- que cada una sea viva en ese país. La fecha la comprueba la clave foránea.
create function comunidad.exigir_fuentes(p_pais text, p_guias text[], p_fechas date[]) returns void
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if p_guias is null or p_fechas is null or cardinality(p_guias) <> cardinality(p_fechas)
     or array_position(p_guias, null) is not null
     or (select count(distinct g) from unnest(p_guias) g) <> cardinality(p_guias) then
    raise exception 'fuentes_invalidas' using errcode = 'CV331';
  end if;
  if exists (select 1 from unnest(p_guias) g
             where not exists (select 1 from comunidad.guia x
                               where x.pais_codigo = p_pais and x.codigo = g and x.archivado_en is null)) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  if exists (select 1 from unnest(p_guias, p_fechas) as f (g, d)
             where d is not null
               and not exists (select 1 from comunidad.guia_verificada v
                               where v.pais_codigo = p_pais and v.guia_codigo = f.g and v.fecha_verificada = f.d)) then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
end
$$;

comment on function comunidad.exigir_fuentes(text, text[], date[]) is 'Falla con fuentes_invalidas (CV331) si las guías y sus fechas no van de a pares o repiten una guía, y con guia_desconocida (CV330) si una guía no es viva en ese país o su fecha no es una en que se verificó.';

-- Pone el texto del equipo en un aporte suyo, con sus fuentes. Si la última
-- edición ya dice lo mismo, no hace nada. Si no, anexa otra edición, con sus
-- fuentes, y el aporte toma su texto. Lo que salió de circulación no cambia.
-- Se llama con la raíz del hilo trabada. Devuelve el número de la edición vigente.
create function comunidad.poner_texto_del_equipo(p_aporte uuid, p_texto text, p_guias text[], p_fechas date[]) returns integer
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v comunidad.aporte;
  v_ultima comunidad.edicion;
  v_iguales boolean;
  v_numero integer;
begin
  select * into v from comunidad.aporte a where a.id = p_aporte for update;
  select * into v_ultima from comunidad.edicion e where e.aporte_id = p_aporte order by e.numero desc limit 1;
  if comunidad.fuera_de_circulacion(v) then
    return v_ultima.numero;
  end if;
  if v_ultima.id is not null then
    select coalesce(array_agg(f.guia_codigo order by f.orden), '{}') = p_guias
           and coalesce(array_agg(f.fecha_guia_verificada order by f.orden), '{}') is not distinct from p_fechas
      into v_iguales
      from comunidad.fuente f where f.aporte_id = p_aporte and f.numero_de_edicion = v_ultima.numero;
    if v_ultima.texto = p_texto and v_iguales then
      return v_ultima.numero;
    end if;
  end if;

  v_numero := coalesce(v_ultima.numero, 0) + 1;
  insert into comunidad.edicion (id, aporte_id, autoria_codigo, numero, texto)
  values (comunidad.id_de_lo_que_cuelga('edicion', p_aporte, v_numero, 0), p_aporte, 'equipo', v_numero, p_texto);
  insert into comunidad.fuente (id, aporte_id, numero_de_edicion, orden, pais_codigo, guia_codigo, fecha_guia_verificada)
  select comunidad.id_de_lo_que_cuelga('fuente', p_aporte, v_numero, f.orden::integer), p_aporte, v_numero, f.orden, v.pais_codigo, f.g, f.d
  from unnest(p_guias, p_fechas) with ordinality as f (g, d, orden)
  order by f.orden;
  if v.texto is distinct from p_texto then
    update comunidad.aporte a set texto = p_texto where a.id = p_aporte;
  end if;
  return v_numero;
end
$$;

comment on function comunidad.poner_texto_del_equipo(uuid, text, text[], date[]) is 'Pone el texto del equipo en un aporte suyo, con sus fuentes: si cambió, anexa una edición nueva y el aporte toma su texto; si no, nada. Lo que salió de circulación no cambia. Devuelve la edición vigente.';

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

create function comunidad.tamano_conocido(p_tamano text) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$ select t.codigo from comunidad.tamano t where t.codigo = p_tamano $$;

comment on function comunidad.rol_conocido(text) is 'El rol, si la comunidad lo conoce; si no, vacío.';
comment on function comunidad.rubro_conocido(text) is 'El rubro, si la comunidad lo conoce; si no, vacío.';
comment on function comunidad.region_conocida(text, text) is 'La región de ese país, si la comunidad la conoce; si no, vacía.';
comment on function comunidad.tamano_conocido(text) is 'El tamaño, si la comunidad lo conoce; si no, vacío.';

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
  if cardinality(p_guias) = 0 then
    raise exception 'fuentes_invalidas' using errcode = 'CV331';
  end if;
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

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                segundo_espacio_codigo, segundo_espacio_tipo_codigo, autoria_codigo, texto,
                                configuracion_de_busqueda, origen_codigo, origen_clave, publicado_en)
  values (v_pregunta, 'pregunta', 0, v_pregunta, p_pais, p_espacio, v_tipo_espacio, p_segundo_espacio, v_tipo_segundo,
          'equipo', p_pregunta, comunidad.busqueda_de(p_pais), 'contenido_inicial', p_codigo, now())
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
    perform comunidad.al_nacer_un_aporte(v_nuevo);
  end if;
  select * into v_raiz from comunidad.aporte a where a.id = v_pregunta for update;
  if (v_raiz.pais_codigo, v_raiz.espacio_codigo, v_raiz.segundo_espacio_codigo, v_raiz.origen_clave)
       is distinct from (p_pais, p_espacio, p_segundo_espacio, p_codigo) then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;

  v_nuevo := null;
  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, padre_id, nivel_del_padre, pais_codigo, autoria_codigo,
                                autoria_de_la_raiz_codigo, texto, configuracion_de_busqueda, origen_codigo, origen_clave, publicado_en)
  values (v_respuesta, 'respuesta', 1, v_pregunta, v_pregunta, 0, p_pais, 'equipo', 'equipo', p_respuesta,
          comunidad.busqueda_de(p_pais), 'contenido_inicial', p_codigo || '/respuesta', greatest(now(), v_raiz.publicado_en))
  on conflict (id) do nothing
  returning * into v_nuevo;
  if v_nuevo.id is not null then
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
-- aparte. Se puede repetir: pone al día el texto (sin guardar el de antes, como
-- el sitio), la firma y el «A mí también me pasa», y la respuesta por su edición.
-- Lo que salió de circulación no vuelve. No depende de que la comunidad esté
-- abierta para escribir. Firma «comunidad_recibir_de_guia»: la pregunta, el
-- país, la ruta de la guía, el texto, el nombre, el rol, el rubro, la región y
-- el tamaño (vacíos si no vienen), la respuesta, cuándo se publicó en
-- milisegundos y el «A mí también me pasa».
create function comunidad.recibir_de_guia(p_pregunta uuid, p_pais text, p_ruta text, p_texto text, p_firma_nombre text, p_firma_rol text, p_firma_rubro text, p_firma_region text, p_firma_tamano text, p_respuesta text, p_publicada_ms bigint, p_tambien integer, p_vence bigint, p_numero integer, p_firma bytea) returns uuid
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_guia comunidad.guia;
  v_id uuid;
  v_respuesta uuid;
  v_clave text := p_pregunta::text;
  v_cuando timestamptz;
  v_nuevo comunidad.aporte;
  v_raiz comunidad.aporte;
  v_nombre text := nullif(btrim(p_firma_nombre), '');
  v_rol text := comunidad.rol_conocido(p_firma_rol);
  v_rubro text := comunidad.rubro_conocido(p_firma_rubro);
  v_region text := comunidad.region_conocida(p_pais, p_firma_region);
  v_tamano text := comunidad.tamano_conocido(p_firma_tamano);
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_recibir_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8'), convert_to(p_ruta, 'UTF8'), convert_to(p_texto, 'UTF8'),
          coalesce(convert_to(p_firma_nombre, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_rol, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_rubro, 'UTF8'), ''::bytea), coalesce(convert_to(p_firma_region, 'UTF8'), ''::bytea),
          coalesce(convert_to(p_firma_tamano, 'UTF8'), ''::bytea), convert_to(p_respuesta, 'UTF8'),
          int8send(p_publicada_ms), int4send(p_tambien)],
    p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_guia from comunidad.guia g where g.pais_codigo = p_pais and g.ruta = p_ruta and g.archivado_en is null;
  if not found then
    raise exception 'guia_desconocida' using errcode = 'CV330';
  end if;
  perform comunidad.exigir_texto(p_pais, 'pregunta', p_texto);
  perform comunidad.exigir_texto(p_pais, 'respuesta', p_respuesta);
  if p_tambien is null or p_tambien < 0 or p_publicada_ms is null then
    raise exception 'carga_invalida' using errcode = 'CV332';
  end if;
  -- Nunca en el futuro: la hora del sitio no manda sobre la de la base.
  v_cuando := least(to_timestamp(p_publicada_ms / 1000.0), now());

  v_id := comunidad.id_de_lo_cargado('guia', v_clave);
  v_respuesta := comunidad.id_de_lo_cargado('guia', v_clave || '/respuesta');

  insert into comunidad.aporte (id, tipo_codigo, nivel, raiz_id, pais_codigo, espacio_codigo, espacio_tipo_codigo,
                                autoria_codigo, firma_de_guia_nombre, firma_de_guia_rol_codigo, firma_de_guia_rubro_codigo,
                                firma_de_guia_region_codigo, firma_de_guia_tamano_codigo, tambien_en_la_guia, texto,
                                configuracion_de_busqueda, origen_codigo, origen_clave, guia_codigo, publicado_en)
  values (v_id, 'pregunta', 0, v_id, p_pais, v_guia.espacio_codigo, 'tema', 'guia', v_nombre, v_rol, v_rubro, v_region, v_tamano,
          p_tambien, p_texto, comunidad.busqueda_de(p_pais), 'guia', v_clave, v_guia.codigo, v_cuando)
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
  if (v_raiz.texto, v_raiz.firma_de_guia_nombre, v_raiz.firma_de_guia_rol_codigo, v_raiz.firma_de_guia_rubro_codigo,
      v_raiz.firma_de_guia_region_codigo, v_raiz.firma_de_guia_tamano_codigo, v_raiz.tambien_en_la_guia)
     is distinct from (p_texto, v_nombre, v_rol, v_rubro, v_region, v_tamano, p_tambien) then
    update comunidad.aporte a
       set texto = p_texto, firma_de_guia_nombre = v_nombre, firma_de_guia_rol_codigo = v_rol,
           firma_de_guia_rubro_codigo = v_rubro, firma_de_guia_region_codigo = v_region,
           firma_de_guia_tamano_codigo = v_tamano, tambien_en_la_guia = p_tambien
     where a.id = v_id;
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
  perform comunidad.poner_texto_del_equipo(v_respuesta, p_respuesta, '{}', '{}');
  return v_id;
end
$$;

comment on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, integer, bigint, integer, bytea) is 'Puerta: copia o pone al día una pregunta que el sitio publica, con su respuesta del equipo elegida, en el tema de su guía. Se puede repetir. Lo que salió de circulación no vuelve.';

-- ---------------------------------------------------------------------------
-- c. Quitar una pregunta que el sitio ya no publica
-- ---------------------------------------------------------------------------
-- El sitio archivó la pregunta (spam, datos de una persona, repetida...): sale
-- de circulación en la comunidad, y su texto pasa a lo reservado. Si nunca se
-- copió, o ya salió, no hace nada: se puede repetir. Firma
-- «comunidad_quitar_de_guia»: la pregunta y el país.
create function comunidad.quitar_de_guia(p_pregunta uuid, p_pais text, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_id uuid := comunidad.id_de_lo_cargado('guia', p_pregunta::text);
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_quitar_de_guia',
    array[uuid_send(p_pregunta), convert_to(p_pais, 'UTF8')], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();
  if exists (select 1 from comunidad.aporte a where a.id = v_id and a.pais_codigo = p_pais and a.origen_codigo = 'guia') then
    perform comunidad.sacar_de_circulacion(v_id);
  end if;
end
$$;

comment on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) is 'Puerta: saca de circulación la pregunta de una guía que el sitio ya no publica. Se puede repetir.';

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant select on table comunidad.guia to coddvisor_comunidad;
grant select on table comunidad.guia_verificada to coddvisor_comunidad;
grant select, insert on table comunidad.edicion to coddvisor_comunidad;
grant select, insert on table comunidad.fuente to coddvisor_comunidad;

revoke all on function comunidad.id_de_lo_cargado(text, text) from public;
revoke all on function comunidad.id_de_lo_que_cuelga(text, uuid, integer, integer) from public;
revoke all on function comunidad.exigir_fuentes(text, text[], date[]) from public;
revoke all on function comunidad.poner_texto_del_equipo(uuid, text, text[], date[]) from public;
revoke all on function comunidad.rol_conocido(text) from public;
revoke all on function comunidad.rubro_conocido(text) from public;
revoke all on function comunidad.region_conocida(text, text) from public;
revoke all on function comunidad.tamano_conocido(text) from public;
revoke all on function comunidad.cargar_del_equipo(text, text, text, text, text, text, text[], date[]) from public;
revoke all on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, integer, bigint, integer, bytea) from public;
revoke all on function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) from public;

-- Las piezas que solo leen o calculan, para el rol de la comunidad.
grant execute on function comunidad.id_de_lo_cargado(text, text) to coddvisor_comunidad;
grant execute on function comunidad.id_de_lo_que_cuelga(text, uuid, integer, integer) to coddvisor_comunidad;
grant execute on function comunidad.exigir_fuentes(text, text[], date[]) to coddvisor_comunidad;
grant execute on function comunidad.rol_conocido(text) to coddvisor_comunidad;
grant execute on function comunidad.rubro_conocido(text) to coddvisor_comunidad;
grant execute on function comunidad.region_conocida(text, text) to coddvisor_comunidad;
grant execute on function comunidad.tamano_conocido(text) to coddvisor_comunidad;

-- Las puertas, para el servicio.
grant execute on function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, integer, bigint, integer, bytea) to coddvisor_app;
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
alter function comunidad.recibir_de_guia(uuid, text, text, text, text, text, text, text, text, text, bigint, integer, bigint, integer, bytea) owner to coddvisor_comunidad;
alter function comunidad.quitar_de_guia(uuid, text, bigint, integer, bytea) owner to coddvisor_comunidad;

revoke create on schema comunidad from coddvisor_comunidad;
revoke coddvisor_comunidad from current_user;
