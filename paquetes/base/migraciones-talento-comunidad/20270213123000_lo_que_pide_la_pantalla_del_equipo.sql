-- Lo que pide la pantalla del equipo de Coddvisor y las listas no decían (RF-TAL-52,
-- RF-TAL-25, EX-04; R44 de Talento, T29 a T31).
--
--   * De una invitación, cuántas veces se intentó su correo. Con el servicio caído el envío
--     sigue pendiente, y la pantalla diría que va en camino cuando no salió.
--   * De una persona, desde cuándo está en el equipo (no desde su último cambio de rol),
--     quién la invitó, si era del piso y si su cuenta está activa: con eso la pantalla no
--     ofrece devolverle un acceso que la base va a negar.
--   * Los números que la pantalla dice en voz alta: los días que vale una invitación, cuántas
--     salen por día y los años que se guarda un nombre. Son datos, no texto.
--   * Devolver el acceso a quien tiene la cuenta suspendida dice eso, y no que su lugar cambió.
--   * Repetir un «enviar otra vez» de una invitación que ya se cerró dice cómo quedó, igual
--     que al repetir el de invitar.
--   * Se invita solo a una dirección de correo bien escrita: con un signo de más nadie la
--     podría aceptar, y servía para saltarse que esa persona ya es del equipo.
--   * A quien salió hace más que los años de retención se la invita como a cualquiera: la lista
--     ya no la nombra, y no habría desde dónde devolverle el acceso.
--   * Invitar o enviar otra vez mientras a quien lo hace le quitan el acceso: termina uno y
--     después el otro. Antes la invitación podía quedar esperando, de alguien que ya no está.
--   * El servidor puede saber si una operación ya se hizo antes de revisar su código. Así un
--     código equivocado se cuenta siempre, y uno repetido con su operación hecha, nunca.
-- Errores propios: ninguno (usa los de cada puerta que rehace).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: identidad.invitaciones_al_equipo(text, integer) (20270210102000_las_listas_del_equipo.sql). Mismo cuerpo; suma correoIntentos a cada fila.
create or replace function identidad.invitaciones_al_equipo(p_cursor text, p_limite integer) returns jsonb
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
           'venceEn', t.vence_en, 'envio', t.numero_de_envio, 'correoSituacion', b.situacion, 'correoIntentos', b.intentos)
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
comment on function identidad.invitaciones_al_equipo(text, integer) is 'Las invitaciones al equipo que esperan respuesta en el sistema abierto, la más nueva primero (RF-TAL-52): a quién, con qué rol, quién la mandó por última vez y cuándo, hasta cuándo vale, qué envío es y cómo va su correo (pendiente, enviado o fallido) y cuántas veces se intentó: pendiente con uno o más es que no salió y se intenta otra vez. No trae el enlace. Una cerrada o vencida no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';

