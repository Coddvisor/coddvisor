-- El equipo lee la frase con el primer aviso y con un reporte, y aprueba el nombre y
-- la frase que leyó (RF-TAL-06, RF-TAL-17, RF-TAL-54; R46 de Talento, T10).
--
-- Antes de su primer aviso aprobado, el nombre y la frase de un negocio cambian al
-- momento: sin la huella, el equipo podría aprobar unos que no leyó. Se pide solo si
-- el negocio ya guardó su ficha, así el panel de antes sigue aprobando a los demás.
-- Errores propios: ninguno. Usa CV401 (20270130170000).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.huella_de_la_ficha(p_negocio uuid) returns text
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select nucleo.firma_del_contexto('empleo.ficha|' || pg_catalog.jsonb_build_object('nombre', t.nombre, 'frase', f.frase)::text)
    from empleo.ficha_del_negocio f
    join nucleo.tenant t on t.id = f.tenant_id
   where f.tenant_id = p_negocio and f.estado = 'activo'
$$;
comment on function empleo.huella_de_la_ficha(uuid) is 'La huella del nombre y la frase vigentes de un negocio, firmada con el secreto de la base, como la de la dirección de un local. Vacía si el negocio nunca guardó su ficha. Pide ese negocio firmado en el contexto.';
revoke execute on function empleo.huella_de_la_ficha(uuid) from public;
grant execute on function empleo.huella_de_la_ficha(uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.leer_caso(uuid). Mismo cuerpo; suma la frase y la huella de la ficha.
CREATE OR REPLACE FUNCTION empleo.leer_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_direccion jsonb;
  v_empresa jsonb;
  v_dias integer;
  v_desde timestamptz;
  v_frase text;
  v_huella_de_la_ficha text;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Las cancelaciones que lo trajeron: desde la revisión de cancelaciones
  -- anterior (o los días de la política vigente al entrar) hasta que se
  -- resolvió (o hasta hoy). Solo las fechas: ni la persona ni la entrevista.
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    v_dias := empleo.politica_vigente((select a.pais_codigo from empleo.aviso_publicado a where a.id = v_caso.aviso_id),
      'talento.dias_de_cancelaciones', (v_caso.creado_en at time zone 'UTC')::date);
    select greatest(v_caso.creado_en - pg_catalog.make_interval(days => v_dias),
                    coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
      into v_desde
      from control.revision_del_equipo r
      where r.negocio_id = v_caso.negocio_id and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
        and r.estado = 'activo' and r.id <> v_caso.id and r.resuelto_en <= v_caso.creado_en;
    select pg_catalog.jsonb_build_object('veces', count(*),
             'fechas', coalesce(pg_catalog.jsonb_agg(x.cancelada_en order by x.cancelada_en), '[]'::jsonb))
      into v_cancelaciones
      from control.cancelacion_del_negocio x
      where x.negocio_id = v_caso.negocio_id and x.cancelada_en >= v_desde
        and x.cancelada_en <= coalesce(v_caso.resuelto_en, pg_catalog.now());
  end if;
  -- Los reportes: cuántos por motivo y cuándo. Nunca quién ni de dónde.
  if v_caso.motivo_de_entrada = 'reporte' then
    v_reportes := empleo.reportes_del_caso(v_caso.id);
  end if;
  -- El primer aviso de una persona jurídica: la dirección de su local y si la
  -- última marca del equipo sigue valiendo, para verificarla (RF-TAL-14). A una
  -- persona natural, o sin una consulta válida del RUC, nunca.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_persona_juridica(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object(
        'negocio', v_caso.negocio_id, 'local', l.id, 'nombre', l.nombre, 'direccion', l.direccion,
        'huella', empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial),
        'verificada', empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null,
        'verificadaEn', case when empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null then
          (select d.verificada_en from control.direccion_verificada d
            where d.negocio_id = v_caso.negocio_id and d.establecimiento_id = l.id and d.estado = 'activo'
            order by d.verificada_en desc, d.id desc limit 1) end)
      into v_direccion
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso de una empresa: su RUC y su razón social, para compararlos
  -- con el nombre que escribió (RF-TAL-06). De una persona natural, nunca: su
  -- RUC lleva su documento. Vale también con el RUC de baja.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_negocio_de_empresa(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object('identificadorTributario', e.identificador_tributario,
        'razonSocial', e.razon_social, 'miradaEn', e.razon_social_mirada_en)
      into v_empresa
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso se aprueba con el nombre y la frase que se leyeron. La huella va antes de leerlos: si el
  -- negocio guarda en medio, no calza y se vuelve a leer. Al revés, se aprobaría lo que
  -- nadie leyó.
  if v_caso.motivo_de_entrada = 'primer_aviso' then
    v_huella_de_la_ficha := empleo.huella_de_la_ficha(v_caso.negocio_id);
  end if;
  -- El primer aviso y el que vuelve, y uno reportado: la frase que se ve, o que se
  -- va a ver, en el aviso (RF-TAL-54). De una persona natural no hay.
  if v_caso.motivo_de_entrada <> 'cancelaciones' and not empleo.es_negocio_de_persona(v_caso.negocio_id) then
    select f.frase into v_frase from empleo.ficha_del_negocio f where f.tenant_id = v_caso.negocio_id;
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.requiere_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes,
      'direccionDelLocal', v_direccion,
      'empresa', v_empresa,
      'frase', v_frase,
      'huellaDeLaFicha', v_huella_de_la_ficha)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$function$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. El caso del primer aviso de una persona jurídica trae la dirección de su local, su huella (la que pide verificar_direccion_del_local) y si la última marca del equipo sigue valiendo (direccionDelLocal); a una persona natural, nunca. El caso del primer aviso de una empresa trae además su identificador, su razón social y cuándo se miró (empresa); el de una persona natural, nunca. Salvo en uno de cancelaciones, trae la frase del negocio (RF-TAL-54); y el del primer aviso, si el negocio ya guardó su ficha, la huella del nombre y la frase que se leen, que pide empleo.resolver_revision. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';

-- contraer: empleo.resolver_revision suma un dato optativo al final, y eso no se puede reemplazar: se elimina y se crea otra vez con los mismos permisos. El servidor de antes la llama con tres datos y sigue funcionando.
drop function empleo.resolver_revision(uuid, boolean, text);
CREATE FUNCTION empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text, p_huella_de_la_ficha text DEFAULT NULL)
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
  v_espera uuid;
  v_publico empleo.aviso_publicado;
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
      update empleo.entrevista e set situacion = 'cancelada', lado_que_cancelo = 'coddvisor', cancelada_en = pg_catalog.now()
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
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
$function$;
comment on function empleo.resolver_revision(uuid, boolean, text, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue como estaba) o retira el aviso esté como esté: a la vista, pausado, vencido, cerrado por el negocio, en corrección o esperando al equipo (rechazar: queda rechazado con su motivo, su cara pública cerrada y sus entrevistas vigentes canceladas por Coddvisor, con su paso en la línea de tiempo; el caso guarda la versión de la cara pública, y el negocio ya no abre lo enviado a ella o a una anterior; si esperaba por otro caso, ese termina rechazado con el mismo motivo y anotado; si corría el plazo para corregir, termina, y uno que ya pasó se queda; RF-TAL-17 y RF-TAL-23). CV054: el caso ya se resolvió. El primer aviso de una empresa no se aprueba antes de que la carga del padrón mire su razón social (CV115). Aprobar un primer aviso dice qué nombre y qué frase se leyeron (p_huella_de_la_ficha, de empleo.leer_caso), si el negocio ya guardó su ficha: si cambiaron, CV401 (RF-TAL-54). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.';
select nucleo.preparar_puerta('empleo.resolver_revision(uuid, boolean, text, text)');
grant execute on function empleo.resolver_revision(uuid, boolean, text, text) to coddvisor_app;
