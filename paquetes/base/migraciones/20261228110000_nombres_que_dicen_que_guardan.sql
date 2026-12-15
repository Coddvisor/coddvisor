-- Los cimientos de la base, solicitud 6 (R10 de Talento, T23): los nombres
-- que no dicen qué guardan se corrigen (BD-08). Plan:
-- arquitectura/talento/rondas/r10-cimientos-de-la-base, decisión 11, con sus
-- cambios del 12 y del 14-dic-2026: 32 columnas, las 18 del plan y 14 que
-- llegaron después. Va antes de la primera base real: con datos, cada nombre
-- costaría dos migraciones.
--
-- contraer: cambia el nombre de 32 columnas (ALTER TABLE ... RENAME COLUMN).
-- Nunca llegaron a una base real. Las reglas, los índices, las claves, las
-- políticas y los disparadores siguen solos al nombre nuevo; el cuerpo de las
-- funciones no, y por eso cada función que nombra una de estas columnas se
-- reemplaza aquí, en la misma transacción, con su cuerpo vigente. Lo que una
-- función devuelve no cambia de nombre (los contratos JSON tampoco): donde un
-- cuerpo lee la salida de otra función, como configuracion.plan_vigente() o
-- configuracion.modulos_del_plan(), queda el nombre de esa salida.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table configuracion.modulo, configuracion.modulo_de_fabrica, configuracion.modulo_del_negocio, configuracion.plan, control.cuenta, control.direccion_verificada, control.equipo_coddvisor, control.pedido_de_acceso, control.postulacion_vista, control.reportes_del_dia, control.rol_del_equipo, control.sesion, control.verificacion_negocio, control.visita_por_hora, empleo.aviso, empleo.aviso_publicado, empleo.entrevista, empleo.origen_de_visita, empleo.postulacion, empleo.publicacion_usada, empleo.silencio, identidad.invitacion, identidad.membresia, identidad.permiso_de_rol, identidad.rol, tesoreria.medio_de_cobro, tesoreria.medio_de_fabrica in access exclusive mode;

alter table configuracion.modulo rename column se_puede_apagar to permite_apagarse;
alter table configuracion.modulo_de_fabrica rename column encendido to esta_encendido;
alter table configuracion.modulo_del_negocio rename column encendido to esta_encendido;
alter table configuracion.plan rename column de_fabrica to es_de_fabrica;
alter table control.cuenta rename column correo_verificado to tiene_correo_verificado;
alter table control.direccion_verificada rename column verificada to esta_verificada;
alter table control.equipo_coddvisor rename column exige_segundo_paso to requiere_segundo_paso;
alter table control.pedido_de_acceso rename column pidio_cuenta to pedido_por;
alter table control.postulacion_vista rename column gasta_cupo to usa_cupo;
alter table control.reportes_del_dia rename column dia to fecha_local;
alter table control.rol_del_equipo rename column ofrecible_por_pedido to es_ofrecible_por_pedido;
alter table control.sesion rename column negocio_activo to negocio_activo_id;
alter table control.verificacion_negocio rename column persona_natural to es_persona_natural;
alter table control.visita_por_hora rename column dia to fecha_local;
alter table empleo.aviso rename column pide_experiencia to requiere_experiencia;
alter table empleo.aviso_publicado rename column pide_experiencia to requiere_experiencia;
alter table empleo.aviso_publicado rename column ruc_activo_y_habido to tiene_ruc_activo_y_habido;
alter table empleo.entrevista rename column cancelada_por to lado_que_cancelo;
alter table empleo.origen_de_visita rename column se_reconoce_por to forma_de_reconocer;
alter table empleo.postulacion rename column cumple_la_edad to tiene_la_edad_minima;
alter table empleo.publicacion_usada rename column mes to fecha_del_mes;
alter table empleo.silencio rename column silenciada to esta_silenciada;
alter table identidad.invitacion rename column cuenta_que_acepto to aceptada_por;
alter table identidad.membresia rename column principal to es_principal;
alter table identidad.permiso_de_rol rename column solo_su_local to es_solo_de_su_local;
alter table identidad.rol rename column lo_maneja_solo_el_principal to es_solo_del_principal;
alter table tesoreria.medio_de_cobro rename column da_vuelto to permite_vuelto;
alter table tesoreria.medio_de_cobro rename column pide_numero_de_operacion to requiere_numero_de_operacion;
alter table tesoreria.medio_de_cobro rename column siempre_esta to esta_siempre;
alter table tesoreria.medio_de_fabrica rename column da_vuelto to permite_vuelto;
alter table tesoreria.medio_de_fabrica rename column pide_numero_de_operacion to requiere_numero_de_operacion;
alter table tesoreria.medio_de_fabrica rename column siempre_esta to esta_siempre;

