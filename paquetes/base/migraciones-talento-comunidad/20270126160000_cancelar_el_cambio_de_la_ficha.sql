-- Cancelar el nombre o la frase que esperan al equipo (RF-TAL-54; R46 de Talento,
-- T8). Su texto se vacía al momento: nadie más lo va a leer.
-- Errores propios: ninguno. Usa CV042, CV043, CV044, CV051, CV054 y CV057.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.cancelar_cambio_de_ficha(p_op_id uuid, p_cambio uuid, p_version integer) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cambio control.cambio_de_ficha;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('cambio', p_cambio, 'version', p_version));
begin
  perform empleo.revisar_contexto();
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio cambia su ficha' using errcode = 'CV044';
  end if;
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_cambio_de_ficha', v_huella) is not null then
    return;
  end if;
  select * into v_cambio from control.cambio_de_ficha c
    where c.id = p_cambio and c.negocio_id = v_tenant for update;
  if not found then
    raise exception 'El cambio no existe para ese negocio' using errcode = 'CV043';
  end if;
  if v_cambio.situacion in ('aprobado', 'no_aprobado') then
    raise exception 'El equipo ya resolvió el cambio' using errcode = 'CV054';
  end if;
  if v_cambio.situacion = 'pendiente' then
    -- Otra persona pudo escribir otro en el mismo cambio: se cancela el que se vio.
    if p_version is distinct from (select f.version from empleo.ficha_del_negocio f where f.tenant_id = v_tenant) then
      raise exception 'La ficha cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update control.cambio_de_ficha
       set situacion = 'cancelado', nombre = null, frase = null, resuelto_en = pg_catalog.now(),
           vaciado_en = pg_catalog.now(), estado = 'eliminado'
     where id = v_cambio.id;
    -- La misma versión para toda la ficha: quien la tenía abierta lee que cambió.
    update empleo.ficha_del_negocio set frase = frase where tenant_id = v_tenant;
    perform empleo.vaciar_huellas_de_la_ficha('infinity');
  end if;
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_cambio_de_ficha', p_cambio, v_huella, null);
end
$$;
comment on function empleo.cancelar_cambio_de_ficha(uuid, uuid, integer) is 'Cancela el cambio de nombre o de frase que espera al equipo (RF-TAL-54): su texto se vacía y lo público no cambia. Pide la versión de la ficha que se vio: si otra persona guardó antes, CV057. Cancelar uno ya cancelado da lo mismo; uno que el equipo ya resolvió, CV054; uno de otro negocio, CV043. Solo quien administra todo el negocio (CV044). El mismo op_id no lo hace dos veces.';
select nucleo.preparar_puerta('empleo.cancelar_cambio_de_ficha(uuid, uuid, integer)');
grant execute on function empleo.cancelar_cambio_de_ficha(uuid, uuid, integer) to coddvisor_app;
