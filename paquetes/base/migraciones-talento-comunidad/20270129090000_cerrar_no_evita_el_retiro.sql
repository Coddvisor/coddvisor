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

-- Las tablas que se tocan, trabadas desde el principio: o se consiguen todas o
-- la migración se deshace y se reintenta.
lock table control.reporte_de_aviso, control.revision_del_equipo, empleo.aviso_publicado in access exclusive mode;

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

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20270114100000_escribirle_a_coddvisor.sql). Misma firma, dueño y permisos. La fase 1 cuenta el plazo de un aviso cerrado desde cerrado_en, no desde su último cambio. La fase 4 cuenta el de un reporte que llegó con su caso ya resuelto desde ese reporte. Lo demás es igual.
create or replace function empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean default true)
  returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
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

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió,
  -- o desde el reporte si llegó después: uno sumado a un retiro viejo (R34)
  -- perdería su cuenta el mismo día, y con ella el tope y el op_id repetido.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and greatest(c.resuelto_en, x.reportado_en) < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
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
$$;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion), leyendo solo los avisos sin vaciado_en, y marca vaciado_en en el aviso terminado que ya no tiene nada por vaciar, mirando otra vez su fila (R10); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes (contado desde el reporte, si llegó con el caso ya resuelto) y la de lo que solo se contó hace más de dos días (el tope es del día del local, y un día puede durar 25 horas); y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13); y vacía lo que la gente le escribió a Coddvisor (control.mensaje_a_coddvisor), el respondido pasado talento.dias_de_mensajes_respondidos y el que nadie respondió pasado talento.dias_de_mensajes_sin_responder (RF-TAL-47). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta; mensajes, las de la séptima) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';

-- ---------------------------------------------------------------------------
-- T2. Retirar no mira cómo está el aviso (RF-TAL-17 y RF-TAL-23, decisiones 1, 2 y 7)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.resolver_revision (20270112140000_el_equipo_ve_la_razon_social.sql). Misma firma, dueño y permisos. Retirar ya no pide que el aviso siga publicado o pausado; termina la espera por otro caso y el plazo para corregir, y cierra el aviso y su cara pública antes de retirar el caso. Traba las postulaciones antes de mirar la hora, y la mira en ese momento: no cancela una entrevista que se hizo mientras esperaba. Lo demás es igual.
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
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
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue como estaba) o retira el aviso esté como esté: a la vista, pausado, vencido, cerrado por el negocio, en corrección o esperando al equipo (rechazar: queda rechazado con su motivo, su cara pública cerrada y sus entrevistas vigentes canceladas por Coddvisor, con su paso en la línea de tiempo; el caso guarda la versión de la cara pública, y el negocio ya no abre lo enviado a ella o a una anterior; si esperaba por otro caso, ese termina rechazado con el mismo motivo y anotado; si corría el plazo para corregir, termina, y uno que ya pasó se queda; RF-TAL-17 y RF-TAL-23). CV054: el caso ya se resolvió. El primer aviso de una empresa no se aprueba antes de que la carga del padrón mire su razón social (CV115). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.';
comment on column control.revision_del_equipo.situacion is 'pendiente, o cómo terminó, según su motivo de entrada: un primer aviso o un aviso retirado que vuelve, aprobada, rechazada (con su motivo) o cerrada_por_el_negocio (el negocio cerró el aviso mientras esperaba); un reporte, desestimada (el aviso sigue como estaba) o retirada_por_el_equipo (con su motivo); un caso de cancelaciones, revisada. Una regla ata cada palabra a su motivo de entrada. Su ciclo de vida, aparte de estado.';
comment on column control.revision_del_equipo.numero_de_version_retirada is 'La versión de la cara pública del aviso cuando el equipo lo retiró, a la vista o ya cerrada (empleo.aviso_publicado.numero_de_version). El negocio ya no lee, responde ni escribe en las postulaciones a esa versión o a una anterior (RF-TAL-17). Llena si y solo si la situación es retirada_por_el_equipo.';

