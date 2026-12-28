-- Las piezas que comparten las puertas de la lista del equipo de Coddvisor
-- (RF-TAL-52, RF-NEG-15; R44 de Talento, T5).
--
--   * identidad.exigir_codigo_del_equipo(paso): el único lugar que gasta el código
--     de la app de quien da un acceso. No alcanza con el que dio al entrar, que vale
--     12 horas: el código es de ese momento y sirve una vez. El servidor lo compara
--     con la clave de la app y manda el paso; la base no deja usar dos veces el
--     mismo. «Estrenar el segundo paso» usa esta misma función, con esta firma.
--   * identidad.enlace_al_equipo(invitación, envío): el enlace sale de una firma con
--     el secreto de la base. No se guarda: la invitación tiene solo su resumen.
--   * identidad.revisar_quien_suma(): quién puede invitar, enviar otra vez, cambiar un
--     rol y devolver el acceso. Mientras ningún rol tenga la parte, nadie.
--   * identidad.operacion_del_equipo_hecha y identidad.anotar_operacion_del_equipo:
--     repetir un pedido con su op_id da lo mismo, como en los pedidos de acceso.
--   * identidad.puede_dar_accesos mira también la parte nueva: a quien suma gente, la
--     espera de su app le corre desde que la tiene.
--
-- Ninguna es una puerta: las llaman solo las puertas de identidad.
-- Va en la base pública, donde vive la espera de la app (BD-15, regla 6).
-- Errores propios: ninguno (usa CV051, CV052, CV053, CV055, CV056, CV088, CV360 y CV361).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.revisar_quien_suma() returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is null
     or not identidad.equipo_puede('sumar_al_equipo') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que suma gente, da un acceso en este sistema' using errcode = 'CV052';
  end if;
end
$$;
comment on function identidad.revisar_quien_suma() is 'Nada si la persona del equipo abierta por el portero tiene hoy, en su sistema, un rol con la parte sumar_al_equipo; si no, CV052. Mientras ningún rol la tenga, nadie invita, cambia un rol ni devuelve un acceso (RF-TAL-52).';
revoke execute on function identidad.revisar_quien_suma() from public;
grant execute on function identidad.revisar_quien_suma() to coddvisor_puertas_identidad;

create function identidad.exigir_codigo_del_equipo(p_paso bigint) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null then
    raise exception 'El código es de una persona del equipo, abierta por el portero' using errcode = 'CV052';
  end if;
  if p_paso is null then
    raise exception 'Falta el código de la app' using errcode = 'CV088';
  end if;
  -- Entero, y no compartido: dos accesos con el mismo código van en fila, y el segundo lo ve usado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  perform identidad.exigir_app_que_vale(v_cuenta);
  if (identidad.app_de(v_cuenta)).bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  update control.segundo_paso s set ultimo_paso = p_paso, intentos_fallidos = 0
    where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.ultimo_paso < p_paso;
  if not found then
    raise exception 'Ese código ya se usó' using errcode = 'CV053';
  end if;
end
$$;
comment on function identidad.exigir_codigo_del_equipo(bigint) is 'Gasta un código nuevo de la app de la persona del equipo abierta por el portero: el paso de 30 segundos que el servidor sacó del código. Sin él, CV088; usado o más viejo que el último, CV053; con la app bloqueada, CV056; sin una app que sirva, CV360, y con una que espera, CV361. Es el único lugar que lo revisa: la llama toda puerta que da un acceso en el equipo (RF-TAL-52, RF-NEG-15). Va al final, después de los demás candados.';
revoke execute on function identidad.exigir_codigo_del_equipo(bigint) from public;
grant execute on function identidad.exigir_codigo_del_equipo(bigint) to coddvisor_puertas_identidad;

create function identidad.enlace_al_equipo(p_invitacion uuid, p_envio integer) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$ select nucleo.firma_del_contexto('identidad.invitacion_al_equipo|' || p_invitacion::text || '|' || p_envio::text) $$;
comment on function identidad.enlace_al_equipo(uuid, integer) is 'La parte secreta del enlace de una invitación al equipo: una firma, con el secreto de la base, de la invitación y su número de envío. No se guarda: el mismo envío da siempre el mismo, y enviarla otra vez, otro (RF-TAL-52). La aplicación no la ejecuta.';
revoke execute on function identidad.enlace_al_equipo(uuid, integer) from public;
grant execute on function identidad.enlace_al_equipo(uuid, integer) to coddvisor_puertas_identidad;

