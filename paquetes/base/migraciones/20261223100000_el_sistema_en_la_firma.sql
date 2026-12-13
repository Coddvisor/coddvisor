-- La firma del contexto cubre también el sistema firmado (RNF-SEG-01, CV148).
-- Solo agrega, salvo tres funciones que se reemplazan con la misma firma (más
-- abajo, con su marca).
--
-- Lo halló la revisión adversaria de «Entrar con Google». Con la llave de un
-- sistema que pide acceso, nucleo.firmar_contexto no firma un negocio que no
-- lo tiene (CV148). Pero esa revisión corría solo si nucleo.sistema_firmado()
-- no era NULL, y el sistema firmado vive en un ajuste de la transacción
-- (coddvisor.sistema) que la aplicación puede vaciar con set_config. Vacío, la
-- revisión no corría: después de abrir a la persona con la llave del sistema,
-- un SQL colado lo vaciaba y abría un negocio sin el sistema
-- (pruebas/fuga-sistema-borrado.test.ts).
--
-- Dos cambios:
--   * La firma del contexto se calcula sobre el negocio, la cuenta, la marca
--     de la transacción y el sistema firmado, tal cual está. Quien lo vacía o
--     lo cambia después de que el portero abrió deja sin valor el contexto: ya
--     no queda abierta ni la persona, y ninguna puerta sigue (CV036). Falla
--     cerrado. Cuesta una concatenación más por cada nucleo.contexto_firmado
--     (unos 5 a 10 µs por llamada en PGlite, una vez por consulta).
--   * portero.abrir_equipo_de firma el sistema de su llave, como ya lo hacían
--     portero.abrir_persona y portero.abrir_negocio. Revisaba la llave pero no
--     firmaba su sistema: con la llave del sistema, la persona del equipo
--     quedaba abierta sin sistema firmado, y CV148 no corría al abrir un
--     negocio ni en empleo.negocios_del_equipo. Con la llave de Talento nada
--     cambia, porque Talento no pide acceso. Lo halló la revisión de privacidad
--     de esta migración.
-- Así, las tres aperturas del portero firman el sistema antes que el contexto,
-- y nada legítimo cambia por atarlo a la firma.
--
-- Al desplegar: un pedido que el portero abrió antes de que esta migración
-- termine y que sigue después pierde su contexto una vez, porque la firma ya
-- no cuadra. Falla cerrado (404 o CV036), no se pierde ni se filtra nada, y la
-- migración anterior (20261223090000) ya corta esas conexiones.
--
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: nucleo.firmar_contexto(uuid, uuid) (20261222090000_acceso_al_sistema.sql). Misma firma; la firma cubre también el sistema firmado, para que vaciarlo o cambiarlo después deje sin valor el contexto en vez de apagar CV148.
create or replace function nucleo.firmar_contexto(p_tenant uuid, p_cuenta uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_texto text;
  v_sistema text;
begin
  if p_tenant is not null then
    v_sistema := nucleo.sistema_firmado();
    if v_sistema is not null and not nucleo.negocio_con_el_sistema(p_tenant, v_sistema) then
      raise exception 'Con la llave del sistema % no se abre un negocio que no lo tiene', v_sistema using errcode = 'CV148';
    end if;
  end if;
  v_texto := coalesce(p_tenant::text, '') || '|' || coalesce(p_cuenta::text, '') || '|'
    || nucleo.marca_de_transaccion();
  perform pg_catalog.set_config('coddvisor.contexto', v_texto || '|' || nucleo.firma_del_contexto(
    v_texto || '|' || coalesce(pg_catalog.current_setting('coddvisor.sistema', true), '')), true);
end
$$;
comment on function nucleo.firmar_contexto(uuid, uuid) is 'Fija el negocio y la cuenta de la transacción en curso, firmados junto con el sistema firmado. Solo la llama el portero, después de revisar su llave y la membresía; la aplicación no la ejecuta. En una transacción que el portero abrió con la llave de un sistema que pide acceso, un negocio que no lo tiene no se firma (CV148): ninguna puerta lo deja abierto. Vaciar o cambiar después el sistema firmado deja sin valor el contexto.';

-- reemplaza: nucleo.contexto_firmado() (20261207130000_cuentas_y_negocio.sql). Misma firma; la firma cubre también el sistema firmado (coddvisor.sistema), como la calcula nucleo.firmar_contexto. Si alguien lo vació o lo cambió después, el contexto no vale: falla cerrado.
create or replace function nucleo.contexto_firmado(out tenant uuid, out cuenta uuid)
  language plpgsql stable
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_contexto text := pg_catalog.current_setting('coddvisor.contexto', true);
  v_partes text[];
  v_texto text;
begin
  if v_contexto is null or v_contexto = '' then
    return;
  end if;
  v_partes := pg_catalog.string_to_array(v_contexto, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 then
    return;
  end if;
  -- De esta conexión y de esta transacción: copiado de otra, no vale.
  if v_partes[3] is distinct from nucleo.marca_de_transaccion() then
    return;
  end if;
  v_texto := pg_catalog.array_to_string(v_partes[1:3], '|');
  if nucleo.firma_del_contexto(v_texto || '|' || coalesce(pg_catalog.current_setting('coddvisor.sistema', true), ''))
     is distinct from v_partes[4] then
    return;
  end if;
  tenant := nullif(v_partes[1], '')::uuid;
  cuenta := nullif(v_partes[2], '')::uuid;
end
$$;
comment on function nucleo.contexto_firmado() is 'El negocio y la cuenta de la transacción, si su firma cuadra con esta conexión, esta transacción y el sistema firmado. Si no, los dos vacíos: falla cerrado.';

-- reemplaza: portero.abrir_equipo_de(text, uuid, uuid, text) (20261219090000_portero_del_equipo_con_sistema.sql). Misma firma y mismo resultado; además firma el sistema de la llave antes del contexto, para que con la llave de un sistema que pide acceso CV148 corra también para la persona del equipo. portero.sistema_de_la_llave frena con CV035, como portero.revisar_llave, si la llave no es una vigente.
create or replace function portero.abrir_equipo_de(p_llave text, p_cuenta uuid, p_sesion uuid, p_sistema text) returns boolean
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
begin
  perform nucleo.firmar_sistema(portero.sistema_de_la_llave(p_llave));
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
comment on function portero.abrir_equipo_de(text, uuid, uuid, text) is 'Abre a la persona del equipo de Coddvisor en un sistema, sin abrir ningún negocio, si hoy tiene su acceso en ese sistema y dio su segundo paso en esta sesión y sigue vigente. Firma el sistema con la persona, y antes el sistema de la llave: con la de un sistema que pide acceso, ninguna puerta abre después un negocio que no lo tiene (CV148). Si no, no abre nada y devuelve falso. El sistema lo pone la aplicación, nunca la solicitud.';