-- ---------------------------------------------------------------------------
-- T3. Un reporte a lo retirado se suma al caso que lo retiró (RF-TAL-17, decisión 4)
-- ---------------------------------------------------------------------------
-- empleo.cerrar_aviso no se toca: desde 20270110090000_cerrar_con_motivo.sql ya
-- respeta un retiro.
-- reemplaza: empleo.anotar_reporte (20270117140000_el_reporte_contado_recuerda_su_pedido.sql). Misma firma, dueño y permisos. Lee otra vez la versión de la cara pública con el candado del negocio tomado, y suma el reporte al caso que retiró esa versión antes de mirar el último desestimado. Lo demás es igual.
create or replace function empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean)
  returns text
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_zona text;
  v_inicio timestamptz;
  v_hoy date;
  v_tope integer;
  v_caso control.revision_del_equipo;
  v_version_de_hoy integer;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
  v_cuenta_del_contado uuid;
  v_es_el_mismo boolean;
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
    v_es_el_mismo := v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
      and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen;
  else
    -- Lo que solo se contó, si vino de una cuenta. La fila no dice qué aviso fue,
    -- a propósito: basta con que sea de la misma cuenta. Vaciada (se olvidó a la
    -- persona, o pasó el día), no es de nadie: contarlo otra vez volvería a
    -- anotar su cuenta (RF-TAL-16).
    select c.cuenta_id into v_cuenta_del_contado from control.reporte_contado_de_cuenta c where c.op_id = p_op_id;
    if found then
      v_es_el_mismo := coalesce(v_cuenta_del_contado = p_cuenta, false);
    end if;
  end if;
  if v_es_el_mismo then
    return 'recibido';
  elsif not v_es_el_mismo then
    -- Sin el op_id: el registro de la base no dice con qué número fue.
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El día de los dos topes es el del local del aviso, como el de las lecturas
  -- (R10, decisión 13): empieza a su medianoche. Si alguien reporta avisos de
  -- dos zonas el mismo día, el tope de su cuenta se cuenta en la zona del aviso
  -- que reporta ahora; con un solo país no pasa.
  v_zona := empleo.zona_del_aviso(v_negocio, p_aviso, v_cuenta_previa, v_tenant_previo);
  v_inicio := empleo.inicio_de_hoy(v_zona);
  v_hoy := (pg_catalog.now() at time zone v_zona)::date;

  -- El tope de la cuenta: en el día del local, lo guardado y lo que solo se
  -- contó pasado el tope del aviso; el detalle dice la próxima medianoche del
  -- local, cuando se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    if (select count(*) from (
          select 1 from control.reporte_de_aviso r
            where r.cuenta_id = p_cuenta and r.reportado_en >= v_inicio
          union all
          select 1 from control.reporte_contado_de_cuenta k
            where k.cuenta_id = p_cuenta and k.reportado_en >= v_inicio) y) >= v_tope then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char(((v_hoy + 1)::timestamp at time zone v_zona) at time zone 'UTC',
                                    'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- La versión de la cara pública, leída otra vez con el candado tomado: la de
  -- arriba es la que vio la persona. Mientras esto esperaba, el equipo pudo
  -- aprobar la vuelta de un retirado: con la de arriba, el reporte de un aviso a
  -- la vista se perdería en el caso que ya se resolvió. El reporte anota la que
  -- vio; el caso se busca con la de hoy.
  select p.numero_de_version into strict v_version_de_hoy from empleo.aviso_publicado p where p.id = p_aviso;
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el que lo retiró, mientras siga
  -- retirado (la condición de empleo.retirada_por_el_equipo), aunque este motivo
  -- sea más grave: el equipo ya decidió y no queda nada que retirar (R34); si
  -- no, el último desestimado mientras siga valiendo (hace menos de
  -- talento.dias_tras_desestimar días, sin un motivo más grave que los suyos y
  -- con la misma versión del aviso); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso
        and r.situacion = 'retirada_por_el_equipo' and r.numero_de_version_retirada >= v_version_de_hoy
      order by r.numero_de_version_retirada desc, r.id desc limit 1;
    if not found then
      select * into v_caso from control.revision_del_equipo r
        where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
          and r.situacion = 'desestimada' and r.estado = 'activo'
        order by r.resuelto_en desc, r.id desc limit 1;
      if found then
        select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
        v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
        if v_version_del_caso is distinct from v_version_de_hoy
           or v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
           or v_gravedad > v_caso.gravedad then
          v_caso := null;
        end if;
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
            and r.reportado_en >= v_inicio) >= v_tope then
    insert into control.reportes_del_dia (revision_id, fecha_local, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, fecha_local, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día, y su op_id
    -- para reconocer el pedido repetido.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, op_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, p_op_id, pg_catalog.clock_timestamp());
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
$$;
comment on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean) is
  'Anota un reporte (RF-TAL-17) con el motivo de la lista (22023 si no), el op_id trabado (lo mismo: recibido sin sumar; otros datos, o de lo que solo se contó y ya se vació: CV051; de lo que solo se contó con la misma cuenta, recibido sin comparar los datos, que no se guardan), el aviso a la vista (o, desde una postulación, aunque ya no lo esté; si no, CV043), el tope de la cuenta en el día del local del aviso, desde su medianoche, también con lo que solo se contó (CV082 con la próxima medianoche del local, cuando se libera), y el candado del negocio. Con ese candado lee otra vez la versión de la cara pública y elige el caso: el pendiente del aviso; si no, el que lo retiró, mientras siga retirado, aunque el motivo sea más grave (R34); si no, el último desestimado si sigue valiendo (D4; un motivo más grave que los suyos abre uno nuevo); si no, uno nuevo. Sube la gravedad del caso; pasado el tope del aviso en el día del local solo se cuenta por motivo (el primero de un caso nuevo siempre se guarda), y si vino de una cuenta deja su cuenta, su op_id y su hora en control.reporte_contado_de_cuenta (sin cuenta no deja fila: repetirlo suma otra vez, D3). Escribe el caso sin cuenta. Nunca la IP. La llaman solo empleo.reportar_aviso y empleo.reportar_desde_postulacion.';

