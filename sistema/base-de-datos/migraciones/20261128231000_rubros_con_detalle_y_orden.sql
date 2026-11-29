-- Los rubros de «Abra su negocio» pasan a trece, con su orden por país y un
-- texto para «Otro».
--
-- Decisión del fundador del 28-nov-2026, tras mirar cuántos negocios hay de
-- cada rubro con RUC (SUNAT) y sin RUC (INEI). Las cifras y el criterio de cada
-- orden van con los datos del país, en 20261128231100_paquete_peru_orden_de_rubros.sql.
--
-- Qué trae:
--   * seis rubros nuevos en configuracion.rubro: distribuidora,
--     taller_que_fabrica, venta_por_redes, taller_mecanico, puesto_de_mercado y
--     peluqueria. Los códigos de antes se conservan; si cambia su nombre, cambia
--     solo en el catálogo de textos (rubro.<código>);
--   * «servicios» deja de ofrecerse: se archiva (configuracion.rubro.archivado_en),
--     no se borra. Un negocio que ya lo eligió lo sigue teniendo en su libro, y
--     su texto sigue en el catálogo de textos;
--   * configuracion.rubro.permite_detalle: qué rubro deja escribir a qué se
--     dedica. Hoy solo «Otro». La pantalla muestra el campo por este dato, nunca
--     por el código. El diseño lo llamaba «pide_detalle»; BD-08 pide que un sí o
--     no empiece con es_, tiene_, permite_..., y el texto es opcional: permite;
--   * configuracion.orden_del_rubro: el orden de los rubros en un país, según
--     la empresa tenga o no número tributario (en el Perú, el RUC). Es un dato
--     del país, nunca un «si no tiene RUC» en el código. Si el país tiene filas
--     para esa condición, se ofrecen solo esos rubros y en ese orden; si no
--     tiene, todos los que no están archivados, por configuracion.rubro.orden,
--     que queda como el orden general de respaldo. «Otro» pasa al final de ese
--     orden general (100) y los seis nuevos van del 9 al 14. La condición se
--     llama tiene_numero_tributario y no tiene_identificador_tributario: con
--     el nombre largo, la restricción que pone Postgres para el «not null»
--     pasaría de los 48 caracteres de BD-12;
--   * configuracion.detalle_del_rubro: el libro de lo que la persona escribió al
--     elegir un rubro que lo permite, de 2 a 60 caracteres y tal cual (sin
--     compararlo con nada). Una fila por elección del rubro. «Sin espacios
--     alrededor» son los mismos que quita trim() de JavaScript, con los de
--     Unicode (el espacio duro, el ideográfico, el U+FEFF...): el servicio
--     limpia el texto con trim(), y lo que deja pasar la tabla es lo mismo;
--   * configuracion.anotar_detalle_del_rubro: la única que anexa en ese libro,
--     del rol de los libros, como configuracion.anotar_rubro;
--   * identidad.detallar_rubro: la puerta que la llama, con la firma del
--     servicio. El servicio la llama en la misma transacción que abre el
--     negocio, después de identidad.abrir_negocio, que no cambia, siempre que
--     el rubro elegido lo permite: con el texto, o sin él (null) si no escribió
--     nada. Así repetir la misma operación nunca cambia lo que quedó: ni le
--     suma un texto a un negocio que se abrió sin él, ni pasa por alto que el
--     de antes lo tenía.
--
-- Por qué una puerta aparte y no un dato más de identidad.abrir_negocio: esa
-- puerta ya está en la base real y su firma la usa el servicio. Cambiarla es
-- otra firma y otra función (BD-14), y el detalle no es de identidad: lo
-- anexa configuracion en su libro, igual que el rubro.
--
-- La puerta abre el negocio con la membresía firmada solo mientras anexa y lo
-- cierra antes de terminar, como abrir_negocio. Quien anexa exige que la
-- elección del rubro sea de ese negocio y la haya hecho esa misma membresía
-- (rubro_elegido.creado_por): así una firma no sirve para escribir en la
-- elección de otro. Y un texto nuevo solo entra en la transacción que hizo la
-- elección (rubro_elegido.creado_en = now()): después, la elección ya quedó
-- como quedó.
--
-- Códigos de error nuevos (clase CV). El texto que ve la persona lo pone la aplicación.
--   CV222  detalle_no_permitido  el rubro de esa elección no deja escribir a qué se dedica
--   CV223  rubro_ajeno           la elección del rubro no existe en el negocio abierto o no la hizo quien actúa

