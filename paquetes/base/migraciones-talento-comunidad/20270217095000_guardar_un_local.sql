-- R60 de Talento, T3 y T4 (RF-TAL-32, RF-TAL-14, RF-TAL-18, RF-TAL-16). Corregir
-- un local, o sumar uno, desde Mi negocio.
--
-- - No se cambia la dirección ni el distrito con una cita en el local que no pasó:
--   quien la aceptó iría a otro sitio. Lo frena un disparador, para que valga por
--   cualquier puerta. Las llamadas no lo impiden, ni el nombre.
-- - El distrito nuevo pasa a los avisos del local, sin gastar una publicación.
-- - La marca de dirección revisada deja de valer sola: su huella ya no coincide.
--
-- Los candados van en el orden de olvidar un local: la fila del local, el de
-- publicaciones del negocio y los avisos por su id.
--
-- Error propio: CV481, el local tiene una entrevista que todavía no pasó. Usa
-- CV042, CV043, CV044, CV051, CV057, CV400 y CV480.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant execute on function nucleo.nombre_para_comparar(text) to coddvisor_puertas_empleo;

create function empleo.cita_antes_de_mover_el_local() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_hay boolean;
begin
  -- Como en toda regla de empleo sobre el local: vale para una cuenta abierta. El
  -- olvido tiene la suya, que cancela las citas.
  if nucleo.cuenta_actual() is null
     or empleo.huella_de_la_direccion(old.direccion, old.distrito, old.division_territorial)
        = empleo.huella_de_la_direccion(new.direccion, new.distrito, new.division_territorial) then
    return new;
  end if;
  perform nucleo.abrir_puerta('empleo.cita_antes_de_mover_el_local');
  v_hay := exists (select 1 from empleo.entrevista e
                    where e.negocio_id = new.tenant_id and e.establecimiento_id = new.id and e.modalidad = 'en_local'
                      and e.estado = 'activo' and e.situacion in ('propuesta', 'aceptada')
                      and e.inicia_en > pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  if v_hay then
    raise exception 'Hay una entrevista en este local que todavía no pasó' using errcode = 'CV481';
  end if;
  return new;
end
$$;
comment on function empleo.cita_antes_de_mover_el_local() is 'El disparador que frena (CV481) cambiar la dirección o el distrito de un local mientras tenga una entrevista en él, propuesta o aceptada, que no pasó (RF-TAL-32). Cambiar solo mayúsculas o espacios no cuenta. Las llamadas no lo impiden. Olvidar el local no pasa por aquí.';
select nucleo.preparar_puerta('empleo.cita_antes_de_mover_el_local()');
create trigger cita_antes_de_mover before update of direccion, distrito, division_territorial on nucleo.establecimiento
  for each row when (new.olvidado_en is null)
  execute function empleo.cita_antes_de_mover_el_local();

create function empleo.poner_distrito_en_avisos(p_local uuid) returns integer
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_distrito text;
  v_ids uuid[];
  v_contexto record;
begin
  select coalesce(l.distrito, l.division_territorial) into strict v_distrito from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.id = p_local;
  -- Publicado, pausado o cerrado, el aviso no cambia de local: su cara pública es la de
  -- este. También uno vencido o cerrado: quien sigue en curso lo lee. Uno que se está
  -- corrigiendo (borrador) ya puede ser de otro local: cambia al publicarse.
  v_ids := array(select p.id from empleo.aviso_publicado p
                  where p.id in (select a.id from empleo.aviso a
                                  where a.tenant_id = v_tenant and a.establecimiento_id = p_local
                                    and a.situacion in ('publicado', 'pausado', 'cerrado') and a.estado = 'activo')
                    and p.vaciado_en is null and p.distrito is distinct from v_distrito);
  -- Todos los del negocio que otra puerta puede tocar, en el orden de su id, antes de
  -- cambiar el primero: guardar la ficha en el mismo pedido y la carga del padrón los
  -- traban así.
  perform 1 from empleo.aviso_publicado p
    where p.id = any (v_ids)
       or (p.situacion in ('visible', 'pausado')
           and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant))
    order by p.id for no key update;
  -- La cara pública la lee cualquiera, con sus sellos: esta copia sella como el sistema.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  update empleo.aviso_publicado p set distrito = v_distrito where p.id = any (v_ids);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return pg_catalog.cardinality(v_ids);
end
$$;
comment on function empleo.poner_distrito_en_avisos(uuid) is 'Pone el distrito de hoy de un local del negocio abierto en sus avisos publicados, pausados o cerrados, también los vencidos, mientras quede alguien que los lea, y dice cuántos cambió (RF-TAL-32). No gasta una publicación ni mueve su vencimiento ni su versión. Se llama con el candado de las publicaciones del negocio tomado. La aplicación no la ejecuta.';
revoke execute on function empleo.poner_distrito_en_avisos(uuid) from public;
grant execute on function empleo.poner_distrito_en_avisos(uuid) to coddvisor_puertas_empleo;

create function empleo.guardar_local(p_op_id uuid, p_local uuid, p_version integer, p_nombre text, p_direccion text,
  p_distrito text, p_division_territorial text, p_zona_horaria text) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text := empleo.una_linea(p_nombre);
  v_direccion text := empleo.una_linea(p_direccion);
  v_distrito text := nullif(empleo.una_linea(p_distrito), '');
  v_division text := nullif(pg_catalog.btrim(p_division_territorial), '');
  v_huella text;
