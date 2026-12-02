-- reemplaza: nucleo.preparar_tabla, después de todo lo que ya hacía, le pone a la tabla su columna estado con nucleo.poner_estado; lo demás queda exactamente igual (regla nueva BD-18)
-- reemplaza: identidad.archivar_asignacion y comunidad.archivar_perfil dejan inactivo lo que archivan, y comunidad.olvidar_perfil deja eliminado lo que olvida; sus parámetros, lo que firman y lo demás que revisan quedan iguales
--
-- El estado de cada fila, en toda tabla (BD-18).
--
-- Decisión de la fundadora del 2-dic-2026, en la revisión de las reglas. Toda
-- tabla lleva una columna estado, con una de tres palabras:
--   * activo: se muestra y cuenta en los reportes;
--   * inactivo: se desactivó, pero no se eliminó. Se sigue mostrando, y no
--     cuenta en los reportes;
--   * eliminado: ya no se muestra.
-- Nada se borra de verdad: eliminar es cambiar el estado. Un libro también la
-- lleva, y siempre dice activo: sus filas no cambian, y lo que se corrige va con
-- un movimiento inverso.
--
-- Qué trae:
--   * nucleo.poner_estado: pone la columna, su regla y su comentario. Si la
--     tabla tiene archivado_en, deja inactivo lo que ya estaba archivado y le
--     pone otra regla: una fila archivada no puede quedar activa.
--   * nucleo.preparar_tabla la llama al final: toda tabla nueva la recibe sola.
--   * Las 64 tablas que ya existen la reciben aquí, recorriendo el registro.
--   * Los perfiles olvidados de la comunidad (la persona pidió borrar sus
--     datos) quedan eliminados, no solo inactivos.
--   * Las tres funciones que archivan u olvidan ponen el estado en la misma
--     escritura. Si no lo pusieran, la regla de lo archivado las detendría.
--
-- Lo que todavía no lee el estado: las consultas que separan lo vigente de lo
-- archivado siguen mirando archivado_en, que ahora coincide con el estado. Lo
-- retirado de la comunidad (retirado_en, anulado_en) sigue activo hasta que su
-- módulo lo pase a eliminado con su propia migración.

-- ---------------------------------------------------------------------------
-- Antes de tocar las filas
-- ---------------------------------------------------------------------------
-- Lo hace quien migra. Las tablas de un negocio (raíz, negocio, custodia)
-- tienen la seguridad por fila forzada: solo quien se la salta (superusuario o
-- «bypassrls») ve las filas de todos los negocios. Si quien migra no puede y ya
-- hay negocios, lo archivado que no ve quedaría activo sin avisar, y la regla
-- de lo archivado fallaría a medias. Por eso la migración se detiene antes,
-- como 20261126230000_rol_en_el_indice.sql. En una base sin negocios no hay
-- nada que pasar.
do $$
begin
  if exists (select 1 from control.negocio)
     and not exists (select 1 from pg_catalog.pg_roles r
                     where r.rolname = current_user and (r.rolsuper or r.rolbypassrls)) then
    raise exception 'quien migra no ve las filas de todos los negocios: lo archivado quedaría activo';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- La función que pone el estado
-- ---------------------------------------------------------------------------
create function nucleo.poner_estado(p_tabla regclass, p_clase text) returns void
  language plpgsql
  set search_path = ''
  as $$
declare
  v_nombre text;
