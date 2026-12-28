-- contraer: el índice aviso_publicado_cerrado se hace otra vez, sobre cerrado_en en vez de actualizado_en. Solo lo lee la fase 1 de anonimizar_vencidos, que esta misma migración cambia; no se pierde ningún dato.
--
-- R34 de Talento, solicitud 1, T1 a T4 (RF-TAL-17, RF-TAL-23, RF-TAL-20). Plan:
-- arquitectura/talento/rondas/r34-cerrar-no-evita-el-retiro.
--
-- Cerrar no evita el retiro. Un negocio reportado cerraba su aviso antes de que
-- el equipo decidiera, y con eso el equipo ya no lo podía retirar: conservaba
-- la copia de quienes lo reportaron y les seguía escribiendo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- Las dos tablas que se rellenan, trabadas desde el principio: o se consiguen
-- las dos o la migración se deshace y se reintenta.
lock table control.revision_del_equipo, empleo.aviso_publicado in access exclusive mode;

-- ---------------------------------------------------------------------------
-- T1. Cuándo se cerró un aviso (RF-TAL-20, decisión 5)
-- ---------------------------------------------------------------------------
-- El plazo para vaciar lo que se envió a un aviso cerrado se contaba desde su
-- último cambio. Retirarlo, o terminar el plazo para corregir, lo corría.
alter table empleo.aviso_publicado add column cerrado_en timestamptz;
comment on column empleo.aviso_publicado.cerrado_en is 'Cuándo se cerró la cara pública. Llena si y solo si está cerrada. La pone la base al cerrarse y no cambia mientras siga cerrada, aunque el negocio la cierre otra vez o el equipo la retire; volver a publicar la deja vacía. Desde ella, o desde vence_en si venció antes, cuenta el plazo para vaciar sus postulaciones (RF-TAL-20).';

-- Lo ya cerrado toma la fecha de su último cambio, la que se usaba hasta hoy.
-- Antes de crear el disparador, que pondría la de ahora.
update empleo.aviso_publicado set cerrado_en = actualizado_en where situacion = 'cerrado';

alter table empleo.aviso_publicado
  add constraint aviso_publicado_cerrado_con_fecha check ((situacion = 'cerrado') = (cerrado_en is not null));
comment on constraint aviso_publicado_cerrado_con_fecha on empleo.aviso_publicado is 'Una cara pública cerrada dice cuándo se cerró, y ninguna otra lleva esa fecha (RF-TAL-20): sin ella, lo que se le envió no se vaciaría a tiempo.';

create function empleo.poner_cuando_se_cerro() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if new.situacion is distinct from 'cerrado' then
    new.cerrado_en := null;
  elsif tg_op = 'UPDATE' and old.situacion = 'cerrado' then
    new.cerrado_en := old.cerrado_en;
  else
    -- La hora de después de los candados: la de cuando de verdad se cerró.
    new.cerrado_en := pg_catalog.clock_timestamp();
  end if;
  return new;
end
$$;
comment on function empleo.poner_cuando_se_cerro() is 'Pone cuándo se cerró la cara pública de un aviso (RF-TAL-20): al pasar a cerrado, la hora de ese momento; mientras siga cerrado, la que ya tenía, aunque alguien escriba otra; abierto, ninguna. La usan los disparadores cerrado_en_al_nacer y cerrado_en_al_cambiar.';

create trigger cerrado_en_al_nacer before insert on empleo.aviso_publicado
  for each row execute function empleo.poner_cuando_se_cerro();
comment on trigger cerrado_en_al_nacer on empleo.aviso_publicado is 'Encendido solo en sesiones normales, a propósito: restaurar una copia de respaldo mete cada fila con la fecha de cierre que tenía (RF-TAL-20).';
create trigger cerrado_en_al_cambiar before update of situacion, cerrado_en on empleo.aviso_publicado
  for each row execute function empleo.poner_cuando_se_cerro();
alter table empleo.aviso_publicado enable always trigger cerrado_en_al_cambiar;
comment on trigger cerrado_en_al_cambiar on empleo.aviso_publicado is 'Encendido siempre: ningún camino cierra un aviso sin decir cuándo, ni corre la fecha del que ya estaba cerrado (RF-TAL-20).';

