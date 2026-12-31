-- Dejar un negocio (R53 de Talento, T11; RF-TAL-60, RF-TAL-18). Quien trabaja
-- en un negocio, activo o suspendido, sale cuando quiere, sin esperar a que le
-- den la baja: su cuenta vuelve a ser de quien busca trabajo.
--
-- Va solo en la base pública porque usa identidad.quitar_acceso_de, que llena
-- tablas de las cuentas (regla 6 de 02).
--
-- Errores propios:
--   CV483  la dueña principal no deja su negocio.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.mis_lugares()
returns table (negocio_id uuid, nombre text, situacion text, es_principal boolean, version integer, roles text[])
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_negocio uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Dónde trabaja se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_cuenta and m.estado = 'activo' and m.estado_de_la_membresia = 'activo'
       and m.situacion_de_la_membresia in ('activa', 'suspendida')
     order by m.negocio_id
  loop
    -- Con la llave de un sistema no se abre un negocio que no lo tiene (CV148).
    continue when v_sistema is not null and not nucleo.negocio_con_el_sistema(v_negocio, v_sistema);
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    return query
      select t.id, t.nombre, m.situacion, m.es_principal, m.version,
             coalesce((select pg_catalog.array_agg(r.clave_de_texto order by r.orden)
                         from identidad.rol r
                        where exists (select 1 from identidad.asignacion a
                                       where a.tenant_id = m.tenant_id and a.membresia_id = m.id
                                         and a.rol_codigo = r.codigo and a.estado = 'activo')),
                      '{}'::text[])
        from identidad.membresia m
        join nucleo.tenant t on t.id = m.tenant_id and t.estado = 'activo'
       where m.tenant_id = v_negocio and m.cuenta_id = v_cuenta and m.estado = 'activo'
         and m.situacion in ('activa', 'suspendida');
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$$;
comment on function identidad.mis_lugares() is 'Los negocios donde trabaja la persona abierta, también donde está suspendida: el nombre, si es la dueña principal, las claves de sus roles y la versión que identidad.dejar_negocio pide (RF-TAL-60). Solo dice lo suyo. A diferencia de identidad.negocios_de_la_cuenta, que es para entrar, esta es para salir.';
select nucleo.preparar_puerta('identidad.mis_lugares()');
grant execute on function identidad.mis_lugares() to coddvisor_app;

create function identidad.dejar_negocio(p_op_id uuid, p_negocio uuid, p_version integer) returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_huella text;
  v_hecha jsonb;
  v_membresia identidad.membresia;
  v_version integer;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Dejar un negocio se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  if p_op_id is null or p_negocio is null or p_version is null then
    raise exception 'Dejar un negocio pide su op_id, el negocio y la versión que vio' using errcode = '22004';
  end if;
  -- Donde nunca estuvo responde lo mismo que un negocio que no existe, y sin
  -- trabar nada de él.
  if (v_sistema is not null and not nucleo.negocio_con_el_sistema(p_negocio, v_sistema))
     or not exists (select 1 from control.membresia_de_cuenta m
                     where m.cuenta_id = v_cuenta and m.negocio_id = p_negocio) then
    raise exception 'La cuenta no es de ese negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  -- El de la persona, después del de los integrantes, como al suspender o dar de
  -- baja, para no trabarse con la dueña que le da la baja a la vez. Sin esperar:
  -- si está ocupada, 55P03, «intente de nuevo», y el negocio no espera por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', v_cuenta, 'version', p_version));
  v_hecha := identidad.operacion_hecha(p_op_id, 'dejar_negocio', v_huella);
  if v_hecha is not null then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return (v_hecha ->> 'version')::integer;
  end if;
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado = 'activo' for update;
  if not found then
    raise exception 'La cuenta no es de ese negocio' using errcode = 'CV090';
  end if;
  -- Ya no está: es lo que pidió. No hay nada que hacer ni que anotar.
  if v_membresia.situacion = 'de_baja' then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return v_membresia.version;
  end if;
  -- El negocio no se queda sin su dueño principal (RF-NEG-04).
  if v_membresia.es_principal then
    raise exception 'La dueña principal no deja su negocio' using errcode = 'CV483';
  end if;
  -- Lo que vio ya cambió: volver usa la misma fila, y un pedido atrasado no
  -- saca a quien volvió.
  if v_membresia.version <> p_version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  -- Sin este negocio abierto: así el núcleo revisa en el momento que quede su
  -- dueño y que las sesiones se acorten, y no al confirmar, cuando no lo vería.
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  if identidad.quitar_acceso_de(p_negocio, v_membresia.id, 'de_baja') <> 'quitado' then
    raise exception 'No se pudo dejar el negocio' using errcode = 'CV057';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select m.version into v_version from identidad.membresia m where m.tenant_id = p_negocio and m.id = v_membresia.id;
  perform identidad.anotar_operacion(p_op_id, 'dejar_negocio', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_version;
end
$$;
comment on function identidad.dejar_negocio(uuid, uuid, integer) is 'La persona abierta deja de trabajar en ese negocio, activa o suspendida (RF-TAL-60, RF-TAL-18): queda de baja, sin sus roles, y se cancelan las invitaciones que mandó. Va sobre la versión que vio (CV057): un pedido atrasado no saca a quien volvió. Repetido con su op_id, o si ya está de baja, responde lo mismo. La dueña principal no puede (CV483). De un negocio donde nunca estuvo, CV090, igual que si no existe. Si la persona está ocupada en otra operación, 55P03, sin esperarla. Devuelve la versión en que quedó. No pide permiso ni segundo paso: solo quita lo suyo.';
select nucleo.preparar_puerta('identidad.dejar_negocio(uuid, uuid, integer)');
grant execute on function identidad.dejar_negocio(uuid, uuid, integer) to coddvisor_app;
