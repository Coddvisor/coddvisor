-- Los cimientos de la base, solicitud 6 (R10 de Talento, T24): las palabras
-- de la cola del equipo (RF-TAL-17). Plan:
-- arquitectura/talento/rondas/r10-cimientos-de-la-base, decisión 12.
--
-- Hasta aquí un caso de reporte desestimado se guardaba como «aprobada», uno
-- retirado por el equipo como «rechazada», un caso de cancelaciones revisado
-- como «aprobada», y «retirada» quería decir que el negocio cerró su aviso.
-- Desde aquí cada caso dice cómo terminó, en femenino porque la fila es una
-- revisión, y una regla de la tabla ata cada palabra a su motivo de entrada:
--   primer_aviso y aviso_retirado: aprobada, rechazada o cerrada_por_el_negocio;
--   reporte: desestimada o retirada_por_el_equipo;
--   cancelaciones: revisada.
--
-- contraer: se quitan las reglas revision_del_equipo_situacion_valida y
-- revision_del_equipo_resolucion, que nombraban las palabras de antes, y se
-- ponen las de ahora. Los casos que ya existen pasan a su palabra antes de
-- reemplazar el disparador que exige quién resolvió: así uno al que la
-- política ya le vació quién lo resolvió no lo frena.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table control.revision_del_equipo in access exclusive mode;

alter table control.revision_del_equipo
  drop constraint revision_del_equipo_situacion_valida,
  drop constraint revision_del_equipo_resolucion;

update control.revision_del_equipo
  set situacion = case
    when motivo_de_entrada = 'reporte' and situacion = 'aprobada' then 'desestimada'
    when motivo_de_entrada = 'reporte' and situacion = 'rechazada' then 'retirada_por_el_equipo'
    when motivo_de_entrada = 'cancelaciones' and situacion in ('aprobada', 'rechazada') then 'revisada'
    when situacion = 'retirada' then 'cerrada_por_el_negocio'
    else situacion
  end
  where situacion in ('aprobada', 'rechazada', 'retirada')
    and (motivo_de_entrada in ('reporte', 'cancelaciones') or situacion = 'retirada');

alter table control.revision_del_equipo
  add constraint revision_del_equipo_situacion_valida check (situacion in (
    'pendiente', 'aprobada', 'rechazada', 'cerrada_por_el_negocio', 'desestimada', 'retirada_por_el_equipo', 'revisada')),
  add constraint revision_del_equipo_palabra_de_su_entrada check (
    situacion = 'pendiente'
    or (motivo_de_entrada in ('primer_aviso', 'aviso_retirado') and situacion in ('aprobada', 'rechazada', 'cerrada_por_el_negocio'))
    or (motivo_de_entrada = 'reporte' and situacion in ('desestimada', 'retirada_por_el_equipo'))
    or (motivo_de_entrada = 'cancelaciones' and situacion = 'revisada')),
  add constraint revision_del_equipo_resolucion check (
    (situacion = 'pendiente' and resuelto_por is null and resuelto_en is null and motivo_codigo is null)
    or (situacion in ('aprobada', 'desestimada', 'revisada', 'cerrada_por_el_negocio')
        and resuelto_en is not null and motivo_codigo is null)
    or (situacion in ('rechazada', 'retirada_por_el_equipo') and resuelto_en is not null and motivo_codigo is not null));

comment on column control.revision_del_equipo.situacion is 'pendiente, o cómo terminó, según su motivo de entrada: un primer aviso o un aviso retirado que vuelve, aprobada, rechazada (con su motivo) o cerrada_por_el_negocio (el negocio cerró el aviso mientras esperaba); un reporte, desestimada (el aviso sigue a la vista) o retirada_por_el_equipo (con su motivo); un caso de cancelaciones, revisada. Una regla ata cada palabra a su motivo de entrada. Su ciclo de vida, aparte de estado.';

