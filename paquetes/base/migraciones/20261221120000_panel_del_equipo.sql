-- Lo que el panel del equipo lee de la base (R13 de Talento, solicitud 3, T19;
-- RF-TAL-25 y RF-TAL-04). Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo,
-- fila K y decisiones 3, 4 y 6. No agrega tablas: cuatro puertas nuevas y tres
-- ayudantes, con los permisos por columna que usan (BD-14).
--
-- * empleo.negocios_del_equipo(cursor, limite): cada negocio que consultó su
--   RUC en Talento, con su nombre, cómo figura su RUC según la última consulta y
--   desde cuándo figura así, y si algo suyo espera al equipo. Lo que espera, arriba.
--   Se pagina por cursor. Anota la puerta «negocios» antes de entregar: la lista
--   nombra negocios (decisión 4). Pide la parte «cola».
-- * empleo.quienes_ven_el_panel(): las personas con un rol vigente en Talento,
--   su rol y su última vez (su último segundo paso). Pide la parte «quienes».
-- * empleo.lo_anotado(cursor, limite): lo que leyó y decidió el equipo, de lo
--   más nuevo a lo más viejo, con quién mientras la fila guarde su cuenta (2 años).
--   Pide la parte «quienes». Mirar quién ve el panel y lo anotado no se anota.
-- * empleo.equipo_ve(parte): falla con CV052 si la persona del equipo abierta
--   no ve esa parte del panel. El servidor la llama antes de revisar lo que se
--   pide, para que un pedido mal hecho de quien no ve la parte también responda
--   que no existe (decisión 6).
-- * identidad.nombres_del_equipo(cuentas): el nombre de las cuentas que son o
--   fueron del equipo del sistema abierto, y de ninguna otra. Así las puertas de
--   empleo siguen sin leer el nombre de cualquier cuenta (control.cuenta no tiene
--   seguridad por fila).
-- * identidad.vigentes_del_equipo(): quién tiene hoy, en el sistema abierto, un
--   rol que rige y ve alguna parte, con su nombre y su último segundo paso. Lo lee
--   identidad, que ya lee el sistema de cada fila y el segundo paso: empleo sigue
--   sin leerlos (BD-14).
-- Las dos de identidad piden, como las puertas que las llaman, una persona del
-- equipo abierta cuyo rol ve la parte «quienes» (CV052): el rol de empleo no
-- recibe por ellas nada que esas puertas no entreguen.
--
-- Lo que el rol no ve falla con CV052, el mismo error de la cola: el servidor
-- responde que no existe (decisión 6).
--
-- Errores propios: ninguno nuevo. Un cursor que no es de esta lista falla con 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Lo que leen las puertas nuevas (BD-14: solo lo que usan).
-- ---------------------------------------------------------------------------
-- Lo anotado ya se leía por id, cuenta y fecha (el trabajo que vacía la cuenta);
-- el panel lee además por qué puerta y qué caso.
grant select (puerta, revision_id) on control.lectura_del_equipo to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- El nombre de quien es o fue del equipo, y de nadie más.
-- ---------------------------------------------------------------------------
-- La misma revisión de las puertas que nombran al equipo: falla cerrado.
create function identidad.revisar_quienes() returns boolean
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is null
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra, ve quién es del equipo' using errcode = 'CV052';
  end if;
  return true;
end
$$;
comment on function identidad.revisar_quienes() is 'Verdadero si la persona del equipo abierta por el portero tiene, en el sistema en que se abrió, un rol que ve la parte «quienes»; si no, falla con CV052. La usan identidad.nombres_del_equipo e identidad.vigentes_del_equipo; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.revisar_quienes()');

create function identidad.nombres_del_equipo(p_cuentas uuid[])
  returns table (cuenta_id uuid, nombre text)
  language sql stable
  security definer
  set search_path = ''
  as $$
    select c.id, c.nombre
    from control.cuenta c
    where identidad.revisar_quienes()
      and c.id = any (p_cuentas)
      and exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = c.id and e.sistema = nucleo.equipo_sistema_actual())
  $$;
