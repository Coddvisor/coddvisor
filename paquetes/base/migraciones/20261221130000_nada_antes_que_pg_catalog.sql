-- Ninguna función busca primero en el esquema temporal, y la aplicación no crea
-- nada en él (RNF-SEG-01, BD-05 y BD-14). Solo agrega.
--
-- Lo halló la revisión adversaria de «Entrar con Google», y ya pasaba antes en
-- Talento. La aplicación podía crear objetos en su esquema temporal (pg_temp),
-- porque PUBLIC tenía TEMPORARY en la base. Con search_path = '', PostgreSQL
-- busca los tipos primero en pg_temp: un dominio pg_temp.uuid con un CHECK
-- propio reemplazaba al uuid sin esquema de cualquier función, también dentro
-- de una puerta que había firmado el contexto de otro negocio, y ese CHECK
-- anotaba el contexto para usarlo después. Así, quien postulaba a un aviso con
-- un SQL colado firmaba y leía el negocio del aviso
-- (pruebas/tipos-temporales.test.ts).
--
-- Dos barreras:
--   1. La base le quita TEMPORARY a PUBLIC. Antes se lo devuelve, por nombre, a
--      cada rol que lo tenía y no es de Coddvisor ni actúa como uno (los
--      servicios de la plataforma). Lo hace el dueño de la base: en Supabase es
--      «postgres», el mismo que migra. Si quien migra no lo es, frena (CV149).
--      Al final corta las conexiones de la aplicación que estaban abiertas: lo
--      que ya habían creado en su pg_temp no se borra con el permiso, y el SQL
--      del servidor (fuera de las funciones) sí busca los tipos ahí.
--   2. Toda función propia fija search_path = pg_catalog, pg_temp: pg_catalog
--      primero y pg_temp nombrado al final, así nada temporal se usa antes que
--      lo de PostgreSQL. Las funciones nunca buscan en pg_temp sin esquema.
--      nucleo.preparar_puerta exige ese valor (CV096) y el verificador lo revisa
--      en toda función. Vale también para las que no son puertas: corren dentro
--      de una puerta, con el contexto que ella firmó.
-- La primera cubre todo; la segunda, aunque falte la primera, cubre las
-- funciones (pruebas/tipos-temporales.test.ts). Para el SQL que el servidor
-- manda fuera de las funciones, el servidor fija el mismo search_path en cada
-- transacción (CAMINO_DE_BUSQUEDA, en modulos/identidad/servidor/portero.ts).
--
-- Errores propios:
--   CV149  la aplicación quedaría con TEMPORARY en la base: quien migra no es el dueño de la base,
--          o un rol de Coddvisor lo recibe por nombre
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 1. La aplicación no crea nada en pg_temp (BD-05).
-- ---------------------------------------------------------------------------
do $$
declare
  v_base name := pg_catalog.current_database();
  v_dueno oid;
  v_rol name;
begin
  select d.datdba into strict v_dueno from pg_catalog.pg_database d where d.datname = v_base;
  -- Quitar un permiso sin poder hacerlo solo da un aviso: aquí se frena antes.
  if not pg_catalog.pg_has_role(current_user, v_dueno, 'USAGE') then
    raise exception 'Quien migra (%) no es el dueño de la base %: no puede quitarle TEMPORARY a PUBLIC', current_user, v_base
      using errcode = 'CV149';
  end if;
  -- Los servicios de la plataforma (en Supabase, los de autenticación, almacenamiento y los demás)
  -- lo tenían por PUBLIC y lo conservan con su nombre. No lo recibe ningún rol de Coddvisor ni
  -- quien actúa como uno (el rol con que entra el servicio hereda el de la aplicación), ni el dueño,
  -- que ya lo tiene, ni un superusuario.
  for v_rol in
    select r.rolname from pg_catalog.pg_roles r
     where r.rolname !~ '^pg_' and r.rolname !~ '^coddvisor_' and not r.rolsuper and r.oid <> v_dueno
       and pg_catalog.has_database_privilege(r.oid, v_base, 'TEMPORARY')
       and not exists (select 1 from pg_catalog.pg_roles c
                        where c.rolname ~ '^coddvisor_' and pg_catalog.pg_has_role(r.oid, c.oid, 'MEMBER'))
     order by 1
  loop
    execute pg_catalog.format('grant temporary on database %I to %I', v_base, v_rol);
  end loop;
  execute pg_catalog.format('revoke temporary on database %I from public', v_base);
  -- Nadie que actúe como un rol de Coddvisor (él mismo o quien lo hereda, como el rol con que
  -- entra el servicio) conserva el permiso, ni lo alcanza tomando otro rol con SET ROLE. Salvo el
  -- dueño, que migra, y un superusuario.
  select t.rolname into v_rol from pg_catalog.pg_roles t
   where not t.rolsuper and t.oid <> v_dueno
     and pg_catalog.has_database_privilege(t.oid, v_base, 'TEMPORARY')
     and exists (select 1 from pg_catalog.pg_roles a
                  where not a.rolsuper and a.oid <> v_dueno
                    and (a.oid = t.oid or pg_catalog.pg_has_role(a.oid, t.oid, 'SET'))
                    and exists (select 1 from pg_catalog.pg_roles c
                                 where c.rolname ~ '^coddvisor_' and pg_catalog.pg_has_role(a.oid, c.oid, 'MEMBER')))
   order by 1 limit 1;
  if v_rol is not null then
    raise exception '% todavía puede crear en pg_temp: lo recibe por nombre o por otro rol', v_rol
      using errcode = 'CV149';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 2. Una puerta busca primero en pg_catalog (BD-14).