create function identidad.operacion_del_equipo_hecha(p_op_id uuid, p_tipo text, p_huella text) returns jsonb
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
  v_hecha record;
begin
  if p_op_id is null then
    raise exception 'Una operación del equipo pide su op_id' using errcode = '22004';
  end if;
  -- Todas pasan por aquí. Fuera de read committed, quien esperó un candado no ve lo que cambió.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_cuenta::text || '|' || p_op_id::text, 0));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_cuenta and o.op_id = p_op_id;
  if not found then
    return null;
  end if;
  if v_hecha.tipo <> p_tipo or v_hecha.huella <> p_huella then
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  return v_hecha.resultado;
end
$$;
comment on function identidad.operacion_del_equipo_hecha(uuid, text, text) is 'Lo que respondió esa operación de la persona del equipo abierta, si ya se hizo, o nada. Toma su candado: la misma dos veces a la vez va en fila. Con otros datos o de otro tipo, CV051; fuera de read committed, CV055 (RF-TAL-52).';
revoke execute on function identidad.operacion_del_equipo_hecha(uuid, text, text) from public;
grant execute on function identidad.operacion_del_equipo_hecha(uuid, text, text) to coddvisor_puertas_identidad;

create function identidad.anotar_operacion_del_equipo(p_op_id uuid, p_tipo text, p_huella text, p_resultado jsonb) returns void
  language sql
  set search_path = pg_catalog, pg_temp
as $$
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), nucleo.equipo_actual(), p_op_id, p_tipo, p_huella, p_resultado)
$$;
comment on function identidad.anotar_operacion_del_equipo(uuid, text, text, jsonb) is 'Anota una operación hecha de la persona del equipo abierta, con lo que respondió: solo identificadores y fechas (RF-TAL-52).';
revoke execute on function identidad.anotar_operacion_del_equipo(uuid, text, text, jsonb) from public;
grant execute on function identidad.anotar_operacion_del_equipo(uuid, text, text, jsonb) to coddvisor_puertas_identidad;

-- reemplaza: identidad.puede_dar_accesos(uuid) (20270121090000_estrenar_la_app_de_codigos.sql). Mismo cuerpo; cuenta también a quien tiene la parte sumar_al_equipo.
create or replace function identidad.puede_dar_accesos(p_cuenta uuid)
 returns boolean
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_membresia record;
  v_puede boolean := false;
begin
  -- El equipo de Coddvisor, en cualquiera de sus sistemas.
  if exists (select 1 from control.equipo_coddvisor e
             join control.rol_del_equipo r on r.codigo = e.rol_del_equipo and r.estado = 'activo'
             join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo and p.parte in ('accesos', 'sumar_al_equipo') and p.estado = 'activo'
               and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    return true;
  end if;
  -- Un negocio donde su rol lleva un permiso grave. Se abre cada uno solo para
  -- mirar, y al final queda abierto lo que estaba. Con la llave del sistema, uno
  -- que no lo tiene no se abre (CV148): se salta, y se mira al entrar a Talento.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_membresia in
    select m.negocio_id, m.membresia_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and (v_sistema is null or nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema))
     order by m.negocio_id
  loop
    perform nucleo.firmar_contexto(v_membresia.negocio_id, null);
    v_puede := exists (
      select 1 from identidad.asignacion a
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
      join identidad.permiso p on p.codigo = pr.permiso_codigo and p.es_grave and p.estado = 'activo'
      where a.tenant_id = v_membresia.negocio_id and a.membresia_id = v_membresia.membresia_id and a.estado = 'activo');
    exit when v_puede;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_puede;
end
$function$;
comment on function identidad.puede_dar_accesos(uuid) is 'Si la cuenta puede dar accesos hoy: su rol en algún negocio lleva un permiso grave, o administra los accesos del equipo de Coddvisor o suma gente a él. Abre cada negocio solo para mirar y deja abierto el que estaba; con la llave del sistema, solo mira los que lo tienen. La usan las puertas de la app de códigos: la espera corre solo para quien da accesos.';