comment on function identidad.nombres_del_equipo(uuid[]) is 'El nombre de las cuentas pedidas que son o fueron del equipo de Coddvisor en el sistema abierto (una fila en control.equipo_coddvisor de ese sistema, de cualquier vigencia); las demás no salen. Vacío si la cuenta se olvidó. Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.lo_anotado; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.nombres_del_equipo(uuid[])');
grant execute on function identidad.nombres_del_equipo(uuid[]) to coddvisor_puertas_empleo;

-- Rige lo mismo que en identidad.equipo_puede: la fila del equipo, su rol en
-- el catálogo y al menos una parte de ese rol, cada uno vigente a la hora del reloj.
create function identidad.vigentes_del_equipo()
  returns table (cuenta_id uuid, nombre text, rol_del_equipo text, vigente_desde timestamptz, ultima_vez timestamptz)
  language sql stable
  security definer
  set search_path = ''
  as $$
    select e.cuenta_id, c.nombre, e.rol_del_equipo, e.vigente_desde,
           (select max(d.creado_en) from control.segundo_paso_dado d where d.cuenta_id = e.cuenta_id)
    from control.equipo_coddvisor e
    join control.cuenta c on c.id = e.cuenta_id
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    cross join (select pg_catalog.clock_timestamp() as ahora) h
    where identidad.revisar_quienes()
      and e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
      and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
      and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and exists (select 1 from control.parte_del_rol_del_equipo p
                   where p.rol_codigo = r.codigo and p.estado = 'activo'
                     and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta))
  $$;
comment on function identidad.vigentes_del_equipo() is 'Quién tiene, a la hora del reloj y en el sistema abierto, una fila vigente en el equipo con un rol que rige y ve al menos una parte: su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo y su último segundo paso (vacío si nunca lo dio). Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.quienes_ven_el_panel; la aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.vigentes_del_equipo()');
grant execute on function identidad.vigentes_del_equipo() to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Los negocios y su verificación (RF-TAL-04).
-- ---------------------------------------------------------------------------
-- El orden: primero los que esperan al equipo (grupo 0), después los demás
-- (grupo 1); dentro de cada grupo, el negocio más nuevo primero (su id es UUIDv7).
-- El cursor es «grupo|id» del último entregado. Los dos grupos de una página
-- salen de una sola sentencia, con una sola foto: en una página un negocio sale
-- una vez, en su grupo. Un negocio que cambia de grupo entre una página y la
-- siguiente puede salir dos veces o ninguna: la lista es de lo que hay ahora.
-- Un negocio eliminado (nucleo.tenant.estado) no sale (BD-18): la página puede
-- traer menos filas que el límite y aun así tener cursor.
create function empleo.negocios_del_equipo(p_cursor text, p_limite integer) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_grupo integer := 0;
  v_despues uuid;
  v_ids uuid[];
  v_grupos integer[];
  v_n uuid;
  v_i integer;
  v_situacion text;
  v_desde timestamptz;
  v_nombre text;
  v_estado text;
  v_filas jsonb := '[]'::jsonb;
  v_cursor text;
