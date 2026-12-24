-- R21 de Talento, solicitud 3, T45 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 32.
--
-- Lo que se cierra al borrar la dirección de un local, para decirlo antes de
-- confirmar. Es el contrato que planea R20 («Los locales del negocio»): lo mismo
-- dice qué impide quitar un local y qué trae corregirlo. Solo cuenta.
--
-- Errores propios: ninguno (CV042, CV043 y CV044, los de empleo.revisar_permiso).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.uso_del_local(p_local uuid)
returns table (esta_revisado boolean, avisos_abiertos integer, citas_pendientes integer, postulantes_en_curso integer)
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  if p_local is null then
    raise exception 'El uso de un local pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('identidad.administrar', p_local);
  -- El de otro negocio y el olvidado: para quien pregunta, no existen.
  if not exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = v_tenant and l.id = p_local and l.estado <> 'eliminado') then
    raise exception 'El local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform nucleo.abrir_puerta('empleo.uso_del_local');
  return query
    select empleo.motivo_sin_en_local(v_tenant, p_local) is null,
      -- En revisión, o publicado o pausado sin vencer: lo que RF-TAL-32 llama abierto.
      (select count(*)::integer from empleo.aviso a
        where a.tenant_id = v_tenant and a.establecimiento_id = p_local and a.estado = 'activo'
          and (a.situacion = 'en_revision'
               or (a.situacion in ('publicado', 'pausado') and a.vence_en > pg_catalog.now()))),
      -- Las citas en el local que no pasaron. Las de llamada no cuentan: siguen.
      (select count(*)::integer from empleo.entrevista e
        where e.negocio_id = v_tenant and e.establecimiento_id = p_local and e.modalidad = 'en_local'
          and e.estado = 'activo' and e.situacion in ('propuesta', 'aceptada') and e.inicia_en > pg_catalog.now()),
      -- Quien espera respuesta o está en Me interesa, solo lo que ve el negocio.
      (select count(*)::integer from empleo.aviso a
         join empleo.aviso_publicado x on x.id = a.id
         join empleo.postulacion p on p.aviso_publicado_id = a.id and p.negocio_id = v_tenant
        where a.tenant_id = v_tenant and a.establecimiento_id = p_local
          and (p.situacion = 'me_interesa'
               or empleo.postulacion_a_la_vista(p.situacion, p.estado, x.vence_en, x.corregir_hasta, pg_catalog.now()) = 'enviada')
          and empleo.la_ve_el_negocio(v_tenant, p));
  perform nucleo.cerrar_puerta();
end
$function$;
comment on function empleo.uso_del_local(uuid) is 'Lo que cuelga de un local del negocio abierto, para decirlo antes de borrar su dirección (RF-TAL-16), quitarlo o corregirlo (RF-TAL-32): si el equipo revisó su dirección y sigue valiendo, cuántos avisos abiertos tiene (en revisión, o publicados o pausados sin vencer), cuántas citas en el local no pasaron (las de llamada no cuentan) y cuántas postulaciones en curso ve el negocio. Con identidad.administrar en ese local (CV044, CV043); uno de otro negocio o ya eliminado, CV043. Solo números: ni nombres ni ids. No abre, no anota y no gasta lecturas.';
select nucleo.preparar_puerta('empleo.uso_del_local(uuid)');
grant execute on function empleo.uso_del_local(uuid) to coddvisor_app;
