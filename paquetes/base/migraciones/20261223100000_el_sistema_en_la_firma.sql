-- La firma del contexto cubre también el sistema firmado (RNF-SEG-01, CV148).
-- Solo agrega, salvo dos funciones que se reemplazan con la misma firma (más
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
-- Ahora la firma del contexto se calcula sobre el negocio, la cuenta, la marca
-- de la transacción y el sistema firmado, tal cual está. Quien lo vacía o lo
-- cambia después de que el portero abrió deja sin valor el contexto: ya no
-- queda abierta ni la persona, y ninguna puerta sigue (CV036). Falla cerrado.
-- El portero firma siempre el sistema antes que el contexto, así que nada
-- legítimo cambia. Cuesta una concatenación más por cada nucleo.contexto_firmado
-- (unos 5 a 10 µs por llamada en PGlite, una vez por consulta).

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
