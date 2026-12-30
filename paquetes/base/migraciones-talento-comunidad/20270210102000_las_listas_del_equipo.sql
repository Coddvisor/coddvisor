-- Las tres listas de la pantalla del equipo de Coddvisor (RF-TAL-52, RF-TAL-25; R44
-- de Talento, T12): las personas, las invitaciones que esperan y el historial.
--
--   * Siguen por cursor. De cuántas filas son lo dice identidad.regla, y nunca pasan
--     de 100.
--   * Las recibe solo quien ve quiénes son del equipo (la parte «quienes»), como lo
--     anotado. Mirarlas no se anota: son del mismo equipo, y no nombran a un negocio ni
--     a quien busca trabajo.
--   * Las personas: cada una una vez, con su último lugar en el sistema. Primero quienes
--     tienen acceso. Quien se olvidó no sale, ni quien salió hace más que los años de
--     identidad.anos_de_retencion_del_equipo.
--   * Las invitaciones: solo las que esperan. Una que ya venció no sale, aunque todavía
--     nadie la haya vaciado.
--   * El historial dice a quién se invitó mientras la invitación espera o si la aceptó.
--     De una que venció o se cerró sin aceptar dice que hubo una, no a quién. Pasados los
--     años de retención no nombra a nadie, aunque el trabajo todavía no haya pasado.
--
-- Errores propios: ninguno (usa CV052 y 22023).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.filas_de_la_lista(p_limite integer, p_regla text) returns integer
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$ select least(greatest(coalesce(p_limite, identidad.regla_de(p_regla)), 1), 100) $$;
comment on function identidad.filas_de_la_lista(integer, text) is 'De cuántas filas es una página: las que se piden o, si no se dice, las de esa regla; de 1 a 100 (RF-TAL-52).';
revoke execute on function identidad.filas_de_la_lista(integer, text) from public;
grant execute on function identidad.filas_de_la_lista(integer, text) to coddvisor_puertas_identidad;