-- reemplaza: identidad.personas_del_equipo(text, integer) (20270210102000_las_listas_del_equipo.sql). Mismo cuerpo; suma eraDelPiso, cuentaActiva, enElEquipoDesde e invito a cada fila.
create or replace function identidad.personas_del_equipo(p_cursor text, p_limite integer) returns jsonb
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
    select e.id, e.cuenta_id, e.rol_del_equipo, e.origen, e.vigente_desde, e.vigente_hasta, c.correo, c.situacion = 'activa' as cuenta_activa,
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
           'esDelPiso', t.abierto and t.origen = 'piso', 'eraDelPiso', not t.abierto and t.origen = 'piso',
           'cuentaActiva', t.cuenta_activa,
           -- Desde su primer lugar aquí, no desde el último cambio de rol; y quién la invitó, mientras se nombra a alguien.
           'enElEquipoDesde', (select min(p.vigente_desde) from control.equipo_coddvisor p
                                where p.cuenta_id = t.cuenta_id and p.sistema = nucleo.equipo_sistema_actual() and p.estado = 'activo'),
           'invito', (select nullif(identidad.nombre_que_se_muestra(x.actor_id), '')
                        from control.equipo_coddvisor p join control.cambio_del_equipo x on x.invitacion_id = p.invitacion_id
                       where p.cuenta_id = t.cuenta_id and p.sistema = nucleo.equipo_sistema_actual() and p.estado = 'activo'
                         and x.tipo in ('invitacion_enviada', 'invitacion_reenviada') and x.creado_en >= v_retencion
                       order by p.vigente_desde desc, x.creado_en desc, x.id desc limit 1),
           'esUnoMismo', t.cuenta_id = nucleo.equipo_actual(),
           'ultimaVez', identidad.ultima_vez_en_el_equipo(t.cuenta_id, nucleo.equipo_sistema_actual()))
           order by t.abierto desc, t.id desc), '[]'::jsonb),
         (select x.abierto::integer::text || '|' || x.id::text from estas x order by x.abierto, x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$$;
comment on function identidad.personas_del_equipo(text, integer) is 'Las personas que son o fueron del equipo de Coddvisor en el sistema abierto, cada una una vez, con su último lugar: primero quienes tienen acceso (RF-TAL-52, RF-TAL-25). De cada una, con qué nombre se muestra, su correo, su rol, si tiene acceso, desde y hasta cuándo, desde cuándo está en el equipo y quién la invitó, si es o era del piso, si su cuenta está activa, si es quien mira y su última vez. Una cuenta suspendida no tiene acceso, aunque su lugar siga abierto. Quien se olvidó, o salió hace más que los años de retención, no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).';

-- reemplaza: identidad.enviar_otra_vez_al_equipo(uuid, bigint, uuid, integer) (20270210094000_enviar_otra_vez_y_cancelar.sql). Mismo cuerpo; repetida sobre una invitación que ya se cerró, CV467 con cómo quedó.
create or replace function identidad.enviar_otra_vez_al_equipo(p_op_id uuid, p_paso bigint, p_invitacion uuid, p_envio integer)
  returns table (id uuid, numero_de_envio integer, vence_en timestamptz, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'enviar_otra_vez', nucleo.equipo_sistema_actual(), 'invitacion', p_invitacion, 'envio', p_envio));
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_envio integer;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'enviar_otra_vez', v_huella);
  if v_hecha is not null then
    -- Igual que al repetir el de invitar: si ya se cerró, se dice cómo quedó.
    select i.* into v_invitacion from control.invitacion_al_equipo i where i.id = p_invitacion;
    if v_invitacion.situacion <> 'pendiente' then
      raise exception 'Esa invitación ya se cerró' using errcode = 'CV467', detail = v_invitacion.situacion;
    end if;
    v_envio := (v_hecha ->> 'envio')::integer;
    return query select p_invitacion, v_envio, (v_hecha ->> 'venceEn')::timestamptz,
      (select identidad.enlace_al_equipo(i.id, i.numero_de_envio) from control.invitacion_al_equipo i
        where i.id = p_invitacion and i.situacion = 'pendiente' and i.numero_de_envio = v_envio
          and i.vence_en > pg_catalog.clock_timestamp());
    return;
  end if;
  v_invitacion := identidad.invitacion_que_espera(v_sistema, p_invitacion, p_envio);
  if not identidad.rol_del_equipo_vigente(v_invitacion.rol_del_equipo, v_sistema, true) then
    raise exception 'Ese rol ya no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  -- Su lugar, compartido hasta confirmar: quien se lo quita espera, ve lo que mandó y lo cancela.
  perform 1 from control.equipo_coddvisor e
    where e.cuenta_id = v_actor and e.sistema = v_sistema and e.estado = 'activo'
      and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) for share;
  perform identidad.revisar_quien_suma();

  v_envio := v_invitacion.numero_de_envio + 1;
  v_enlace := identidad.enlace_al_equipo(p_invitacion, v_envio);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  update control.invitacion_al_equipo
     set numero_de_envio = v_envio, vence_en = v_vence,
         huella_del_enlace = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex')
   where id = p_invitacion;
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', p_invitacion, v_envio);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_reenviada', v_actor, p_invitacion);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'enviar_otra_vez', v_huella,
    pg_catalog.jsonb_build_object('envio', v_envio, 'venceEn', v_vence));
  return query select p_invitacion, v_envio, v_vence, v_enlace;