begin
  if p_cursor is not null then
    if p_cursor !~ '^[01]\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_grupo := pg_catalog.split_part(p_cursor, '|', 1)::integer;
    v_despues := pg_catalog.split_part(p_cursor, '|', 2)::uuid;
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'negocios');

  -- Grupo 0, lo que espera al equipo: son pocos, del índice de la cola.
  -- Grupo 1, los demás que consultaron su RUC, del índice de la verificación
  -- (negocio_id, consultado_en). Uno de más dice que hay otra página.
  with espera as (
    select distinct r.negocio_id
      from control.revision_del_equipo r
     where r.situacion = 'pendiente' and r.estado = 'activo'
       and exists (select 1 from control.verificacion_negocio v where v.negocio_id = r.negocio_id)
  ), pagina as (
    (select e.negocio_id, 0 as grupo
       from espera e
      where v_grupo = 0 and (v_despues is null or e.negocio_id < v_despues)
      order by e.negocio_id desc
      limit v_limite + 1)
    union all
    (select v.negocio_id, 1 as grupo
       from control.verificacion_negocio v
      where (v_grupo = 0 or v_despues is null or v.negocio_id < v_despues)
        and not exists (select 1 from espera e where e.negocio_id = v.negocio_id)
      group by v.negocio_id
      order by v.negocio_id desc
      limit v_limite + 1)
  ), primeras as (
    select x.negocio_id, x.grupo from pagina x order by x.grupo, x.negocio_id desc limit v_limite + 1
  )
  select coalesce(pg_catalog.array_agg(x.negocio_id order by x.grupo, x.negocio_id desc), '{}'),
         coalesce(pg_catalog.array_agg(x.grupo order by x.grupo, x.negocio_id desc), '{}')
    into v_ids, v_grupos
    from primeras x;

  if pg_catalog.cardinality(v_ids) > v_limite then
    v_ids := v_ids[1:v_limite];
    v_grupos := v_grupos[1:v_limite];
    v_cursor := v_grupos[v_limite]::text || '|' || v_ids[v_limite]::text;
  end if;

  for v_i in 1 .. coalesce(pg_catalog.cardinality(v_ids), 0) loop
    v_n := v_ids[v_i];
    -- Cómo figura según la última consulta, y desde la primera consulta
    -- seguida que dijo lo mismo: si dejó de estar habido y volvió, desde la
    -- vuelta. «Seguida» va en el mismo orden que elige la última (cuándo y
    -- después el id), así dos consultas de la misma hora no dejan «desde» vacío.
    -- Una sola sentencia: la situación y su «desde» salen de la misma foto.
    with ultima as (
      select v.situacion, v.consultado_en, v.id
        from control.verificacion_negocio v
       where v.negocio_id = v_n
       order by v.consultado_en desc, v.id desc
       limit 1
    ), otra as (
      select w.consultado_en, w.id
        from control.verificacion_negocio w, ultima u
       where w.negocio_id = v_n and w.situacion <> u.situacion
       order by w.consultado_en desc, w.id desc
       limit 1
    )
    select u.situacion,
           (select min(v.consultado_en)
              from control.verificacion_negocio v
             where v.negocio_id = v_n and v.situacion = u.situacion
               and (not exists (select 1 from otra)
                    or (v.consultado_en, v.id) > (select o.consultado_en, o.id from otra o)))
      into v_situacion, v_desde
      from ultima u;
    -- El nombre del negocio se lee con ese negocio abierto solo para leerlo.
    perform nucleo.firmar_contexto(v_n, v_cuenta);
    select t.nombre, t.estado into v_nombre, v_estado from nucleo.tenant t where t.id = v_n;
    perform nucleo.firmar_contexto(null, v_cuenta);
    if v_estado is distinct from 'eliminado' then
      v_filas := v_filas || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'id', v_n, 'nombre', v_nombre, 'situacionDelRuc', v_situacion, 'desde', v_desde,
        'esperaRevision', v_grupos[v_i] = 0));
    end if;
  end loop;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', v_cursor);
end
$$;
comment on function empleo.negocios_del_equipo(text, integer) is 'Los negocios que consultaron su RUC en Talento, para el panel del equipo (RF-TAL-04): su id, su nombre, cómo figura su RUC según la consulta más reciente (situacionDelRuc) y desde la primera consulta seguida que dijo lo mismo (desde), y si algo suyo espera una revisión (esperaRevision). Primero lo que espera, después el resto; en cada grupo, el negocio más nuevo primero. Hasta 100 por página (50 si no se dice), con un cursor «grupo|id» para la siguiente, o vacío al final; un cursor ajeno, 22023. Los dos grupos de una página salen de una misma foto. Un negocio eliminado no sale, así que una página puede traer menos que el límite. Nunca el RUC, la razón social ni la dirección. Solo una persona del equipo abierta en Talento cuyo rol ve la cola (CV052). Anota la lectura (puerta negocios) antes de entregar.';
select nucleo.preparar_puerta('empleo.negocios_del_equipo(text, integer)');
grant execute on function empleo.negocios_del_equipo(text, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Quién ve el panel (RF-TAL-25).
-- ---------------------------------------------------------------------------
create function empleo.quienes_ven_el_panel() returns jsonb
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_resultado jsonb;
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra en Talento, ve quién ve el panel' using errcode = 'CV052';
  end if;
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'cuentaId', v.cuenta_id, 'nombre', v.nombre, 'rol', v.rol_del_equipo, 'desde', v.vigente_desde,
           'ultimaVez', v.ultima_vez)
           order by v.vigente_desde, v.cuenta_id), '[]'::jsonb)
    into v_resultado
    from identidad.vigentes_del_equipo() v;
  return v_resultado;
