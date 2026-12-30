-- Mi gente, cuando el equipo retira el aviso o se borra el local (RF-TAL-17,
-- RF-TAL-16, RF-TAL-64; R57 de Talento, T4). Plan:
-- arquitectura/talento/rondas/r57-mi-gente, decisión 8.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.retirar_aviso_de(uuid, uuid, uuid, text). Mismo cuerpo; saca además de Mi gente a quien llegó por ese aviso.
CREATE OR REPLACE FUNCTION empleo.retirar_aviso_de(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_motivo text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  -- El negocio no se queda con la gente que le llegó por un aviso retirado (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = any (v_ids)));
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return true;
end
$function$;

-- reemplaza: empleo.al_olvidar_un_local(). Mismo cuerpo; saca además a quienes estaban en la lista de ese local.
CREATE OR REPLACE FUNCTION empleo.al_olvidar_un_local()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_avisos uuid[];
  v_id uuid;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
  v_pais text;
begin
  -- Los vetos van aquí. Hoy hay uno: borrar la dirección pide haber pedido antes
  -- que la olviden (decisión 18), porque no se deshace y la ruta se puede llamar
  -- sola. El sistema, que vuelve a olvidar sin cuenta, pasa. Aquí suman el suyo
  -- la segunda entrega de R21 (no, si el equipo pausó el negocio) y el paso 12
  -- de las bases (no, si el negocio usa el sistema de gestión) (decisión 21).
  if v_cuenta is not null and not exists (
       select 1 from control.olvido o
        where o.tipo = 'cuenta'
          and o.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    raise exception 'Borrar la dirección pide haber pedido antes que la olviden' using errcode = 'CV196';
  end if;

  -- El candado del negocio (publicar, cerrar, proponer una cita, anotar el RUC,
  -- la cola del equipo) y el de verificar la dirección de este local: lo que se
  -- hace a la vez termina antes y se ve aquí, o espera y encuentra el local
  -- olvidado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.tenant_id::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || new.tenant_id::text || '|' || new.id::text, 0));

  -- Todo lo que va a cambiar se traba antes, en el orden de toda puerta: los
  -- avisos, su cara pública y las postulaciones, cada uno por su id.
  -- Todo aviso que no esté cerrado, y el cerrado para corregir mientras corre su
  -- plazo: ya nadie lo va a volver a publicar, y quien esperaba lo lee ahora
  -- (RF-TAL-23). Uno que el equipo retiró sigue retirado, con su motivo: cerrar
  -- no deshace un retiro (RF-TAL-17).
  v_avisos := array(select a.id from empleo.aviso a
                     where a.tenant_id = new.tenant_id and a.estado = 'activo'
                       and (a.situacion <> 'cerrado'
                            or exists (select 1 from empleo.aviso_publicado p
                                        where p.id = a.id and p.corregir_hasta > pg_catalog.clock_timestamp()))
                       and not (a.situacion = 'rechazado'
                                and empleo.retirada_por_el_equipo(new.tenant_id, a.id,
                                      (select p.numero_de_version from empleo.aviso_publicado p where p.id = a.id)))
                     order by a.id for update);
  perform 1 from empleo.aviso_publicado p where p.id = any (v_avisos) order by p.id for no key update;
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  perform 1 from empleo.postulacion p
    where p.id in (select x.id from empleo.postulacion x where x.aviso_publicado_id = any (v_avisos) and x.situacion = 'enviada'
                   union
                   select e.postulacion_id from empleo.entrevista e
                    where e.negocio_id = new.tenant_id and e.modalidad = 'en_local' and e.estado = 'activo'
                      and e.situacion in ('propuesta', 'aceptada')
                   union
                   -- Las de quienes están en la lista de este local: el trabajo de la
                   -- noche las toma en este orden, y así ninguno espera al otro.
                   select g.postulacion_id from empleo.mi_gente g
                    where g.negocio_id = new.tenant_id and g.establecimiento_id = new.id and g.estado = 'activo')
    order by p.id for update;
  perform nucleo.cerrar_puerta();

  -- Todo aviso del negocio que no esté cerrado, aunque sea de otro local: el
  -- negocio se queda sin ninguno.
  foreach v_id in array v_avisos loop
    select a.* into strict v_aviso from empleo.aviso a where a.tenant_id = new.tenant_id and a.id = v_id;
    select p.* into v_publico from empleo.aviso_publicado p
      where p.id = v_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = new.tenant_id);
    perform empleo.cerrar_aviso_trabado(v_aviso, v_publico, 'termino');
  end loop;

  -- Las citas en este local que no pasaron se cancelan por el negocio y cuentan
  -- como cualquier cancelación (RF-TAL-14). Las de llamada siguen. Una propuesta
  -- cuya hora ya pasó también se cancela: nadie la aceptó y no queda pendiente
  -- en un local vacío. Una aceptada cuya hora pasó ya se hizo.
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  for v_entrevista in
    select e.* from empleo.entrevista e
     where e.negocio_id = new.tenant_id and e.establecimiento_id = new.id and e.modalidad = 'en_local' and e.estado = 'activo'
       and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
     order by e.postulacion_id
     for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
    perform empleo.cancelar_entrevista_trabada(new.tenant_id, v_postulacion, v_entrevista, v_pais);
  end loop;
  -- La lista de Mi gente es del local: se va con él (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g
                                          where g.negocio_id = new.tenant_id and g.establecimiento_id = new.id));
  perform nucleo.cerrar_puerta();

  -- La huella de su dirección verificada, en todas sus marcas.
  update control.direccion_verificada
     set huella_de_la_direccion = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where negocio_id = new.tenant_id and establecimiento_id = new.id and olvidado_en is null;
  -- Las palabras del enlace de todo aviso del negocio, también de los cerrados:
  -- llevan el distrito. El enlace sigue abriendo por su código (RF-TAL-31).
  update empleo.direccion_de_aviso d
     set palabras = ''
   where d.palabras <> ''
     and d.id in (select x.aviso_publicado_id from control.aviso_publicado_de x where x.negocio_id = new.tenant_id);

  -- Lo que el negocio escribió de sí mismo: su frase y lo que esperaba al equipo (RF-TAL-54).
  perform empleo.vaciar_ficha();

  insert into control.olvido (id, tipo, resumen)
    values (nucleo.uuid_nuevo(), 'local', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(new.id::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  return null;
end
$function$;
comment on function empleo.retirar_aviso_de(uuid, uuid, uuid, text) is 'El núcleo de retirar un aviso (RF-TAL-17): resuelve su reporte pendiente como retirada_por_el_equipo, con esa cuenta y ese motivo, y vuelve al contexto de quien llamó. El aviso queda rechazado con el motivo; lo que además esperaba al equipo, rechazado con el mismo; su cara pública, cerrada y sin el plazo para corregir que no haya llegado; el caso, con la versión retirada; y sus entrevistas vigentes, canceladas por Coddvisor. Anota cada decisión en control.lectura_del_equipo. Toma el candado empleo.publicaciones del negocio y después el caso, la cara pública y las postulaciones por id. Devuelve si retiró algo: sin un reporte pendiente de ese aviso, no cambia nada. Sin cuenta, solo con el motivo retirado_al_restaurar, vuelve a retirar un aviso después de restaurar una copia (R21, RF-TAL-16): no anota la decisión, que nadie tomó otra vez; rechaza lo que esperaba aunque no haya más que retirar; y si no hay un reporte pendiente abre uno, solo si el aviso tiene cara pública y su versión no está ya retirada. Ahí responde que no solo si no había nada que retirar ni que rechazar. No revisa quién lo pide ni que el motivo esté en la lista: eso lo hacen empleo.resolver_revision y, al restaurar, empleo.volver_a_olvidar. La aplicación no la ejecuta. Saca además de Mi gente a quien llegó por ese aviso, si su postulación no se vació ya por su plazo (RF-TAL-64).';
comment on function empleo.al_olvidar_un_local() is 'Lo que Talento hace cuando un local se olvida (RF-TAL-16), en la misma transacción. Si lo pide una cuenta que no pidió antes que la olviden, CV196 y todo sigue igual; el sistema, sin cuenta, pasa. Cierra todo aviso del negocio que no esté cerrado, y el que se cerró para corregir y sigue en su plazo, con quien esperaba respuesta y su caso en la cola; uno que el equipo retiró sigue retirado, con su motivo; cancela por el negocio las citas en ese local que no pasaron, y las cuenta (las de llamada siguen); vacía la huella de su dirección verificada y las palabras del enlace de todo aviso del negocio; vacía la frase del negocio y lo que esperaba al equipo (empleo.vaciar_ficha); y anota el local en control.olvido con tipo «local». Corre como el dueño de las puertas de empleo: identidad, que vacía el local, no lee empleo. Saca además a quienes estaban en Mi gente de ese local (RF-TAL-64).';
