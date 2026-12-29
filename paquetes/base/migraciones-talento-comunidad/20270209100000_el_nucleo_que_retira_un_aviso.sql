-- R21 de Talento, solicitud 11, T111 (RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 40 y decisión 26.
--
-- Retirar un aviso sale de empleo.resolver_revision a su propio núcleo, para que
-- volver a retirarlo al restaurar una copia haga lo mismo sin copiarlo. Solo
-- ordena: los mismos pasos y los mismos candados, en el mismo orden.
--
-- Errores propios: ninguno nuevo (22004 y CV054).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.retirar_aviso_de(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_motivo text) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_caso control.revision_del_equipo;
  v_espera uuid;
  v_publico empleo.aviso_publicado;
  v_ids uuid[];
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
begin
  if p_negocio is null or p_aviso is null or p_cuenta is null or p_motivo is null then
    raise exception 'Retirar un aviso pide el negocio, el aviso, quién lo retira y el motivo' using errcode = '22004';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: quien viene de resolver_revision ya los tiene.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  select r.* into v_caso from control.revision_del_equipo r
    where r.negocio_id = p_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo' for update;
  if not found then
    return false;
  end if;
  -- Retirar (D1 y D6) no mira cómo está el aviso (R34): a la vista, pausado,
  -- vencido, cerrado por el negocio, en corrección o esperando al equipo, se
  -- retira igual. Un reporte solo existe si tuvo cara pública. El orden: los
  -- casos, el aviso, su cara pública, las postulaciones, el caso que lo retira
  -- y sus entrevistas; así cada paso encuentra cumplido el anterior.
  -- Si además esperaba al equipo por otro caso, esa espera termina aquí, con
  -- el mismo motivo y anotada como la decisión que es: aprobarla después
  -- volvería a mostrar lo retirado.
  for v_espera in
    update control.revision_del_equipo r
      set situacion = 'rechazada', motivo_codigo = p_motivo, resuelto_por = p_cuenta, resuelto_en = pg_catalog.now()
      where r.negocio_id = p_negocio and r.aviso_id = p_aviso
        and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
        and r.situacion = 'pendiente' and r.estado = 'activo'
      returning r.id
  loop
    insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
      values (nucleo.uuid_nuevo(), p_cuenta, v_espera, 'decision');
  end loop;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  perform nucleo.firmar_contexto(p_negocio, null);
  update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
    where tenant_id = p_negocio and id = p_aviso;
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
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), p_cuenta, v_caso.id, 'decision');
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
comment on function empleo.retirar_aviso_de(uuid, uuid, uuid, text) is 'El núcleo de retirar un aviso (RF-TAL-17): resuelve su reporte pendiente como retirada_por_el_equipo, con esa cuenta y ese motivo, y vuelve al contexto de quien llamó. El aviso queda rechazado con el motivo; lo que además esperaba al equipo, rechazado con el mismo; su cara pública, cerrada y sin el plazo para corregir que no haya llegado; el caso, con la versión retirada; y sus entrevistas vigentes, canceladas por Coddvisor. Anota cada decisión en control.lectura_del_equipo. Toma el candado empleo.publicaciones del negocio y después el caso, la cara pública y las postulaciones por id. Devuelve si retiró algo: sin un reporte pendiente de ese aviso, no cambia nada. No revisa quién lo pide ni que el motivo esté en la lista: eso lo hace empleo.resolver_revision. La aplicación no la ejecuta.';
revoke execute on function empleo.retirar_aviso_de(uuid, uuid, uuid, text) from public;
grant execute on function empleo.retirar_aviso_de(uuid, uuid, uuid, text) to coddvisor_puertas_empleo;

-- reemplaza: empleo.resolver_revision(uuid, boolean, text, text), de 20270201214000_los_nucleos_de_talento.sql.
-- Retira con el núcleo de arriba. Hace lo mismo que antes.
create or replace function empleo.resolver_revision(
    p_revision uuid, p_aprobar boolean, p_motivo text, p_huella_de_la_ficha text default null)
  returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text;
  v_negocio uuid;
  v_motivo_de_entrada text;
