-- R21 de Talento, solicitud 4, T57 (RF-TAL-16, RF-TAL-13 y RF-TAL-14). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 38 y decisión 25.
--
-- Los núcleos de retirar una postulación, cancelar una entrevista y bloquear a un
-- negocio salen de sus puertas, para que volver a olvidar haga lo mismo que ellas
-- sin copiarlas. Las puertas hacen lo mismo que antes.
--
-- contraer: cambia la firma de empleo.cancelar_entrevista_trabada, que recibe el
-- lado que cancela. Nadie de fuera la ejecuta, y quien la llama sin decirlo sigue
-- cancelando por el negocio.
--
-- Errores propios: ninguno nuevo (22004, 22023 y CV043).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Cancelar una entrevista
-- ---------------------------------------------------------------------------
drop function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text);
create function empleo.cancelar_entrevista_trabada(p_tenant uuid, p_postulacion empleo.postulacion, p_entrevista empleo.entrevista, p_pais_codigo text,
    p_lado text default 'negocio')
returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta_al_negocio boolean := p_lado = 'negocio' and p_entrevista.situacion = 'aceptada';
begin
  -- Solo las del negocio se cuentan, y solo si la persona ya había aceptado. El
  -- mismo candado que las cuenta: quien viene de la puerta ya lo tiene y no
  -- espera.
  if v_cuenta_al_negocio then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = p_lado, cancelada_en = pg_catalog.now()
    where id = p_entrevista.id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion.id, p_postulacion.cuenta_id, 'entrevista_cancelada', p_lado,
            pg_catalog.clock_timestamp(), p_entrevista.id);
  if v_cuenta_al_negocio then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista.id, p_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(p_tenant, p_postulacion.aviso_publicado_id, p_pais_codigo);
  end if;
end
$$;
comment on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text, text) is 'El núcleo de cancelar una entrevista (RF-TAL-14): la deja cancelada por ese lado (persona, negocio o coddvisor; negocio, si no se dice) y anota el paso en la línea de tiempo. Si la cancela el negocio y la persona ya la había aceptado, la cuenta en control.cancelacion_del_negocio con el candado empleo.cancelaciones del negocio y revisa si va a la cola del equipo; solo para eso usa el país. No revisa quién lo pide. Pide la puerta firmada abierta, o a la persona de la entrevista, y la postulación y la entrevista vigente trabadas. La llaman las puertas que cancelan, el local olvidado y empleo.cancelar_entrevista_de; la aplicación no la ejecuta.';
revoke execute on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text, text) from public;
grant execute on function empleo.cancelar_entrevista_trabada(uuid, empleo.postulacion, empleo.entrevista, text, text) to coddvisor_puertas_empleo;

create function empleo.cancelar_entrevista_de(p_negocio uuid, p_entrevista uuid, p_lado text) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_id uuid;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_pais text;
  v_cancelada boolean := false;
begin
  if p_negocio is null or p_entrevista is null or p_lado is null then
    raise exception 'Cancelar pide el negocio, la entrevista y quién la cancela' using errcode = '22004';
  end if;
  if p_lado not in ('persona', 'negocio', 'coddvisor') then
    raise exception 'El lado % no existe', p_lado using errcode = '22023';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, null);
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_de');
  select e.postulacion_id into v_id from empleo.entrevista e
    where e.id = p_entrevista and e.negocio_id = p_negocio and e.estado = 'activo';
  if found then
    -- Primero la postulación, después la entrevista: el orden de toda puerta.
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_id for update;
    select e.* into strict v_entrevista from empleo.entrevista e where e.id = p_entrevista for update;
    -- Aunque su hora ya haya pasado: en la copia seguía en pie, y se había
    -- cancelado antes de ocurrir.
    if v_entrevista.situacion in ('propuesta', 'aceptada') then
      select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
      perform empleo.cancelar_entrevista_trabada(p_negocio, v_postulacion, v_entrevista, v_pais, p_lado);
      v_cancelada := true;
    end if;
  end if;
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cancelada;
end
$$;
comment on function empleo.cancelar_entrevista_de(uuid, uuid, text) is 'Cancela una entrevista vigente de ese negocio por el lado que se diga (persona, negocio o coddvisor), sin nadie abierto (RF-TAL-16): abre el negocio y vuelve al contexto de quien llamó. Deja lo mismo que la puerta de ese lado (empleo.cancelar_entrevista_trabada). Devuelve si la canceló: una que ya no está vigente, o que no es de ese negocio, no cambia. No revisa quién lo pide, ni si su hora ya pasó. La aplicación no la ejecuta.';
revoke execute on function empleo.cancelar_entrevista_de(uuid, uuid, text) from public;
grant execute on function empleo.cancelar_entrevista_de(uuid, uuid, text) to coddvisor_puertas_empleo;