-- reemplaza: configuracion.anotar_modulo(text,boolean,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.anotar_modulo(p_modulo text, p_encendido boolean, p_version integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := configuracion.trabar_modulos();
  v_vio integer := p_version;
  v_hoy record;
  v_momento timestamptz;
  v_numero integer;
begin
  if p_modulo is null or p_encendido is null then
    raise exception 'Falta el módulo o si se enciende' using errcode = '22004';
  end if;
  -- Un negocio de antes de los módulos recibe primero los suyos: si no, este
  -- cambio sería su único módulo anotado y la siembra ya no completaría los
  -- demás. Quien lo vio sin sembrar mandó la versión 0, que ahora es la 1.
  if configuracion.sembrar_modulos() and p_version = 0 then
    v_vio := 1;
  end if;
  select m.se_puede_apagar, m.encendido, m.version into v_hoy
    from configuracion.modulos_del_negocio() m where m.codigo = p_modulo;
  if not found then
    raise exception 'El módulo % no existe para este negocio', p_modulo using errcode = 'CV140';
  end if;
  if not p_encendido and not v_hoy.se_puede_apagar then
    raise exception 'El módulo % no se puede apagar', p_modulo using errcode = 'CV141';
  end if;
  if v_vio is distinct from v_hoy.version then
    raise exception 'El módulo % cambió desde que se abrió', p_modulo using errcode = 'CV057';
  end if;
  if p_encendido = v_hoy.encendido then
    return v_hoy.version;
  end if;
  -- La hora del momento y no la de now(), que es de antes de esperar el
  -- candado; y siempre después del tramo que se cierra.
  select greatest(pg_catalog.clock_timestamp(), pg_catalog.max(n.vigente_desde) + interval '1 microsecond'),
         coalesce(pg_catalog.max(n.numero), 0) + 1
    into v_momento, v_numero
    from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant and n.modulo_codigo = p_modulo;
  update configuracion.modulo_del_negocio set vigente_hasta = v_momento
    where tenant_id = v_tenant and modulo_codigo = p_modulo and estado = 'activo' and vigente_hasta is null;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde)
    values (v_tenant, nucleo.uuid_nuevo(), p_modulo, v_numero, p_encendido, v_momento);
  return v_numero;
end
$function$;

-- reemplaza: configuracion.derecho_del_negocio(text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.derecho_del_negocio(p_clave text)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_plan text;
  v_valor integer;
begin
  if v_tenant is null then
    raise exception 'Un derecho se pide con un negocio abierto por el portero' using errcode = 'CV041';
  end if;
  select p.plan_codigo into v_plan from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
    order by p.vigente_desde desc
    limit 1;
  if v_plan is null then
    select p.codigo into v_plan from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
  end if;
  select d.valor into v_valor from configuracion.derecho d
    where d.plan_codigo = v_plan and d.clave = p_clave and d.estado = 'activo';
  if v_valor is null then
    raise exception 'El plan % no tiene el derecho %', v_plan, p_clave using errcode = 'CV041';
  end if;
  return v_valor;
end
$function$;

-- reemplaza: configuracion.modulos_del_negocio(timestamp with time zone). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.modulos_del_negocio(p_en timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(codigo text, clave text, se_puede_apagar boolean, encendido boolean, version integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_en timestamptz := coalesce(p_en, pg_catalog.now());
  v_sembrado timestamptz;
  v_plan record;
begin
  if v_tenant is null then
    raise exception 'Los módulos se leen con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select pg_catalog.min(n.vigente_desde) into v_sembrado
    from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant and n.estado = 'activo';
  select p.codigo, p.de_fabrica,
         p.desde as tomado,
         -- Desde cuándo tiene sus módulos con este plan.
         least(greatest(p.desde, v_sembrado), v_en) as desde
    into v_plan from configuracion.plan_vigente(v_en) p;
  return query
    with trae as (
      select h.codigo, h.encendido from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_en) h
      union all
      -- Lo que el plan traía cuando el negocio lo tomó y hoy ya no: cambiar un
      -- plan no les quita nada a los negocios de antes (RF-REG-03).
      select a.codigo, false from (
        select e.codigo from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_plan.desde) e
        union
        -- Y lo que ya anotó con este plan, por si la fila que lo quita trae
        -- una fecha de antes de publicarse.
        select n.modulo_codigo from configuracion.modulo_del_negocio n
         where n.tenant_id = v_tenant and n.estado = 'activo' and n.vigente_desde <= v_en
           and (v_plan.tomado is null or n.vigente_desde >= v_plan.tomado)) a
       where not exists (select 1 from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_en) h
                          where h.codigo = a.codigo)
    )
    select m.codigo, m.clave_de_texto, m.permite_apagarse,
           -- Sin sembrar, como nacerá; sembrado y sin su fila, apagado.
           not m.permite_apagarse or coalesce(n.esta_encendido, v_sembrado is null and t.encendido),
           coalesce(n.numero, 0)
      from trae t
      join configuracion.modulo m on m.codigo = t.codigo and m.estado = 'activo'
      -- Sin fecha, el tramo abierto y no el de now(): un cambio de esta misma
      -- transacción empieza después de now().
      left join configuracion.modulo_del_negocio n
        on n.tenant_id = v_tenant and n.modulo_codigo = t.codigo and n.estado = 'activo'
       and case when p_en is null then n.vigente_hasta is null
                else n.vigente_desde <= p_en and (n.vigente_hasta is null or p_en < n.vigente_hasta) end
     order by m.codigo;
end
$function$;

-- reemplaza: configuracion.modulos_del_plan(text,text,timestamp with time zone). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.modulos_del_plan(p_plan text, p_de_fabrica text, p_en timestamp with time zone)
 RETURNS TABLE(codigo text, encendido boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    with vigente as (
      -- Primero la última fila de cada módulo y después su estado: una fila
      -- inactiva quita el módulo, no deja valer a la anterior.
      select u.plan_codigo, u.modulo_codigo, u.esta_encendido from (
        select distinct on (f.plan_codigo, f.modulo_codigo) f.plan_codigo, f.modulo_codigo, f.esta_encendido, f.estado
          from configuracion.modulo_de_fabrica f
         where f.plan_codigo in (p_plan, p_de_fabrica) and f.vigente_desde <= p_en
         order by f.plan_codigo, f.modulo_codigo, f.vigente_desde desc) u
       where u.estado = 'activo'
    )
    select v.modulo_codigo, v.esta_encendido from vigente v
     where v.plan_codigo = case when exists (select 1 from vigente p where p.plan_codigo = p_plan)
                                then p_plan else p_de_fabrica end
  $function$;

-- reemplaza: configuracion.plan_vigente(timestamp with time zone). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.plan_vigente(p_en timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(codigo text, desde timestamp with time zone, de_fabrica text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_en timestamptz := coalesce(p_en, pg_catalog.now());
begin
  if v_tenant is null then
    raise exception 'El plan se lee con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select p.codigo into de_fabrica from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
  select p.plan_codigo, p.vigente_desde into codigo, desde from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= v_en and (p.vigente_hasta is null or v_en < p.vigente_hasta)
    order by p.vigente_desde desc limit 1;
  if codigo is null then
    codigo := de_fabrica;
    select pg_catalog.max(p.vigente_hasta) into desde from configuracion.plan_del_negocio p
      where p.tenant_id = v_tenant and p.estado = 'activo' and p.vigente_hasta <= v_en;
  end if;
  return next;
end
$function$;

-- reemplaza: configuracion.sembrar_modulos(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function configuracion.sembrar_modulos()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  -- Se llama cada vez que alguien entra al negocio: si ya tiene sus módulos, no
  -- espera a quien los esté cambiando ni lo hace esperar.
  if exists (select 1 from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  v_tenant := configuracion.trabar_modulos();
  -- Otra vez, ya con el candado: pudo sembrarlos quien lo tenía. Todo o nada: con un solo módulo anotado, el negocio ya nació. Completar lo
  -- que falta le cambiaría a uno de antes lo que su plan trae desde después.
  if exists (select 1 from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde)
    select v_tenant, nucleo.uuid_nuevo(), p.codigo, 1, p.encendido, pg_catalog.now()
      from configuracion.plan_vigente() v,
           lateral configuracion.modulos_del_plan(v.codigo, v.de_fabrica, pg_catalog.now()) p;
  return found;
end
$function$;

-- reemplaza: control.equipo_con_rol_activo(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function control.equipo_con_rol_activo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_estado text;
  v_sistema text;
  v_ofrecible boolean;
begin
  if new.estado <> 'activo' then
    return new;
  end if;
  if new.origen = 'pedido' then
    -- El acceso por pedido lo escribe una puerta sin permiso de bloqueo sobre el catálogo: lee el rol sin
    -- candado de fila, y el candado de aviso por rol (compartido en la puerta, exclusivo en el catálogo)
    -- hace que el catálogo espere a esta transacción.
    select r.estado, r.sistema, r.es_ofrecible_por_pedido into v_estado, v_sistema, v_ofrecible
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo;
  else
    select r.estado, r.sistema, r.es_ofrecible_por_pedido into v_estado, v_sistema, v_ofrecible
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo for share;
  end if;
  if not found or v_estado <> 'activo' or v_sistema <> new.sistema then
    raise exception 'El rol % del equipo no está activo en el catálogo o no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
  end if;
  if new.origen = 'pedido' and not v_ofrecible then
    raise exception 'El rol % del equipo no se da por pedido de acceso', new.rol_del_equipo using errcode = '23514';
  end if;
  return new;
end
$function$;

-- reemplaza: control.parte_accesos_sin_cadenas(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function control.parte_accesos_sin_cadenas()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.parte = 'accesos' and new.estado = 'activo' and exists (
       select 1 from control.rol_del_equipo r where r.codigo = new.rol_codigo and r.es_ofrecible_por_pedido for share) then
    raise exception 'El rol % se ofrece por pedido: no puede llevar la parte accesos', new.rol_codigo using errcode = '23514';
  end if;
  return new;
end
$function$;

-- reemplaza: control.pedido_de_acceso_ciclo(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function control.pedido_de_acceso_ciclo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_rol record;
  v_acceso record;
begin
  if tg_op = 'INSERT' then
    if new.situacion <> 'pendiente_destino' then
      raise exception 'Un pedido de acceso nace pendiente del destino' using errcode = '23514';
    end if;
  else
    if (new.cuenta_id, new.sistema_origen, new.sistema_destino, new.pedido_por, new.vence_en)
       is distinct from (old.cuenta_id, old.sistema_origen, old.sistema_destino, old.pedido_por, old.vence_en) then
      raise exception 'De un pedido de acceso no cambian quién, dónde ni cuándo vence' using errcode = '23514';
    end if;
    if (old.rol_dado is not null and new.rol_dado is distinct from old.rol_dado)
       or (old.decidio_por is not null and new.decidio_por is distinct from old.decidio_por)
       or (old.decidio_en is not null and new.decidio_en is distinct from old.decidio_en)
       or (old.persona_respondio_en is not null and new.persona_respondio_en is distinct from old.persona_respondio_en)
       or (old.rechazado_en is not null and new.rechazado_en is distinct from old.rechazado_en)
       or (old.acceso_id is not null and new.acceso_id is distinct from old.acceso_id) then
      raise exception 'Lo que ya se decidió en un pedido de acceso no cambia' using errcode = '23514';
    end if;
    if new.situacion <> old.situacion and not (
         (old.situacion = 'pendiente_destino' and new.situacion in ('pendiente_persona', 'rechazado_destino', 'vencido', 'cerrado'))
      or (old.situacion = 'pendiente_persona' and new.situacion in ('aceptado', 'rechazado_persona', 'vencido', 'cerrado'))
      or (old.situacion = 'aceptado' and new.situacion = 'cerrado')) then
      raise exception 'Un pedido de acceso no pasa de % a %', old.situacion, new.situacion using errcode = '23514';
    end if;
  end if;

  -- El rol que da el destino: de su sistema, activo y de los que se ofrecen por pedido.
  if new.rol_dado is not null and (tg_op = 'INSERT' or new.rol_dado is distinct from old.rol_dado) then
    select r.estado, r.sistema, r.es_ofrecible_por_pedido into v_rol
      from control.rol_del_equipo r where r.codigo = new.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> new.sistema_destino or not v_rol.es_ofrecible_por_pedido then
      raise exception 'El rol % no se da por pedido en el sistema %', new.rol_dado, new.sistema_destino using errcode = '23514';
    end if;
  end if;
  -- El rol de origen solo informa, y es del sistema desde donde se pidió.
  if new.rol_de_origen is not null and (tg_op = 'INSERT' or new.rol_de_origen is distinct from old.rol_de_origen) then
    select r.sistema into v_rol from control.rol_del_equipo r where r.codigo = new.rol_de_origen;
    if not found or v_rol.sistema <> new.sistema_origen then
      raise exception 'El rol de origen % no es del sistema %', new.rol_de_origen, new.sistema_origen using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.situacion <> old.situacion then
    if new.situacion = 'aceptado' then
      -- El acceso que da el pedido existe y es de esta persona, de este sistema y de este rol.
      select e.cuenta_id, e.sistema, e.rol_del_equipo, e.origen, e.pedido_id into v_acceso
        from control.equipo_coddvisor e where e.id = new.acceso_id;
      if not found or v_acceso.origen <> 'pedido' or v_acceso.pedido_id is distinct from new.id
         or v_acceso.cuenta_id <> new.cuenta_id or v_acceso.sistema <> new.sistema_destino
         or v_acceso.rol_del_equipo is distinct from new.rol_dado then
        raise exception 'El acceso del pedido aceptado no es de esta persona, de este sistema y de este rol, o no nombra a este pedido' using errcode = '23514';
      end if;
    elsif old.situacion <> 'aceptado' and exists (select 1 from control.equipo_coddvisor e where e.pedido_id = new.id) then
      raise exception 'El pedido ya dio un acceso: no se puede cerrar sin aceptarlo' using errcode = '23514';
    end if;
  end if;
  return new;
end
$function$;

-- reemplaza: control.rol_del_equipo_espera_decisiones(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function control.rol_del_equipo_espera_decisiones()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.equipo.rol|' || old.codigo, 0));
  -- Si el rol deja de regir, los pedidos que esperaban a la persona con ese rol se cierran: ya no se
  -- podrían cumplir, y quedarían sin salida hasta vencer (la persona aún puede rechazarlos).
  if not (new.es_ofrecible_por_pedido and new.estado = 'activo' and new.sistema = old.sistema
          and new.vigente_desde <= pg_catalog.now()
          and (new.vigente_hasta is null or pg_catalog.now() < new.vigente_hasta)) then
    update control.pedido_de_acceso set situacion = 'cerrado'
      where rol_dado = old.codigo and situacion = 'pendiente_persona';
  end if;
  return new;
end
$function$;

-- reemplaza: control.rol_del_equipo_sin_cadenas(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function control.rol_del_equipo_sin_cadenas()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.es_ofrecible_por_pedido and exists (
       select 1 from control.parte_del_rol_del_equipo p
       where p.rol_codigo = new.codigo and p.parte = 'accesos' and p.estado = 'activo') then
    raise exception 'El rol % lleva la parte accesos: no se puede ofrecer por pedido', new.codigo using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.sistema is distinct from old.sistema and exists (
       select 1 from control.equipo_coddvisor e where e.rol_del_equipo = old.codigo) then
    raise exception 'El rol % lo tienen personas del equipo: no cambia de sistema', old.codigo using errcode = '23514';
  end if;
  return new;
end
$function$;

-- reemplaza: empleo.anotar_reporte(uuid,uuid,text,uuid,text,boolean). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_hoy date := (pg_catalog.now() at time zone 'UTC')::date;
  v_tope integer;
  v_primero timestamptz;
  v_caso control.revision_del_equipo;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
begin
  if p_op_id is null or p_aviso is null or p_motivo is null then
    raise exception 'Reportar pide su op_id, el aviso y el motivo' using errcode = '22004';
  end if;
  select m.gravedad into v_gravedad from empleo.motivo_de_reporte m where m.codigo = p_motivo and m.estado = 'activo';
  if not found then
    raise exception 'El motivo no es de la lista' using errcode = '22023';
  end if;
  -- El op_id, trabado: repetirlo con lo mismo responde lo mismo sin sumar otro.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.reporte|' || p_op_id::text, 0));
  select * into v_hecho from control.reporte_de_aviso r where r.op_id = p_op_id;
  if found then
    if v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
       and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen then
      return 'recibido';
    end if;
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El tope de la cuenta: en las últimas 24 horas, lo guardado y lo que solo
  -- se contó pasado el tope del aviso; el detalle dice cuándo se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    select min(x.reportado_en) into v_primero from (
      select y.reportado_en from (
        select r.reportado_en from control.reporte_de_aviso r
          where r.cuenta_id = p_cuenta and r.reportado_en > pg_catalog.now() - interval '1 day'
        union all
        select k.reportado_en from control.reporte_contado_de_cuenta k
          where k.cuenta_id = p_cuenta and k.reportado_en > pg_catalog.now() - interval '1 day') y
        order by y.reportado_en desc limit v_tope) x
      having count(*) >= v_tope;
    if v_primero is not null then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char((v_primero + interval '1 day') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el último resuelto mientras siga
  -- valiendo (desestimado hace menos de talento.dias_tras_desestimar días y
  -- sin un motivo más grave que los suyos, o retirado, y con la misma versión
  -- del aviso); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
        and r.situacion in ('aprobada', 'rechazada') and r.estado = 'activo'
      order by r.resuelto_en desc, r.id desc limit 1;
    if found then
      select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
      v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
      if v_version_del_caso is distinct from v_publicado.numero_de_version
         or (v_caso.situacion = 'aprobada'
             and (v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
                  or v_gravedad > v_caso.gravedad)) then
        v_caso := null;
      end if;
    end if;
    if v_caso.id is null then
      insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, gravedad)
        values (nucleo.uuid_nuevo(), v_negocio, p_aviso, 'reporte', v_gravedad)
        returning * into v_caso;
      v_nuevo := true;
    end if;
  end if;
  -- La gravedad del caso sube con su motivo más grave: así lo ordena la cola.
  if v_gravedad > v_caso.gravedad then
    update control.revision_del_equipo set gravedad = v_gravedad where id = v_caso.id;
  end if;

  -- Pasado el tope del aviso en el día, solo se cuenta por motivo (D3). El
  -- primer reporte de un caso nuevo siempre se guarda: el caso dice por qué entró.
  v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_aviso_al_dia');
  if not v_nuevo
     and (select count(*) from control.reporte_de_aviso r
          where r.aviso_publicado_id = p_aviso
            and r.reportado_en >= (v_hoy::timestamp at time zone 'UTC')) >= v_tope then
    insert into control.reportes_del_dia (revision_id, fecha_local, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, fecha_local, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, pg_catalog.clock_timestamp());
    end if;
  else
    insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo, origen,
        numero_de_version, cuenta_id, reportado_en)
      values (nucleo.uuid_nuevo(), p_op_id, p_aviso, v_negocio, v_caso.id, p_motivo, p_origen,
        v_publicado.numero_de_version, p_cuenta, pg_catalog.clock_timestamp());
  end if;
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$function$;

-- reemplaza: empleo.anotar_verificacion_de(uuid,text,boolean,text,timestamp with time zone,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.anotar_verificacion_de(p_negocio uuid, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone, p_trabajo_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_consultado_en timestamptz := least(p_consultado_en, pg_catalog.now());
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente, consultado_en, trabajo_id)
    values (nucleo.uuid_nuevo(), p_negocio, p_situacion, p_persona_natural, p_fuente, v_consultado_en, p_trabajo_id)
    on conflict (trabajo_id) do nothing;
  -- El mismo trabajo, reintentado: ya está anotada y ya pausó lo que debía.
  if not found then
    return false;
  end if;
  -- Una respuesta vieja que llega tarde queda en el registro, pero no manda.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_negocio and v.estado = 'activo' and v.consultado_en > v_consultado_en) then
    return true;
  end if;
  if p_situacion <> 'activo_y_habido' then
    update empleo.aviso_publicado p set situacion = 'pausado'
      from control.aviso_publicado_de d
      where d.aviso_publicado_id = p.id and d.negocio_id = p_negocio and p.situacion = 'visible';
    update empleo.aviso set situacion = 'pausado' where tenant_id = p_negocio and situacion = 'publicado';
  end if;
  return true;
end
$function$;

-- reemplaza: empleo.anotar_visita(text,text,text,text,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.anotar_visita(p_pais text, p_tipo_de_pagina text, p_origen text, p_equipo text, p_navegador text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET lock_timeout TO '200ms'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_zona text;
  v_local timestamp;
  v_tipo text;
begin
  -- Un robot, o un pedido que no dice su navegador, no se cuenta.
  if p_navegador is null or pg_catalog.btrim(p_navegador) = '' or exists (
       select 1 from empleo.patron_de_robot p
        where p.estado = 'activo' and p.vigente_desde <= v_ahora
          and (p.vigente_hasta is null or v_ahora < p.vigente_hasta)
          and pg_catalog.strpos(pg_catalog.lower(p_navegador), p.texto) > 0) then
    return false;
  end if;
  -- Una página que el catálogo vigente no tiene se cuenta en la página del resto.
  select t.codigo into v_tipo from empleo.tipo_de_pagina t
   where t.estado = 'activo' and t.vigente_desde <= v_ahora and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)
     and (t.codigo = p_tipo_de_pagina or t.es_el_resto)
   order by (t.codigo = p_tipo_de_pagina) desc
   limit 1;
  -- El origen y el equipo salen de sus catálogos; lo demás es un dato inválido.
  if v_tipo is null
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.codigo = p_origen and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.equipo_de_visita q where q.codigo = p_equipo and q.estado = 'activo') then
    raise exception 'La página, el origen o el equipo de la visita no están en el catálogo' using errcode = '22023';
  end if;
  -- El día y la hora son los del país, con la zona que rige en la fecha del
  -- país (03, «la fecha del hecho»; sin una, CV040): la de la fecha UTC da el
  -- día del país, y con ese día se lee la zona que rige.
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone 'UTC')::date)).valor;
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone v_zona)::date)).valor;
  v_local := v_ahora at time zone v_zona;
  insert into control.visita_por_hora as v (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
    values (p_pais, v_local::date, pg_catalog.date_part('hour', v_local)::smallint, v_tipo, p_origen, p_equipo, 1)
    on conflict (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo)
    do update set entradas = v.entradas + 1;
  return true;
end
$function$;

-- reemplaza: empleo.anotar_vista_sin_cupo(uuid,uuid,text,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.anotar_vista_sin_cupo(p_tenant uuid, p_postulacion uuid, p_zona text, p_puerta text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), p_tenant, p_postulacion, m.id, pg_catalog.now(),
             (pg_catalog.now() at time zone p_zona)::date, false, p_puerta
      from identidad.membresia m
      where m.tenant_id = p_tenant and m.cuenta_id = nucleo.cuenta_actual() and m.situacion = 'activa' and m.estado = 'activo'
    on conflict (negocio_id, postulacion_id, fecha_local, puerta) where puerta in ('contacto', 'conversacion') do nothing
  $function$;

-- reemplaza: empleo.bloquear_negocio(uuid,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.bloquear_negocio(p_op_id uuid, p_postulacion uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
  v_aviso uuid;
  v_negocio uuid;
  v_ids uuid[];
  v_entrevista record;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'bloquear_negocio', v_huella) is not null then
    return 'bloqueado';
  end if;
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso;
  -- Sus postulaciones a ese negocio, trabadas en orden de id: una propuesta o
  -- un mensaje del negocio a la vez espera o ya terminó, y después ve el bloqueo.
  v_ids := array(select p.id from empleo.postulacion p
                   join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
                  where p.cuenta_id = v_cuenta and d.negocio_id = v_negocio
                  order by p.id for update of p);
  insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
    values (nucleo.uuid_nuevo(), v_cuenta, v_negocio, p_postulacion, pg_catalog.now())
    on conflict (cuenta_id, negocio_id) where estado = 'activo' and cuenta_id is not null do nothing;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, con la hora de la entrevista.
  for v_entrevista in
    update empleo.entrevista e set situacion = 'realizada'
      where e.postulacion_id = any(v_ids) and e.cuenta_id = v_cuenta and e.situacion = 'aceptada'
        and e.inicia_en <= pg_catalog.now()
      returning e.id, e.postulacion_id, e.inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_realizada', 'persona',
              v_entrevista.inicia_en, v_entrevista.id);
  end loop;
  -- La entrevista vigente con ese negocio se cancela por ella: el negocio lo
  -- ve como una cancelación de la persona y deja de recibir su celular.
  for v_entrevista in
    update empleo.entrevista e set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = pg_catalog.now()
      where e.postulacion_id = any(v_ids) and e.cuenta_id = v_cuenta and e.situacion in ('propuesta', 'aceptada')
      returning e.id, e.postulacion_id
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_cancelada', 'persona',
              pg_catalog.clock_timestamp(), v_entrevista.id);
  end loop;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'bloquear_negocio', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'bloqueado'));
  return 'bloqueado';
end
$function$;

-- reemplaza: empleo.cancelar_entrevista_del_negocio(uuid,uuid,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_postulacion_id uuid;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_del_negocio');
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e where e.id = p_entrevista and e.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, v_postulacion_id);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.postulacion_id = v_postulacion.id for update;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: no se cancela ni cuenta para la cola.
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio. Tras
  -- esa espera se revisa otra vez el permiso.
  if v_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_tenant::text, 0));
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'negocio', cancelada_en = pg_catalog.now()
    where id = p_entrevista;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_postulacion.id, v_postulacion.cuenta_id, 'entrevista_cancelada', 'negocio',
            pg_catalog.clock_timestamp(), p_entrevista);
  if v_entrevista.situacion = 'aceptada' then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista, v_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(v_tenant, v_postulacion.aviso_publicado_id, v_local.pais_codigo);
  end if;
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$function$;