-- ---------------------------------------------------------------------------
-- El catálogo de rubros: el texto que deja escribir y los que se archivan
-- ---------------------------------------------------------------------------
alter table configuracion.rubro add column permite_detalle boolean not null default false;
alter table configuracion.rubro add column archivado_en timestamptz;

comment on column configuracion.rubro.permite_detalle is 'Si al elegir este rubro la persona puede escribir a qué se dedica (opcional). La pantalla muestra el campo por este dato, nunca por el código del rubro.';
comment on column configuracion.rubro.archivado_en is 'Cuándo dejó de ofrecerse al abrir un negocio. Vacío mientras se ofrece. Nunca se borra: un negocio que ya lo eligió lo conserva.';

update configuracion.rubro set permite_detalle = true where codigo = 'otro';
update configuracion.rubro set archivado_en = now() where codigo = 'servicios';

-- «Otro» va al final del orden general; los nuevos, antes de él.
update configuracion.rubro set orden = 100 where codigo = 'otro';
insert into configuracion.rubro (codigo, orden) values
  ('distribuidora', 9),
  ('taller_que_fabrica', 10),
  ('venta_por_redes', 11),
  ('taller_mecanico', 12),
  ('puesto_de_mercado', 13),
  ('peluqueria', 14);

-- ---------------------------------------------------------------------------
-- El orden de los rubros en cada país
-- ---------------------------------------------------------------------------
create table configuracion.orden_del_rubro (
  pais_codigo text not null references nucleo.pais (codigo),
  tiene_numero_tributario boolean not null,
  rubro_codigo text not null references configuracion.rubro (codigo),
  orden smallint not null check (orden > 0),
  creado_en timestamptz not null default now(),
  constraint orden_del_rubro_pkey primary key (pais_codigo, tiene_numero_tributario, rubro_codigo),
  constraint orden_del_rubro_un_lugar unique (pais_codigo, tiene_numero_tributario, orden)
);

comment on table configuracion.orden_del_rubro is 'Qué rubros se ofrecen al abrir un negocio en un país, y en qué orden, según la empresa tenga o no número tributario. Si el país tiene filas para esa condición, se ofrecen solo esos, en ese orden; si no tiene, todos los no archivados por configuracion.rubro.orden, que es el orden general de respaldo. Un rubro archivado no se ofrece nunca. Lo carga el paquete de cada país.';
comment on column configuracion.orden_del_rubro.pais_codigo is 'País de este orden.';
comment on column configuracion.orden_del_rubro.tiene_numero_tributario is 'Si este orden es para una empresa con número tributario (en el Perú, el RUC) o para una que todavía no lo tiene.';
comment on column configuracion.orden_del_rubro.rubro_codigo is 'Rubro que se ofrece, del catálogo configuracion.rubro.';
comment on column configuracion.orden_del_rubro.orden is 'En qué lugar se muestra el rubro en ese país y para esa condición. El primero es el 1.';
comment on column configuracion.orden_del_rubro.creado_en is 'Cuándo se cargó la fila.';

select nucleo.preparar_tabla('configuracion.orden_del_rubro', 'catalogo');