-- reemplaza: empleo.cancelar_mi_entrevista(uuid, uuid, integer), de migraciones/20261228110000_nombres_que_dicen_que_guardan.sql.
-- Cancela con el núcleo de arriba. Hace lo mismo que antes.
create or replace function empleo.cancelar_mi_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer)
returns text
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  select p.* into strict v_postulacion from empleo.postulacion p
    where p.id = v_entrevista.postulacion_id and p.cuenta_id = v_cuenta;
  perform empleo.cancelar_entrevista_trabada(v_entrevista.negocio_id, v_postulacion, v_entrevista, null, 'persona');
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$$;

-- reemplaza: empleo.resolver_revision(uuid, boolean, text, text), de 20270201180000_el_primer_aviso_con_su_ficha.sql.
-- Las entrevistas de un aviso que el equipo retira se cancelan con el núcleo de
-- arriba. Hace lo mismo que antes.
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
  v_espera uuid;
  v_publico empleo.aviso_publicado;
  v_ids uuid[];
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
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
  -- Retirar (D1 y D6) no mira cómo está el aviso (R34): a la vista, pausado,
  -- vencido, cerrado por el negocio, en corrección o esperando al equipo, se
  -- retira igual. Un reporte solo existe si tuvo cara pública. El orden: los
  -- casos, el aviso, su cara pública, las postulaciones, el caso que lo retira
  -- y sus entrevistas; así cada paso encuentra cumplido el anterior.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    -- Si además esperaba al equipo por otro caso, esa espera termina aquí, con
    -- el mismo motivo y anotada como la decisión que es: aprobarla después
    -- volvería a mostrar lo retirado.
    for v_espera in
      update control.revision_del_equipo r
        set situacion = 'rechazada', motivo_codigo = p_motivo, resuelto_por = v_cuenta, resuelto_en = pg_catalog.now()
        where r.negocio_id = v_caso.negocio_id and r.aviso_id = v_caso.aviso_id
          and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
          and r.situacion = 'pendiente' and r.estado = 'activo'
        returning r.id
    loop
      insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
        values (nucleo.uuid_nuevo(), v_cuenta, v_espera, 'decision');
    end loop;
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    -- La versión que se retira: lo enviado a ella o a una anterior queda
    -- cerrado para el negocio. Con el candado de publicar tomado, no cambia
    -- hasta que esto confirme. No «for update», como al cerrar: se trabaría con
    -- quien quita su postulación de la lista.
    select p.* into strict v_publico from empleo.aviso_publicado p
      where p.id = v_caso.aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id)
      for no key update;
    -- Sus postulaciones, trabadas en orden de id: una propuesta o una aceptación
    -- a la vez espera o ya terminó. Antes de decidir nada por la hora: lo que se
    -- cumpla mientras esto espera ya pasó para quien lo está leyendo.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    v_ids := array(select p.id from empleo.postulacion p
                    where p.aviso_publicado_id = v_caso.aviso_id order by p.id for update);
    perform nucleo.cerrar_puerta();
    -- El plazo para corregir termina, si todavía no llegó. Uno que ya pasó se
    -- queda: borrarlo volvería a mostrar como enviado lo que la persona ya leyó
    -- cerrado. La hora es la de ahora, con todo trabado: con la del inicio se
    -- borraría un plazo que se cumplió mientras esto esperaba.
    update empleo.aviso_publicado set situacion = 'cerrado',
        corregir_hasta = case when corregir_hasta <= pg_catalog.clock_timestamp() then corregir_hasta end
      where id = v_publico.id;
    perform nucleo.firmar_contexto(null, v_cuenta);
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta, numero_de_version_retirada = v_publico.numero_de_version,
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
    -- Desestimar: el aviso sigue como estaba; los reportes que lleguen se suman (D4).
    if p_aprobar then
      return v_decision;
    end if;
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    -- Retirado, sus entrevistas vigentes se cancelan por Coddvisor, con sus
    -- postulaciones ya trabadas arriba. Una aceptada cuya hora ya pasó ya se hizo
    -- y no se toca, también si llegó mientras esto esperaba: por eso la hora de
    -- ahora y no la del inicio. El celular deja de entregarse porque el aviso ya
    -- no está publicado.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    for v_entrevista in
      select e.* from empleo.entrevista e
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
        order by e.postulacion_id
        for update
    loop
      select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
      perform empleo.cancelar_entrevista_trabada(v_caso.negocio_id, v_postulacion, v_entrevista, null, 'coddvisor');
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

