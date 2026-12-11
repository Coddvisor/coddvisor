-- El portero del equipo con sistema (T7 de
-- arquitectura/funciones/2026-12-10-acceso-entre-sistemas; RF-NEG-12, RF-TAL-06).
-- Se apoya en 20261218090000_acceso_entre_sistemas.sql y solo agrega, salvo tres
-- funciones que se reemplazan con la misma firma (más abajo, con su marca).
--
--   * portero.abrir_equipo_de(llave, cuenta, sesion, sistema): abre a la persona del
--     equipo en un sistema, si hoy tiene su acceso en ese sistema y dio su segundo paso
--     en esta sesión. El sistema queda firmado junto con la persona (nucleo.firmar_equipo_de)
--     y se lee con nucleo.equipo_sistema_actual(); escribirlo a mano o pasarlo a otra
--     transacción no vale. El sistema lo pone la aplicación que monta identidad, nunca la
--     solicitud (decisión 4 del plan).
--   * identidad.es_del_equipo_en(cuenta, sistema): si la cuenta tiene hoy su acceso en ese
--     sistema, que tiene que estar en el catálogo y activo.
--   * La de tres parámetros, portero.abrir_equipo, se queda y abre Talento, que es lo que
--     siempre abrió.
--   * identidad.equipo_puede(parte) y identidad.es_del_equipo(cuenta) miran el acceso del
--     sistema en que se abrió la persona: un rol de otro sistema ya no abre lo de Talento.
--     Esto cierra la brecha que dejó 20261218090000 (la prueba «un rol de otro sistema con la
--     parte «cola» no abre la cola de Talento» deja de ser it.fails).
--
-- Lo que sigue pendiente, de T13: empleo.revisar_equipo(parte) pide además, de forma
-- explícita, un acceso vigente al sistema Talento.
--
-- Errores propios: ninguno nuevo. Quien no puede abrir recibe falso, como antes.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- Lo que las funciones de identidad leen de más: el sistema de cada acceso y el catálogo
-- de sistemas (BD-14: solo las columnas que usan).
-- ---------------------------------------------------------------------------
grant select (sistema) on control.equipo_coddvisor to coddvisor_puertas_identidad;
grant select (codigo, estado) on control.sistema_del_equipo to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- El sistema de la persona abierta, firmado con ella.
-- ---------------------------------------------------------------------------
create function nucleo.firmar_equipo_de(p_cuenta uuid, p_sistema text) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo_sistema|' || coalesce(p_sistema, '') || '|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo_sistema', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$$;
comment on function nucleo.firmar_equipo_de(uuid, text) is 'Fija el sistema en que se abrió a la persona del equipo, firmado con ella y con la transacción. Solo la llama portero.abrir_equipo_de; la aplicación no la ejecuta.';

create function nucleo.equipo_sistema_actual() returns text
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo_sistema', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return null;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 5 or v_partes[2] <> 'equipo_sistema'
     or v_partes[4] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|')) is distinct from v_partes[5] then
    return null;
  end if;
  -- El sistema vale solo para la persona del equipo que abrió el portero.
  if nullif(v_partes[1], '')::uuid is distinct from nucleo.equipo_actual() then
    return null;
  end if;
  return nullif(v_partes[3], '');
end
$$;
comment on function nucleo.equipo_sistema_actual() is 'El sistema en que abrió el portero a la persona del equipo en esta transacción. Sin persona abierta o con la firma rota, NULL: falla cerrado.';
grant execute on function nucleo.equipo_sistema_actual() to coddvisor_app, coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- Si la cuenta tiene hoy su acceso en un sistema.
-- ---------------------------------------------------------------------------
create function identidad.es_del_equipo_en(p_cuenta uuid, p_sistema text) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    select exists (select 1
                   from control.equipo_coddvisor e
                   join control.sistema_del_equipo s on s.codigo = e.sistema
                   where e.cuenta_id = p_cuenta and e.sistema = p_sistema
                     and e.estado = 'activo' and s.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.now()
                     and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta))
  $$;
comment on function identidad.es_del_equipo_en(uuid, text) is 'Si la cuenta tiene hoy su acceso del equipo de Coddvisor en ese sistema, que tiene que estar en el catálogo y activo.';

-- reemplaza: identidad.es_del_equipo(uuid) (20261208110000_equipo_de_coddvisor.sql). Misma firma; ahora es del equipo en el sistema en que se abrió la persona, y sin sistema abierto es falso.
create or replace function identidad.es_del_equipo(p_cuenta uuid) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    select identidad.es_del_equipo_en(p_cuenta, nucleo.equipo_sistema_actual())
  $$;