-- ---------------------------------------------------------------------------
-- El libro de lo que la persona escribió al elegir su rubro
-- ---------------------------------------------------------------------------
create table configuracion.detalle_del_rubro (
  tenant_id uuid not null references nucleo.tenant (id),
  id uuid not null,
  rubro_elegido_id uuid not null,
  -- Los espacios son los de trim() en JavaScript: el tabulador, los saltos de
  -- línea, el tabulador vertical (\x0B, en hexadecimal para no depender de
  -- cómo lea \v cada versión de Postgres), el avance de página, el espacio y
  -- los espacios de Unicode.
  texto text not null check (char_length(texto) between 2 and 60
    and texto = btrim(texto, E' \t\n\x0B\f\r' || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')),
  creado_en timestamptz not null,
  creado_por uuid,
  primary key (tenant_id, id),
  constraint detalle_del_rubro_una_vez unique (tenant_id, rubro_elegido_id),
  constraint detalle_del_rubro_eleccion_fk
    foreign key (tenant_id, rubro_elegido_id) references configuracion.rubro_elegido (tenant_id, id)
);

alter table configuracion.detalle_del_rubro alter column texto set statistics 0;

comment on table configuracion.detalle_del_rubro is 'A qué se dedica el negocio, en palabras de la persona, cuando eligió un rubro que lo permite («Otro»). Una fila por elección del rubro. Solo se anexa.';
comment on column configuracion.detalle_del_rubro.tenant_id is 'Negocio de la elección del rubro.';
comment on column configuracion.detalle_del_rubro.id is 'Identificador del detalle (UUID versión 7). Repetir la misma operación con el mismo id no anexa otra fila.';
comment on column configuracion.detalle_del_rubro.rubro_elegido_id is 'Elección del rubro que este texto explica, del libro configuracion.rubro_elegido.';
comment on column configuracion.detalle_del_rubro.texto is '[personal] Lo que la persona escribió en «¿A qué se dedica?», tal cual, sin espacios alrededor (los que quita trim() de JavaScript, con los de Unicode), de 2 a 60 caracteres. Puede llevar datos suyos, como su nombre. No se compara con nada.';
comment on column configuracion.detalle_del_rubro.creado_en is 'Cuándo se escribió. Lo pone la base.';
comment on column configuracion.detalle_del_rubro.creado_por is 'Membresía que lo escribió: la que eligió el rubro.';

select nucleo.preparar_tabla('configuracion.detalle_del_rubro', 'libro');

-- ---------------------------------------------------------------------------
-- La única que anexa en el libro
-- ---------------------------------------------------------------------------
-- Para entregarle la función al rol de los libros, quien migra necesita poder
-- actuar como él (Postgres 16 o superior). Se retira al final.
grant coddvisor_libros to current_user with set true, inherit false;
grant create on schema configuracion to coddvisor_libros;

-- Anexa lo que la persona escribió al elegir su rubro, en el negocio abierto de
-- la transacción. Sin un negocio abierto no anexa nada (CV201). Se llama en la
-- misma transacción que eligió el rubro, siempre que el rubro lo permite: con
-- el texto, o con null si no escribió nada. Así se puede repetir la misma
-- operación sin que cambie lo que quedó:
--   * con el mismo id y los mismos datos no hace nada; con el mismo id y otros
--     datos (otro texto u otra elección), falla (CV209);
--   * la elección tiene que ser de ese negocio y de quien actúa (CV223), con
--     texto o sin él;
--   * sin texto: si la elección ya tiene el suyo, falla (CV209), porque la
--     operación de antes no era esta; si no, no hace nada;
--   * con texto y un id nuevo: el rubro tiene que permitirlo (CV222), y la
--     elección tiene que haberse hecho en esta misma transacción (su creado_en
--     es now(), la hora en que empezó la transacción) y no tener otro texto.
--     Si no, falla (CV209): a un negocio que se abrió sin texto, repetir su
--     operación con uno no se lo agrega.
-- El largo y los espacios los revisa la tabla.
create function configuracion.anotar_detalle_del_rubro(p_id uuid, p_rubro_elegido uuid, p_texto text) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_previo record;
  v_eleccion record;
  v_tiene_texto boolean;
begin
  if v_tenant is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  -- El mismo id: con los mismos datos es una repetición y no hace nada. Sin
  -- texto, o con otra elección u otro texto, no lo es: esa operación ya anotó
  -- el suyo.
  select d.rubro_elegido_id, d.texto into v_previo
  from configuracion.detalle_del_rubro d
  where d.tenant_id = v_tenant and d.id = p_id;
  if found then
    if p_texto is null or (v_previo.rubro_elegido_id, v_previo.texto) is distinct from (p_rubro_elegido, p_texto) then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
    return;
  end if;
  -- La elección es de este negocio y la hizo quien actúa. Sin actor (una caja
  -- sola) no hay quién: tampoco pasa.
  select e.creado_en, r.permite_detalle into v_eleccion
  from configuracion.rubro_elegido e
  join configuracion.rubro r on r.codigo = e.rubro_codigo
  where e.tenant_id = v_tenant and e.id = p_rubro_elegido and e.creado_por = v_actor;
  if v_actor is null or not found then
    raise exception 'rubro_ajeno' using errcode = 'CV223';
  end if;
  -- Una elección lleva un solo texto: otro id para la misma no es una repetición.
  v_tiene_texto := exists (select 1 from configuracion.detalle_del_rubro d
                           where d.tenant_id = v_tenant and d.rubro_elegido_id = p_rubro_elegido);
  if p_texto is null then
    if v_tiene_texto then
      raise exception 'identificador_usado' using errcode = 'CV209';
    end if;
    return;
  end if;
  if not v_eleccion.permite_detalle then
    raise exception 'detalle_no_permitido' using errcode = 'CV222';
  end if;
  if v_tiene_texto or v_eleccion.creado_en is distinct from now() then
    raise exception 'identificador_usado' using errcode = 'CV209';
  end if;
  insert into configuracion.detalle_del_rubro (tenant_id, id, rubro_elegido_id, texto)
  values (v_tenant, p_id, p_rubro_elegido, p_texto);
end
$$;

comment on function configuracion.anotar_detalle_del_rubro(uuid, uuid, text) is 'Anexa lo que la persona escribió al elegir un rubro que lo permite, en el negocio abierto y sobre una elección suya hecha en la misma transacción. Sin texto (null) no anexa nada, y falla si la elección ya tiene el suyo. Es la única que escribe configuracion.detalle_del_rubro. Se puede repetir sin duplicar. La ejecuta solo la puerta identidad.detallar_rubro.';

revoke all on function configuracion.anotar_detalle_del_rubro(uuid, uuid, text) from public;
grant execute on function configuracion.anotar_detalle_del_rubro(uuid, uuid, text) to coddvisor_identidad;

-- Como en los cupos compartidos: ninguno de los roles de la API de Supabase la
-- ejecuta. Fuera de Supabase esos roles no existen. Va antes de cambiar el
-- dueño: en Supabase quien migra no es superusuario y, con el dueño ya
-- cambiado, no podría quitar estos permisos.
do $$
declare
  v_rol text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      execute format('revoke all on function configuracion.anotar_detalle_del_rubro(uuid, uuid, text) from %I', v_rol);
    end if;
  end loop;
end
$$;

alter function configuracion.anotar_detalle_del_rubro(uuid, uuid, text) owner to coddvisor_libros;

revoke create on schema configuracion from coddvisor_libros;
revoke coddvisor_libros from current_user;

-- ---------------------------------------------------------------------------
-- La puerta
-- ---------------------------------------------------------------------------
grant coddvisor_identidad to current_user with set true, inherit false;
grant create on schema identidad to coddvisor_identidad;

-- Firma «identidad_detallar_rubro», en este orden: negocio, membresía, detalle,
-- elección del rubro y texto. El texto puede no venir (null: no escribió nada)
-- y se firma como nada, igual que los textos opcionales de
-- identidad.abrir_negocio; un texto vacío firma lo mismo, y la tabla no lo
-- acepta. Abre el negocio con esa membresía solo mientras anexa, y lo cierra
-- antes de terminar. Si ya hay un negocio abierto en la transacción, el portero
-- no abre otro (CV014): el servicio la llama después de identidad.abrir_negocio,
-- que cierra el suyo, y en la misma transacción.
create function identidad.detallar_rubro(
  p_tenant uuid, p_membresia uuid, p_detalle uuid, p_rubro_elegido uuid, p_texto text,
  p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform portero.exigir_firma_de_identidad('identidad_detallar_rubro',
    array[uuid_send(p_tenant), uuid_send(p_membresia), uuid_send(p_detalle),
          uuid_send(p_rubro_elegido), coalesce(convert_to(p_texto, 'UTF8'), ''::bytea)],
    p_vence, p_numero, p_firma);

  perform portero.poner(p_tenant, p_membresia, null, to_timestamp(p_vence));
  -- El texto lo anexa configuracion, en su libro, dentro del negocio abierto.
  perform configuracion.anotar_detalle_del_rubro(p_detalle, p_rubro_elegido, p_texto);
  perform portero.quitar(p_tenant, p_membresia);
end
$$;

comment on function identidad.detallar_rubro(uuid, uuid, uuid, uuid, text, bigint, integer, bytea) is 'Puerta: anexa lo que la persona escribió al elegir un rubro que lo permite («¿A qué se dedica?»), sobre la elección que hizo esa membresía al abrir el negocio, en la misma transacción. Sin texto (null) no anexa nada, y falla si la elección ya tiene el suyo. No deja el negocio abierto. Se puede repetir sin duplicar.';

revoke all on function identidad.detallar_rubro(uuid, uuid, uuid, uuid, text, bigint, integer, bytea) from public;
grant execute on function identidad.detallar_rubro(uuid, uuid, uuid, uuid, text, bigint, integer, bytea) to coddvisor_app;

-- Lo mismo: ningún rol de la API de Supabase la ejecuta, y va antes de cambiar el dueño.
do $$
declare
  v_rol text;
begin
  foreach v_rol in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_catalog.pg_roles where rolname = v_rol) then
      execute format('revoke all on function identidad.detallar_rubro(uuid, uuid, uuid, uuid, text, bigint, integer, bytea) from %I', v_rol);
    end if;
  end loop;
end
$$;

alter function identidad.detallar_rubro(uuid, uuid, uuid, uuid, text, bigint, integer, bytea) owner to coddvisor_identidad;

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema identidad from coddvisor_identidad;
revoke coddvisor_identidad from current_user;