-- ---------------------------------------------------------------------------

-- reemplaza: nucleo.preparar_puerta (20261215090000_puertas_con_dueno.sql). Misma firma y mismos errores; CV096 pide search_path = pg_catalog, pg_temp en vez del vacío, que buscaba los tipos primero en pg_temp.
create or replace function nucleo.preparar_puerta(p_funcion regprocedure)
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_esquema name;
  v_definer boolean;
  v_config text[];
  v_rol name;
begin
  select n.nspname, p.prosecdef, p.proconfig
    into strict v_esquema, v_definer, v_config
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
   where p.oid = p_funcion;
  -- El valor exacto: 'pg_catalog, pg_temp' entre comillas sería un solo esquema con ese nombre,
  -- que no existe, y pg_temp volvería a ir primero.
  if not v_definer or not ('search_path=pg_catalog, pg_temp' = any (coalesce(v_config, '{}'))) then
    raise exception 'La función % no es una puerta: tiene que ser security definer con search_path = pg_catalog, pg_temp', p_funcion
      using errcode = 'CV096';
  end if;
  v_rol := nucleo.rol_de_puertas(v_esquema);
  if v_rol is null then
    raise exception 'El esquema % no tiene rol de puertas', v_esquema using errcode = 'CV097';
  end if;
  execute format('revoke execute on function %s from public', p_funcion);
  -- Cambiar el dueño pide que el nuevo pueda crear en el esquema. Se le da
  -- solo mientras dura el cambio: con create permanente, una puerta con SQL
  -- dinámico podría crear objetos.
  execute format('grant create on schema %I to %I', v_esquema, v_rol);
  execute format('alter function %s owner to %I', p_funcion, v_rol);
  execute format('revoke create on schema %I from %I', v_esquema, v_rol);
end
$$;
comment on function nucleo.preparar_puerta(regprocedure) is
  'Le da a una puerta (security definer con search_path = pg_catalog, pg_temp) el rol de puertas de su área como dueño, y le quita el permiso a PUBLIC. La llama solo quien migra, en la migración que crea la puerta (BD-14).';

-- ---------------------------------------------------------------------------
-- 3. Toda función propia que dejaba el search_path vacío pasa a
--    pg_catalog, pg_temp. Propia: su esquema es de quien migra, y la función
--    es suya o de un rol que actúa por él (los de puertas). Lo de la
--    plataforma no se toca: en Supabase, pgbouncer.get_auth también deja el
--    search_path vacío y es de supabase_admin. Las de un esquema de
--    proveedor y las de una extensión tampoco son nuestras: el verificador
--    las revisa aparte.
-- ---------------------------------------------------------------------------
do $$
declare
  v_funcion regprocedure;
begin
  for v_funcion in
    select p.oid::regprocedure from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where 'search_path=""' = any (coalesce(p.proconfig, '{}'))
       and n.nspowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
       and pg_catalog.pg_has_role(current_user, p.proowner, 'USAGE')
       and n.nspname not in ('pg_catalog', 'information_schema', 'extensions', 'trabajos')
       and n.nspname !~ '^pg_'
       and not exists (select 1 from pg_catalog.pg_depend d
                        where d.classid = 'pg_catalog.pg_proc'::pg_catalog.regclass
                          and d.objid = p.oid and d.deptype = 'e')
     order by 1
  loop
    execute pg_catalog.format('alter routine %s set search_path = pg_catalog, pg_temp', v_funcion);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Lo que una conexión de la aplicación ya creó en su pg_temp sigue ahí
--    mientras la conexión viva, aunque ya no pueda crear nada (postgres.js la
--    guarda hasta una hora y el repartidor la reparte entre pedidos de negocios
--    distintos). Se cortan las conexiones abiertas de quien actúa como un rol
--    de Coddvisor; al volver a conectarse ya no tienen TEMPORARY. Va al final,
--    para que el tiempo hasta el commit sea el mínimo. En Supabase, «postgres»
--    tiene pg_signal_backend.
-- ---------------------------------------------------------------------------
do $$
declare
  v_dueno oid;
  v_pid integer;
begin
  select d.datdba into strict v_dueno from pg_catalog.pg_database d
   where d.datname = pg_catalog.current_database();
  for v_pid in
    select a.pid from pg_catalog.pg_stat_activity a
      join pg_catalog.pg_roles r on r.oid = a.usesysid
     where a.datname = pg_catalog.current_database()
       and a.pid <> pg_catalog.pg_backend_pid()
       and not r.rolsuper and r.oid <> v_dueno
       and exists (select 1 from pg_catalog.pg_roles c
                    where c.rolname ~ '^coddvisor_' and pg_catalog.pg_has_role(r.oid, c.oid, 'MEMBER'))
     order by 1
  loop
    perform pg_catalog.pg_terminate_backend(v_pid);
  end loop;
end
$$;