-- reemplaza: empleo.resolver_dice_quien(). Las decisiones del equipo que piden quién resolvió son también desestimada, retirada_por_el_equipo y revisada.
create or replace function empleo.resolver_dice_quien()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
       and new.resuelto_por is null then
      raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Resolver, o cambiar lo resuelto, dice quién.
  if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
     and new.resuelto_por is null
     and old.situacion is distinct from new.situacion then
    raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
  end if;
  if old.situacion <> 'pendiente' then
    -- Un caso resuelto no cambia de persona ni recupera la que perdió.
    if new.resuelto_por is not null and new.resuelto_por is distinct from old.resuelto_por then
      raise exception 'Un caso ya resuelto no cambia quién lo resolvió' using errcode = 'CV002';
    end if;
    -- Y la pierde solo pasados los años de la política, sin cambiar qué ni cuándo.
    if old.resuelto_por is not null and new.resuelto_por is null
       and ((new.situacion, new.resuelto_en, new.motivo_codigo)
              is distinct from (old.situacion, old.resuelto_en, old.motivo_codigo)
            or old.resuelto_en >= pg_catalog.now() - pg_catalog.make_interval(
                 years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'))) then
      raise exception 'Un caso resuelto pierde quién solo pasados los años de la política' using errcode = 'CV002';
    end if;
  end if;
  return new;
end
$function$;

-- reemplaza: empleo.resolver_revision(uuid, boolean, text). Misma firma y mismos errores; escribe y devuelve la palabra de su motivo de entrada.
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text;
  v_negocio uuid;
  v_motivo_de_entrada text;
  v_ids uuid[];
  v_entrevista record;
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
    perform nucleo.firmar_contexto(null, v_cuenta);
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
$function$;

-- reemplaza: empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean). El último caso resuelto de un reporte es desestimada o retirada_por_el_equipo.
create or replace function empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_hoy date := (pg_catalog.now() at time zone 'UTC')::date;
  v_tope integer;
  v_primero timestamptz;
  v_caso control.revision_del_equipo;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
begin
  if p_op_id is null or p_aviso is null or p_motivo is null then
    raise exception 'Reportar pide su op_id, el aviso y el motivo' using errcode = '22004';
  end if;
  select m.gravedad into v_gravedad from empleo.motivo_de_reporte m where m.codigo = p_motivo and m.estado = 'activo';
  if not found then
    raise exception 'El motivo no es de la lista' using errcode = '22023';
  end if;
  -- El op_id, trabado: repetirlo con lo mismo responde lo mismo sin sumar otro.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.reporte|' || p_op_id::text, 0));
  select * into v_hecho from control.reporte_de_aviso r where r.op_id = p_op_id;
  if found then
    if v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
       and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen then
      return 'recibido';
    end if;
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El tope de la cuenta: en las últimas 24 horas, lo guardado y lo que solo
  -- se contó pasado el tope del aviso; el detalle dice cuándo se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    select min(x.reportado_en) into v_primero from (
      select y.reportado_en from (
        select r.reportado_en from control.reporte_de_aviso r
          where r.cuenta_id = p_cuenta and r.reportado_en > pg_catalog.now() - interval '1 day'
        union all
        select k.reportado_en from control.reporte_contado_de_cuenta k
          where k.cuenta_id = p_cuenta and k.reportado_en > pg_catalog.now() - interval '1 day') y
        order by y.reportado_en desc limit v_tope) x
      having count(*) >= v_tope;
    if v_primero is not null then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char((v_primero + interval '1 day') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el último resuelto mientras siga
  -- valiendo (desestimado hace menos de talento.dias_tras_desestimar días y
  -- sin un motivo más grave que los suyos, o retirado, y con la misma versión
  -- del aviso); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
        and r.situacion in ('desestimada', 'retirada_por_el_equipo') and r.estado = 'activo'
      order by r.resuelto_en desc, r.id desc limit 1;
    if found then
      select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
      v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
      if v_version_del_caso is distinct from v_publicado.numero_de_version
         or (v_caso.situacion = 'desestimada'
             and (v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
                  or v_gravedad > v_caso.gravedad)) then
        v_caso := null;
      end if;
    end if;
    if v_caso.id is null then
      insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, gravedad)
        values (nucleo.uuid_nuevo(), v_negocio, p_aviso, 'reporte', v_gravedad)
        returning * into v_caso;
      v_nuevo := true;
    end if;
  end if;
  -- La gravedad del caso sube con su motivo más grave: así lo ordena la cola.
  if v_gravedad > v_caso.gravedad then
    update control.revision_del_equipo set gravedad = v_gravedad where id = v_caso.id;
  end if;

  -- Pasado el tope del aviso en el día, solo se cuenta por motivo (D3). El
  -- primer reporte de un caso nuevo siempre se guarda: el caso dice por qué entró.
  v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_aviso_al_dia');
  if not v_nuevo
     and (select count(*) from control.reporte_de_aviso r
          where r.aviso_publicado_id = p_aviso
            and r.reportado_en >= (v_hoy::timestamp at time zone 'UTC')) >= v_tope then
    insert into control.reportes_del_dia (revision_id, fecha_local, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, fecha_local, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, pg_catalog.clock_timestamp());
    end if;
  else
    insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo, origen,
        numero_de_version, cuenta_id, reportado_en)
      values (nucleo.uuid_nuevo(), p_op_id, p_aviso, v_negocio, v_caso.id, p_motivo, p_origen,
        v_publicado.numero_de_version, p_cuenta, pg_catalog.clock_timestamp());
  end if;
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$function$;