end
$$;
comment on function identidad.enviar_otra_vez_al_equipo(uuid, bigint, uuid, integer) is 'Envía otra vez una invitación al equipo que espera, sobre el envío que se vio: sale un enlace nuevo, el anterior deja de servir y el plazo empieza otra vez (RF-TAL-52). Pide lo mismo que invitar y cuenta para el tope (CV052, CV088, CV053, CV464, CV465). Si no existe, CV460; si ya cambió, CV466; si ya no espera, CV467. Repetir con el mismo op_id da lo mismo. Devuelve lo mismo que identidad.invitar_al_equipo.';

-- reemplaza: identidad.devolver_al_equipo(uuid, bigint, uuid) (20270210101000_cambiar_quitar_y_devolver.sql). Mismo cuerpo; mira la cuenta antes que el lugar.
create or replace function identidad.devolver_al_equipo(p_op_id uuid, p_paso bigint, p_lugar uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('devolver', nucleo.equipo_sistema_actual(), 'lugar', p_lugar));
  v_hecha jsonb;
  v_lugar record;
  v_nuevo uuid;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'devolver', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'lugar')::uuid;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  perform identidad.revisar_quien_suma();
  -- A quien se sacó del piso lo devuelve el mismo flujo que lo sacó.
  if v_lugar.origen = 'piso' then
    raise exception 'El piso del equipo solo cambia por el flujo revisado' using errcode = 'CV472';
  end if;
  -- Antes que su lugar: con la cuenta suspendida, el lugar puede seguir abierto.
  if not exists (select 1 from control.cuenta c where c.id = v_lugar.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  -- Tiene que ser su último lugar, y estar cerrado.
  if v_lugar.vigente_hasta is null or v_lugar.vigente_hasta > pg_catalog.clock_timestamp()
     or exists (select 1 from control.equipo_coddvisor e
                where e.cuenta_id = v_lugar.cuenta_id and e.sistema = v_sistema and e.estado = 'activo'
                  and e.vigente_desde > v_lugar.vigente_desde) then
    raise exception 'Ese lugar cambió desde que se vio' using errcode = 'CV466';
  end if;
  -- Vuelve con el rol que tenía, aunque ya no se ofrezca al invitar; pero tiene que regir.
  if not identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    raise exception 'El rol que tenía ya no rige en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_codigo_del_equipo(p_paso);
  v_nuevo := nucleo.uuid_nuevo();
  -- El insert va aquí y no en una ayuda: así el verificador ve que esta puerta da un acceso y gasta un código.
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id,
      horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
    select v_nuevo, e.cuenta_id, e.rol_del_equipo, pg_catalog.clock_timestamp(), e.sistema, 'panel', e.id,
           e.horas_del_segundo_paso, e.intentos_del_segundo_paso, e.minutos_de_bloqueo
      from control.equipo_coddvisor e where e.id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_despues)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'acceso_devuelto', v_actor, v_lugar.cuenta_id, v_lugar.rol);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'devolver', v_huella, pg_catalog.jsonb_build_object('lugar', v_nuevo));
  return v_nuevo;
end
$$;
comment on function identidad.devolver_al_equipo(uuid, bigint, uuid) is 'Le devuelve a una persona su acceso al equipo en el sistema abierto, con el rol que tenía y sin otra invitación, sobre su último lugar (RF-TAL-52). Pide lo mismo que cambiar un rol. Si no está, CV470; si era del piso, CV472; si ya cambió o no es el último, CV466; si su cuenta ya no está activa, CV100; si el rol ya no rige, CV465. Repetir con el mismo op_id da lo mismo. Devuelve su lugar nuevo.';