comment on function identidad.es_del_equipo(uuid) is 'Si la cuenta es hoy del equipo de Coddvisor en el sistema en que se abrió a la persona (control.equipo_coddvisor vigente). Sin sistema abierto, falso.';

-- reemplaza: identidad.equipo_puede(text) (20261217100000_lo_anotado_del_equipo.sql). Misma firma; el acceso que cuenta es el del sistema en que se abrió la persona, y no el de otro sistema.
create or replace function identidad.equipo_puede(p_parte text) returns boolean
  language sql volatile
  security definer
  set search_path = ''
  as $$
    select coalesce((
      select true
      from control.equipo_coddvisor e
      join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
      join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where e.cuenta_id = nucleo.equipo_actual()
        and e.sistema = nucleo.equipo_sistema_actual()
        and e.estado = 'activo'
        and e.vigente_desde <= h.ahora
        and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
        and r.estado = 'activo'
        and r.vigente_desde <= h.ahora
        and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= h.ahora
        and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)
      limit 1
    ), false)
  $$;
comment on function identidad.equipo_puede(text) is 'Si la persona del equipo abierta por el portero tiene, en el sistema en que se abrió y a la hora del reloj, un rol que ve esa parte del panel (cifras, cola, quienes o accesos). Sin persona o sin sistema abiertos, falso: falla cerrado.';

-- ---------------------------------------------------------------------------
-- El portero con sistema, y el de siempre, que abre Talento.
-- ---------------------------------------------------------------------------
create function portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform portero.revisar_llave(p_llave);
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.firmar_equipo(null);
  perform nucleo.firmar_equipo_de(null, null);
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
     or not identidad.es_del_equipo_en(p_cuenta, p_sistema)
     or not exists (select 1 from control.segundo_paso_dado d
                    join control.sesion s on s.id = d.sesion_id
                    where d.cuenta_id = p_cuenta and d.sesion_id = p_sesion and d.estado = 'activo'
                      and d.vence_en > pg_catalog.now()
                      and s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > pg_catalog.now()) then
    return false;
  end if;
  perform nucleo.firmar_contexto(null, p_cuenta);
  perform nucleo.firmar_equipo(p_cuenta);
  perform nucleo.firmar_equipo_de(p_cuenta, p_sistema);
  return true;
end
$$;
comment on function portero.abrir_equipo_de(text, uuid, uuid, text) is 'Abre a la persona del equipo de Coddvisor en un sistema, sin abrir ningún negocio, si hoy tiene su acceso en ese sistema y dio su segundo paso en esta sesión y sigue vigente. Firma el sistema con la persona. Si no, no abre nada y devuelve falso. El sistema lo pone la aplicación, nunca la solicitud.';

-- reemplaza: portero.abrir_equipo(text, uuid, uuid) (20261208110000_equipo_de_coddvisor.sql). Misma firma y mismo resultado para Talento, que es lo que siempre abrió; ahora lo hace por portero.abrir_equipo_de y firma el sistema.
create or replace function portero.abrir_equipo(p_llave text, p_cuenta uuid, p_sesion uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  return portero.abrir_equipo_de(p_llave, p_cuenta, p_sesion, 'talento');
end
$$;
comment on function portero.abrir_equipo(text, uuid, uuid) is 'Abre a la persona del equipo de Coddvisor en Talento, el sistema que siempre abrió este portero. Para otro sistema, portero.abrir_equipo_de.';

-- ---------------------------------------------------------------------------
-- Quién puede ejecutar qué (BD-14): las puertas del núcleo y del portero usan la
-- lectura nueva de identidad; la aplicación solo abre.
-- ---------------------------------------------------------------------------
grant execute on function identidad.es_del_equipo_en(uuid, text) to coddvisor_puertas_nucleo;
select nucleo.preparar_puerta('identidad.es_del_equipo_en(uuid, text)');
select nucleo.preparar_puerta('nucleo.firmar_equipo_de(uuid, text)');
select nucleo.preparar_puerta('nucleo.equipo_sistema_actual()');
select nucleo.preparar_puerta('portero.abrir_equipo_de(text, uuid, uuid, text)');
grant execute on function portero.abrir_equipo_de(text, uuid, uuid, text) to coddvisor_app;