-- reemplaza: empleo.cerrar_aviso(uuid, uuid). El caso que esperaba queda cerrada_por_el_negocio, no retirada.
create or replace function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar y que la aprobación del equipo: cerrar y
  -- aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if empleo.operacion_hecha(p_op_id, 'cerrar_aviso', p_aviso_id) then
    return 'cerrado';
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  update empleo.aviso set situacion = 'cerrado' where tenant_id = v_tenant and id = p_aviso_id;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'cerrada_por_el_negocio', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  update empleo.aviso_publicado set situacion = 'cerrado'
    where id = p_aviso_id
      and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  perform empleo.anotar_operacion(p_op_id, 'cerrar_aviso', p_aviso_id);
  return 'cerrado';
end
$function$;

-- reemplaza: empleo.publicar_aviso(uuid, uuid, text). Un aviso retirado por el equipo es un caso de reporte retirada_por_el_equipo.
create or replace function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid, p_desde text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_ruc text;
  v_persona_natural boolean;
  v_pais text;
  v_zona text;
  v_fecha date;
  v_cuantas integer;
  v_tope integer;
  v_faltan text;
  v_bajo text;
  v_minimo nucleo.parametro_legal;
  v_semana text;
  v_umbral integer;
  v_dias_desde integer;
  v_dias_hasta integer;
  v_descanso integer;
  v_mes date;
  v_numero integer;
  v_retirado boolean;