begin
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  -- Cada motivo de entrada termina con sus palabras (R10, decisión 12): un
  -- reporte se desestima o el equipo retira el aviso; un caso de cancelaciones
  -- solo se revisa; un aviso que espera se aprueba o se rechaza.
  v_decision := case
    when v_motivo_de_entrada = 'reporte' then
      case when p_aprobar then 'desestimada' else 'retirada_por_el_equipo' end
    when v_motivo_de_entrada = 'cancelaciones' then
      case when p_aprobar then 'revisada' end
    else case when p_aprobar then 'aprobada' else 'rechazada' end
  end;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le
  -- quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo();
  select * into strict v_caso from control.revision_del_equipo r where r.id = p_revision for update;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Un caso de cancelaciones solo se marca como revisado: no hay aviso que no publicar.
  if v_caso.motivo_de_entrada = 'cancelaciones' and not p_aprobar then
    raise exception 'Un caso de cancelaciones solo se marca como revisado' using errcode = '22023';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  -- Quién decidió queda en el caso y en lo anotado, que lo olvidan pasados los
  -- años de la política (R13, RF-TAL-25).
  -- Retirar (D1 y D6) tiene su núcleo, que resuelve también este caso y lo anota.
  -- El caso está pendiente y trabado: si el núcleo no encontró nada, no es este.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    if not empleo.retirar_aviso_de(v_caso.negocio_id, v_caso.aviso_id, v_cuenta, p_motivo) then
      raise exception 'El caso ya se resolvió' using errcode = 'CV054';
    end if;
    return v_decision;
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Una
  -- resolución repetida volvió arriba sin anotar otra vez; si algo de abajo
  -- falla, la anotación se deshace con el caso.
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'decision');
  -- Un caso de cancelaciones no tiene aviso. Desestimar un reporte deja el aviso
  -- como estaba, y los reportes que lleguen se suman (D4).
  if v_caso.motivo_de_entrada in ('cancelaciones', 'reporte') then
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, null);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
  end if;
  -- RF-TAL-06: nadie aprueba a una empresa sin haber podido comparar su nombre
  -- con su razón social. Basta que la carga la haya mirado: si no la pudo leer,
  -- el caso lo dice y el equipo la busca en la consulta del país.
  if p_aprobar and v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_negocio_de_empresa(v_caso.negocio_id)
     and exists (select 1 from empleo.aviso a
                 join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
                 join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and e.razon_social_mirada_en is null) then
    raise exception 'La razón social de la empresa todavía no se miró' using errcode = 'CV115';
  end if;
  -- RF-TAL-06 y RF-TAL-54: el nombre y la frase que se leyeron con el primer aviso.
  -- El candado de arriba es el de guardar la ficha: ya no cambian hasta confirmar.
  -- Si el negocio nunca la guardó, no hay huella que pedir.
  if p_aprobar and v_caso.motivo_de_entrada = 'primer_aviso'
     and empleo.huella_de_la_ficha(v_caso.negocio_id) is distinct from p_huella_de_la_ficha
     and empleo.huella_de_la_ficha(v_caso.negocio_id) is not null then
    raise exception 'El negocio cambió su nombre o su frase desde que se leyó' using errcode = 'CV401';
  end if;
  if p_aprobar then
    perform empleo.exponer_aviso(v_caso.aviso_id);
  else
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$$;

comment on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text, text) is 'El núcleo de cancelar una entrevista (RF-TAL-14): la deja cancelada por ese lado (persona, negocio o coddvisor; negocio, si no se dice) y anota el paso en la línea de tiempo. Si la cancela el negocio y la persona ya la había aceptado, la cuenta en control.cancelacion_del_negocio con el candado empleo.cancelaciones del negocio y revisa si va a la cola del equipo; solo para eso usa el país. No revisa quién lo pide. Pide la puerta firmada abierta, o a la persona de la entrevista, y la postulación y la entrevista vigente trabadas. La llaman las puertas que cancelan, el local olvidado, empleo.retirar_aviso_de y empleo.cancelar_entrevista_de; la aplicación no la ejecuta.';