begin
  select c.relname into strict v_nombre from pg_catalog.pg_class c where c.oid = p_tabla;

  -- Una tabla que ya trae su columna estado queda como está: BD-18 revisa que
  -- sea la de todas. Si guarda otra cosa (el ciclo de vida de algo), se llama
  -- situacion.
  if exists (select 1 from pg_catalog.pg_attribute a
             where a.attrelid = p_tabla and a.attname = 'estado' and not a.attisdropped) then
    return;
  end if;

  if p_clase = 'libro' then
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado = %L)',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo');
    execute format('comment on column %s.estado is %L', p_tabla,
      'Siempre activo: un libro solo se anexa y sus filas no cambian. Un error se corrige con un movimiento inverso, no desactivando ni eliminando la fila.');
  else
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado in (%L, %L, %L))',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo', 'inactivo', 'eliminado');
    execute format('comment on column %s.estado is %L', p_tabla,
      'activo: se muestra y cuenta en los reportes. inactivo: se desactivó; se sigue mostrando, pero no cuenta en los reportes. eliminado: ya no se muestra. La fila nunca se borra.');
  end if;

  -- Lo archivado se desactivó: no puede quedar activo.
  if exists (select 1 from pg_catalog.pg_attribute a
             where a.attrelid = p_tabla and a.attname = 'archivado_en' and not a.attisdropped) then
    execute format('update %s set estado = %L where archivado_en is not null', p_tabla, 'inactivo');
    execute format('alter table %s add constraint %I check (archivado_en is null or estado <> %L)',
      p_tabla, v_nombre || '_archivado_no_activo', 'activo');
  end if;
end
$$;

comment on function nucleo.poner_estado(regclass, text) is 'Le pone a una tabla su columna estado (BD-18): activo, inactivo o eliminado, y en un libro solo activo. Empieza en activo. Si la tabla tiene archivado_en, deja inactivo lo archivado y no deja activa una fila archivada. Una tabla que ya tiene su columna estado queda como está. La llama nucleo.preparar_tabla.';

revoke all on function nucleo.poner_estado(regclass, text) from public;

-- ---------------------------------------------------------------------------
-- preparar_tabla la llama al final
-- ---------------------------------------------------------------------------
-- El cuerpo de 20261127233000_clase_comun.sql, con una sola línea más al final.
create or replace function nucleo.preparar_tabla(p_tabla regclass, p_clase text) returns void
  language plpgsql
  set search_path = ''
  as $$
declare
  v_esquema text;
  v_nombre text;
  v_clase_previa text;
  v_filtro text;
