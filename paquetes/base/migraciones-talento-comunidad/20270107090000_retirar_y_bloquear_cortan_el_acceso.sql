-- R28 de Talento, T1 y T2 (RF-TAL-17, RF-TAL-13, RF-TAL-10). Plan:
-- arquitectura/talento/rondas/r28-retirar-y-bloquear-cortan-el-acceso.
--
-- Retirar y bloquear cortan el acceso. Hasta hoy, retirar un aviso por un
-- reporte lo sacaba de la vista, pero el negocio seguía leyendo la copia de
-- cada postulación, respondiendo y escribiéndole a quien postuló; y bloquear a
-- un negocio solo cortaba escribir y proponer.
--
-- El corte del retiro se ancla en la versión del aviso, que queda en el caso:
-- una postulación de esa versión o de una anterior queda cerrada para el
-- negocio, para siempre. Cada vuelta a publicar es una versión nueva, así que
-- lo que llega después de aprobada la vuelta se lee como siempre. No se compara
-- con la hora del retiro: una postulación que entra mientras el retiro está en
-- curso tendría una hora posterior y quedaría abierta.
--
-- Los códigos: CV174 (el equipo retiró el aviso: sus postulaciones ya no se
-- abren), CV175 (lo mismo, dicho a la persona en su conversación) y CV176 (la
-- persona bloqueó a este negocio: no postula a sus avisos).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table control.revision_del_equipo in access exclusive mode;

alter table control.revision_del_equipo add column numero_de_version_retirada integer;
comment on column control.revision_del_equipo.numero_de_version_retirada is 'La versión del aviso que estaba a la vista cuando el equipo lo retiró (empleo.aviso_publicado.numero_de_version). El negocio ya no lee, responde ni escribe en las postulaciones a esa versión o a una anterior (RF-TAL-17). Llena si y solo si la situación es retirada_por_el_equipo.';

-- Los casos ya retirados: la última versión publicada hasta que se resolvió,
-- que es la que estaba a la vista (un aviso que espera al equipo no se puede
-- retirar). El plan decía la más alta de sus reportes; esa se queda corta si el
-- negocio renovó después del último reporte, y dejaría abiertas las
-- postulaciones de la renovación. Vale la mayor de las dos.
update control.revision_del_equipo r
  set numero_de_version_retirada = greatest(
    (select max(v.numero) from empleo.aviso_version v
      where v.tenant_id = r.negocio_id and v.aviso_id = r.aviso_id and v.creado_en <= r.resuelto_en),
    (select max(x.numero_de_version) from control.reporte_de_aviso x where x.revision_id = r.id))
  where r.situacion = 'retirada_por_el_equipo';

alter table control.revision_del_equipo
  add constraint revision_del_equipo_version_retirada
    check ((situacion = 'retirada_por_el_equipo') = (numero_de_version_retirada is not null));
comment on constraint revision_del_equipo_version_retirada on control.revision_del_equipo is 'Un caso retirado dice qué versión se retiró, y ningún otro la lleva (RF-TAL-17): sin ella, el retiro no cortaría nada.';

-- La única pregunta por el retiro: todas las puertas la hacen aquí.
create function empleo.retirada_por_el_equipo(p_negocio uuid, p_aviso uuid, p_numero_de_version integer) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select exists (select 1 from control.revision_del_equipo r
                   where r.negocio_id = p_negocio and r.aviso_id = p_aviso
                     and r.situacion = 'retirada_por_el_equipo' and r.numero_de_version_retirada >= p_numero_de_version)
  $$;
comment on function empleo.retirada_por_el_equipo(uuid, uuid, integer) is 'Si el equipo retiró ese aviso de ese negocio en esa versión o en una posterior (RF-TAL-17): lo enviado a ella queda cerrado para el negocio, aunque el aviso vuelva a publicarse. Una puerta que traba la postulación la llama en una sentencia aparte, después de trabarla, para ver el retiro que la hizo esperar. La usan las puertas; la aplicación no la ejecuta.';
grant execute on function empleo.retirada_por_el_equipo(uuid, uuid, integer) to coddvisor_puertas_empleo;

-- La condición de toda lista o cuenta del negocio, en una sola pieza.
create function empleo.la_ve_el_negocio(p_negocio uuid, p_postulacion empleo.postulacion) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select p_postulacion.estado = 'activo' and p_postulacion.situacion not in ('retirada', 'olvidada')
      and p_postulacion.quitada_en is null
      and not empleo.retirada_por_el_equipo(p_negocio, p_postulacion.aviso_publicado_id,
                                            p_postulacion.numero_de_version_del_aviso)
  $$;