-- reemplaza: identidad.invitar_al_equipo(uuid, bigint, text, text, text) (20270210093000_invitar_al_equipo.sql). Mismo cuerpo; exige una sola dirección bien escrita, y quien salió hace más que la retención se invita como cualquiera.
create or replace function identidad.invitar_al_equipo(p_op_id uuid, p_paso bigint, p_correo text, p_nombre text, p_rol text)
  returns table (id uuid, numero_de_envio integer, vence_en timestamptz, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_correo text := identidad.correo_en_limpio(p_correo);
  v_nombre text;
  v_huella text;
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_lugar record;
  v_id uuid;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  -- Lo mismo que pide la tabla: si lo rechazara ella, el error llevaría la fila entera al registro.
  -- Solo letras sin tilde, como los correos de Google, y sin caracteres que no se ven.
  -- Una sola dirección, como la escribe un campo de correo: «<ana@x.com>» o «ana@x.com,» nunca abrirían la invitación.
  if v_correo is null or pg_catalog.length(v_correo) > 254
     or v_correo !~ '^[a-z0-9!#$%&''*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&''*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])$' then
    raise exception 'El correo no es válido' using errcode = '22023';
  end if;
  v_nombre := identidad.nombre_del_equipo_en_limpio(p_nombre);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('invitar_al_equipo', v_sistema, 'rol', p_rol));
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'invitar', v_huella);
  if v_hecha is not null then
    select i.* into v_invitacion from control.invitacion_al_equipo i where i.id = (v_hecha ->> 'id')::uuid;
    -- Ya cerrada no guarda el correo, y no se sabe si es el mismo pedido: se dice cómo quedó, no que se invitó.
    if v_invitacion.situacion <> 'pendiente' then
      raise exception 'Esa invitación ya se cerró' using errcode = 'CV467', detail = v_invitacion.situacion;
    end if;
    if (v_invitacion.correo, v_invitacion.nombre) is distinct from (v_correo, v_nombre) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return query select v_invitacion.id, 1, (v_hecha ->> 'venceEn')::timestamptz,
      case when v_invitacion.numero_de_envio = 1
                and v_invitacion.vence_en > pg_catalog.clock_timestamp()
           then identidad.enlace_al_equipo(v_invitacion.id, 1) end;
    return;
  end if;

  perform identidad.trabar_invitaciones_de(v_correo);
  -- Vence al escribir: una que ya pasó su plazo no frena a la nueva.
  update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
    where sistema = v_sistema and correo = v_correo and situacion = 'pendiente' and vence_en <= pg_catalog.clock_timestamp();
  -- Su último lugar en este sistema, si tuvo alguno.
  select e.id, e.origen, e.rol_del_equipo as rol, (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) as abierto,
         e.vigente_hasta < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) as salio_hace_mucho into v_lugar
    from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
    where c.correo = v_correo and c.estado <> 'eliminado' and e.sistema = v_sistema and e.estado = 'activo'
    order by e.vigente_desde desc limit 1;
  if v_lugar.abierto then
    raise exception 'Esa persona ya es del equipo' using errcode = 'CV461', detail = v_lugar.id::text;
  elsif v_lugar.origen = 'piso' then
    raise exception 'Esa persona era del piso del equipo: solo vuelve por el flujo revisado' using errcode = 'CV472', detail = v_lugar.id::text;
  elsif v_lugar.id is not null and not v_lugar.salio_hace_mucho and identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    -- Si el rol que tenía ya no rige, no hay qué devolverle: se la invita con otro. Y a quien salió hace más
    -- que los años de retención la lista ya no la nombra: tampoco se dice aquí, y se la invita como a cualquiera.
    raise exception 'Esa persona estuvo en el equipo: se le devuelve el acceso' using errcode = 'CV463', detail = v_lugar.id::text;
  end if;
  select i.id into v_id from control.invitacion_al_equipo i
    where i.sistema = v_sistema and i.correo = v_correo and i.situacion = 'pendiente';
  if found then
    raise exception 'Ese correo ya tiene una invitación pendiente' using errcode = 'CV462', detail = v_id::text;
  end if;
  if not identidad.rol_del_equipo_vigente(p_rol, v_sistema, true) then
    raise exception 'Ese rol no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  -- Su lugar, compartido hasta confirmar: quien se lo quita espera, ve lo que mandó y lo cancela.
  perform 1 from control.equipo_coddvisor e
    where e.cuenta_id = v_actor and e.sistema = v_sistema and e.estado = 'activo'
      and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) for share;
  -- Con el último candado: mientras esperaba, a quien invita pudieron quitarle el acceso.
  perform identidad.revisar_quien_suma();

  v_id := nucleo.uuid_nuevo();
  v_enlace := identidad.enlace_al_equipo(v_id, 1);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
    values (v_id, v_sistema, v_correo, v_nombre, p_rol,
            pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex'), v_vence, v_actor);
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', v_id, 1);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_enviada', v_actor, v_id);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'invitar', v_huella,
    pg_catalog.jsonb_build_object('id', v_id, 'venceEn', v_vence));
  return query select v_id, 1, v_vence, v_enlace;