begin
  select n.nspname, c.relname into strict v_esquema, v_nombre
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where c.oid = p_tabla;

  select clase into v_clase_previa
  from nucleo.tabla_registrada
  where esquema = v_esquema and tabla = v_nombre;

  if v_clase_previa is not null then
    raise exception '%.% ya está registrada como %', v_esquema, v_nombre, v_clase_previa
      using errcode = 'CV003';
  end if;

  insert into nucleo.tabla_registrada (esquema, tabla, clase)
  values (v_esquema, v_nombre, p_clase);

  execute format('revoke all on table %s from public', p_tabla);

  if p_clase in ('raiz', 'negocio', 'libro', 'custodia') then
    -- La raíz se filtra por su propio id; las demás, por su tenant_id.
    v_filtro := case when p_clase = 'raiz' then 'id' else 'tenant_id' end
      || ' = (select nucleo.tenant_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)',
      p_tabla, v_filtro, v_filtro);
  end if;

  if p_clase = 'raiz' then
    execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
    execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
    execute format('create trigger identidad before update of id on %s for each row execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);

  elsif p_clase = 'negocio' then
    execute format('grant select, insert, update on table %s to coddvisor_app', p_tabla);
    execute format('grant select on table %s to coddvisor_libros', p_tabla);
    execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
    execute format('create trigger identidad before update of tenant_id, id on %s for each row execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);

  elsif p_clase = 'custodia' then
    -- La aplicación solo lee. La escribe una puerta, que se da con nombre en su migración.
    execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
    execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
    execute format('create trigger identidad before update of tenant_id, id on %s for each row execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);

  elsif p_clase = 'comun' then
    -- De todos: la aplicación la lee sin abrir ningún negocio y no la escribe.
    -- La escriben las puertas de su módulo, que se dan con nombre en su
    -- migración. Sin seguridad por fila: no tiene negocio que aislar.
    execute format('grant select on table %s to coddvisor_app', p_tabla);
    execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
    execute format('create trigger identidad before update of id on %s for each row execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);

  elsif p_clase = 'libro' then
    execute format('grant select on table %s to coddvisor_app', p_tabla);
    execute format('grant select, insert on table %s to coddvisor_libros', p_tabla);
    execute format('create trigger sello before insert on %s for each row execute function nucleo.sellar_libro()', p_tabla);
    execute format('create trigger inmutable before update or delete on %s for each row execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
    execute format('create trigger inmutable_al_vaciar before truncate on %s for each statement execute function nucleo.rechazar_cambio_en_libro()', p_tabla);

  elsif p_clase = 'catalogo' then
    execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);

  elsif p_clase = 'control' then
    -- Sin permisos para la aplicación: el plano de control tiene su propio acceso.
    null;

  else
    raise exception 'Clase de tabla desconocida: %', p_clase;
  end if;

  -- Toda tabla lleva su estado (BD-18). Va al final, cuando la tabla ya tiene
  -- sus columnas: la que trae archivado_en recibe también la regla que no deja
  -- activa una fila archivada.
  perform nucleo.poner_estado(p_tabla, p_clase);
end
$$;

comment on function nucleo.preparar_tabla(regclass, text) is 'Registra una tabla y le aplica lo que le toca por su clase (raiz, negocio, libro, custodia, catalogo, control o comun): seguridad por fila, permisos, sellos, candados y su columna estado. Se llama una vez, en la migración que crea la tabla.';

-- ---------------------------------------------------------------------------
-- Las tablas que ya existen
-- ---------------------------------------------------------------------------
-- Recorre el registro: no hay una lista de tablas escrita a mano (BD-01). Lo
-- lee entero antes de empezar, porque el registro también recibe su columna y
-- Postgres no cambia una tabla que la misma sesión está recorriendo.
do $$
declare
  v_tablas regclass[];
  v_clases text[];
begin
  select array_agg(format('%I.%I', r.esquema, r.tabla)::regclass order by r.esquema, r.tabla),
         array_agg(r.clase order by r.esquema, r.tabla)
    into v_tablas, v_clases
  from nucleo.tabla_registrada r;
  for i in 1 .. coalesce(array_length(v_tablas, 1), 0) loop
    perform nucleo.poner_estado(v_tablas[i], v_clases[i]);
  end loop;
end
$$;

-- Un perfil olvidado no se desactivó: la persona pidió borrar sus datos. Ya no
-- se muestra en ninguna parte.
update comunidad.perfil_reservado set estado = 'eliminado' where olvidado_en is not null;

-- ---------------------------------------------------------------------------
-- Para reemplazar funciones de identidad y de la comunidad
-- ---------------------------------------------------------------------------
-- Quien migra necesita poder actuar como ellos (Postgres 16 o superior). Se
-- retira al final.
grant coddvisor_identidad to current_user with set true, inherit false;
grant coddvisor_comunidad to current_user with set true, inherit false;
grant create on schema identidad to coddvisor_identidad;
grant create on schema comunidad to coddvisor_comunidad;

-- ---------------------------------------------------------------------------
-- Archivar una asignación la deja inactiva
-- ---------------------------------------------------------------------------
-- Es del rol de identidad: solo él puede reemplazarla. El cuerpo es el de
-- 20261128234000_segundo_paso_para_lo_grave.sql, con el estado en la misma
-- escritura que archivado_en.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_identidad;

create or replace function identidad.archivar_asignacion(p_asignacion uuid, p_version integer, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid := nucleo.actor_actual();
  v_membresia uuid;
  v_empresa uuid;
  v_establecimiento uuid;
  v_archivado_en timestamptz;
  v_es_automatica boolean;
  v_version integer;
begin
  if v_tenant is null or v_actor is null then
    raise exception 'sin_negocio_abierto' using errcode = 'CV201';
  end if;
  perform portero.exigir_firma_de_identidad('identidad_archivar_asignacion',
    array[uuid_send(v_tenant), uuid_send(v_actor), uuid_send(p_asignacion), int4send(p_version)], p_vence, p_numero, p_firma);

  perform identidad.bloquear_duenos();
  select a.membresia_id, a.empresa_id, a.establecimiento_id, a.archivado_en, m.es_automatica, a.version
    into v_membresia, v_empresa, v_establecimiento, v_archivado_en, v_es_automatica, v_version
  from identidad.asignacion a
  join identidad.membresia m on m.tenant_id = a.tenant_id and m.id = a.membresia_id
  where a.tenant_id = v_tenant and a.id = p_asignacion
  for update of a;
  if v_es_automatica is null then
    raise exception 'no_esta_en_el_negocio' using errcode = 'CV205';
  end if;
  -- Lo nuevo: el permiso y, si es grave, los dos pasos.
  perform identidad.exigir_permiso('identidad.administrar', v_empresa, v_establecimiento);
  if v_es_automatica then
    raise exception 'membresia_automatica' using errcode = 'CV208';
  end if;
  if v_archivado_en is not null then
    return;
  end if;
  if v_version <> p_version then
    raise exception 'version_distinta' using errcode = 'CV214';
  end if;

  update identidad.asignacion set archivado_en = now(), estado = 'inactivo' where tenant_id = v_tenant and id = p_asignacion;
  if not identidad.quedan_duenos() then
    raise exception 'sin_dueno' using errcode = 'CV207';
  end if;
  perform identidad.copiar_al_indice(v_membresia, null);
end
$$;

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Archivar un perfil lo deja inactivo; olvidarlo, eliminado
-- ---------------------------------------------------------------------------
-- Son del rol de la comunidad: solo él puede reemplazarlas. Los cuerpos son los
-- de 20261128232000_comunidad_perfil_reservado.sql (archivar_perfil) y
-- 20261130200000_comunidad_seguir_y_avisos.sql (olvidar_perfil), con el estado
-- en la misma escritura que archivado_en.
select set_config('coddvisor.quien_migra', current_user, false);
set role coddvisor_comunidad;

create or replace function comunidad.archivar_perfil(p_perfil uuid, p_cuenta uuid, p_vence bigint, p_numero integer, p_firma bytea) returns void
  language plpgsql volatile security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_antes comunidad.perfil_reservado;
  v_despues comunidad.perfil_reservado;
begin
  perform comunidad.exigir_que_nada_vaya_solo();
  perform portero.exigir_firma_de_comunidad('comunidad_archivar_perfil',
    array[uuid_send(p_perfil), uuid_send(p_cuenta)], p_vence, p_numero, p_firma);
  perform comunidad.sin_negocio_abierto();

  select * into v_antes from comunidad.perfil_reservado p where p.id = p_perfil;
  if not found then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;
  -- Olvidado ya dejó la comunidad, y no tiene cuenta con que compararlo.
  if v_antes.olvidado_en is not null then
    return;
  end if;
  if v_antes.cuenta_id <> p_cuenta then
    raise exception 'perfil_ajeno' using errcode = 'CV302';
  end if;

  perform comunidad.trabar_participante(p_cuenta);
  select * into v_antes from comunidad.perfil_reservado p where p.id = p_perfil for update;
  if v_antes.archivado_en is not null then
    return;
  end if;

  update comunidad.perfil_reservado p set archivado_en = now(), estado = 'inactivo' where p.id = p_perfil returning * into v_despues;
  perform comunidad.mover_conteo(v_antes, v_despues);
end
$$;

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
           archivado_en = coalesce(p.archivado_en, now()), olvidado_en = now(), estado = 'eliminado'
     where p.id = v_antes.id
     returning * into v_despues;
    perform comunidad.mover_conteo(v_antes, v_despues);
  end loop;
end
$$;

do $$
begin
  execute format('set role %I', current_setting('coddvisor.quien_migra'));
end
$$;
select set_config('coddvisor.quien_migra', '', false);

-- ---------------------------------------------------------------------------
-- Al final
-- ---------------------------------------------------------------------------
revoke create on schema comunidad from coddvisor_comunidad;
revoke create on schema identidad from coddvisor_identidad;
revoke coddvisor_comunidad from current_user;
revoke coddvisor_identidad from current_user;