-- ---------------------------------------------------------------------------
-- Retirar una postulación
-- ---------------------------------------------------------------------------
create function empleo.retirar_postulacion_de(p_cuenta uuid, p_id uuid, p_desde text, out hecha boolean, out como_quedo text)
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_pasada record;
  v_negocio uuid;
  v_lectura text;
  v_termino_en timestamptz;
begin
  if p_cuenta is null or p_id is null then
    raise exception 'Retirar pide la persona y su postulación' using errcode = '22004';
  end if;
  hecha := false;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Cómo se lee hoy, y cuándo terminó el aviso si ya terminó.
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta),
         case when a.corregir_hasta is not null and a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta
              else a.vence_en end
    into strict v_lectura, v_termino_en
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Ya no está como la vio (el negocio respondió, el aviso terminó, o se
  -- retiró en otra pestaña): no se hace nada y se responde cómo está. Si el
  -- negocio cerró en el mismo instante, vale lo que llegó primero. Se compara y
  -- se retira con la misma lectura: entre dos, el negocio podría publicarlo otra vez.
  if p_desde is not null and v_lectura <> p_desde then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    como_quedo := v_lectura;
    return;
  end if;
  -- Lo que ya se lee cerrado conserva su situación (decisión 5): cómo terminó
  -- el proceso y si la persona lo guarda en su lista son dos hechos. Retirarlo
  -- vacía la copia y el celular y lo quita de su lista; puede volver a
  -- postular si el aviso vuelve (RF-TAL-08). Lo que se lee cerrado por la hora,
  -- todavía enviada, se escribe primero como terminó, con su paso dado por el
  -- aviso cuando terminó.
  if v_lectura in ('aviso_cerrado', 'aviso_vencido') then
    if v_postulacion.situacion = 'enviada' then
      update empleo.postulacion set situacion = v_lectura where id = p_id and cuenta_id = p_cuenta;
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
        values (nucleo.uuid_nuevo(), p_id, p_cuenta, v_lectura, 'aviso', v_termino_en);
    end if;
    update empleo.postulacion set copia = null, celular_enviado = null, quitada_en = pg_catalog.now()
      where id = p_id and cuenta_id = p_cuenta;
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    hecha := true;
    como_quedo := v_lectura;
    return;
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = p_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = p_id and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada') for update
  loop
    perform empleo.cancelar_entrevista_trabada(v_entrevista.negocio_id, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = p_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion_de');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = p_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  hecha := true;
  como_quedo := 'retirada';
end
$$;
comment on function empleo.retirar_postulacion_de(uuid, uuid, text) is 'El núcleo de retirar una postulación (RF-TAL-08, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Si ya no se lee como en p_desde, no hace nada y dice cómo está; con p_desde vacío, como al restaurar, no compara. La que ya se lee cerrada conserva su situación y sale de su lista (quitada_en); lo demás queda retirada, con su entrevista vigente cancelada por la persona (una aceptada cuya hora ya pasó queda realizada). Las dos vacían la copia y el celular; retirarla vacía también la conversación y la huella de sus mensajes. Devuelve si la retiró y cómo está, vacío si no hay nada que retirar: no es suya, ya la quitó de su lista o el catálogo no lo permite. No revisa quién lo pide: eso lo hace empleo.retirar_postulacion. La aplicación no la ejecuta.';
revoke execute on function empleo.retirar_postulacion_de(uuid, uuid, text) from public;
grant execute on function empleo.retirar_postulacion_de(uuid, uuid, text) to coddvisor_puertas_empleo;

-- reemplaza: empleo.retirar_postulacion(uuid, uuid, text), de 20270105170000_retirar_con_lo_que_vio.sql.
-- Revisa quién pide y qué vio, y llama al núcleo de arriba. Hace lo mismo que antes.
create or replace function empleo.retirar_postulacion(p_op_id uuid, p_id uuid, p_desde text)
returns text
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_quedo record;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  -- Se retira desde lo que la persona vio: sin eso no hay con qué comparar, y
  -- nunca se retira a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio la postulación' using errcode = '22004';
  end if;
  -- Lo que ya quitó de su lista no existe para ella.
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El aviso se lee sin trabarlo: del lado de la persona solo se traba su
  -- candado y su postulación (decisión 9). Si ya no está como la vio, no se
  -- anota la operación.
  v_quedo := empleo.retirar_postulacion_de(v_cuenta, p_id, p_desde);
  if v_quedo.como_quedo is null then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  if not v_quedo.hecha then
    return v_quedo.como_quedo;
  end if;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', v_quedo.como_quedo));
  return v_quedo.como_quedo;
end
$$;

-- ---------------------------------------------------------------------------
-- Bloquear a un negocio
-- ---------------------------------------------------------------------------
create function empleo.bloquear_negocio_de(p_cuenta uuid, p_postulacion uuid) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_aviso uuid;
  v_negocio uuid;
  v_ids uuid[];
  v_nuevos integer;
  v_pasada record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
begin
  if p_cuenta is null or p_postulacion is null then
    raise exception 'Bloquear pide la persona y su postulación' using errcode = '22004';
  end if;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = p_cuenta and p.estado = 'activo';
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return null;
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso;
  -- Sus postulaciones a ese negocio, trabadas en orden de id: una propuesta o
  -- un mensaje del negocio a la vez espera o ya terminó, y después ve el bloqueo.
  v_ids := array(select p.id from empleo.postulacion p
                   join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
                  where p.cuenta_id = p_cuenta and d.negocio_id = v_negocio
                  order by p.id for update of p);
  insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
    values (nucleo.uuid_nuevo(), p_cuenta, v_negocio, p_postulacion, pg_catalog.now())
    on conflict (cuenta_id, negocio_id) where estado = 'activo' and cuenta_id is not null do nothing;
  get diagnostics v_nuevos = row_count;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, con la hora de la entrevista.
  for v_pasada in
    update empleo.entrevista e set situacion = 'realizada'
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion = 'aceptada'
        and e.inicia_en <= pg_catalog.now()
      returning e.id, e.postulacion_id, e.inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_pasada.postulacion_id, p_cuenta, 'entrevista_realizada', 'persona',
              v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente con ese negocio se cancela por ella: el negocio lo
  -- ve como una cancelación de la persona y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada')
      order by e.postulacion_id
      for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    perform empleo.cancelar_entrevista_trabada(v_negocio, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_nuevos > 0;
end
$$;
comment on function empleo.bloquear_negocio_de(uuid, uuid) is 'El núcleo de bloquear al negocio de una postulación (RF-TAL-13, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Cancela, por ella, su entrevista vigente con ese negocio; una aceptada cuya hora ya pasó queda realizada. Devuelve si el bloqueo es nuevo: bloquear otra vez no pone otro. Desde una postulación que no es suya, o que ya se vació, no hace nada y devuelve vacío. No revisa quién lo pide: eso lo hace empleo.bloquear_negocio. La aplicación no la ejecuta.';
revoke execute on function empleo.bloquear_negocio_de(uuid, uuid) from public;
grant execute on function empleo.bloquear_negocio_de(uuid, uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.bloquear_negocio(uuid, uuid), de 20270120090000_bloquear_se_ve_como_retirarse.sql.
-- Revisa quién pide y llama al núcleo de arriba. Hace lo mismo que antes.
create or replace function empleo.bloquear_negocio(p_op_id uuid, p_postulacion uuid)
returns text
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'bloquear_negocio', v_huella) is not null then
    return 'bloqueado';
  end if;
  if empleo.bloquear_negocio_de(v_cuenta, p_postulacion) is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'bloquear_negocio', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'bloqueado'));
  return 'bloqueado';
end
$$;