-- reemplaza: empleo.cancelar_mi_entrevista(uuid,uuid,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.cancelar_mi_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = pg_catalog.now()
    where id = p_entrevista and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_cancelada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$function$;

-- reemplaza: empleo.catalogos_de_visita_completos(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.catalogos_de_visita_completos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
begin
  if not exists (select 1 from empleo.origen_de_visita o
                  where o.forma_de_reconocer = 'sin_enlace' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                    and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.forma_de_reconocer = 'el_resto' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.tipo_de_pagina t
                     where t.es_el_resto and t.estado = 'activo' and t.vigente_desde <= v_ahora
                       and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)) then
    raise exception 'El catálogo de visitas se quedaría sin el origen sin enlace, el del resto o la página del resto' using errcode = '23514';
  end if;
  return null;
end
$function$;

-- reemplaza: empleo.cifras_de_talento(text,date,date,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.cifras_de_talento(p_pais text, p_desde date, p_hasta date, p_unidad text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_inicio timestamptz;
  v_fin timestamptz;
  v_paso interval;
  v_tope integer;
  v_resultado jsonb;
begin
  -- Solo una persona del equipo abierta en Talento cuyo rol ve las cifras, con
  -- su segundo paso: un rol de otro sistema no llega a las de Talento (como la
  -- cola, 20261219100000_la_cola_exige_talento.sql).
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('cifras') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve las cifras' using errcode = 'CV052';
  end if;
  -- Por día, hasta un año; por hora, hasta una semana.
  v_tope := case p_unidad when 'dia' then 366 when 'hora' then 6 end;
  if v_tope is null or p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > v_tope then
    raise exception 'Las cifras se piden por día (hasta un año) o por hora (hasta una semana), de una fecha a otra' using errcode = '22023';
  end if;
  -- El período en instantes, para que el índice por enviada_en sirva: cada
  -- borde con la zona que regía ese día (03, «la fecha del hecho»).
  v_inicio := p_desde::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_desde)).valor;
  v_fin := (p_hasta + 1)::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_hasta)).valor;
  v_paso := case p_unidad when 'dia' then interval '1 day' else interval '1 hour' end;

  -- Las postulaciones son de cada persona: se leen sin negocio, solo para sumar.
  perform nucleo.abrir_puerta_sin_negocio('empleo.cifras_de_talento');
  with dias as (
    -- Cada día del país con su zona de ese día, y sus bordes en instantes.
    select d::date as fecha_local, z.valor as zona,
           d::timestamp at time zone z.valor as desde, (d::date + 1)::timestamp at time zone z.valor as hasta
      from pg_catalog.generate_series(p_desde::timestamp, p_hasta::timestamp, interval '1 day') d
      cross join lateral nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', d::date) z),
  -- Los días seguidos con la misma zona, en un solo tramo: casi siempre uno,
  -- así cada postulación se une a pocos tramos y no a cada día.
  tramos as (
    select t.zona, pg_catalog.min(t.desde) as desde, pg_catalog.max(t.hasta) as hasta
      from (select x.zona, x.desde, x.hasta,
                   x.fecha_local - (pg_catalog.row_number() over (partition by x.zona order by x.fecha_local))::integer as grupo
              from dias x) t
     group by t.zona, t.grupo),
  periodos as (
    select g as inicio
      from pg_catalog.generate_series(p_desde::timestamp, (p_hasta + 1)::timestamp - v_paso, v_paso) g),
  visitas as (
    select case p_unidad when 'dia' then v.fecha_local::timestamp else v.fecha_local + pg_catalog.make_interval(hours => v.hora) end as inicio,
           v.tipo_de_pagina_codigo, v.origen_codigo, v.equipo, v.entradas
      from control.visita_por_hora v
     where v.pais_codigo = p_pais and v.fecha_local between p_desde and p_hasta and v.estado = 'activo'),
  -- Cada suma por período, de una sola pasada; la serie solo las junta.
  visitas_por_periodo as (
    select v.inicio, sum(v.entradas)::integer as n from visitas v group by v.inicio),
  postulaciones as (
    select pg_catalog.date_trunc(case p_unidad when 'dia' then 'day' else 'hour' end, p.enviada_en at time zone z.zona) as inicio,
           exists (select 1 from empleo.postulacion_evento e
                    where e.postulacion_id = p.id and e.quien = 'negocio' and e.estado = 'activo'
                      and e.ocurrido_en <= p.vence_en) as a_tiempo
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      join tramos z on p.enviada_en >= z.desde and p.enviada_en < z.hasta
     where p.enviada_en >= v_inicio and p.enviada_en < v_fin and a.pais_codigo = p_pais
       and p.estado = 'activo' and a.estado = 'activo'),
  postulaciones_por_periodo as (
    select x.inicio, count(*)::integer as n, (count(*) filter (where x.a_tiempo))::integer as a_tiempo
      from postulaciones x group by x.inicio),
  serie as (
    select pg_catalog.jsonb_build_object(
             'inicio', pg_catalog.to_char(r.inicio, case p_unidad when 'dia' then 'YYYY-MM-DD' else 'YYYY-MM-DD"T"HH24:00' end),
             'visitas', coalesce(v.n, 0),
             'postulaciones', coalesce(x.n, 0),
             'respondidasATiempo', coalesce(x.a_tiempo, 0)
           ) as fila, r.inicio
      from periodos r
      left join visitas_por_periodo v on v.inicio = r.inicio
      left join postulaciones_por_periodo x on x.inicio = r.inicio),
  avisos as (
    select a.situacion, d.negocio_id
      from empleo.aviso_publicado a
      join control.aviso_publicado_de d on d.aviso_publicado_id = a.id
     where a.pais_codigo = p_pais and a.vence_en > v_ahora and a.estado = 'activo')
  select pg_catalog.jsonb_build_object(
    'serie', coalesce((select pg_catalog.jsonb_agg(s.fila order by s.inicio) from serie s), '[]'::jsonb),
    'paginas', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.tipo_de_pagina_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'origenes', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                            from (select v.origen_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'equipos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.equipo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    -- Los negocios que publicaron en el país y cuya última consulta del RUC lo dio activo y habido.
    'negociosVerificados', (select count(*)::integer from (
        select distinct on (vn.negocio_id) vn.situacion
          from control.verificacion_negocio vn
         where vn.estado = 'activo'
           and vn.negocio_id in (select d.negocio_id from control.aviso_publicado_de d
                                   join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
                                  where a.pais_codigo = p_pais and a.estado = 'activo')
         order by vn.negocio_id, vn.consultado_en desc, vn.id desc) u
       where u.situacion = 'activo_y_habido'),
    'avisosAbiertos', (select count(*)::integer from avisos a where a.situacion = 'visible'),
    'avisosPausados', (select count(*)::integer from avisos a where a.situacion = 'pausado'))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$function$;

-- reemplaza: empleo.direccion_solo_vacia_quien(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.direccion_solo_vacia_quien()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.verificada_por is null then
      raise exception 'La marca de la dirección dice quién la puso' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.verificada_por is null and old.verificada_por is not null
     and (new.id, new.negocio_id, new.establecimiento_id, new.huella_de_la_direccion, new.esta_verificada, new.fuente,
          new.verificada_en, new.estado)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.huella_de_la_direccion, old.esta_verificada,
          old.fuente, old.verificada_en, old.estado)
     and old.verificada_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'La marca de la dirección solo se anexa: lo único que cambia es quién la puso, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$function$;

-- reemplaza: empleo.es_persona_juridica(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.es_persona_juridica(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce((
      select v.situacion = 'activo_y_habido' and v.es_persona_natural = false
      from control.verificacion_negocio v
      where v.negocio_id = p_negocio and v.estado = 'activo'
      order by v.consultado_en desc, v.id desc
      limit 1), false)
  $function$;

-- reemplaza: empleo.exponer_aviso(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.exponer_aviso(p_aviso_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_lugar record;
  v_ver record;
  v_numero integer;
  v_visible boolean;
  v_dueno uuid;
  v_dias integer := configuracion.derecho_del_negocio('talento.dias_publicado');
begin
  -- La fila pública es del negocio que la expuso primero: otro con el mismo id no la toca.
  insert into control.aviso_publicado_de (aviso_publicado_id, negocio_id) values (p_aviso_id, v_tenant)
    on conflict (aviso_publicado_id) do nothing;
  select d.negocio_id into strict v_dueno from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso_id;
  if v_dueno <> v_tenant then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- RF-TAL-04: sin el RUC activo y habido según su última consulta, queda pausado, nunca visible.
  select v.situacion, v.es_persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia,
      nombre_publico, tiene_ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.requiere_experiencia, case when v_ver.es_persona_natural then null else v_lugar.nombre end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      requiere_experiencia = excluded.requiere_experiencia, nombre_publico = excluded.nombre_publico,
      tiene_ruc_activo_y_habido = excluded.tiene_ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo', vaciado_en = null;

  update empleo.opcion_publicada p set estado = 'eliminado'
    where p.aviso_publicado_id = p_aviso_id and p.estado = 'activo'
      and not exists (select 1 from empleo.aviso_opcion o
                      where o.tenant_id = v_tenant and o.id = p.id and o.aviso_id = p_aviso_id and o.estado = 'activo');
  insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales,
      unidad_codigo, horas_por_semana, dias_por_semana, personas)
    select o.id, p_aviso_id, o.orden, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo,
           o.horas_por_semana, o.dias_por_semana, o.personas
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
    on conflict (id) do update set orden = excluded.orden, sueldo = excluded.sueldo,
      moneda_codigo = excluded.moneda_codigo, moneda_decimales = excluded.moneda_decimales,
      unidad_codigo = excluded.unidad_codigo, horas_por_semana = excluded.horas_por_semana,
      dias_por_semana = excluded.dias_por_semana,
      personas = excluded.personas, estado = 'activo';
end
$function$;

-- reemplaza: empleo.guardar_aviso(uuid,uuid,uuid,text,text,text,boolean,jsonb,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.guardar_aviso(p_op_id uuid, p_aviso_id uuid, p_establecimiento uuid, p_oficio text, p_puesto text, p_tareas text, p_pide_experiencia boolean, p_opciones jsonb, p_version integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_pais text;
  v_zona text;
  v_minimo nucleo.parametro_legal;
  v_decimales smallint;
  v_opcion jsonb;
  v_orden smallint := 0;
begin
  perform empleo.revisar_contexto();
  if p_aviso_id is null then
    raise exception 'Guardar un aviso pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if found then
    perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
    -- Uno pausado tampoco: volver a mostrarlo no revisa de nuevo lo que tiene.
    if v_aviso.situacion in ('en_revision', 'publicado', 'pausado') then
      raise exception 'Un aviso % no se cambia: ciérrelo y publique otro', v_aviso.situacion using errcode = 'CV045';
    end if;
    -- Se cambia sobre lo que vio quien guarda: si otro lo guardó antes, no lo pisa.
    if p_version is distinct from v_aviso.version then
      raise exception 'El aviso cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update empleo.aviso set establecimiento_id = p_establecimiento, oficio_codigo = p_oficio,
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), requiere_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, requiere_experiencia)
      values (v_tenant, p_aviso_id, p_establecimiento, p_oficio, p_puesto, coalesce(p_tareas, ''),
              coalesce(p_pide_experiencia, false));
  end if;

  -- El sueldo va en la moneda del sueldo mínimo del país del local.
  select e.pais_codigo, l.zona_horaria into v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = p_establecimiento and l.estado = 'activo';
  if not found then
    raise exception 'El local no es del negocio' using errcode = 'CV043';
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', (pg_catalog.now() at time zone v_zona)::date);
  select m.decimales into strict v_decimales from nucleo.moneda m where m.codigo = v_minimo.moneda_codigo;

  for v_opcion in select x from pg_catalog.jsonb_array_elements(p_opciones) x loop
    v_orden := v_orden + 1;
    insert into empleo.aviso_opcion (tenant_id, id, aviso_id, orden, sueldo, moneda_codigo, moneda_decimales,
        unidad_codigo, horas_por_semana, dias_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'diasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$function$;

-- reemplaza: empleo.leer_caso(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.leer_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_direccion jsonb;
  v_dias integer;
  v_desde timestamptz;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Las cancelaciones que lo trajeron: desde la revisión de cancelaciones
  -- anterior (o los días de la política vigente al entrar) hasta que se
  -- resolvió (o hasta hoy). Solo las fechas: ni la persona ni la entrevista.
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    v_dias := empleo.politica_vigente((select a.pais_codigo from empleo.aviso_publicado a where a.id = v_caso.aviso_id),
      'talento.dias_de_cancelaciones', (v_caso.creado_en at time zone 'UTC')::date);
    select greatest(v_caso.creado_en - pg_catalog.make_interval(days => v_dias),
                    coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
      into v_desde
      from control.revision_del_equipo r
      where r.negocio_id = v_caso.negocio_id and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
        and r.estado = 'activo' and r.id <> v_caso.id and r.resuelto_en <= v_caso.creado_en;
    select pg_catalog.jsonb_build_object('veces', count(*),
             'fechas', coalesce(pg_catalog.jsonb_agg(x.cancelada_en order by x.cancelada_en), '[]'::jsonb))
      into v_cancelaciones
      from control.cancelacion_del_negocio x
      where x.negocio_id = v_caso.negocio_id and x.cancelada_en >= v_desde
        and x.cancelada_en <= coalesce(v_caso.resuelto_en, pg_catalog.now());
  end if;
  -- Los reportes: cuántos por motivo y cuándo. Nunca quién ni de dónde.
  if v_caso.motivo_de_entrada = 'reporte' then
    v_reportes := empleo.reportes_del_caso(v_caso.id);
  end if;
  -- El primer aviso de una persona jurídica: la dirección de su local y si la
  -- última marca del equipo sigue valiendo, para verificarla (RF-TAL-14). A una
  -- persona natural, o sin una consulta válida del RUC, nunca.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_persona_juridica(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object(
        'negocio', v_caso.negocio_id, 'local', l.id, 'nombre', l.nombre, 'direccion', l.direccion,
        'huella', empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial),
        'verificada', empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null,
        'verificadaEn', case when empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null then
          (select d.verificada_en from control.direccion_verificada d
            where d.negocio_id = v_caso.negocio_id and d.establecimiento_id = l.id and d.estado = 'activo'
            order by d.verificada_en desc, d.id desc limit 1) end)
      into v_direccion
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.requiere_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes,
      'direccionDelLocal', v_direccion)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$function$;

-- reemplaza: empleo.leer_postulaciones(uuid,uuid[]). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
 RETURNS TABLE(id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, copia jsonb, cumple_la_edad boolean, enviada_en timestamp with time zone, respondida_en timestamp with time zone, version integer, pasos jsonb, motivos jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
  v_huella text;
  v_repetida boolean;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null order by x);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  -- El mismo op_id repetido no gasta ni anota otra lectura: vuelve a entregar
  -- lo que sigue a la vista. Con otras postulaciones, CV051.
  v_huella := empleo.huella(pg_catalog.to_jsonb(v_ids));
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'leer_postulaciones', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;
  -- Quien postuló y después se sumó al negocio no lee su propia postulación.
  if exists (select 1 from empleo.postulacion p where p.id = any(v_ids) and p.cuenta_id = nucleo.cuenta_actual()) then
    raise exception 'Un integrante no lee su propia postulación' using errcode = 'CV093';
  end if;

  if not v_repetida then
    -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
    -- Mientras esperaba, la membresía pudo cambiar: se revisa otra vez antes de anotar.
    for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
      perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
    end loop;
    v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
    for v_dia in
      select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
      where not exists (select 1 from control.postulacion_vista v
                        where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                          and v.fecha_local = x.fecha and v.usa_cupo)
      group by x.fecha
    loop
      if (select count(*) from control.postulacion_vista v
          where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.usa_cupo) + v_dia.nuevas > v_tope then
        raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
      end if;
    end loop;

    -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
    -- La membresía es la vigente de quien lee (sin clave foránea hacia
    -- identidad: otro módulo).
    v_membresia := identidad.membresia_vigente();
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
             not exists (select 1 from control.postulacion_vista v
                         where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                           and v.fecha_local = x.fecha and v.usa_cupo),
             'leer_postulaciones'
      from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
    update empleo.postulacion p set vista_primera_en = pg_catalog.now()
      where p.id = any(v_ids) and p.vista_primera_en is null
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'leer_postulaciones', v_ids[1], v_huella, '{}'::jsonb);
  end if;

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de
  -- nacimiento. Con los toques que puede dar y los motivos que respalda la
  -- versión del aviso que aceptó la persona.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.tiene_la_edad_minima,
           p.enviada_en, p.respondida_en, p.version,
           empleo.pasos_del_negocio(p.situacion),
           empleo.motivos_respaldados(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso)
    from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$function$;

-- reemplaza: empleo.mi_entrevista(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.mi_entrevista(p_postulacion uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_pais text;
  v_lugar record;
  v_horas integer;
  v_por_revisar boolean := false;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  v_entrevista := empleo.ultima_entrevista(p_postulacion);
  if v_entrevista.id is null or v_entrevista.cuenta_id is distinct from v_cuenta then
    return null;
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Una primera entrevista en el local, con la regla mirada otra vez sobre el
  -- local de hoy del aviso: si ya no vale, la dirección no se entrega.
  if v_entrevista.modalidad = 'en_local' and v_entrevista.situacion in ('propuesta', 'aceptada', 'realizada')
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    v_por_revisar := empleo.motivo_sin_en_local_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta,
      v_tenant) is not null;
  end if;
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada), en
  -- el local y con la regla de la primera entrevista cumplida: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant,
    v_entrevista.situacion in ('aceptada', 'realizada') and v_entrevista.modalidad = 'en_local' and not v_por_revisar);
  -- Sin política vigente, la pantalla no dice el número: no deja de mostrar la entrevista.
  begin
    v_horas := empleo.horas_celular_despues(v_pais, v_entrevista.aceptada_en);
  exception when sqlstate 'CV070' then
    v_horas := null;
  end;
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', empleo.situacion_a_la_vista(v_entrevista.situacion, v_entrevista.inicia_en),
    'version', v_entrevista.version, 'modalidad', v_entrevista.modalidad,
    'iniciaEn', v_entrevista.inicia_en, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', (select a.distrito from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion, 'direccionPorRevisar', v_por_revisar,
    'canceladaPor', v_entrevista.lado_que_cancelo, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas);
end
$function$;

-- reemplaza: empleo.mi_postulacion(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.mi_postulacion(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_resultado jsonb;
begin
  select pg_catalog.jsonb_build_object(
      'id', p.id, 'avisoPublicadoId', p.aviso_publicado_id, 'opcionPublicadaId', p.opcion_publicada_id,
      'puesto', a.puesto, 'distrito', a.distrito, 'situacion', p.situacion, 'motivo', p.motivo_codigo,
      'copia', p.copia, 'enviadaEn', p.enviada_en, 'venceEn', p.vence_en, 'respondidaEn', p.respondida_en,
      'ocupaCupo', p.situacion = 'enviada' and p.vence_en > pg_catalog.now(),
      'sePuedeRetirar', exists (select 1 from empleo.transicion t
                                where t.desde = p.situacion and t.hacia = 'retirada' and t.quien = 'persona'
                                  and t.estado = 'activo'),
      'entrevistaSituacion', e.situacion, 'entrevistaEn', e.inicia_en,
      -- Las últimas 20 veces, en orden, y cuántas fueron en total.
      'celularVistoEn', coalesce((select pg_catalog.jsonb_agg(u.visto_en order by u.visto_en, u.id)
                                  from (select v.visto_en, v.id from empleo.celular_visto v
                                        where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'
                                        order by v.visto_en desc, v.id desc limit 20) u),
                                 '[]'::jsonb),
      'celularVistoVeces', (select count(*) from empleo.celular_visto v
                            where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'),
      'silenciada', coalesce((select s.esta_silenciada from empleo.silencio s
                              where s.postulacion_id = p.id and s.cuenta_id = v_cuenta and s.estado = 'activo'), false),
      'negocioBloqueado', empleo.negocio_bloqueado(v_cuenta, d.negocio_id),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$function$;

-- reemplaza: empleo.motivo_sin_en_local(uuid,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.motivo_sin_en_local(p_tenant uuid, p_local uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_lugar record;
  v_marca record;
begin
  -- La última consulta del RUC manda. Cerrado por defecto: lo que no es una
  -- persona jurídica activa y habida cuenta como persona natural.
  if not empleo.es_persona_juridica(p_tenant) then
    return 'persona_natural';
  end if;
  -- Solo un local activo: uno desactivado o eliminado no recibe a nadie.
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_tenant and l.id = p_local and l.estado = 'activo';
  if not found then
    return 'direccion_sin_verificar';
  end if;
  select d.esta_verificada, d.huella_de_la_direccion, d.verificada_en into v_marca from control.direccion_verificada d
    where d.negocio_id = p_tenant and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if not found or not v_marca.esta_verificada
     or v_marca.huella_de_la_direccion is distinct from
        empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial) then
    return 'direccion_sin_verificar';
  end if;
  -- Una marca de antes de que una consulta lo dijera persona natural (o sin
  -- situación válida) no vuelve a valer: se verifica de nuevo.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_tenant and v.estado = 'activo'
               and (v.es_persona_natural or v.situacion <> 'activo_y_habido')
               and v.consultado_en >= v_marca.verificada_en) then
    return 'direccion_sin_verificar';
  end if;
  return null;
end
$function$;

-- reemplaza: empleo.origen_de_visita_sin_cruces(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.origen_de_visita_sin_cruces()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.origen_de_visita'));
  if new.estado = 'activo' and exists (
       select 1 from empleo.origen_de_visita o
       where o.estado = 'activo' and (o.codigo, o.vigente_desde) <> (new.codigo, new.vigente_desde)
         and pg_catalog.tstzrange(o.vigente_desde, o.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)
         and (o.codigo = new.codigo
              or exists (select 1 from pg_catalog.unnest(o.dominios) a(d), pg_catalog.unnest(new.dominios) b(d)
                          where a.d = b.d or a.d like '%.' || b.d or b.d like '%.' || a.d)
              or o.marca = new.marca
              or (new.forma_de_reconocer in ('sin_enlace', 'el_resto') and o.forma_de_reconocer = new.forma_de_reconocer))) then
    raise exception 'El origen % se cruza con otra vigencia: el mismo código, un dominio o una marca de otro, o una segunda forma sin enlace o del resto', new.codigo
      using errcode = '23P01';
  end if;
  return new;
end
$function$;

-- reemplaza: empleo.postular(uuid,uuid,integer,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.postular(p_op_id uuid, p_opcion uuid, p_numero_de_version integer, p_consentimiento integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_id uuid;
  v_aviso empleo.aviso_publicado;
  v_negocio uuid;
  v_perfil empleo.perfil_postulante;
  v_fecha date;
  v_edad integer;
  v_cupo integer;
  v_ocupadas integer;
  v_libera timestamptz;
  v_dias integer;
  v_huella text;
  v_hecha jsonb;
  v_consentimiento integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('opcion', p_opcion, 'numeroDeVersion', p_numero_de_version,
    'consentimiento', p_consentimiento));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'postular', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;

  -- El aviso es visible y no venció.
  select p.* into v_aviso from empleo.opcion_publicada o
    join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where o.id = p_opcion and o.estado = 'activo'
      and p.estado = 'activo' and p.situacion = 'visible' and p.vence_en > pg_catalog.now();
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  select d.negocio_id into v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso.id;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  -- Lo que acepta es lo que se muestra hoy.
  -- El detalle dice las vigentes (versión del aviso, consentimiento): la
  -- pantalla vuelve a pedir que acepte esas, sin esperar a su caché.
  v_consentimiento := empleo.consentimiento_vigente();
  if p_numero_de_version is distinct from v_aviso.numero_de_version
     or p_consentimiento is distinct from v_consentimiento then
    raise exception 'El aviso o el consentimiento cambiaron desde que se abrieron' using errcode = 'CV062',
      detail = v_aviso.numero_de_version::text || ',' || v_consentimiento::text;
  end if;
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found or v_perfil.nombre is null or v_perfil.fecha_nacimiento is null or v_perfil.distrito is null
     or v_perfil.celular is null then
    raise exception 'El perfil no está completo' using errcode = 'CV063';
  end if;
  -- La edad mínima es la mayor entre la de la ley del país y la de la política, al día del local.
  v_fecha := (pg_catalog.now() at time zone empleo.zona_del_aviso(v_negocio, v_aviso.id, v_cuenta, v_tenant))::date;
  v_edad := greatest(
    (nucleo.parametro_vigente(v_aviso.pais_codigo, 'laboral.edad_minima_para_postular', v_fecha)).valor::integer,
    empleo.politica_vigente(v_aviso.pais_codigo, 'talento.edad_minima', v_fecha));
  if v_perfil.fecha_nacimiento + pg_catalog.make_interval(years => v_edad) > v_fecha then
    raise exception 'La persona no cumple la edad mínima para postular' using errcode = 'CV059';
  end if;
  if exists (select 1 from control.membresia_de_cuenta m
             where m.negocio_id = v_negocio and m.cuenta_id = v_cuenta
               and m.estado_de_la_membresia = 'activo' and m.situacion_de_la_membresia in ('activa', 'suspendida')) then
    raise exception 'Un integrante del negocio no postula a sus avisos' using errcode = 'CV071';
  end if;
  if exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.aviso_publicado_id = v_aviso.id) then
    raise exception 'La persona ya postuló a este aviso' using errcode = 'CV060';
  end if;
  -- RF-TAL-15: ocupa cupo lo enviado y no vencido a avisos del mismo país,
  -- con la política de hoy: lo mismo que muestra empleo.mi_cupo.
  v_cupo := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.cupo_de_postulaciones');
  select c.ocupadas, c.se_libera_en into v_ocupadas, v_libera from empleo.cupo_ocupado(v_cuenta, v_aviso.pais_codigo) c;
  if v_ocupadas >= v_cupo then
    raise exception 'La persona tiene su cupo de postulaciones lleno' using errcode = 'CV061',
      detail = coalesce(pg_catalog.to_char(v_libera at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  end if;
  v_dias := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.dias_sin_respuesta');

  v_id := nucleo.uuid_nuevo();
  insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
      consentimiento_version, copia, celular_enviado, tiene_la_edad_minima, situacion, enviada_en, vence_en)
    values (v_id, v_cuenta, v_aviso.id, p_opcion, p_numero_de_version, p_consentimiento,
            pg_catalog.jsonb_build_object('nombre', v_perfil.nombre, 'distrito', v_perfil.distrito,
              'oficios', pg_catalog.to_jsonb(coalesce(v_perfil.oficios, '{}'::text[])),
              'experiencia', v_perfil.experiencia, 'presentacion', v_perfil.presentacion),
            v_perfil.celular, true, 'enviada', pg_catalog.now(),
            pg_catalog.now() + pg_catalog.make_interval(days => v_dias));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), v_id, v_cuenta, 'enviada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'postular', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$;

-- reemplaza: empleo.publicar_aviso(uuid,uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid, p_desde text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_ruc text;
  v_persona_natural boolean;
  v_pais text;
  v_zona text;
  v_fecha date;
  v_cuantas integer;
  v_tope integer;
  v_faltan text;
  v_bajo text;
  v_minimo nucleo.parametro_legal;
  v_semana text;
  v_umbral integer;
  v_dias_desde integer;
  v_dias_hasta integer;
  v_descanso integer;
  v_mes date;
  v_numero integer;
  v_retirado boolean;
begin
  perform empleo.revisar_contexto();
  -- Un candado por negocio ordena publicar, anotar el RUC y contar las del mes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como guardar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return v_aviso.situacion;
  end if;
  -- RF-TAL-04: se publica desde la situación en que la persona vio el aviso.
  -- Sin ella no hay con qué comparar: nunca se publica a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  -- Ya no está como lo vio (otro lo volvió a mostrar, lo publicó o lo cerró, o
  -- el RUC lo pausó): no se hace nada, no se anota la operación y se responde
  -- cómo está. Así un segundo «Publicar otra vez» no renueva el aviso.
  if v_aviso.situacion <> p_desde then
    return v_aviso.situacion;
  end if;
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.es_persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  if v_ruc is distinct from 'activo_y_habido' then
    raise exception 'El RUC del negocio no está activo y habido' using errcode = 'CV046',
      detail = coalesce(v_ruc, 'sin_consulta');
  end if;

  select e.pais_codigo, l.zona_horaria into strict v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  v_fecha := (pg_catalog.now() at time zone v_zona)::date;

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra publicación.
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', tiene_ruc_activo_y_habido = true,
        nombre_publico = case when v_persona_natural then null
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end
      where p.id = p_aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
    return 'publicado';
  end if;

  -- RF-TAL-03: las opciones, enteras, dentro del tope del plan y nunca bajo el mínimo.
  select count(*) into v_cuantas from empleo.aviso_opcion o
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';
  v_tope := configuracion.derecho_del_negocio('talento.opciones_por_aviso');
  if v_cuantas = 0 or v_cuantas > v_tope then
    raise exception 'El aviso tiene % opciones y su plan permite de 1 a %', v_cuantas, v_tope
      using errcode = 'CV048', detail = v_tope::text;
  end if;
  select pg_catalog.string_agg(o.orden::text || ':' || f.campo, ',' order by o.orden, f.campo) into v_faltan
    from empleo.aviso_opcion o
    cross join lateral (values ('sueldo', o.sueldo is null), ('unidad', o.unidad_codigo is null),
                               ('horasPorSemana', o.horas_por_semana is null), ('diasPorSemana', o.dias_por_semana is null),
                               ('personas', o.personas is null)) f(campo, falta)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo' and f.falta;
  if v_faltan is not null then
    raise exception 'A una opción le falta un dato' using errcode = 'CV047', detail = v_faltan;
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', v_fecha);
  -- Cuando el promedio de horas al día llega al umbral del país (4 en el
  -- Perú), lo que se gana en la semana, llevado al mes, no baja del mínimo del
  -- mes. El promedio divide entre la semana laboral D: los días de la opción,
  -- sin bajar de dias_minimos ni pasar de dias_maximos (5 y 6 en el Perú). La
  -- semana paga lo trabajado más el descanso en proporción, (D + descanso) / D;
  -- al mes o por semana no hay nada nuevo, porque ese sueldo ya paga el
  -- descanso. La semana se lleva al mes con la misma fracción del pago por
  -- semana: si fueran dos datos, la misma paga de la semana podría pasar
  -- cobrada por semana y no cobrada por hora. Los parámetros se leen solo si
  -- una opción cobra por hora o por día.
  if exists (select 1 from empleo.aviso_opcion o join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
             where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
               and u.escala_con <> 'ninguna') then
    v_semana := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.semana', v_fecha)).valor;
    v_umbral := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.completo_desde_horas_al_dia', v_fecha)).valor::integer;
    v_dias_desde := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_minimos', v_fecha)).valor::integer;
    v_dias_hasta := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_maximos', v_fecha)).valor::integer;
    v_descanso := (nucleo.parametro_vigente(v_pais, 'laboral.descanso_semanal.jornadas_pagadas', v_fecha)).valor::integer;
  end if;
  -- Las dos reglas, exactas, sin dividir ni redondear:
  --   por unidad: sueldo × denominador ≥ mínimo × numerador;
  --   por semana: sueldo × cantidad × (D + descanso) × b ≥ mínimo × a × D,
  --   con a/b la fracción de la semana y cantidad las horas o los días.
  select pg_catalog.string_agg(o.orden::text, ',' order by o.orden) into v_bajo
    from empleo.aviso_opcion o
    join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
    cross join lateral (select (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.' || o.unidad_codigo, v_fecha)).valor) f(fraccion)
    cross join lateral (select case u.escala_con when 'horas' then o.horas_por_semana when 'dias' then o.dias_por_semana end,
                               least(greatest(o.dias_por_semana, v_dias_desde), v_dias_hasta)) s(cantidad, d)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
      and (o.moneda_codigo <> v_minimo.moneda_codigo
           or o.sueldo::numeric * pg_catalog.split_part(f.fraccion, '/', 2)::numeric
              < v_minimo.valor::numeric * pg_catalog.split_part(f.fraccion, '/', 1)::numeric
           or (u.escala_con <> 'ninguna'
               and o.horas_por_semana >= v_umbral * s.d
               and o.sueldo::numeric * s.cantidad * (s.d + v_descanso) * pg_catalog.split_part(v_semana, '/', 2)::numeric
                   < v_minimo.valor::numeric * pg_catalog.split_part(v_semana, '/', 1)::numeric * s.d));
  if v_bajo is not null then
    raise exception 'El sueldo de una opción queda bajo el mínimo vigente' using errcode = 'CV049', detail = v_bajo;
  end if;

  -- RF-TAL-05: una publicación del mes, contada con el negocio trabado desde el principio.
  v_mes := pg_catalog.date_trunc('month', v_fecha)::date;
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.fecha_del_mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.requiere_experiencia,
        'opciones', pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', o.id, 'orden', o.orden,
          'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden))
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';

  -- RF-TAL-06: mientras el equipo no apruebe un primer aviso del negocio, va a
  -- su cola. Solo cuenta un caso de primer aviso: uno de cancelaciones aprobado no aprueba al negocio.
  -- RF-TAL-17: un aviso que el equipo retiró por un reporte vuelve a su cola,
  -- aunque el negocio ya esté aprobado, hasta que el equipo apruebe esa vuelta.
  -- Cada retiro pide su propia vuelta aprobada (un aviso retirado no vuelve a
  -- la vista sin una, así que no hay dos retiros sin una vuelta entre ellos):
  -- desestimar otro reporte después no cuenta como vuelta aprobada (revisión
  -- adversaria de R5).
  v_retirado := (select count(*) from control.revision_del_equipo r
                  where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'reporte'
                    and r.situacion = 'rechazada' and r.estado = 'activo')
                > (select count(*) from control.revision_del_equipo r
                    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'aviso_retirado'
                      and r.situacion = 'aprobada' and r.estado = 'activo');
  if not v_retirado
     and exists (select 1 from control.revision_del_equipo r
                 where r.negocio_id = v_tenant and r.motivo_de_entrada = 'primer_aviso' and r.situacion = 'aprobada'
                   and r.estado = 'activo') then
    perform empleo.exponer_aviso(p_aviso_id);
  else
    update empleo.aviso set situacion = 'en_revision', motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), v_tenant, p_aviso_id,
              case when v_retirado then 'aviso_retirado' else 'primer_aviso' end);
  end if;

  perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
  return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
end
$function$;

-- reemplaza: empleo.resolver_revision(uuid,boolean,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text := case when p_aprobar then 'aprobada' else 'rechazada' end;
  v_negocio uuid;
  v_motivo_de_entrada text;
  v_ids uuid[];
  v_entrevista record;
begin
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le
  -- quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo();
  select * into strict v_caso from control.revision_del_equipo r where r.id = p_revision for update;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Un caso de cancelaciones solo se marca como revisado: no hay aviso que no publicar.
  if v_caso.motivo_de_entrada = 'cancelaciones' and not p_aprobar then
    raise exception 'Un caso de cancelaciones solo se marca como revisado' using errcode = '22023';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  -- Quién decidió queda en el caso y en lo anotado, que lo olvidan pasados los
  -- años de la política (R13, RF-TAL-25).
  -- Retirar un aviso reportado pide que siga publicado o pausado: uno cerrado
  -- o rechazado ya no se muestra, y solo se desestima.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    if not exists (select 1 from empleo.aviso a
                   where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                     and a.situacion in ('publicado', 'pausado') and a.estado = 'activo') then
      raise exception 'El aviso ya no está a la vista' using errcode = 'CV054';
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Una
  -- resolución repetida volvió arriba sin anotar otra vez; si algo de abajo
  -- falla, la anotación se deshace con el caso.
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'decision');
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    return v_decision;
  end if;

  if v_caso.motivo_de_entrada = 'reporte' then
    -- Desestimar: el aviso sigue a la vista; los reportes que lleguen se suman (D4).
    if p_aprobar then
      return v_decision;
    end if;
    -- Retirar (D1 y D6): el aviso queda rechazado con su motivo y deja de mostrarse.
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    update empleo.aviso_publicado set situacion = 'cerrado'
      where id = v_caso.aviso_id
        and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id);
    -- Sus entrevistas vigentes se cancelan por Coddvisor, con sus postulaciones
    -- trabadas en orden de id: una propuesta o una aceptación a la vez espera o
    -- ya terminó. Una aceptada cuya hora ya pasó ya se hizo y no se toca; el
    -- celular deja de entregarse porque el aviso ya no está publicado.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    v_ids := array(select p.id from empleo.postulacion p
                    where p.aviso_publicado_id = v_caso.aviso_id order by p.id for update);
    for v_entrevista in
      update empleo.entrevista e set situacion = 'cancelada', lado_que_cancelo = 'coddvisor', cancelada_en = pg_catalog.now()
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.now()))
        returning e.id, e.postulacion_id, e.cuenta_id
    loop
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
        values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_entrevista.cuenta_id, 'entrevista_cancelada',
                'coddvisor', pg_catalog.clock_timestamp(), v_entrevista.id);
    end loop;
    perform nucleo.cerrar_puerta();
    perform nucleo.firmar_contexto(null, v_cuenta);
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, null);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
  end if;
  if p_aprobar then
    perform empleo.exponer_aviso(v_caso.aviso_id);
  else
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$function$;

-- reemplaza: empleo.retirar_postulacion(uuid,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.retirar_postulacion(p_op_id uuid, p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_entrevista uuid;
  v_pasada record;
  v_negocio uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = v_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = pg_catalog.now()
    where postulacion_id = p_id and cuenta_id = v_cuenta and situacion in ('propuesta', 'aceptada')
    returning id into v_entrevista;
  if v_entrevista is not null then
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'entrevista_cancelada', 'persona', pg_catalog.clock_timestamp(),
              v_entrevista);
  end if;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = v_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'retirada'));
  return 'retirada';
end
$function$;

-- reemplaza: empleo.silenciar_conversacion(uuid,uuid,boolean). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.silenciar_conversacion(p_op_id uuid, p_postulacion uuid, p_silenciada boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text;
  v_hecha jsonb;
begin
  if p_silenciada is null then
    raise exception 'Silenciar pide sí o no' using errcode = '22004';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'silenciada', p_silenciada));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'silenciar_conversacion', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'silenciada')::boolean;
  end if;
  perform 1 from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  insert into empleo.silencio (id, postulacion_id, cuenta_id, esta_silenciada)
    values (nucleo.uuid_nuevo(), p_postulacion, v_cuenta, p_silenciada)
    on conflict (postulacion_id) do update set esta_silenciada = excluded.esta_silenciada
      where empleo.silencio.cuenta_id = v_cuenta;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'silenciar_conversacion', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('silenciada', p_silenciada));
  return p_silenciada;
end
$function$;

-- reemplaza: empleo.verificar_direccion_del_local(uuid,uuid,boolean,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function empleo.verificar_direccion_del_local(p_negocio uuid, p_local uuid, p_verificada boolean, p_huella text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_lugar record;
  v_huella text;
  v_ultima record;
  v_en timestamptz;
begin
  if p_negocio is null or p_local is null or p_verificada is null or (p_verificada and p_huella is null) then
    raise exception 'Verificar pide el negocio, el local, si se verifica y la huella de la dirección vista' using errcode = '22004';
  end if;
  -- Una marca a la vez por local: dos a la vez no anexan lo mismo dos veces.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || p_negocio::text || '|' || p_local::text, 0));
  -- Con el candado tomado, el rol se mira otra vez.
  v_cuenta := empleo.revisar_equipo();
  -- El local, leído con el negocio firmado y sin cuenta, como resolver_revision.
  perform nucleo.firmar_contexto(p_negocio, null);
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = p_local and l.estado = 'activo';
  if not found then
    raise exception 'El local no existe para ese negocio' using errcode = 'CV042';
  end if;
  v_huella := empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial);
  perform nucleo.firmar_contexto(null, v_cuenta);
  -- Nunca la dirección de una persona natural, ni la de un RUC sin una consulta
  -- válida (cerrado por defecto: empleo.es_persona_juridica).
  if not empleo.es_persona_juridica(p_negocio) then
    raise exception 'La dirección de una persona natural no se verifica' using errcode = 'CV172';
  end if;
  -- Se verifica la dirección que el equipo vio en el caso: si cambió desde
  -- entonces, no. Revocar no la pide: quitar la marca siempre es lo seguro.
  if p_verificada and p_huella is distinct from v_huella then
    raise exception 'La dirección del local cambió desde que se vio' using errcode = 'CV173';
  end if;
  -- Repetir lo mismo no anexa; revocar lo que nunca se verificó, tampoco. Una
  -- marca que una consulta posterior dejó sin valor (persona natural o sin
  -- situación válida) no es «lo mismo»: verificar de nuevo anexa otra.
  select d.esta_verificada, d.huella_de_la_direccion, d.verificada_en into v_ultima from control.direccion_verificada d
    where d.negocio_id = p_negocio and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if found and v_ultima.esta_verificada = p_verificada and v_ultima.huella_de_la_direccion = v_huella
     and not (p_verificada and exists (
       select 1 from control.verificacion_negocio v
       where v.negocio_id = p_negocio and v.estado = 'activo'
         and (v.es_persona_natural or v.situacion <> 'activo_y_habido')
         and v.consultado_en >= v_ultima.verificada_en)) then
    return v_ultima.verificada_en;
  end if;
  if not found and not p_verificada then
    return null;
  end if;
  v_en := pg_catalog.clock_timestamp();
  insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada,
                                            fuente, verificada_por, verificada_en)
    values (nucleo.uuid_nuevo(), p_negocio, p_local, v_huella, p_verificada, 'equipo', v_cuenta, v_en);
  return v_en;
