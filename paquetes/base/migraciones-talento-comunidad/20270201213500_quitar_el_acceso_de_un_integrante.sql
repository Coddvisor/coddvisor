-- R21 de Talento, solicitud 4, T56 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 38 y decisión 25.
--
-- El núcleo que le quita el acceso a un integrante sale de
-- identidad.cambiar_situacion, para que volver a olvidar haga lo mismo que la
-- puerta sin copiarla. La puerta hace lo mismo que antes.
--
-- Va solo en la base pública porque llena tablas de las cuentas (decisión 22):
-- las tres suman su línea a DERIVA_PERMITIDA.
--
-- Errores propios: ninguno nuevo (22004, 22023, CV057 y CV090).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.cancelar_invitacion_de(p_invitacion uuid) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  update identidad.invitacion set situacion = 'cancelada', correo = null
    where tenant_id = nucleo.tenant_actual() and id = p_invitacion and situacion = 'pendiente' and estado = 'activo';
  if not found then
    return false;
  end if;
  perform identidad.olvidar_correo_de_invitacion(p_invitacion, 'cancelada');
  return true;
end
$$;
comment on function identidad.cancelar_invitacion_de(uuid) is 'El núcleo de cancelar una invitación pendiente del negocio abierto (RF-TAL-16): su enlace ya no sirve, y su correo y el de su alta permitida se vacían. No manda ningún correo. Devuelve si la canceló: una que ya no está pendiente no cambia. No revisa quién lo pide. La aplicación no la ejecuta.';
revoke execute on function identidad.cancelar_invitacion_de(uuid) from public;
grant execute on function identidad.cancelar_invitacion_de(uuid) to coddvisor_puertas_identidad;

create function identidad.quitar_acceso_de(p_negocio uuid, p_membresia uuid, p_hacia text) returns text
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_membresia identidad.membresia;
  v_roles integer;
  v_resultado text := 'quitado';
  v_cambiadas integer;
  v_invitacion uuid;
begin
  if p_negocio is null or p_membresia is null or p_hacia is null then
    raise exception 'Quitar el acceso pide el negocio, el integrante y cómo queda' using errcode = '22004';
  end if;
  if p_hacia not in ('suspendida', 'de_baja', 'sin_rol') then
    raise exception 'Quitar el acceso no deja a nadie en %', p_hacia using errcode = '22023';
  end if;
  -- El negocio se abre con la cuenta de quien llamó, si la hay: los sellos dicen
  -- quién lo hizo. Al restaurar una copia no la hay, y quedan como el sistema.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_contexto.cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.id = p_membresia for update;
  if not found then
    raise exception 'El integrante no existe en ese negocio' using errcode = 'CV090';
  end if;
  select pg_catalog.count(*) into v_roles from identidad.asignacion a
    where a.tenant_id = p_negocio and a.membresia_id = p_membresia and a.estado = 'activo';
  -- Solo quita: a quien ya tiene ese acceso o menos, no lo cambia.
  if v_membresia.estado <> 'activo'
     or (p_hacia = 'sin_rol' and v_roles = 0)
     or (p_hacia = 'suspendida' and v_membresia.situacion in ('suspendida', 'de_baja'))
     or (p_hacia = 'de_baja' and v_membresia.situacion = 'de_baja') then
    v_resultado := 'sin_cambio';
  -- El negocio no se queda sin su dueño principal (CV034, RF-NEG-04).
  elsif v_membresia.es_principal then
    v_resultado := 'principal';
  else
    -- Dar de baja también archiva sus roles: si vuelve, vuelve sin ellos.
    if p_hacia in ('sin_rol', 'de_baja') then
      update identidad.asignacion set estado = 'eliminado'
        where tenant_id = p_negocio and membresia_id = p_membresia and estado = 'activo';
      get diagnostics v_cambiadas = row_count;
      if v_cambiadas <> v_roles then
        raise exception 'Quitar los roles cambió % de %', v_cambiadas, v_roles using errcode = 'CV057';
      end if;
    end if;
    if p_hacia in ('suspendida', 'de_baja') then
      update identidad.membresia set situacion = p_hacia where tenant_id = p_negocio and id = p_membresia;
      get diagnostics v_cambiadas = row_count;
      if v_cambiadas <> 1 then
        raise exception 'Quitar el acceso cambió % filas', v_cambiadas using errcode = 'CV057';
      end if;
      -- Ya no da acceso a nadie: sus invitaciones pendientes se cancelan.
      for v_invitacion in
        select i.id from identidad.invitacion i
        where i.tenant_id = p_negocio and i.invito_membresia_id = p_membresia
          and i.situacion = 'pendiente' and i.estado = 'activo'
        order by i.id
        for update
      loop
        perform identidad.cancelar_invitacion_de(v_invitacion);
      end loop;
    end if;
    -- Que el negocio no quede sin dueño y que sus sesiones se acorten se revisa
    -- al confirmar, con el negocio que esté abierto entonces. Quien llamó sin
    -- abrir este no lo vería: se revisa aquí. A la puerta no le cambia nada.
    if v_contexto.tenant is distinct from p_negocio then
      set constraints identidad.sin_principal, identidad.acortar_sesiones immediate;
      set constraints identidad.sin_principal, identidad.acortar_sesiones deferred;
    end if;
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_resultado;
end
$$;
comment on function identidad.quitar_acceso_de(uuid, uuid, text) is 'El núcleo de quitarle el acceso a un integrante (RF-TAL-16, RF-TAL-18): queda suspendida, de_baja (sin sus roles) o sin_rol. Suspender y dar de baja cancelan, sin correo, las invitaciones pendientes que mandó. Devuelve quitado; sin_cambio, si ya tenía ese acceso o menos; o principal, si es el dueño principal del negocio, a quien no toca. Toma el candado de los integrantes, abre el negocio con la cuenta de quien llamó y vuelve a su contexto. Uno que no existe, CV090. No revisa quién lo pide: eso lo hace identidad.cambiar_situacion. La aplicación no la ejecuta.';
select nucleo.preparar_puerta('identidad.quitar_acceso_de(uuid, uuid, text)');
grant execute on function identidad.quitar_acceso_de(uuid, uuid, text) to coddvisor_puertas_empleo;

