-- La foto del esquema portero: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema portero: La única puerta que abre un negocio o una persona en una transacción, firmada por el servidor con su llave.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_puertas_nucleo: USAGE

-- Abre a la persona del equipo de Coddvisor en Talento, el sistema que siempre abrió este portero, con la llave del servidor de Talento. Con la llave de otro sistema no abre nada. Para otro sistema, portero.abrir_equipo_de.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION portero.abrir_equipo(p_llave text, p_cuenta uuid, p_sesion uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  return portero.abrir_equipo_de(p_llave, p_cuenta, p_sesion, 'talento');
end
$function$
;

-- Abre a la persona del equipo de Coddvisor en el sistema de la llave, sin abrir ningún negocio, si el sistema pedido es ese, si hoy tiene su acceso en él y si esta sesión nació con Google: con un código o con una contraseña, o sin decir cómo nació, no abre ninguna parte, ni con el código de su app (RF-TAL-55). Firma qué partes del panel quedan abiertas: todas, si dio el código de su app en esta sesión y sigue vigente; si no, solo las que su entrada abre sin el código (identidad.partes_de_la_entrada). Firma el sistema con la persona, y antes el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene (CV148). Si ninguna parte queda abierta, no abre nada y devuelve falso: la llave de un servidor no abre al equipo en otro sistema. El sistema lo pone la aplicación, nunca la solicitud.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_sistema_de_la_llave text := portero.sistema_de_la_llave(p_llave);
  v_con_codigo boolean;
  v_partes text[] := '{}';
begin
  perform nucleo.firmar_sistema(v_sistema_de_la_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  perform nucleo.firmar_equipo_de(null, null);
  perform nucleo.firmar_partes_del_equipo(null, false, null);
  if p_sistema is distinct from v_sistema_de_la_llave
     or not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo_en(p_cuenta, p_sistema)
     -- Antes que el código y que las partes: ninguna de las dos vías abre una
     -- sesión que no nació con Google (RF-TAL-55).
     or not exists (select 1 from control.sesion s
                    where s.id = p_sesion and s.cuenta_id = p_cuenta and s.entro_con = 'google') then
    return false;
  end if;
  v_con_codigo := exists (select 1 from control.segundo_paso_dado d
                          join control.sesion s on s.id = d.sesion_id
                          where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                            and d.vence_en > pg_catalog.now()
                            and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now());
  if not v_con_codigo then
    v_partes := coalesce(identidad.partes_de_la_entrada(p_cuenta, p_sesion, p_sistema), '{}');
    if pg_catalog.cardinality(v_partes) = 0 then
      return false;
    end if;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  perform nucleo.firmar_equipo_de(p_cuenta, p_sistema);
  perform nucleo.firmar_partes_del_equipo(p_cuenta, v_con_codigo, v_partes);
  return true;
end
$function$
;

-- Abre el negocio en la transacción si la cuenta tiene en este momento una membresía activa en él y, con la llave de un sistema que pide acceso, si el negocio tiene hoy ese sistema. Firma el sistema de la llave. Si no, no abre nada y devuelve falso: el pedido responde 404.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION portero.abrir_negocio(p_llave text, p_cuenta uuid, p_tenant uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_sistema text := portero.sistema_de_la_llave(p_llave);
begin
  perform nucleo.firmar_sistema(v_sistema);
  if p_tenant is null or not exists (select 1 from control.cuenta c
                 where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not nucleo.negocio_con_el_sistema(p_tenant, v_sistema) then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  -- Se abre para mirar, con la seguridad por fila de ese negocio, y se cierra
  -- si la membresía no está vigente en este momento.
  perform nucleo.firmar_contexto(p_tenant, p_cuenta);
  if not exists (select 1 from identidad.membresia m
                 join nucleo.tenant t on t.id = m.tenant_id
                 where m.tenant_id = p_tenant and m.cuenta_id = p_cuenta
                   and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  return true;
end
$function$
;

-- Abre la cuenta en la transacción, sin abrir ningún negocio: para lo propio de una persona. Firma el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene. Falso si la cuenta no está activa.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION portero.abrir_persona(p_llave text, p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform nucleo.firmar_sistema(portero.sistema_de_la_llave(p_llave));
  if not exists (select 1 from control.cuenta c
                 where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    perform nucleo.firmar_contexto(null, null);
    return false;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  return true;
end
$function$
;

-- Anota el resumen de la llave del servidor de Talento. Solo la ejecuta quien despliega (HAB-06), nunca la aplicación. Para otro sistema, portero.poner_llave_de.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION portero.poner_llave(p_resumen text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select portero.poner_llave_de(p_resumen, 'talento')
  $function$
;

-- Anota el resumen de la llave del servidor de un sistema. Solo la ejecuta quien despliega (HAB-06), nunca la aplicación.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION portero.poner_llave_de(p_resumen text, p_sistema text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into control.llave_del_portero (id, resumen, sistema_codigo)
      values (nucleo.uuid_nuevo(), pg_catalog.lower(p_resumen), p_sistema)
  $function$
;

-- Frena (CV035) si la llave no es una vigente del servidor. La usan solo las puertas del portero.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION portero.revisar_llave(p_llave text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_llave is null or not exists (
      select 1 from control.llave_del_portero l
      where l.estado = 'activo'
        and l.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_llave, 'UTF8')), 'hex')
        and l.vigente_desde <= pg_catalog.now()
        and (l.vigente_hasta is null or pg_catalog.now() < l.vigente_hasta)) then
    raise exception 'La llave del portero no es la del servidor' using errcode = 'CV035';
  end if;
end
$function$
;

-- El sistema de una llave vigente del servidor. Si la llave no es una vigente, CV035. La usa el portero para saber si exige el acceso del negocio, y el servidor al arrancar, para no arrancar con la llave de otro sistema.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION portero.sistema_de_la_llave(p_llave text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_sistema text;
begin
  select l.sistema_codigo into v_sistema
    from control.llave_del_portero l
   where l.estado = 'activo'
     and l.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_llave, 'UTF8')), 'hex')
     and l.vigente_desde <= pg_catalog.now()
     and (l.vigente_hasta is null or pg_catalog.now() < l.vigente_hasta)
   limit 1;
  if v_sistema is null then
    raise exception 'La llave del portero no es la del servidor' using errcode = 'CV035';
  end if;
  return v_sistema;
end
$function$
;