end
$function$;

-- reemplaza: identidad.abrir_negocio(uuid,text,text,text,text,text,text,text,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
  v_restriccion text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- Dos pedidos con el mismo op_id a la vez: el segundo espera al primero.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_cuenta::text || '|' || p_op_id::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    -- Lo mismo que portero.abrir_negocio: se abre para mirar con la seguridad
    -- por fila de ese negocio, y se cierra si la membresía no está vigente.
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    if not exists (select 1 from identidad.membresia m
                   join nucleo.tenant t on t.id = m.tenant_id
                   where m.tenant_id = v_tenant and m.cuenta_id = v_cuenta
                     and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      perform nucleo.firmar_contexto(null, v_cuenta);
      raise exception 'El negocio de esa operación ya no está abierto para esta cuenta'
        using errcode = 'CV037';
    end if;
    return v_tenant;
  end if;

  -- La zona horaria se revisa antes que el RUC: si no, un RUC con negocio
  -- respondería distinto que uno libre sin abrir nada, y cualquiera podría
  -- averiguar qué RUC tienen negocio (revisión adversaria de R10, solicitud 4).
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona_horaria) then
    raise exception 'La zona horaria % no existe', p_zona_horaria using errcode = 'CV038';
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  -- Un RUC, un negocio: el índice único lo cumple sin mirar la seguridad por
  -- fila, y aquí se vuelve CV095. De otro negocio solo se sabe que existe.
  begin
    insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
      values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$function$;

-- reemplaza: identidad.aceptar_invitacion(uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_membresia identidad.membresia;
  v_id uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Primero la persona, sin esperar: si otra operación la tiene (olvidarla, el
  -- trabajo anonimizar_vencidos), «intente de nuevo» antes de trabar el negocio,
  -- para que suspender o invitar en ese negocio no esperen por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo'
    for update of i;
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  -- Repetida por la misma cuenta: la misma membresía, si sigue activa. Si ya no
  -- (suspendida o de baja), el enlace ya no vale y el negocio no queda abierto.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    if exists (select 1 from identidad.membresia m
               where m.tenant_id = p_negocio and m.id = v_invitacion.membresia_id
                 and m.situacion = 'activa' and m.estado = 'activo') then
      return v_invitacion.membresia_id;
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  -- Con el candado tomado, el reloj: la invitación pudo vencer mientras se esperaba.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  if v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo') then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  end if;
  -- Quien invitó tiene que poder dar ese acceso todavía: suspendido, de baja o
  -- con otro rol, su enlace ya no vale.
  if not identidad.puede_dar(v_invitacion.invito_membresia_id, v_invitacion.rol_codigo,
                              v_invitacion.establecimiento_id) then
    raise exception 'Quien invitó ya no da ese rol' using errcode = 'CV085';
  end if;
  -- El plan pudo cambiar desde que se invitó: el tope otra vez, con el candado
  -- tomado (esta invitación ya cuenta: pasa de pendiente a membresía).
  perform identidad.revisar_tope(0);

  select m.* into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado <> 'eliminado' for update;
  if found then
    if v_membresia.situacion <> 'de_baja' then
      raise exception 'La cuenta ya es integrante del negocio' using errcode = 'CV091';
    end if;
    -- Quien estuvo de baja vuelve con la misma membresía y el rol nuevo.
    v_id := v_membresia.id;
    update identidad.membresia set situacion = 'activa' where tenant_id = p_negocio and id = v_id;
  else
    v_id := nucleo.uuid_nuevo();
    insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
      values (p_negocio, v_id, v_cuenta, false, 'activa');
  end if;
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (p_negocio, nucleo.uuid_nuevo(), v_id, v_invitacion.rol_codigo, v_invitacion.establecimiento_id);
  update identidad.invitacion set situacion = 'aceptada', correo = null, aceptada_por = v_cuenta, membresia_id = v_id
    where tenant_id = p_negocio and id = v_invitacion.id;
  perform identidad.olvidar_correo_de_invitacion(v_invitacion.id, 'aceptada');
  return v_id;
end
$function$;

-- reemplaza: identidad.cancelar_invitacion(uuid,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.cancelar_invitacion(p_op_id uuid, p_invitacion uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('invitacion', p_invitacion));
  v_hecha jsonb;
  v_invitacion identidad.invitacion;
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_hecha := identidad.operacion_hecha(p_op_id, 'cancelar_invitacion', v_huella);
  select * into v_invitacion from identidad.invitacion i
    where i.tenant_id = v_tenant and i.id = p_invitacion and i.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.invitar', null, false, null, false);
    raise exception 'La invitación no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.invitar', v_invitacion.establecimiento_id,
                                      v_invitacion.establecimiento_id is null, null, false);
  -- La invitación con un rol que maneja solo el principal la cancela solo él (RF-NEG-04).
  if exists (select 1 from identidad.rol r where r.codigo = v_invitacion.rol_codigo and r.es_solo_del_principal)
     and not identidad.es_principal(v_actor) then
    raise exception 'Solo el dueño principal cancela una invitación con el rol %', v_invitacion.rol_codigo using errcode = 'CV089';
  end if;
  if v_hecha is not null then
    return;
  end if;
  if v_invitacion.situacion <> 'pendiente' then
    raise exception 'La invitación ya no está pendiente' using errcode = 'CV085';
  end if;
  update identidad.invitacion set situacion = 'cancelada', correo = null
    where tenant_id = v_tenant and id = p_invitacion;
  perform identidad.olvidar_correo_de_invitacion(p_invitacion, 'cancelada');
  perform identidad.anotar_operacion(p_op_id, 'cancelar_invitacion', v_huella, '{}'::jsonb);
end
$function$;

-- reemplaza: identidad.decidir_pedido(uuid,uuid,boolean,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.decidir_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_rol text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_hacia text;
begin
  if v_actor is null or v_sistema is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, decide pedidos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Decidir un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'pedido', p_pedido, 'acepta', p_acepta, 'rol', p_rol, 'sistema', v_sistema));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'decidir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de este sistema: para quien administra otro, no existe.
  select p.cuenta_id into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema;
  if not found then
    raise exception 'El pedido no existe para este sistema' using errcode = 'CV107';
  end if;
  -- Mismo candado de la pareja que pedir_acceso, y después la fila.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_pedido.cuenta_id::text || '|' || v_sistema, 0));
  select p.cuenta_id, p.situacion, p.vence_en into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema for update;
  if v_pedido.situacion <> 'pendiente_destino' then
    raise exception 'El pedido ya no espera la decisión de este sistema' using errcode = 'CV108';
  end if;
  if v_pedido.vence_en <= pg_catalog.now() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if p_acepta then
    -- Lo que pedir_acceso miró de la persona, se mira otra vez: pudo cambiar desde que se pidió.
    if not exists (select 1 from control.cuenta c where c.id = v_pedido.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    if identidad.es_del_equipo_en(v_pedido.cuenta_id, v_sistema) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- El rol lo elige el destino, entre los que se ofrecen por pedido en este sistema y rigen hoy.
    -- El candado de aviso del rol va primero: el catálogo no lo cambia a mitad de la decisión.
    if p_rol is not null then
      perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || p_rol, 0));
    end if;
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = p_rol;
    if p_rol is null or not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_sistema or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_hacia := 'pendiente_persona';
    update control.pedido_de_acceso set situacion = v_hacia, rol_dado = p_rol, decidio_por = v_actor, decidio_en = pg_catalog.now()
      where id = p_pedido;
  else
    v_hacia := 'rechazado_destino';
    update control.pedido_de_acceso set situacion = v_hacia, decidio_por = v_actor, decidio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'decision_destino', v_actor, v_pedido.cuenta_id, v_sistema, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'decidir', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$function$;