comment on function empleo.la_ve_el_negocio(uuid, empleo.postulacion) is 'Si el negocio ve una postulación a un aviso suyo: ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de una versión que el equipo retiró (RF-TAL-17). Es la condición de toda lista o cuenta de postulaciones del negocio: una nueva la usa en vez de repetirla. No dice de quién es el aviso: eso lo filtra quien la llama, con la puerta firmada abierta. La usan las puertas; la aplicación no la ejecuta.';
grant execute on function empleo.la_ve_el_negocio(uuid, empleo.postulacion) to coddvisor_puertas_empleo;

-- reemplaza: empleo.resolver_revision (20261228120000_palabras_de_la_cola.sql). Misma firma. Al retirar, el caso guarda la versión que estaba a la vista (RF-TAL-17). Lo demás es igual.
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
  returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text;
  v_negocio uuid;
  v_motivo_de_entrada text;
  v_ids uuid[];
  v_entrevista record;
  v_version_retirada integer;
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
  -- Retirar un aviso reportado pide que siga publicado o pausado: uno cerrado
  -- o rechazado ya no se muestra, y solo se desestima.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    if not exists (select 1 from empleo.aviso a
                   where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                     and a.situacion in ('publicado', 'pausado') and a.estado = 'activo') then
      raise exception 'El aviso ya no está a la vista' using errcode = 'CV054';
    end if;
    -- La versión que se retira: lo enviado a ella o a una anterior queda
    -- cerrado para el negocio. Con el candado de publicar tomado, no cambia
    -- hasta que esto confirme.
    select p.numero_de_version into strict v_version_retirada from empleo.aviso_publicado p
      where p.id = v_caso.aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id);
    perform nucleo.firmar_contexto(null, v_cuenta);
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta, numero_de_version_retirada = v_version_retirada,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Una
  -- resolución repetida volvió arriba sin anotar otra vez; si algo de abajo
  -- falla, la anotación se deshace con el caso.
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'decision');
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    return v_decision;
  end if;

  if v_caso.motivo_de_entrada = 'reporte' then
    -- Desestimar: el aviso sigue a la vista; los reportes que lleguen se suman (D4).
    if p_aprobar then
      return v_decision;
    end if;
    -- Retirar (D1 y D6): el aviso queda rechazado con su motivo y deja de mostrarse.
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    update empleo.aviso_publicado set situacion = 'cerrado'
      where id = v_caso.aviso_id
        and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id);
    -- Sus entrevistas vigentes se cancelan por Coddvisor, con sus postulaciones
    -- trabadas en orden de id: una propuesta o una aceptación a la vez espera o
    -- ya terminó. Una aceptada cuya hora ya pasó ya se hizo y no se toca; el
    -- celular deja de entregarse porque el aviso ya no está publicado.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    v_ids := array(select p.id from empleo.postulacion p
                    where p.aviso_publicado_id = v_caso.aviso_id order by p.id for update);
    for v_entrevista in
      update empleo.entrevista e set situacion = 'cancelada', lado_que_cancelo = 'coddvisor', cancelada_en = pg_catalog.now()
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.now()))
        returning e.id, e.postulacion_id, e.cuenta_id
    loop
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
        values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_entrevista.cuenta_id, 'entrevista_cancelada',
                'coddvisor', pg_catalog.clock_timestamp(), v_entrevista.id);
    end loop;
    perform nucleo.cerrar_puerta();
    perform nucleo.firmar_contexto(null, v_cuenta);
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
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue a la vista) o retira el aviso (rechazar: queda rechazado con su motivo, deja de mostrarse y sus entrevistas vigentes se cancelan por Coddvisor, con su paso en la línea de tiempo; si el aviso ya no está publicado ni pausado, CV054; el caso guarda la versión que estaba a la vista, y el negocio ya no abre lo enviado a ella o a una anterior, RF-TAL-17). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.';