end
$$;
comment on function identidad.invitar_al_equipo(uuid, bigint, text, text, text) is 'Invita a un correo al equipo de Coddvisor, con un nombre y un rol, en el sistema abierto (RF-TAL-52). Pide la parte sumar_al_equipo (CV052) y un código nuevo de la app de quien invita (CV088, CV053, CV056, CV360, CV361). Si ya es del equipo, CV461; si ya tiene una pendiente, CV462; si estuvo y se le quitó el acceso, CV463, y si era del piso, CV472; con el tope del día cumplido, CV464; un rol que no se ofrece, CV465. Repetir con el mismo op_id da lo mismo, sin otro código; con otros datos, CV051, y si esa invitación ya se cerró, CV467 con cómo quedó. Devuelve la invitación, su número de envío, hasta cuándo vale y la parte secreta de su enlace, que va vacía en un pedido repetido si ese envío ya no es el vigente. Mientras vale, deja nacer la cuenta de ese correo.';

create function identidad.ya_hizo_en_el_equipo(p_op_id uuid) returns boolean
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  perform identidad.revisar_quien_suma();
  return exists (select 1 from control.operacion_del_equipo o
                 where o.cuenta_id = nucleo.equipo_actual() and o.op_id = p_op_id);
end
$$;
comment on function identidad.ya_hizo_en_el_equipo(uuid) is 'Si la persona del equipo abierta ya hizo esa operación. El servidor lo pregunta antes de contar un código que no corresponde: repetir un pedido que ya se hizo no es equivocarse (RF-TAL-52, RF-NEG-15). Solo para quien hoy suma gente (CV052).';
select nucleo.preparar_puerta('identidad.ya_hizo_en_el_equipo(uuid)');
grant execute on function identidad.ya_hizo_en_el_equipo(uuid) to coddvisor_app;

create function identidad.numeros_del_equipo() returns jsonb
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  perform identidad.revisar_quienes();
  return pg_catalog.jsonb_build_object(
    'diasDeLaInvitacion', identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'),
    'invitacionesPorDia', identidad.regla_de('identidad.invitaciones_al_equipo_por_dia'),
    'anosConNombre', identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
end
$$;
comment on function identidad.numeros_del_equipo() is 'Los números que dice la pantalla del equipo de Coddvisor: cuántos días vale una invitación, cuántas salen por día, contando las que se envían otra vez, y cuántos años se guarda el nombre de quien salió y de quien hizo cada cambio (RF-TAL-52, RF-TAL-25). Solo para quien ve la parte «quienes» (CV052).';
select nucleo.preparar_puerta('identidad.numeros_del_equipo()');
grant execute on function identidad.numeros_del_equipo() to coddvisor_app;