create function identidad.personas_del_equipo(p_cursor text, p_limite integer) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_de_las_listas_del_equipo');
  v_retencion timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_abierto boolean;
  v_despues uuid;
  v_filas jsonb;
  v_ultimo text;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor !~ '^[01]\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_abierto := pg_catalog.left(p_cursor, 1) = '1';
    v_despues := pg_catalog.substr(p_cursor, 3)::uuid;
  end if;
  with ultimos as (
    -- El último lugar de cada persona en este sistema: ninguno suyo empezó después.
    select e.id, e.cuenta_id, e.rol_del_equipo, e.origen, e.vigente_desde, e.vigente_hasta, c.correo,
           (c.situacion = 'activa' and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) as abierto
      from control.equipo_coddvisor e
      join control.cuenta c on c.id = e.cuenta_id and c.estado = 'activo'
     where e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
       and (e.vigente_hasta is null or e.vigente_hasta >= v_retencion)
       and not exists (select 1 from control.equipo_coddvisor s
                        where s.cuenta_id = e.cuenta_id and s.sistema = e.sistema and s.estado = 'activo'
                          and s.vigente_desde > e.vigente_desde)
  ), pagina as (
    select u.* from ultimos u
     where v_despues is null or (u.abierto, u.id) < (v_abierto, v_despues)
     order by u.abierto desc, u.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by abierto desc, id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'lugarId', t.id, 'cuentaId', t.cuenta_id,
           'nombreId', (select n.id from control.nombre_del_equipo n where n.cuenta_id = t.cuenta_id and n.vigente_hasta is null),
           'nombre', identidad.nombre_que_se_muestra(t.cuenta_id), 'correo', t.correo, 'rol', t.rol_del_equipo,
           'tieneAcceso', t.abierto, 'desde', t.vigente_desde, 'hasta', t.vigente_hasta,
           'esDelPiso', t.abierto and t.origen = 'piso', 'esUnoMismo', t.cuenta_id = nucleo.equipo_actual(),
           'ultimaVez', identidad.ultima_vez_en_el_equipo(t.cuenta_id, nucleo.equipo_sistema_actual()))
           order by t.abierto desc, t.id desc), '[]'::jsonb),
         (select x.abierto::integer::text || '|' || x.id::text from estas x order by x.abierto, x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function identidad.personas_del_equipo(text, integer) is 'Las personas que son o fueron del equipo de Coddvisor en el sistema abierto, cada una una vez, con su último lugar: primero quienes tienen acceso (RF-TAL-52, RF-TAL-25). De cada una, con qué nombre se muestra, su correo, su rol, si tiene acceso, desde y hasta cuándo, si es del piso, si es quien mira y su última vez. Una cuenta suspendida no tiene acceso. Quien se olvidó, o salió hace más que los años de retención, no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';
select nucleo.preparar_puerta('identidad.personas_del_equipo(text, integer)');
grant execute on function identidad.personas_del_equipo(text, integer) to coddvisor_app;

create function identidad.invitaciones_al_equipo(p_cursor text, p_limite integer) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_de_las_listas_del_equipo');
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  with pagina as (
    select i.id, i.nombre, i.correo, i.rol_del_equipo, i.numero_de_envio, i.vence_en
      from control.invitacion_al_equipo i
     where i.sistema = nucleo.equipo_sistema_actual() and i.situacion = 'pendiente'
       and i.vence_en > pg_catalog.clock_timestamp()
       and (v_despues is null or i.id < v_despues)
     order by i.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', t.id, 'nombre', t.nombre, 'correo', t.correo, 'rol', t.rol_del_equipo,
           'invita', identidad.nombre_que_se_muestra(c.actor_id), 'enviadaEn', c.creado_en,
           'venceEn', t.vence_en, 'envio', t.numero_de_envio, 'correoSituacion', b.situacion)
           order by t.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t
    -- Quién la mandó por última vez, y cuándo.
    left join lateral (select x.actor_id, x.creado_en from control.cambio_del_equipo x
                        where x.invitacion_id = t.id and x.tipo in ('invitacion_enviada', 'invitacion_reenviada')
                        order by x.creado_en desc, x.id desc limit 1) c on true
    left join control.envio_de_correo b on b.invitacion_id = t.id and b.numero_de_envio = t.numero_de_envio;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function identidad.invitaciones_al_equipo(text, integer) is 'Las invitaciones al equipo que esperan respuesta en el sistema abierto, la más nueva primero (RF-TAL-52): a quién, con qué rol, quién la mandó por última vez y cuándo, hasta cuándo vale, qué envío es y cómo va su correo (pendiente, enviado o fallido). No trae el enlace. Una cerrada o vencida no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';
select nucleo.preparar_puerta('identidad.invitaciones_al_equipo(text, integer)');
grant execute on function identidad.invitaciones_al_equipo(text, integer) to coddvisor_app;

create function identidad.historial_del_equipo(p_cursor text, p_limite integer) returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_del_historial_del_equipo');
  v_sistema text := nucleo.equipo_sistema_actual();
  v_retencion timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_en timestamptz;
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select c.creado_en, c.id into v_en, v_despues from control.cambio_del_equipo c where c.id = p_cursor::uuid and c.sistema = v_sistema;
    end if;
    if v_despues is null then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
  end if;
  with pagina as (
    select c.* from control.cambio_del_equipo c
     where c.sistema = v_sistema and (v_despues is null or (c.creado_en, c.id) < (v_en, v_despues))
     order by c.creado_en desc, c.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by creado_en desc, id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', t.id, 'tipo', t.tipo, 'origen', t.origen, 'cuando', t.creado_en,
           'quien', case when n.lo_nombra then nullif(identidad.nombre_que_se_muestra(t.actor_id), '') end,
           -- A quién: la persona del cambio, o a quien se invitó, si espera o si aceptó.
           'aQuien', case when n.lo_nombra then coalesce(nullif(identidad.nombre_que_se_muestra(coalesce(t.cuenta_id, i.aceptada_por)), ''),
             case when not n.vencida then i.nombre end) end,
           'rolAntes', t.rol_antes, 'rolDespues', t.rol_despues,
           'nombreAntes', case when n.lo_nombra then a.nombre end, 'nombreDespues', case when n.lo_nombra then d.nombre end,
           'invitacion', case when i.id is not null
             then pg_catalog.jsonb_build_object('id', i.id, 'rol', i.rol_del_equipo, 'situacion', case when n.vencida then 'vencida' else i.situacion end) end)
           order by t.creado_en desc, t.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.creado_en, x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t
    left join control.invitacion_al_equipo i on i.id = t.invitacion_id
    cross join lateral (select t.creado_en >= v_retencion as lo_nombra,
                               coalesce(i.situacion = 'pendiente' and i.vence_en <= pg_catalog.clock_timestamp(), false) as vencida) n
    left join control.nombre_del_equipo a on a.id = t.nombre_antes_id
    left join control.nombre_del_equipo d on d.id = t.nombre_despues_id;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function identidad.historial_del_equipo(text, integer) is 'El historial de cambios del equipo en el sistema abierto, lo más nuevo primero (RF-TAL-52, RF-TAL-25): qué pasó, cuándo, por dónde, quién y a quién con el nombre con que se muestran, el rol y el nombre de antes y de después, y la invitación si fue de una. De una invitación dice a quién era mientras espera o si se aceptó; vencida o cerrada sin aceptar, no. Lo del flujo revisado, lo que la base hizo sola y lo más viejo que los años de retención no dicen quién. Por cursor, de identidad.filas_del_historial_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';
select nucleo.preparar_puerta('identidad.historial_del_equipo(text, integer)');
grant execute on function identidad.historial_del_equipo(text, integer) to coddvisor_app;