-- ---------------------------------------------------------------------------
-- T4. Lo imposible, en la tabla (RF-TAL-17 y RF-TAL-23, decisión 4)
-- ---------------------------------------------------------------------------
-- Un reporte pendiente de un aviso que ya está retirado: hasta hoy podía
-- existir. No se le inventa una decisión: sale de la cola inactivo y conserva
-- sus reportes. La cuenta de quien reportó se vacía aquí, porque el trabajo que
-- la vacía espera a que el caso se resuelva, y este no se resolverá nunca.
with sin_nada_que_decidir as (
  update control.revision_del_equipo r set estado = 'inactivo'
    from empleo.aviso_publicado p
    where p.id = r.aviso_id and r.motivo_de_entrada = 'reporte' and r.situacion = 'pendiente' and r.estado = 'activo'
      and empleo.retirada_por_el_equipo(r.negocio_id, r.aviso_id, p.numero_de_version)
    returning r.id
)
update control.reporte_de_aviso x set cuenta_id = null
  where x.cuenta_id is not null and x.revision_id in (select s.id from sin_nada_que_decidir s);

create unique index revision_del_equipo_un_retiro_por_version
  on control.revision_del_equipo (negocio_id, aviso_id, numero_de_version_retirada)
  where numero_de_version_retirada is not null;
comment on index control.revision_del_equipo_un_retiro_por_version is 'Cada versión de un aviso se retira una sola vez (RF-TAL-17): entre dos retiros hay una vuelta que el equipo aprobó, con su versión nueva. También responde qué caso retiró una versión.';

create function empleo.retiro_sin_pendientes() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_publico empleo.aviso_publicado;
begin
  if new.motivo_de_entrada = 'reporte' and new.situacion = 'pendiente' and new.estado = 'activo' then
    -- El candado de publicar, cerrar, reportar y resolver: con él tomado, nadie
    -- retira ni abre otro caso mientras esto mira. Las puertas ya lo tienen.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.negocio_id::text, 0));
    if empleo.retirada_por_el_equipo(new.negocio_id, new.aviso_id,
         (select p.numero_de_version from empleo.aviso_publicado p where p.id = new.aviso_id)) then
      raise exception 'Un aviso retirado no tiene un reporte por decidir: se suma al caso que lo retiró' using errcode = '23514';
    end if;
  elsif new.situacion = 'retirada_por_el_equipo'
        and (tg_op = 'INSERT' or old.situacion is distinct from new.situacion) then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.negocio_id::text, 0));
    if exists (select 1 from control.revision_del_equipo r
               where r.negocio_id = new.negocio_id and r.aviso_id = new.aviso_id and r.id <> new.id
                 and r.motivo_de_entrada in ('reporte', 'primer_aviso', 'aviso_retirado')
                 and r.situacion = 'pendiente' and r.estado = 'activo') then
      raise exception 'Un aviso no se retira mientras le queda otro caso por decidir' using errcode = '23514';
    end if;
    select p.* into v_publico from empleo.aviso_publicado p where p.id = new.aviso_id;
    if not found or v_publico.situacion <> 'cerrado'
       or coalesce(v_publico.corregir_hasta > pg_catalog.clock_timestamp(), false)
       or v_publico.numero_de_version <> new.numero_de_version_retirada then
      raise exception 'Un caso se retira cuando la cara pública del aviso ya está cerrada, sin plazo y en esa versión' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;