-- reemplaza: empleo.trabar_postulacion_del_negocio (20270105170000_retirar_con_lo_que_vio.sql). Misma firma. Si el equipo retiró el aviso en esa versión o en una posterior, CV174 (RF-TAL-17): ni leer la conversación, ni responder, ni escribir, ni proponer, ni cancelar, ni el contacto. Lo demás es igual.
create or replace function empleo.trabar_postulacion_del_negocio(p_tenant uuid, p_postulacion uuid) returns empleo.postulacion
  language plpgsql volatile
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_postulacion empleo.postulacion;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte, ya con la fila trabada: si el retiro la hizo
  -- esperar, aquí ya se ve.
  if empleo.retirada_por_el_equipo(p_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  return v_postulacion;
end
$$;
comment on function empleo.trabar_postulacion_del_negocio(uuid, uuid) is 'Traba con «for update» una postulación a un aviso del negocio que sigue a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista), o CV064; si es de quien actúa (postuló y después se sumó al negocio), CV093; si el equipo retiró el aviso en esa versión o en una posterior, CV174 (RF-TAL-17). No mira si la persona bloqueó al negocio: escribir y proponer responden CV080, y las demás lo miran ellas (RF-TAL-13). Se llama con la puerta firmada abierta; la usan solo las puertas del negocio.';

-- reemplaza: empleo.dia_de_cada_postulacion (20270105170000_retirar_con_lo_que_vio.sql). Misma firma. La condición es empleo.la_ve_el_negocio: tampoco entrega lo de un aviso retirado por el equipo (RF-TAL-17). Lo demás es igual.
create or replace function empleo.dia_de_cada_postulacion(p_tenant uuid, p_ids uuid[])
  returns table (postulacion_id uuid, fecha date, establecimiento_id uuid)
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select p.id, (pg_catalog.now() at time zone l.zona_horaria)::date, l.id
    from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id and d.negocio_id = p_tenant
    join empleo.aviso a on a.tenant_id = p_tenant and a.id = p.aviso_publicado_id
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where p.id = any(p_ids) and empleo.la_ve_el_negocio(p_tenant, p)
  $$;
comment on function empleo.dia_de_cada_postulacion(uuid, uuid[]) is 'Cada postulación pedida que es del negocio y sigue a la vista (empleo.la_ve_el_negocio), con el día de hoy en el huso de su local y ese local. La usa solo empleo.leer_postulaciones, con la puerta abierta.';

-- reemplaza: empleo.leer_postulaciones (20270105140000_lo_cerrado_no_recibe_respuesta.sql). Misma firma. Si alguna de las pedidas es de un aviso que el equipo retiró, CV174 y no se entrega ninguna (RF-TAL-17). Lo demás es igual.
create or replace function empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
  returns table (
    id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, copia jsonb,
    cumple_la_edad boolean, enviada_en timestamptz, respondida_en timestamptz, version integer, pasos jsonb,
    motivos jsonb, situacion_a_la_vista text
  )
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
  v_huella text;
  v_repetida boolean;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null order by x);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  -- El mismo op_id repetido no gasta ni anota otra lectura: vuelve a entregar
  -- lo que sigue a la vista. Con otras postulaciones, CV051.
  v_huella := empleo.huella(pg_catalog.to_jsonb(v_ids));
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'leer_postulaciones', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Lo enviado a un aviso que el equipo retiró se dice con su propio código,
  -- ya con las filas trabadas. Lo que la persona retiró sigue siendo CV064.
  if exists (select 1 from empleo.postulacion p
             where p.id = any(v_ids) and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
               and p.quitada_en is null
               and empleo.retirada_por_el_equipo(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso)) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;
  -- Quien postuló y después se sumó al negocio no lee su propia postulación.
  if exists (select 1 from empleo.postulacion p where p.id = any(v_ids) and p.cuenta_id = nucleo.cuenta_actual()) then
    raise exception 'Un integrante no lee su propia postulación' using errcode = 'CV093';
  end if;

  if not v_repetida then
    -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
    -- Mientras esperaba, la membresía pudo cambiar: se revisa otra vez antes de anotar.
    for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
      perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
    end loop;
    v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
    for v_dia in
      select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
      where not exists (select 1 from control.postulacion_vista v
                        where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                          and v.fecha_local = x.fecha and v.usa_cupo)
      group by x.fecha
    loop
      if (select count(*) from control.postulacion_vista v
          where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.usa_cupo) + v_dia.nuevas > v_tope then
        raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
      end if;
    end loop;

    -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
    -- La membresía es la vigente de quien lee (sin clave foránea hacia
    -- identidad: otro módulo).
    v_membresia := identidad.membresia_vigente();
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
             not exists (select 1 from control.postulacion_vista v
                         where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                           and v.fecha_local = x.fecha and v.usa_cupo),
             'leer_postulaciones'
      from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
    update empleo.postulacion p set vista_primera_en = pg_catalog.now()
      where p.id = any(v_ids) and p.vista_primera_en is null
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'leer_postulaciones', v_ids[1], v_huella, '{}'::jsonb);
  end if;

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de
  -- nacimiento. Con los toques que puede dar y los motivos que respalda la
  -- versión del aviso que aceptó la persona.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.tiene_la_edad_minima,
           p.enviada_en, p.respondida_en, p.version,
           -- Sobre lo que ya se lee cerrado no hay toques (RF-TAL-23).
           empleo.pasos_del_negocio(empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)),
           empleo.motivos_respaldados(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso),
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.leer_postulaciones(uuid, uuid[]) is 'Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa la membresía y el permiso de revisar en el local de cada aviso (CV042, CV044, CV043), que todas sean de sus avisos y sigan a la vista (empleo.la_ve_el_negocio, CV064; si el equipo retiró el aviso de alguna, CV174, RF-TAL-17) y que ninguna sea de quien lee (CV093), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), revisa otra vez la membresía y el permiso con el candado tomado, anota cada vista y recién entrega la copia, si cumple la edad, cómo se lee hoy (empleo.postulacion_a_la_vista), los toques que el negocio puede dar desde esa lectura (empleo.transicion: ninguno sobre lo que ya se lee cerrado, RF-TAL-23) y los motivos que respalda la versión del aviso que aceptó la persona. Releer la misma el mismo día no gasta otra lectura, y el mismo op_id repetido no gasta ni anota (con otras postulaciones, CV051). Nunca la cuenta, el celular ni la fecha de nacimiento.';