-- La tabla ya está trabada y Talento no está abierto: el índice se hace aquí.
-- Con datos de verdad iría en un paso aparte, con create index concurrently.
drop index empleo.aviso_publicado_cerrado;
create index aviso_publicado_cerrado on empleo.aviso_publicado (cerrado_en)
  where situacion = 'cerrado' and vaciado_en is null;
comment on index empleo.aviso_publicado_cerrado is 'Los avisos cerrados que falta vaciar, por cuándo se cerraron: los busca la fase 1 de anonimizar_vencidos (RF-TAL-20).';

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20270114100000_escribirle_a_coddvisor.sql). Misma firma, dueño y permisos. La fase 1 cuenta el plazo de un aviso cerrado desde cerrado_en, no desde su último cambio. Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_invitaciones integer := 0;
  v_equipo integer := 0;
  v_casos_del_equipo integer;
  v_marcas_del_equipo integer;
  v_mensajes integer := 0;
  v_mensajes_sin_responder integer;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
  v_sin_uso_desde timestamptz;
  v_leidas_reportes integer;
  v_cuentas uuid[];
  v_espera text;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy, solo de los avisos
  -- que todavía no se vaciaron (vaciado_en vacío, R10 decisión 9). Cuándo se
  -- cerró lo dice cerrado_en, que no cambia mientras siga cerrado: ni retirarlo
  -- ni cerrarlo otra vez alargan lo que se guarda (R34). Vacía si no está
  -- cerrado, y least() no la cuenta.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_por_vaciar y aviso_publicado_cerrado, los dos solo con
  -- lo pendiente); después rige el de cada país. Cada rama busca con su
  -- índice: con un «o», PostgreSQL puede recorrer entero el de lo pendiente,
  -- que también tiene todo aviso a la vista.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where a.id in (select v.id from empleo.aviso_publicado v
                      where v.vaciado_en is null and v.vence_en < v_hasta
                     union
                     select c.id from empleo.aviso_publicado c
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
        and least(a.vence_en, a.cerrado_en)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      order by p.id
      limit p_lote
  loop
    -- Primero el candado de la persona, sin esperar; después la fila, sin
    -- esperar. Si la persona hace algo ahora (postular, retirar, olvidarse),
    -- queda para la próxima vuelta y su fila no queda trabada por esta.
    if v_fila.cuenta_id is not null and not pg_catalog.pg_try_advisory_xact_lock(
         pg_catalog.hashtextextended('empleo.persona|' || v_fila.cuenta_id::text, 0)) then
      continue;
    end if;
    perform 1 from empleo.postulacion p where p.id = v_fila.id and p.situacion <> 'olvidada'
      for update skip locked;
    continue when not found;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 1b. El aviso terminado que ya no tiene nada por vaciar queda marcado, y
  -- las vueltas siguientes no lo vuelven a leer. El plazo de su país y si
  -- le queda algo se miran antes de cortar el lote: lo que todavía no se
  -- puede marcar no lo llena. La condición se mira otra vez en la fila que se
  -- marca: si se volvió a publicar mientras corría la vuelta, ya no está
  -- terminado y no se marca. Lo que otro tiene trabado queda para la próxima
  -- vuelta. El candado es el más débil que deja cambiar la fila (como en la
  -- fase 6): no frena a quien inserta algo que apunta al aviso.
  update empleo.aviso_publicado a set vaciado_en = v_ahora
    where a.id in (
      select x.id from empleo.aviso_publicado x
        where x.id in (select v.id from empleo.aviso_publicado v
                        where v.vaciado_en is null and v.vence_en < v_hasta
                       union
                       select c.id from empleo.aviso_publicado c
                        where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
          and least(x.vence_en, x.cerrado_en)
              < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
          and not exists (select 1 from empleo.postulacion p
                           where p.aviso_publicado_id = x.id and p.situacion <> 'olvidada')
        order by x.id
        limit p_lote
        for no key update of x skip locked)
      and a.vaciado_en is null
      and (a.vence_en < v_hasta or a.cerrado_en < v_hasta)
      and least(a.vence_en, a.cerrado_en)
          < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      and not exists (select 1 from empleo.postulacion p
                       where p.aviso_publicado_id = a.id and p.situacion <> 'olvidada');

  -- 2. Las vistas más viejas que el plazo pierden su postulación: la lectura sigue contada.
  update control.postulacion_vista v set postulacion_id = null
    where v.id in (
      select x.id from control.postulacion_vista x
        join empleo.postulacion p on p.id = x.postulacion_id
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where x.postulacion_id is not null
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_vistas'))
        order by x.leido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_vistas = row_count;

  -- 3. El perfil sin uso: olvido completo, por el camino de olvidar_persona
  -- (D8), salvo si es integrante activo de un negocio o del equipo de
  -- Coddvisor (RF-TAL-20). Una persona no es de un país: rige el plazo de
  -- todo país. Recorre los perfiles (no todas las cuentas) en orden de
  -- cuenta, desde el cursor. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez. Con p_perfiles en falso
  -- (la corrida ya recorrió todos), no la hace.
  if p_perfiles then
    v_sin_uso_desde := v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso'));
    v_cuentas := array(select f.cuenta_id from empleo.perfil_postulante f
                         where f.cuenta_id is not null and (p_cursor is null or f.cuenta_id > p_cursor)
                         order by f.cuenta_id
                         limit p_lote);
    v_leidas := coalesce(pg_catalog.cardinality(v_cuentas), 0);
    v_cursor := v_cuentas[v_leidas];
    -- Olvidar a una persona no espera a nadie: si otra operación tiene una
    -- fila suya (una lectura, una sesión, un reporte en revisión), la espera
    -- se corta enseguida y la persona queda para la próxima vuelta. Sin esto,
    -- cada persona así esperaba el lock_timeout del proceso (5 s). Solo en
    -- esta fase; al terminarla vuelve el de antes.
    v_espera := pg_catalog.current_setting('lock_timeout');
    perform pg_catalog.set_config('lock_timeout', '50ms', true);
    for v_cuenta in select u from identidad.ultima_entrada_antes_de(v_sin_uso_desde, v_cuentas) u loop
      continue when not pg_catalog.pg_try_advisory_xact_lock(
        pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
      -- Con su candado (el que toma también la membresía que nace): si se
      -- volvió integrante de un negocio o entró mientras corría la vuelta, ya
      -- no se olvida.
      continue when identidad.es_integrante(v_cuenta);
      continue when not exists (select 1 from identidad.ultima_entrada_antes_de(v_sin_uso_desde, array[v_cuenta]));
      -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
      continue when exists (select 1 from control.equipo_coddvisor e
                            where e.cuenta_id = v_cuenta and e.estado = 'activo'
                              and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
      begin
        -- Sus postulaciones, sin esperar a nadie: si otra operación tiene una
        -- (retirar un aviso, una lectura), la persona queda para la próxima vuelta.
        perform 1 from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update nowait;
        perform empleo.olvidar_persona_de(v_cuenta, false);
        v_perfiles := v_perfiles + 1;
      exception when lock_not_available or deadlock_detected then
        -- El punto de guardado se deshizo: nada de esta persona cambió.
        null;
      end;
      -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
      perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');
    end loop;
    perform pg_catalog.set_config('lock_timeout', v_espera, true);
  end if;

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and c.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
        order by x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_reportes = row_count;
  -- Lo que solo se contó con una cuenta: pasados dos días ya no cuenta para su
  -- tope, que es del día del local, y un día de calendario puede durar 25 horas.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '2 days'
        order by x.reportado_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_leidas_reportes = row_count;
  v_reportes := v_reportes + v_leidas_reportes;

  -- 5. Las invitaciones que vencieron sin aceptarse: identidad vacía su correo
  -- y el de su alta permitida, sin esperar a nadie (RF-TAL-20). Empleo no
  -- escribe las tablas de identidad: llama su puerta.
  v_invitaciones := identidad.vaciar_invitaciones_vencidas(p_lote);

  -- 6. Lo anotado por el equipo de Coddvisor y quién resolvió cada caso:
  -- pasados los años de la política, la fila sigue y deja de decir quién
  -- (R13, RF-TAL-25). El caso vuelve a sellarse como el sistema, así que su
  -- «actualizado_por» tampoco dice quién.
  v_hasta := v_ahora - pg_catalog.make_interval(years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'));
  update control.lectura_del_equipo l set cuenta_id = null
    where l.id in (
      select x.id from control.lectura_del_equipo x
        where x.cuenta_id is not null and x.creado_en < v_hasta
        order by x.creado_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_equipo = row_count;
  update control.revision_del_equipo c set resuelto_por = null
    where c.id in (
      select x.id from control.revision_del_equipo x
        where x.resuelto_por is not null and x.resuelto_en < v_hasta
        order by x.resuelto_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_casos_del_equipo = row_count;
  v_equipo := v_equipo + v_casos_del_equipo;
  -- Y quién marcó la dirección de un local (R15): la marca sigue, sin quién.
  update control.direccion_verificada d set verificada_por = null
    where d.id in (
      select x.id from control.direccion_verificada x
        where x.verificada_por is not null and x.verificada_en < v_hasta
        order by x.verificada_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_marcas_del_equipo = row_count;
  v_equipo := v_equipo + v_marcas_del_equipo;

  -- 7. Lo que la gente le escribió a Coddvisor (RF-TAL-47): el respondido,
  -- desde que se respondió; el que nadie respondió, desde que llegó. Cada rama
  -- busca con su índice; el plazo más corto da el rango y después rige el de
  -- su país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_mensajes_respondidos'));
  update control.mensaje_a_coddvisor m
     set cuenta_id = null, texto = null, vaciado_en = v_ahora, estado = 'eliminado'
   where m.id in (
      select x.id from control.mensaje_a_coddvisor x
        where x.situacion = 'respondido' and x.vaciado_en is null and x.respondido_en < v_hasta
          and x.respondido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_mensajes_respondidos'))
        order by x.respondido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_mensajes = row_count;
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_mensajes_sin_responder'));
  update control.mensaje_a_coddvisor m
     set cuenta_id = null, texto = null, vaciado_en = v_ahora, estado = 'eliminado', situacion = 'cerrado'
   where m.id in (
      select x.id from control.mensaje_a_coddvisor x
        where x.situacion = 'pendiente' and x.enviado_en < v_hasta
          and x.enviado_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_mensajes_sin_responder'))
        order by x.enviado_en, x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_mensajes_sin_responder = row_count;
  v_mensajes := v_mensajes + v_mensajes_sin_responder;

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    'mensajes', v_mensajes,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$;

-- ---------------------------------------------------------------------------
-- T2. Retirar no mira cómo está el aviso (RF-TAL-17 y RF-TAL-23, decisiones 1, 2 y 7)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.resolver_revision (20270112140000_el_equipo_ve_la_razon_social.sql). Misma firma, dueño y permisos. Retirar ya no pide que el aviso siga publicado o pausado; termina la espera por otro caso y el plazo para corregir, y cierra el aviso y su cara pública antes de retirar el caso. Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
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
  -- casos, el aviso, su cara pública, el caso que lo retira, las postulaciones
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
    -- El plazo para corregir termina, si todavía no llegó. Uno que ya pasó se
    -- queda: borrarlo volvería a mostrar como enviado lo que la persona ya leyó
    -- cerrado. La hora es la de ahora, con la fila trabada: con la del inicio se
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
    -- Retirado, sus entrevistas vigentes se cancelan por Coddvisor, con sus postulaciones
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
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue como estaba) o retira el aviso esté como esté: a la vista, pausado, vencido, cerrado por el negocio, en corrección o esperando al equipo (rechazar: queda rechazado con su motivo, su cara pública cerrada y sus entrevistas vigentes canceladas por Coddvisor, con su paso en la línea de tiempo; el caso guarda la versión de la cara pública, y el negocio ya no abre lo enviado a ella o a una anterior; si esperaba por otro caso, ese termina rechazado con el mismo motivo y anotado; si corría el plazo para corregir, termina, y uno que ya pasó se queda; RF-TAL-17 y RF-TAL-23). CV054: el caso ya se resolvió. El primer aviso de una empresa no se aprueba antes de que la carga del padrón mire su razón social (CV115). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.';