-- reemplaza: identidad.cambiar_situacion(uuid, uuid, uuid, integer, text), de migraciones/20261212090000_integrantes.sql.
-- Suspender y dar de baja llaman al núcleo de arriba. Hace lo mismo que antes.
create or replace function identidad.cambiar_situacion(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_hacia text)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_membresia identidad.membresia;
  v_version integer;
  v_da_acceso boolean := p_hacia = 'activa';
begin
  perform identidad.revisar_contexto();
  if p_hacia is null or p_hacia not in ('activa', 'suspendida', 'de_baja') then
    raise exception 'La situación % no existe', p_hacia using errcode = '22023';
  end if;
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'membresia', p_membresia, 'version', p_version, 'hacia', p_hacia));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_situacion', v_huella);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.id = p_membresia and m.estado = 'activo' for update;
  -- Suspender y dar de baja quitan acceso: no piden el segundo paso, para que
  -- se pueda en una emergencia. Reactivar lo da: lo pide.
  v_actor := identidad.exigir_permiso('identidad.administrar', null, false, p_sesion, v_da_acceso);
  if v_membresia.id is null then
    raise exception 'El integrante no existe para esta cuenta' using errcode = 'CV090';
  end if;
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform identidad.revisar_sobre(v_actor, v_membresia);
  -- De baja no se vuelve por esta puerta: se le invita otra vez, con su correo
  -- y el rol que se le dé (talento.integrantes.baja_texto).
  if v_membresia.situacion = 'de_baja' then
    raise exception 'A quien está de baja se lo vuelve a invitar' using errcode = 'CV092', detail = 'de_baja';
  end if;
  if p_version is distinct from v_membresia.version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  if (v_membresia.situacion, p_hacia) not in (('activa', 'suspendida'), ('activa', 'de_baja'),
      ('suspendida', 'activa'), ('suspendida', 'de_baja')) then
    raise exception 'De % no se pasa a %', v_membresia.situacion, p_hacia using errcode = 'CV092';
  end if;
  if v_da_acceso then
    perform identidad.revisar_tope(1);
    update identidad.membresia set situacion = p_hacia where tenant_id = v_tenant and id = p_membresia;
  elsif identidad.quitar_acceso_de(v_tenant, p_membresia, p_hacia) <> 'quitado' then
    raise exception 'De % no se pasa a %', v_membresia.situacion, p_hacia using errcode = 'CV092';
  end if;
  select m.version into v_version from identidad.membresia m where m.tenant_id = v_tenant and m.id = p_membresia;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_situacion', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$$;