-- reemplaza: empleo.seguimiento_de_postulacion (20270105170000_retirar_con_lo_que_vio.sql). Misma firma. De un aviso que el equipo retiró, CV174 (RF-TAL-17). Lo demás es igual.
create or replace function empleo.seguimiento_de_postulacion(p_id uuid) returns jsonb
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_primera boolean;
  v_motivo text;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte: ve un retiro que confirmó después de leer la fila.
  if empleo.retirada_por_el_equipo(v_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado,
                                     a.vence_en, a.corregir_hasta)
                              from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id),
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', v_local.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id) is not null)
                     from empleo.entrevista e
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$$;
comment on function empleo.seguimiento_de_postulacion(uuid) is 'Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local de hoy ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), y su línea de tiempo, con los pasos de la entrevista y quién los dio. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.';

-- reemplaza: empleo.postulaciones_del_aviso (20270105170000_retirar_con_lo_que_vio.sql). Misma firma. La condición es empleo.la_ve_el_negocio: tampoco lista lo enviado antes de que el equipo retirara el aviso (RF-TAL-17). Lo demás es igual.
create or replace function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
  returns table (
    id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
    vista_primera_en timestamptz, respondida_en timestamptz, version integer, entrevista_situacion text,
    entrevista_en timestamptz, es_suya boolean, situacion_a_la_vista text
  )
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
  end if;
  -- Sin datos personales: sin la copia, sin el celular y sin la cuenta. No gasta
  -- lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           coalesce(p.cuenta_id = v_cuenta, false),
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where p.aviso_publicado_id = p_aviso and empleo.la_ve_el_negocio(v_tenant, p)
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, con la situación, cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), la de su entrevista (realizada si era aceptada y su hora ya pasó), el momento de su última entrevista y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093), sin datos personales (ni el celular ni la dirección) y sin gastar lecturas. Muestra solo las que ve el negocio (empleo.la_ve_el_negocio): ni las retiradas, ni las olvidadas, ni las que la persona quitó de su lista, ni las de una versión que el equipo retiró.';

-- reemplaza: empleo.escribir_mi_mensaje (20261210120000_correcciones_de_la_revision_r4.sql). Misma firma. Si el equipo retiró el aviso, la conversación también se cierra para la persona: CV175 (RF-TAL-17). Lo demás es igual.
create or replace function empleo.escribir_mi_mensaje(p_op_id uuid, p_postulacion uuid, p_texto text) returns uuid
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text := empleo.texto_de_mensaje(p_texto);
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_negocio uuid;
  v_pais text;
  v_id uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'escribir_mensaje', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Bloquear cierra la conversación para los dos: ella tampoco le escribe.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'Usted bloqueó a este negocio: la conversación quedó cerrada' using errcode = 'CV081';
  end if;
  -- El equipo retiró el aviso: el negocio ya no lee, y ella no escribe a quien
  -- no la va a leer. Con la fila trabada, en su propia sentencia.
  if empleo.retirada_por_el_equipo(v_negocio, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo retiró este aviso: la conversación quedó cerrada' using errcode = 'CV175';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'persona', v_pais,
    empleo.zona_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant));
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_cuenta, 'persona', v_texto, pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$$;
comment on function empleo.escribir_mi_mensaje(uuid, uuid, text) is 'La persona abierta por el portero escribe en la conversación de una postulación suya (CV043 si no lo es), solo en Me interesa (CV074; retirada tampoco), si no bloqueó al negocio (CV081: la conversación quedó cerrada para los dos), si el equipo no retiró el aviso (CV175, RF-TAL-17), de 1 a 1000 caracteres (22023) y hasta el tope del día del local de talento.mensajes_por_dia (CV078). Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.';