-- reemplaza: identidad.es_principal(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.es_principal(p_membresia uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_membresia
                     and m.es_principal and m.situacion = 'activa' and m.estado = 'activo')
  $function$;

-- reemplaza: identidad.integrantes(timestamp with time zone,uuid,integer). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.integrantes(p_despues_de timestamp with time zone, p_despues_id uuid, p_limite integer)
 RETURNS TABLE(id uuid, cuenta_id uuid, nombre text, correo text, situacion text, principal boolean, es_usted boolean, version integer, roles jsonb, creado_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  v_actor := identidad.membresia_vigente();
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not (identidad.tiene_permiso('identidad.administrar', null) or identidad.tiene_permiso('identidad.invitar', null)) then
    raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
  end if;
  if p_limite is null or p_limite < 1 or p_limite > 50 then
    raise exception 'Se leen de 1 a 50 integrantes por vez' using errcode = '22023';
  end if;
  return query
    select m.id, m.cuenta_id, c.nombre, c.correo, m.situacion, m.es_principal, m.id = v_actor, m.version,
           coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
                       'codigo', a.rol_codigo, 'clave', r.clave_de_texto, 'localId', a.establecimiento_id)
                       order by r.orden, a.establecimiento_id)
                     from identidad.asignacion a join identidad.rol r on r.codigo = a.rol_codigo
                     where a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'), '[]'::jsonb),
           m.creado_en
    from identidad.membresia m
    join control.cuenta c on c.id = m.cuenta_id
    where m.tenant_id = v_tenant and m.estado = 'activo'
      and (p_despues_de is null or (m.creado_en, m.id) > (p_despues_de, p_despues_id))
    order by m.creado_en, m.id
    limit p_limite;