begin
  perform empleo.revisar_contexto();
  -- Un candado por negocio ordena publicar, anotar el RUC y contar las del mes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como guardar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return v_aviso.situacion;
  end if;
  -- RF-TAL-04: se publica desde la situación en que la persona vio el aviso.
  -- Sin ella no hay con qué comparar: nunca se publica a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  -- Ya no está como lo vio (otro lo volvió a mostrar, lo publicó o lo cerró, o
  -- el RUC lo pausó): no se hace nada, no se anota la operación y se responde
  -- cómo está. Así un segundo «Publicar otra vez» no renueva el aviso.
  if v_aviso.situacion <> p_desde then
    return v_aviso.situacion;
  end if;
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.es_persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  if v_ruc is distinct from 'activo_y_habido' then
    raise exception 'El RUC del negocio no está activo y habido' using errcode = 'CV046',
      detail = coalesce(v_ruc, 'sin_consulta');
  end if;

  select e.pais_codigo, l.zona_horaria into strict v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  v_fecha := (pg_catalog.now() at time zone v_zona)::date;

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra publicación.
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', tiene_ruc_activo_y_habido = true,
        nombre_publico = case when v_persona_natural then null
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end
      where p.id = p_aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
    return 'publicado';
  end if;

  -- RF-TAL-03: las opciones, enteras, dentro del tope del plan y nunca bajo el mínimo.
  select count(*) into v_cuantas from empleo.aviso_opcion o
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';
  v_tope := configuracion.derecho_del_negocio('talento.opciones_por_aviso');
  if v_cuantas = 0 or v_cuantas > v_tope then
    raise exception 'El aviso tiene % opciones y su plan permite de 1 a %', v_cuantas, v_tope
      using errcode = 'CV048', detail = v_tope::text;
  end if;
  select pg_catalog.string_agg(o.orden::text || ':' || f.campo, ',' order by o.orden, f.campo) into v_faltan
    from empleo.aviso_opcion o
    cross join lateral (values ('sueldo', o.sueldo is null), ('unidad', o.unidad_codigo is null),
                               ('horasPorSemana', o.horas_por_semana is null), ('diasPorSemana', o.dias_por_semana is null),
                               ('personas', o.personas is null)) f(campo, falta)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo' and f.falta;
  if v_faltan is not null then
    raise exception 'A una opción le falta un dato' using errcode = 'CV047', detail = v_faltan;
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', v_fecha);
  -- Cuando el promedio de horas al día llega al umbral del país (4 en el
  -- Perú), lo que se gana en la semana, llevado al mes, no baja del mínimo del
  -- mes. El promedio divide entre la semana laboral D: los días de la opción,
  -- sin bajar de dias_minimos ni pasar de dias_maximos (5 y 6 en el Perú). La
  -- semana paga lo trabajado más el descanso en proporción, (D + descanso) / D;
  -- al mes o por semana no hay nada nuevo, porque ese sueldo ya paga el
  -- descanso. La semana se lleva al mes con la misma fracción del pago por
  -- semana: si fueran dos datos, la misma paga de la semana podría pasar
  -- cobrada por semana y no cobrada por hora. Los parámetros se leen solo si
  -- una opción cobra por hora o por día.
  if exists (select 1 from empleo.aviso_opcion o join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
             where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
               and u.escala_con <> 'ninguna') then
    v_semana := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.semana', v_fecha)).valor;
    v_umbral := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.completo_desde_horas_al_dia', v_fecha)).valor::integer;
    v_dias_desde := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_minimos', v_fecha)).valor::integer;
    v_dias_hasta := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_maximos', v_fecha)).valor::integer;
    v_descanso := (nucleo.parametro_vigente(v_pais, 'laboral.descanso_semanal.jornadas_pagadas', v_fecha)).valor::integer;
  end if;
  -- Las dos reglas, exactas, sin dividir ni redondear:
  --   por unidad: sueldo × denominador ≥ mínimo × numerador;
  --   por semana: sueldo × cantidad × (D + descanso) × b ≥ mínimo × a × D,
  --   con a/b la fracción de la semana y cantidad las horas o los días.
  select pg_catalog.string_agg(o.orden::text, ',' order by o.orden) into v_bajo
    from empleo.aviso_opcion o
    join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
    cross join lateral (select (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.' || o.unidad_codigo, v_fecha)).valor) f(fraccion)
    cross join lateral (select case u.escala_con when 'horas' then o.horas_por_semana when 'dias' then o.dias_por_semana end,
                               least(greatest(o.dias_por_semana, v_dias_desde), v_dias_hasta)) s(cantidad, d)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
      and (o.moneda_codigo <> v_minimo.moneda_codigo
           or o.sueldo::numeric * pg_catalog.split_part(f.fraccion, '/', 2)::numeric
              < v_minimo.valor::numeric * pg_catalog.split_part(f.fraccion, '/', 1)::numeric
           or (u.escala_con <> 'ninguna'
               and o.horas_por_semana >= v_umbral * s.d
               and o.sueldo::numeric * s.cantidad * (s.d + v_descanso) * pg_catalog.split_part(v_semana, '/', 2)::numeric
                   < v_minimo.valor::numeric * pg_catalog.split_part(v_semana, '/', 1)::numeric * s.d));
  if v_bajo is not null then
    raise exception 'El sueldo de una opción queda bajo el mínimo vigente' using errcode = 'CV049', detail = v_bajo;
  end if;

  -- RF-TAL-05: una publicación del mes, contada con el negocio trabado desde el principio.
  v_mes := pg_catalog.date_trunc('month', v_fecha)::date;
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.fecha_del_mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.requiere_experiencia,
        'opciones', pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', o.id, 'orden', o.orden,
          'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden))
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';

  -- RF-TAL-06: mientras el equipo no apruebe un primer aviso del negocio, va a
  -- su cola. Solo cuenta un caso de primer aviso: uno de cancelaciones aprobado no aprueba al negocio.
  -- RF-TAL-17: un aviso que el equipo retiró por un reporte vuelve a su cola,
  -- aunque el negocio ya esté aprobado, hasta que el equipo apruebe esa vuelta.
  -- Cada retiro pide su propia vuelta aprobada (un aviso retirado no vuelve a
  -- la vista sin una, así que no hay dos retiros sin una vuelta entre ellos):
  -- desestimar otro reporte después no cuenta como vuelta aprobada (revisión
  -- adversaria de R5).
  v_retirado := (select count(*) from control.revision_del_equipo r
                  where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'reporte'
                    and r.situacion = 'retirada_por_el_equipo' and r.estado = 'activo')
                > (select count(*) from control.revision_del_equipo r
                    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'aviso_retirado'
                      and r.situacion = 'aprobada' and r.estado = 'activo');
  if not v_retirado
     and exists (select 1 from control.revision_del_equipo r
                 where r.negocio_id = v_tenant and r.motivo_de_entrada = 'primer_aviso' and r.situacion = 'aprobada'
                   and r.estado = 'activo') then
    perform empleo.exponer_aviso(p_aviso_id);
  else
    update empleo.aviso set situacion = 'en_revision', motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), v_tenant, p_aviso_id,
              case when v_retirado then 'aviso_retirado' else 'primer_aviso' end);
  end if;

  perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
  return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
end
$function$;