end
$$;
comment on function empleo.quienes_ven_el_panel() is 'Las personas con un rol vigente en Talento, para el panel del equipo (RF-TAL-25): su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo lo tiene y su última vez (su último segundo paso; vacía si nunca lo dio). Las de otro sistema no salen. Solo una persona del equipo abierta en Talento cuyo rol ve la parte «quienes» (CV052). No anota nada: no nombra a nadie de fuera del equipo.';
select nucleo.preparar_puerta('empleo.quienes_ven_el_panel()');
grant execute on function empleo.quienes_ven_el_panel() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo anotado (RF-TAL-25, decisión 4).
-- ---------------------------------------------------------------------------
-- La página se corta por el id (UUIDv7, en el orden en que se anotó). Una
-- anotación cuya transacción confirma después de servida una página con un
-- id más nuevo no sale en las páginas que siguen de ese recorrido: sale al
-- volver a la primera. Un cursor por hora de confirmación pediría leer el
-- estado de las transacciones; para un registro que se mira de arriba abajo,
-- recargar basta.
create function empleo.lo_anotado(p_cursor text, p_limite integer) returns jsonb
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra en Talento, ve lo anotado' using errcode = 'CV052';
  end if;
  -- El cursor se revisa después del rol: a quien no ve, no se le dice nada más.
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  -- La página se corta con la clave antes de buscar los nombres.
  with pagina as (
    select l.id, l.cuenta_id, l.puerta, l.revision_id, l.creado_en
      from control.lectura_del_equipo l
     where v_despues is null or l.id < v_despues
     order by l.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', e.id, 'cuentaId', e.cuenta_id, 'nombre', n.nombre, 'puerta', e.puerta,
           'revisionId', e.revision_id, 'cuando', e.creado_en) order by e.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas e
    left join identidad.nombres_del_equipo((select pg_catalog.array_agg(distinct x.cuenta_id) from estas x)) n
      on n.cuenta_id = e.cuenta_id;
  return pg_catalog.jsonb_build_object('filas', v_filas,
    'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function empleo.lo_anotado(text, integer) is 'Lo que leyó y decidió el equipo de Talento, de lo más nuevo a lo más viejo (RF-TAL-25): cada lectura o decisión con su puerta (cola, caso, negocios o decision), su caso si lo tiene, cuándo, y quién con su nombre mientras la fila guarde su cuenta (talento.anios_con_nombre_en_lo_anotado). Hasta 100 por página (50 si no se dice), con el id de la última como cursor de la siguiente, o vacío al final; un cursor ajeno, 22023. Una anotación que confirma mientras se recorre sale al volver a la primera página. Solo una persona del equipo abierta en Talento cuyo rol ve la parte «quienes» (CV052). No anota nada.';
select nucleo.preparar_puerta('empleo.lo_anotado(text, integer)');
grant execute on function empleo.lo_anotado(text, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Si la persona ve esa parte del panel (decisión 6).
-- ---------------------------------------------------------------------------
-- El servidor la llama antes de revisar lo que se pide: a quien no ve la parte,
-- un pedido mal hecho también responde que no existe.
create function empleo.equipo_ve(p_parte text) returns void
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede(p_parte) then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve esa parte, la ve en Talento' using errcode = 'CV052';
  end if;
end
$$;
comment on function empleo.equipo_ve(text) is 'Nada si la persona del equipo abierta en Talento tiene un rol que ve esa parte del panel (cifras, cola, quienes); si no, CV052. El servidor la llama antes de revisar el pedido, para que quien no ve la parte reciba que no existe aunque el pedido venga mal (decisión 6). No lee ni anota nada.';
select nucleo.preparar_puerta('empleo.equipo_ve(text)');
grant execute on function empleo.equipo_ve(text) to coddvisor_app;