begin
  perform empleo.revisar_contexto();
  -- El permiso, antes de trabar nada, y otra vez después de esperar.
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio corrige sus locales' using errcode = 'CV044';
  end if;
  if nucleo.nombre_para_comparar(v_nombre) = '' then
    raise exception 'Falta el nombre del local' using errcode = 'CV400', detail = 'local.nombre,vacio';
  end if;
  if nucleo.nombre_para_comparar(v_direccion) = '' then
    raise exception 'Falta la dirección del local' using errcode = 'CV400', detail = 'local.direccion,vacia';
  end if;
  if p_local is null then
    if v_distrito is null and v_division is null then
      raise exception 'Falta el distrito del local' using errcode = 'CV400', detail = 'local.distrito,vacio';
    end if;
    -- El candado antes de la fila nueva, como publicar y corregir el RUC: quien guarda
    -- la ficha en el mismo pedido lo pide después, y se esperarían en círculo.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
    -- Sumar uno es la puerta de siempre, con su op_id.
    return identidad.agregar_local(p_op_id, v_nombre, v_direccion, v_distrito, v_division, p_zona_horaria);
  end if;

  perform 1 from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.id = p_local and l.estado = 'activo' for no key update;
  if not found then
    raise exception 'El local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio corrige sus locales' using errcode = 'CV044';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('local', p_local, 'nombre', v_nombre, 'direccion', v_direccion,
                                                          'distrito', v_distrito, 'division', v_division));
  if empleo.operacion_del_negocio_hecha(p_op_id, 'guardar_local', v_huella) is not null then
    return p_local;
  end if;
  if identidad.corregir_local_de(p_local, p_version, v_nombre, v_direccion, v_distrito, v_division) then
    perform empleo.poner_distrito_en_avisos(p_local);
  end if;
  -- La huella lleva la dirección: solo la última de cada local la conserva.
  update empleo.operacion o set huella = null
   where o.tenant_id = v_tenant and o.tipo = 'guardar_local' and o.resultado_id = p_local and o.huella is not null;
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'guardar_local', p_local, v_huella, null);
  return p_local;
end
$$;
comment on function empleo.guardar_local(uuid, uuid, integer, text, text, text, text, text) is 'La cuenta que administra todo el negocio abierto (CV044) corrige un local suyo, o suma uno si no dice cuál (RF-TAL-32). Corregir va sobre la versión que se vio (CV057); uno ajeno, quitado u olvidado, CV043; un nombre repetido, CV480; mover la dirección o el distrito con una entrevista en el local que no pasó, CV481; un dato vacío, CV400 con su campo. Sin distrito ni código, conserva los que tenía. El distrito nuevo pasa a los avisos del local, sin gastar una publicación. El mismo op_id no lo hace dos veces. Devuelve el id del local.';
select nucleo.preparar_puerta('empleo.guardar_local(uuid, uuid, integer, text, text, text, text, text)');
grant execute on function empleo.guardar_local(uuid, uuid, integer, text, text, text, text, text) to coddvisor_app;

create function empleo.mis_locales() returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  return pg_catalog.jsonb_build_object(
    'puedeCambiar', identidad.administra_el_negocio(),
    'locales', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'id', l.id, 'version', l.version, 'nombre', l.nombre, 'direccion', l.direccion, 'distrito', l.distrito,
        'divisionTerritorial', l.division_territorial) order by l.creado_en, l.id)
      from nucleo.establecimiento l where l.tenant_id = v_tenant and l.estado = 'activo'), '[]'::jsonb));
end
$$;
comment on function empleo.mis_locales() is 'Los locales activos del negocio abierto, del más antiguo al más nuevo, con la versión sobre la que se corrigen y si la cuenta los puede cambiar (RF-TAL-32, RF-TAL-18). Los lee cualquiera de sus integrantes, como hoy. Sin membresía vigente, CV042.';
select nucleo.preparar_puerta('empleo.mis_locales()');
grant execute on function empleo.mis_locales() to coddvisor_app;

create function empleo.vaciar_lo_del_local() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
begin
  update empleo.operacion o set huella = null
   where o.tenant_id = new.tenant_id and o.tipo = 'guardar_local' and o.resultado_id = new.id and o.huella is not null;
  -- De todo aviso del negocio: uno pudo mostrar este local antes de pasar a otro.
  -- Sella como el sistema: la fila la lee la aplicación, y no dice quién borró la dirección.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  update empleo.distrito_anterior_del_aviso h set distrito = null, estado = 'eliminado'
   where h.distrito is not null
     and h.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d
                                   where d.negocio_id = new.tenant_id);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$$;
comment on function empleo.vaciar_lo_del_local() is 'Lo que queda de un local en empleo cuando se olvida (RF-TAL-16): la huella de lo que se corrigió y los distritos que sus avisos mostraron antes. Va además de empleo.al_olvidar_un_local.';
select nucleo.preparar_puerta('empleo.vaciar_lo_del_local()');
create trigger olvidado_sin_rastro after update of olvidado_en on nucleo.establecimiento
  for each row when (old.olvidado_en is null and new.olvidado_en is not null)
  execute function empleo.vaciar_lo_del_local();
alter table nucleo.establecimiento enable always trigger olvidado_sin_rastro;

comment on column empleo.operacion.tipo is 'Qué operación fue: guardar_aviso, publicar_aviso, cerrar_aviso, leer_postulaciones, responder, proponer_entrevista, cancelar_entrevista, contacto, escribir_mensaje, aceptar_terminos, guardar_ficha, cancelar_cambio_de_ficha o guardar_local.';
comment on column empleo.operacion.huella is '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía en las de R2, que comparan su aviso. No lleva secreto: la de un mensaje confirma el texto que el negocio le escribió a la persona a quien lo adivine, la de guardar la ficha, el nombre y la frase que pidió, y la de corregir un local, su nombre y su dirección. La de un mensaje se vacía con la postulación (empleo.vaciar_postulacion); la de la ficha, al guardar otra, al cancelar, al plazo del cambio y al olvidar; la de un local, al corregirlo otra vez y al olvidarlo.';