comment on function empleo.retiro_sin_pendientes() is 'Rechaza (23514) lo que un retiro no puede dejar (RF-TAL-17): un reporte pendiente y activo de un aviso que sigue retirado, y un caso que pasa a retirado con otro caso del aviso por decidir, con su cara pública todavía a la vista o con plazo para corregir, o con una versión que no es la suya. Antes de mirar toma el candado del negocio, que las puertas ya tienen. La usan los disparadores retiro_sin_pendientes y retiro_sin_pendientes_al_nacer. Los casos de cancelaciones quedan fuera: nacen con una postulación ya trabada, y pedir ahí el candado se cruzaría con un retiro.';

create trigger retiro_sin_pendientes_al_nacer before insert on control.revision_del_equipo
  for each row when (new.motivo_de_entrada <> 'cancelaciones')
  execute function empleo.retiro_sin_pendientes();
comment on trigger retiro_sin_pendientes_al_nacer on control.revision_del_equipo is 'Encendido solo en sesiones normales, a propósito: restaurar una copia de respaldo mete las filas en cualquier orden, y un retiro de una versión vieja puede entrar después de un reporte de una nueva (RF-TAL-17).';
create trigger retiro_sin_pendientes before update of situacion, estado on control.revision_del_equipo
  for each row when (new.motivo_de_entrada <> 'cancelaciones')
  execute function empleo.retiro_sin_pendientes();
alter table control.revision_del_equipo enable always trigger retiro_sin_pendientes;
comment on trigger retiro_sin_pendientes on control.revision_del_equipo is 'Encendido siempre: ningún camino retira un aviso y le deja algo por decidir o a la vista (RF-TAL-17). Solo con situacion y estado: el trabajo que vacía quién resolvió escribe otra columna con postulaciones ya trabadas, y ahí no se espera el candado del negocio.';

create function empleo.retirado_no_vuelve() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
begin
  -- Sin candados: el trabajo que vacía escribe esta fila con postulaciones ya
  -- trabadas. Quien cambia estas columnas ya tiene el del negocio.
  if (new.situacion <> 'cerrado' or coalesce(new.corregir_hasta > pg_catalog.clock_timestamp(), false))
     and exists (select 1 from control.aviso_publicado_de d
                 where d.aviso_publicado_id = new.id
                   and empleo.retirada_por_el_equipo(d.negocio_id, new.id, new.numero_de_version)) then
    raise exception 'Un aviso retirado solo vuelve con una versión nueva que apruebe el equipo' using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function empleo.retirado_no_vuelve() is 'Rechaza (23514) que la cara pública de un aviso retirado, en la versión que se retiró, vuelva a la vista, quede pausada o tenga un plazo para corregir por venir (RF-TAL-17 y RF-TAL-23): solo vuelve con una versión nueva, que pone empleo.exponer_aviso cuando el equipo la aprueba. No toma ningún candado. La usa el disparador retirado_no_vuelve.';
create trigger retirado_no_vuelve before update of situacion, corregir_hasta, numero_de_version on empleo.aviso_publicado
  for each row execute function empleo.retirado_no_vuelve();
alter table empleo.aviso_publicado enable always trigger retirado_no_vuelve;
comment on trigger retirado_no_vuelve on empleo.aviso_publicado is 'Encendido siempre: ningún camino vuelve a mostrar lo que el equipo retiró (RF-TAL-17). No hace falta al nacer: un retiro pide que la cara pública ya exista, y ninguna se borra.';
