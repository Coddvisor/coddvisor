-- R21 de Talento, solicitud 11, T117 (RF-TAL-16, RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 40 y decisión 26.
--
-- El núcleo que retira un aviso también lo vuelve a retirar al restaurar una
-- copia, sin quién y por el mismo camino. Con quién hace lo mismo que antes.
--
-- Errores propios: ninguno nuevo (22004).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.retirar_aviso_de(uuid, uuid, uuid, text), de 20270209100000_el_nucleo_que_retira_un_aviso.sql. Con cuenta, los mismos pasos; sin ella, los de restaurar.
create or replace function empleo.retirar_aviso_de(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_motivo text) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_caso control.revision_del_equipo;
  v_espera uuid;
  v_esperaba boolean := false;
  v_publico empleo.aviso_publicado;
  v_ids uuid[];
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
begin
  -- Sin quién, solo al restaurar una copia: ya se había retirado, y quién lo hizo
  -- se perdió con ella. Lo respalda la entrada de ese aviso, que mira
  -- empleo.resolver_dice_quien.
  if p_negocio is null or p_aviso is null or p_motivo is null
     or (p_cuenta is null and p_motivo <> 'retirado_al_restaurar') then
    raise exception 'Retirar un aviso pide el negocio, el aviso, quién lo retira y el motivo' using errcode = '22004';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: quien viene de resolver_revision ya los tiene.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  select r.* into v_caso from control.revision_del_equipo r
    where r.negocio_id = p_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo' for update;
  if not found and p_cuenta is not null then
    return false;
  end if;
  -- Retirar (D1 y D6) no mira cómo está el aviso (R34): a la vista, pausado,
  -- vencido, cerrado por el negocio, en corrección o esperando al equipo, se
  -- retira igual. Un reporte solo existe si tuvo cara pública. El orden: los
  -- casos, el aviso, su cara pública, las postulaciones, el caso que lo retira
  -- y sus entrevistas; así cada paso encuentra cumplido el anterior.
  -- Si además esperaba al equipo por otro caso, esa espera termina aquí, con
  -- el mismo motivo y anotada como la decisión que es: aprobarla después
  -- volvería a mostrar lo retirado. Al restaurar, también si no hay nada más que
  -- retirar: otra persona del equipo lo aprobaría sin saber que ya se retiró.
  for v_espera in
    update control.revision_del_equipo r
      set situacion = 'rechazada', motivo_codigo = p_motivo, resuelto_por = p_cuenta, resuelto_en = pg_catalog.now()
      where r.negocio_id = p_negocio and r.aviso_id = p_aviso
        and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
        and r.situacion = 'pendiente' and r.estado = 'activo'
      returning r.id
  loop
    v_esperaba := true;
    if p_cuenta is not null then
      insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
        values (nucleo.uuid_nuevo(), p_cuenta, v_espera, 'decision');
    end if;
  end loop;
  -- Al restaurar, la copia puede no traer el reporte por el que se retiró. Se abre
  -- uno, que se resuelve abajo por el mismo camino, solo si hay algo que retirar:
  -- una cara pública cuya versión no está ya retirada.
  if v_caso.id is null then
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      select nucleo.uuid_nuevo(), p_negocio, p_aviso, 'reporte'
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id and d.negocio_id = p_negocio
       where p.id = p_aviso and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version)
      returning * into v_caso;
  end if;
  if v_caso.id is null and not v_esperaba then
    return false;
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  perform nucleo.firmar_contexto(p_negocio, null);
  update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
    where tenant_id = p_negocio and id = p_aviso;
  -- Solo esperaba: nunca salió, o lo que salió ya estaba retirado.
  if v_caso.id is null then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return true;
  end if;
  -- La versión que se retira: lo enviado a ella o a una anterior queda
  -- cerrado para el negocio. Con el candado de publicar tomado, no cambia
  -- hasta que esto confirme. No «for update», como al cerrar: se trabaría con
  -- quien quita su postulación de la lista.
  select p.* into strict v_publico from empleo.aviso_publicado p
    where p.id = p_aviso
      and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_negocio)
    for no key update;
  -- Sus postulaciones, trabadas en orden de id: una propuesta o una aceptación
  -- a la vez espera o ya terminó. Antes de decidir nada por la hora: lo que se
  -- cumpla mientras esto espera ya pasó para quien lo está leyendo.
  perform nucleo.abrir_puerta('empleo.retirar_aviso_de');
  v_ids := array(select p.id from empleo.postulacion p
                  where p.aviso_publicado_id = p_aviso order by p.id for update);
  perform nucleo.cerrar_puerta();
  -- El plazo para corregir termina, si todavía no llegó. Uno que ya pasó se
  -- queda: borrarlo volvería a mostrar como enviado lo que la persona ya leyó
  -- cerrado. La hora es la de ahora, con todo trabado: con la del inicio se
  -- borraría un plazo que se cumplió mientras esto esperaba.
  update empleo.aviso_publicado set situacion = 'cerrado',
      corregir_hasta = case when corregir_hasta <= pg_catalog.clock_timestamp() then corregir_hasta end
    where id = v_publico.id;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  update control.revision_del_equipo
    set situacion = 'retirada_por_el_equipo', motivo_codigo = p_motivo, resuelto_por = p_cuenta,
        numero_de_version_retirada = v_publico.numero_de_version, resuelto_en = pg_catalog.now()
    where id = v_caso.id;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Si algo
  -- de abajo falla, la anotación se deshace con el caso.
  if p_cuenta is not null then
    insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
      values (nucleo.uuid_nuevo(), p_cuenta, v_caso.id, 'decision');
  end if;
  perform nucleo.firmar_contexto(p_negocio, null);
  -- Retirado, sus entrevistas vigentes se cancelan por Coddvisor, con sus
  -- postulaciones ya trabadas arriba. Una aceptada cuya hora ya pasó ya se hizo
  -- y no se toca, también si llegó mientras esto esperaba: por eso la hora de
  -- ahora y no la del inicio. El celular deja de entregarse porque el aviso ya
  -- no está publicado.
  perform nucleo.abrir_puerta('empleo.retirar_aviso_de');
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = any(v_ids) and e.estado = 'activo'
        and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
      order by e.postulacion_id
      for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    perform empleo.cancelar_entrevista_trabada(p_negocio, v_postulacion, v_entrevista, null, 'coddvisor');
  end loop;
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return true;
end
$$;
comment on function empleo.retirar_aviso_de(uuid, uuid, uuid, text) is 'El núcleo de retirar un aviso (RF-TAL-17): resuelve su reporte pendiente como retirada_por_el_equipo, con esa cuenta y ese motivo, y vuelve al contexto de quien llamó. El aviso queda rechazado con el motivo; lo que además esperaba al equipo, rechazado con el mismo; su cara pública, cerrada y sin el plazo para corregir que no haya llegado; el caso, con la versión retirada; y sus entrevistas vigentes, canceladas por Coddvisor. Anota cada decisión en control.lectura_del_equipo. Toma el candado empleo.publicaciones del negocio y después el caso, la cara pública y las postulaciones por id. Devuelve si retiró algo: sin un reporte pendiente de ese aviso, no cambia nada. Sin cuenta, solo con el motivo retirado_al_restaurar, vuelve a retirar un aviso después de restaurar una copia (R21, RF-TAL-16): no anota la decisión, que nadie tomó otra vez; rechaza lo que esperaba aunque no haya más que retirar; y si no hay un reporte pendiente abre uno, solo si el aviso tiene cara pública y su versión no está ya retirada. Ahí responde que no solo si no había nada que retirar ni que rechazar. No revisa quién lo pide ni que el motivo esté en la lista: eso lo hacen empleo.resolver_revision y, al restaurar, empleo.volver_a_olvidar. La aplicación no la ejecuta.';
comment on column control.revision_del_equipo.motivo_de_entrada is 'Por qué entró a la cola: primer_aviso (espera su lectura), cancelaciones (el negocio canceló demasiadas entrevistas aceptadas; el aviso es el de la última) reporte (alguien reportó el aviso, RF-TAL-17; sus reportes están en control.reporte_de_aviso; el que se abre al volver a retirar un aviso después de restaurar una copia no tiene ninguno, R21) o aviso_retirado (el negocio vuelve a publicar un aviso que el equipo retiró por un reporte: espera su lectura como un primer aviso).';