end
$function$;

-- reemplaza: identidad.mis_permisos(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.mis_permisos()
 RETURNS TABLE(permiso text, locales uuid[])
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select pr.permiso_codigo,
           case when pg_catalog.bool_or(not pr.es_solo_de_su_local or a.establecimiento_id is null) then null
                else pg_catalog.array_agg(distinct a.establecimiento_id order by a.establecimiento_id) end
    from identidad.membresia m
    join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
    join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
    where m.id = identidad.membresia_vigente() and m.tenant_id = nucleo.tenant_actual()
    group by pr.permiso_codigo
    order by pr.permiso_codigo;
end
$function$;

-- reemplaza: identidad.negocios_de_la_cuenta(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.negocios_de_la_cuenta()
 RETURNS TABLE(negocio_id uuid, nombre text, roles text[], usado_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  -- El sistema de la llave con que abrió el portero: nunca lo dice el pedido.
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_negocio uuid;
begin
  if v_cuenta is null or v_sistema is null or nucleo.tenant_actual() is not null then
    raise exception 'La lista de negocios se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_cuenta and m.estado = 'activo'
       and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema)
     order by m.negocio_id
  loop
    -- Pudo perder el sistema después de leer la lista (la lista se lee por
    -- tandas y cada vuelta puede esperar): se pregunta de nuevo, y se salta.
    continue when not nucleo.negocio_con_el_sistema(v_negocio, v_sistema);
    -- Se firma ese negocio solo para leer su nombre y los roles de la persona.
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    return query
      select t.id, t.nombre,
             coalesce((select pg_catalog.array_agg(a.rol_codigo order by a.rol_codigo)
                         from identidad.asignacion a
                        where a.tenant_id = t.id and a.membresia_id = mb.id and a.estado = 'activo'),
                      '{}'::text[]),
             (select pg_catalog.max(s.actualizado_en) from control.sesion s
               where s.cuenta_id = v_cuenta and s.sistema_codigo = v_sistema and s.negocio_activo_id = t.id)
        from nucleo.tenant t
        join identidad.membresia mb
          on mb.tenant_id = t.id and mb.cuenta_id = v_cuenta and mb.situacion = 'activa' and mb.estado = 'activo'
       where t.id = v_negocio and t.estado = 'activo';
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$function$;

-- reemplaza: identidad.pedir_acceso(uuid,uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.pedir_acceso(p_op_id uuid, p_cuenta uuid, p_destino text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_origen text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_acceso record;
  v_pedido uuid;
  v_ultimo_rechazo timestamptz;
  v_espera integer;
  v_tope integer;
  v_pedidos integer;
begin
  if v_actor is null or v_origen is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, pide accesos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_cuenta is null or p_destino is null then
    raise exception 'Pedir un acceso pide su op_id, la cuenta y el sistema' using errcode = '22004';
  end if;
  -- El mismo número de operación de la misma persona: o es el mismo pedido, o es un error.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', p_cuenta, 'destino', p_destino, 'origen', v_origen));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'pedir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return (v_hecha.resultado ->> 'pedido')::uuid;
  end if;

  if p_destino = v_origen or not exists (select 1 from control.sistema_del_equipo s where s.codigo = p_destino and s.estado = 'activo') then
    raise exception 'El sistema % no es otro sistema de Coddvisor', p_destino using errcode = '22023';
  end if;
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'Solo se pide para cuentas que ya existen: a quien no tiene cuenta se lo invita con el enlace' using errcode = 'CV100';
  end if;
  select e.rol_del_equipo, e.origen into v_acceso from control.equipo_coddvisor e
    where e.cuenta_id = p_cuenta and e.sistema = v_origen and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  if not found then
    raise exception 'La persona no tiene su acceso en el sistema desde donde se pide' using errcode = 'CV101';
  end if;
  -- Sin cadenas, en el primer lugar: un acceso que vino de un pedido no sirve para pedir otro.
  if v_acceso.origen = 'pedido' or exists (
       select 1 from control.equipo_coddvisor e
       where e.cuenta_id = v_actor and e.sistema = v_origen and e.estado = 'activo' and e.origen = 'pedido'
         and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Un acceso que se consiguió por un pedido no sirve para pedir otro' using errcode = 'CV102';
  end if;

  -- Los candados, siempre en este orden: la pareja persona y destino, y luego el sistema de origen.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || p_cuenta::text || '|' || p_destino, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.tope|' || v_origen, 0));

  if identidad.es_del_equipo_en(p_cuenta, p_destino) then
    raise exception 'La persona ya tiene acceso en ese sistema' using errcode = 'CV103';
  end if;
  -- Vence al escribir: los pendientes de esta pareja que ya pasaron su fecha se marcan vencidos.
  -- Cada pedido que se marca vencido queda anotado (RF-NEG-12: cada pedido y cada decisión).
  with vencidos as (
    update control.pedido_de_acceso p set situacion = 'vencido'
      where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
        and p.situacion in ('pendiente_destino', 'pendiente_persona') and p.vence_en <= pg_catalog.now()
        and not exists (select 1 from control.equipo_coddvisor e where e.pedido_id = p.id)
      returning p.id
  )
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    select nucleo.uuid_nuevo(), 'vencio', v_actor, p_cuenta, p_destino, v.id from vencidos v;
  if exists (select 1 from control.pedido_de_acceso p
             where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
               and p.situacion in ('pendiente_destino', 'pendiente_persona')) then
    raise exception 'Ya hay un pedido abierto para esta persona en ese sistema' using errcode = 'CV104';
  end if;
  select max(p.rechazado_en) into v_ultimo_rechazo from control.pedido_de_acceso p
    where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino and p.rechazado_en is not null;
  v_espera := identidad.regla_de('identidad.horas_de_espera_tras_rechazo');
  if v_ultimo_rechazo is not null and v_ultimo_rechazo > pg_catalog.now() - pg_catalog.make_interval(hours => v_espera) then
    raise exception 'El pedido anterior se rechazó hace menos de % horas', v_espera using errcode = 'CV105';
  end if;
  v_tope := identidad.regla_de('identidad.pedidos_por_dia_y_sistema');
  select pg_catalog.count(*)::integer into v_pedidos from control.pedido_de_acceso p
    where p.sistema_origen = v_origen and p.creado_en > pg_catalog.now() - pg_catalog.make_interval(hours => 24);
  if v_pedidos >= v_tope then
    raise exception 'Este sistema ya envió el máximo de pedidos de hoy' using errcode = 'CV106';
  end if;

  v_pedido := nucleo.uuid_nuevo();
  insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, rol_de_origen, vence_en)
    values (v_pedido, p_cuenta, v_origen, p_destino, v_actor, v_acceso.rol_del_equipo,
            pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_vencimiento_del_pedido')));
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'pedido', v_actor, p_cuenta, p_destino, v_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'pedir', v_huella, pg_catalog.jsonb_build_object('pedido', v_pedido));
  return v_pedido;
end
$function$;

-- reemplaza: identidad.puede_dar(uuid,text,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.puede_dar(p_actor uuid, p_rol text, p_local uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_actor
                     and m.situacion = 'activa' and m.estado = 'activo')
       -- Todavía invita donde va el acceso: en ese local o, sin local, en todo
       -- el negocio (como identidad.exigir_permiso al invitar).
       and exists (select 1 from identidad.asignacion a
                   join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo
                     and pr.permiso_codigo = 'identidad.invitar' and pr.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo'
                     and (not pr.es_solo_de_su_local or a.establecimiento_id is null
                          or (p_local is not null and a.establecimiento_id = p_local)))
       and exists (select 1 from identidad.asignacion a
                   join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo')
       and (identidad.es_principal(p_actor)
            or not exists (select 1 from identidad.rol r where r.codigo = p_rol and r.es_solo_del_principal))
  $function$;

-- reemplaza: identidad.quedan_duenos(uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.quedan_duenos(p_tenant uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id
                   where m.tenant_id = p_tenant and m.es_principal and m.situacion = 'activa' and m.estado = 'activo'
                     and a.rol_codigo = 'dueno' and a.establecimiento_id is null and a.estado = 'activo')
  $function$;

-- reemplaza: identidad.responder_pedido(uuid,uuid,boolean,uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.responder_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_sesion uuid, p_secreto_cifrado text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_app record;
  v_acceso uuid;
  v_hacia text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Solo la persona del pedido, con su cuenta abierta y sin negocio, responde a un pedido de acceso' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Responder a un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_cuenta::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('pedido', p_pedido, 'acepta', p_acepta, 'responde', true));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_cuenta and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'responder' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de esta persona: para otra, no existe.
  select p.sistema_destino, p.rol_dado into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.cuenta_id = v_cuenta;
  if not found then
    raise exception 'El pedido no existe para esta persona' using errcode = 'CV107';
  end if;
  -- Los candados, siempre en este orden: la persona y luego la pareja persona-destino.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_cuenta::text || '|' || v_pedido.sistema_destino, 0));
  -- Luego el candado de aviso del rol dado, antes que la fila del pedido: el disparador del catálogo toma el
  -- exclusivo del rol y después actualiza esos pedidos, así que el orden es el mismo y no se interbloquean.
  if v_pedido.rol_dado is not null then
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || v_pedido.rol_dado, 0));
  end if;
  select p.sistema_origen, p.sistema_destino, p.situacion, p.vence_en, p.rol_dado into v_pedido
    from control.pedido_de_acceso p where p.id = p_pedido and p.cuenta_id = v_cuenta for update;
  if v_pedido.situacion <> 'pendiente_persona' then
    raise exception 'El pedido ya no espera su respuesta' using errcode = 'CV108';
  end if;
  -- Con la hora del reloj y no la del inicio de la transacción: la respuesta pudo esperar un candado.
  if v_pedido.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if not p_acepta then
    v_hacia := 'rechazado_persona';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  else
    -- Lo que pudo cambiar desde que se pidió y se decidió.
    if not exists (select 1 from control.cuenta c where c.id = v_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    -- Su acceso en el origen, a la hora del reloj: pudo terminar mientras la respuesta esperaba un candado.
    if not exists (select 1 from control.equipo_coddvisor e
                   join control.sistema_del_equipo s on s.codigo = e.sistema
                   where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_origen
                     and e.estado = 'activo' and s.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.clock_timestamp()
                     and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)) then
      raise exception 'La persona ya no tiene su acceso en el sistema desde donde se pidió' using errcode = 'CV101';
    end if;
    if identidad.es_del_equipo_en(v_cuenta, v_pedido.sistema_destino) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- El segundo paso: con su app, el código de esta sesión; sin ella, la anota ahora.
    select * into v_app from identidad.mi_segundo_paso();
    if v_app.situacion = 'activo' then
      if v_app.bloqueada then
        raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
      end if;
      if not identidad.segundo_paso_vigente(p_sesion) then
        raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
      end if;
    elsif v_app.situacion = 'pendiente' then
      -- Una app anotada y sin confirmar no se reemplaza al aceptar: antes se confirma con su código.
      raise exception 'Confirme primero su app de códigos con un código' using errcode = 'CV112';
    else
      if p_secreto_cifrado is null or p_secreto_cifrado !~ '[^[:space:]]' then
        raise exception 'Para aceptar, anote primero su app de códigos' using errcode = 'CV111';
      end if;
      perform identidad.anotar_mi_segundo_paso(p_secreto_cifrado);
    end if;
    -- El rol que eligió el destino tiene que regir todavía (su candado de aviso ya se tomó arriba).
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = v_pedido.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_pedido.sistema_destino or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol ya no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_acceso := nucleo.uuid_nuevo();
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
      values (v_acceso, v_cuenta, v_pedido.rol_dado, pg_catalog.now(), v_pedido.sistema_destino, 'pedido', p_pedido);
    v_hacia := 'aceptado';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), acceso_id = v_acceso
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'respuesta_persona', v_cuenta, v_cuenta, v_pedido.sistema_destino, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, 'responder', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$function$;

-- reemplaza: identidad.revisar_rol_que_doy(uuid,text,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.revisar_rol_que_doy(p_actor uuid, p_rol text, p_local uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_rol identidad.rol;
begin
  select * into v_rol from identidad.rol r where r.codigo = p_rol and r.estado = 'activo';
  if not found then
    raise exception 'El rol % no existe', p_rol using errcode = '22023';
  end if;
  -- Un rol de un local pide su local; uno de todo el negocio no lleva local.
  if (v_rol.alcance = 'local') <> (p_local is not null) then
    raise exception 'El rol % % lleva local', p_rol, case when v_rol.alcance = 'local' then 'sí' else 'no' end
      using errcode = '22023';
  end if;
  if p_local is not null and not exists (select 1 from nucleo.establecimiento l
                                         where l.tenant_id = nucleo.tenant_actual() and l.id = p_local and l.estado = 'activo') then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from identidad.asignacion a
                 join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                 where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo') then
    raise exception 'Quien actúa no da el rol %', p_rol using errcode = 'CV087';
  end if;
  if v_rol.es_solo_del_principal and not identidad.es_principal(p_actor) then
    raise exception 'Solo el dueño principal da el rol %', p_rol using errcode = 'CV089';
  end if;
end
$function$;

-- reemplaza: identidad.revisar_sobre(uuid,identidad.membresia). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.revisar_sobre(p_actor uuid, p_membresia identidad.membresia)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_asignacion record;
begin
  if p_membresia.id = p_actor then
    raise exception 'Nadie cambia su propia membresía por esta puerta' using errcode = 'CV092';
  end if;
  -- El principal se cede, no se suspende ni se le quita el rol (RF-NEG-04).
  if p_membresia.es_principal then
    raise exception 'Al dueño principal no se le toca por esta puerta' using errcode = 'CV089';
  end if;
  for v_asignacion in
    select a.establecimiento_id, r.es_solo_del_principal from identidad.asignacion a
    join identidad.rol r on r.codigo = a.rol_codigo
    where a.tenant_id = p_membresia.tenant_id and a.membresia_id = p_membresia.id and a.estado = 'activo'
  loop
    if v_asignacion.es_solo_del_principal and not identidad.es_principal(p_actor) then
      raise exception 'Solo el dueño principal toca a otro dueño' using errcode = 'CV089';
    end if;
    if v_asignacion.establecimiento_id is null then
      if not identidad.tiene_permiso_en_todo('identidad.administrar') then
        raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
      end if;
    elsif not identidad.tiene_permiso('identidad.administrar', v_asignacion.establecimiento_id) then
      raise exception 'Ese integrante no existe para esta cuenta' using errcode = 'CV043';
    end if;
  end loop;
end
$function$;

-- reemplaza: identidad.roles_que_doy(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.roles_que_doy()
 RETURNS TABLE(codigo text, clave text, alcance text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_actor uuid := identidad.membresia_vigente();
begin
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select r.codigo, r.clave_de_texto, r.alcance
    from identidad.rol r
    where r.estado = 'activo'
      and (not r.es_solo_del_principal or identidad.es_principal(v_actor))
      and exists (select 1 from identidad.asignacion a
                  join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = r.codigo
                    and q.estado = 'activo'
                  where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = v_actor and a.estado = 'activo')
    order by r.orden, r.codigo;
end
$function$;

-- reemplaza: identidad.tiene_permiso(text,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.tiene_permiso(p_permiso text, p_establecimiento uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (p_establecimiento is null or not pr.es_solo_de_su_local or a.establecimiento_id is null
             or a.establecimiento_id = p_establecimiento))
  $function$;

-- reemplaza: identidad.tiene_permiso_en_todo(text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.tiene_permiso_en_todo(p_permiso text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (not pr.es_solo_de_su_local or a.establecimiento_id is null))
  $function$;

-- reemplaza: identidad.ver_invitacion(uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function identidad.ver_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS TABLE(negocio text, rol_codigo text, rol_clave text, local text, vence_en timestamp with time zone, situacion text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_negocio text;
  v_rol_clave text;
  v_local text;
  v_situacion text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Ver una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  -- Se abre el negocio de la invitación solo para mirarla, y se cierra antes de entregar.
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo';
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    v_situacion := 'aceptada';
  elsif v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.now() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  elsif v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta) then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  else
    v_situacion := 'pendiente';
  end if;
  select t.nombre into v_negocio from nucleo.tenant t where t.id = p_negocio;
  select r.clave_de_texto into v_rol_clave from identidad.rol r where r.codigo = v_invitacion.rol_codigo;
  select l.nombre into v_local from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = v_invitacion.establecimiento_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return query select v_negocio, v_invitacion.rol_codigo, v_rol_clave, v_local, v_invitacion.vence_en, v_situacion;
end
$function$;

-- reemplaza: tesoreria.agregar_medio(uuid,integer,text,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.agregar_medio(p_op_id uuid, p_version integer, p_nombre text, p_destino text)
 RETURNS TABLE(id uuid, version integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'nombre', p_nombre, 'destino', p_destino);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'agregar', p_version, v_pedido);
  v_id uuid := nucleo.uuid_nuevo();
  v_nombre text;
begin
  if v_hecha is not null then
    return query select (v_hecha -> 'medios' ->> 0)::uuid, (v_hecha ->> 'version')::integer;
    return;
  end if;
  perform tesoreria.revisar_destino(p_destino);
  v_nombre := tesoreria.revisar_nombre(p_nombre, null);
  -- Al final de los que hay, en la moneda del que siempre está.
  insert into tesoreria.medio_de_cobro (tenant_id, id, nombre, orden, destino, moneda_codigo, moneda_decimales)
    select m.tenant_id, v_id, v_nombre,
           (select pg_catalog.max(o.orden) + 1 from tesoreria.medio_de_cobro o
             where o.tenant_id = m.tenant_id and o.estado <> 'eliminado'),
           p_destino, m.moneda_codigo, m.moneda_decimales
      from tesoreria.medio_de_cobro m
     where m.tenant_id = nucleo.tenant_actual() and m.esta_siempre;
  return query select v_id, tesoreria.terminar_cambio(p_op_id, 'agregar', v_pedido, array[v_id]);
end
$function$;

-- reemplaza: tesoreria.apagar_medio(uuid,integer,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.apagar_medio(p_op_id uuid, p_version integer, p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'apagar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.esta_siempre then
    raise exception 'Este medio de cobro siempre está: no se apaga' using errcode = 'CV122';
  end if;
  if v_medio.estado = 'inactivo' then
    return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, '{}');
  end if;
  update tesoreria.medio_de_cobro m set estado = 'inactivo' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'apagar', v_pedido, array[p_id]);
end
$function$;

-- reemplaza: tesoreria.eliminar_medio(uuid,integer,uuid). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.eliminar_medio(p_op_id uuid, p_version integer, p_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'eliminar', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.esta_siempre then
    raise exception 'Este medio de cobro siempre está: no se elimina' using errcode = 'CV122';
  end if;
  -- Si alguien lo está estrenando, aquí se espera a que termine; y quien llegue
  -- después a usarlo espera a este cambio (marcar_medio_usado).
  perform 1 from tesoreria.medio_de_cobro m
    where m.tenant_id = v_medio.tenant_id and m.id = p_id for update;
  if exists (select 1 from tesoreria.uso_de_medio u where u.tenant_id = v_medio.tenant_id and u.medio_id = p_id) then
    raise exception 'Este medio de cobro ya se usó: se apaga, no se elimina' using errcode = 'CV123';
  end if;
  update tesoreria.medio_de_cobro m set estado = 'eliminado' where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'eliminar', v_pedido, array[p_id]);
end
$function$;

-- reemplaza: tesoreria.medios(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.medios()
 RETURNS TABLE(id uuid, nombre text, destino text, orden integer, prendido boolean, siempre_esta boolean, da_vuelto boolean, version integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select m.id, m.nombre, m.destino, m.orden, m.estado = 'activo', m.esta_siempre, m.permite_vuelto, v.version
      from tesoreria.medio_de_cobro m
      join tesoreria.version_de_medios v on v.tenant_id = m.tenant_id
     where m.tenant_id = nucleo.tenant_actual() and m.estado <> 'eliminado'
     order by m.orden, m.id;
end
$function$;

-- reemplaza: tesoreria.mover_medio(uuid,integer,uuid,text). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.mover_medio(p_op_id uuid, p_version integer, p_id uuid, p_destino text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido jsonb := pg_catalog.jsonb_build_object('version', p_version, 'medio', p_id, 'destino', p_destino);
  v_hecha jsonb := tesoreria.empezar_cambio(p_op_id, 'mover', p_version, v_pedido);
  v_medio tesoreria.medio_de_cobro;
begin
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform tesoreria.revisar_destino(p_destino);
  v_medio := tesoreria.trabar_medio(p_id);
  if v_medio.destino = p_destino then
    return tesoreria.terminar_cambio(p_op_id, 'mover', v_pedido, '{}');
  end if;
  if v_medio.esta_siempre then
    raise exception 'El dinero de este medio de cobro cae siempre en la caja' using errcode = 'CV122';
  end if;
  update tesoreria.medio_de_cobro m set destino = p_destino where m.tenant_id = v_medio.tenant_id and m.id = p_id;
  return tesoreria.terminar_cambio(p_op_id, 'mover', v_pedido, array[p_id]);
end
$function$;

-- reemplaza: tesoreria.revisar_medios_de_fabrica(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.revisar_medios_de_fabrica()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_desde timestamptz;
begin
  if not exists (select 1 from configuracion.plan p where p.codigo = new.plan_codigo) then
    raise exception 'El plan % no existe', new.plan_codigo using errcode = '23503';
  end if;
  for v_desde in
    select distinct f.vigente_desde from tesoreria.medio_de_fabrica f
     where f.pais_codigo = new.pais_codigo and f.plan_codigo = new.plan_codigo
  loop
    if (select count(*) from tesoreria.medios_de_fabrica_de(new.pais_codigo, new.plan_codigo, v_desde) m
         where m.esta_siempre) <> 1 then
      raise exception 'Desde %, el plan % de % no trae exactamente un medio que dé vuelto y caiga en la caja',
        v_desde, new.plan_codigo, new.pais_codigo using errcode = 'CV124';
    end if;
  end loop;
  return null;
end
$function$;

-- reemplaza: tesoreria.sembrar_medios(). Mismo cuerpo, con los nombres de columna nuevos.
create or replace function tesoreria.sembrar_medios()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pais text;
  v_plan text;
  v_de_fabrica text;
  v_version integer;
  v_medios uuid[];
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  -- Se llama cada vez que alguien entra al negocio: si ya tiene sus medios, no
  -- espera a quien los esté cambiando.
  select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant;
  if found then
    return v_version;
  end if;
  perform tesoreria.revisar_aislamiento();
  -- Dos siembras a la vez: la segunda espera aquí, y después no hace nada.
  insert into tesoreria.version_de_medios (tenant_id, id) values (v_tenant, nucleo.uuid_nuevo())
    on conflict (tenant_id) do nothing returning version into v_version;
  if v_version is null then
    select v.version into v_version from tesoreria.version_de_medios v where v.tenant_id = v_tenant;
    return v_version;
  end if;

  select e.pais_codigo into v_pais from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  select p.codigo, p.de_fabrica into v_plan, v_de_fabrica from configuracion.plan_vigente() p;
  if not exists (select 1 from tesoreria.medios_de_fabrica_de(v_pais, v_plan, pg_catalog.now())) then
    v_plan := v_de_fabrica;
  end if;

  with nacidos as (
    insert into tesoreria.medio_de_cobro
      (tenant_id, id, nombre, orden, destino, esta_siempre, permite_vuelto, requiere_numero_de_operacion,
       por_confirmar_desde, moneda_codigo, moneda_decimales)
    select v_tenant, nucleo.uuid_nuevo(), f.nombre, pg_catalog.row_number() over (order by f.orden, f.nombre),
           f.destino, f.esta_siempre, f.permite_vuelto, f.requiere_numero_de_operacion, f.por_confirmar_desde,
           f.moneda_codigo, f.moneda_decimales
      from tesoreria.medios_de_fabrica_de(v_pais, v_plan, pg_catalog.now()) f
    returning id
  )
  select pg_catalog.array_agg(n.id) into v_medios from nacidos n;
  if v_medios is null then
    raise exception 'El país % no trae medios de cobro de fábrica', v_pais using errcode = 'CV125';
  end if;
  perform tesoreria.anotar_en_el_libro('sembrar', v_version, v_medios);
  return v_version;
end
$function$;
