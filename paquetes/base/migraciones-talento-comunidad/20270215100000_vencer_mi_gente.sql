-- Vencer lo de Mi gente (RF-TAL-20, RF-TAL-64; R57 de Talento, T5). Plan:
-- arquitectura/talento/rondas/r57-mi-gente.
-- Errores propios: ninguno nuevo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean). Mismo cuerpo; suma la fase 9 y, antes de marcar un aviso vaciado, vacía a quién se invitó a él.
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
  v_fichas integer := 0;
  v_gente integer := 0;
  v_ids uuid[];
  v_vencidas integer;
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
    -- Y su lugar en Mi gente (RF-TAL-64), también sin esperar: quien borra un local
    -- traba toda su lista en otro orden.
    if exists (select 1 from empleo.mi_gente g where g.postulacion_id = v_fila.id) then
      perform 1 from empleo.mi_gente g where g.postulacion_id = v_fila.id for update skip locked;
      continue when not found;
    end if;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 1a. A quién se invitó a esos avisos desde Mi gente (RF-TAL-64), sin esperar a
  -- quien lo tenga: el aviso no se marca vaciado mientras le quede uno, y la próxima
  -- vuelta lo vuelve a mirar.
  v_ids := array(
    select l.id from empleo.llamado l
      join empleo.aviso_publicado a on a.id = l.aviso_publicado_id
      where a.id in (select v.id from empleo.aviso_publicado v
                      where v.vaciado_en is null and v.vence_en < v_hasta
                     union
                     select c.id from empleo.aviso_publicado c
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
        and least(a.vence_en, a.cerrado_en)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
        and l.cuenta_id is not null
      order by l.id
      limit p_lote
      for update of l skip locked);
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null and o.resultado_id = any (v_ids);
  update empleo.llamado l set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null, olvidado_en = v_ahora, estado = 'eliminado'
    where l.id = any (v_ids);
  v_gente := pg_catalog.cardinality(v_ids);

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
          and not exists (select 1 from empleo.llamado l where l.aviso_publicado_id = x.id and l.cuenta_id is not null)
        order by x.id
        limit p_lote
        for no key update of x skip locked)
      and a.vaciado_en is null
      and (a.vence_en < v_hasta or a.cerrado_en < v_hasta)
      and least(a.vence_en, a.cerrado_en)
          < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      and not exists (select 1 from empleo.postulacion p
                       where p.aviso_publicado_id = a.id and p.situacion <> 'olvidada')
      and not exists (select 1 from empleo.llamado l where l.aviso_publicado_id = a.id and l.cuenta_id is not null);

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

  -- 8. El texto de los cambios de nombre o de frase ya resueltos, a su plazo
  -- (RF-TAL-54): queda qué se decidió y cuándo. Y la huella de haberlo pedido, que
  -- confirma ese texto. Las tablas del negocio se tocan con su negocio firmado.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_cambios_de_la_ficha'));
  for v_fila in
    update control.cambio_de_ficha c
       set nombre = null, frase = null, vaciado_en = v_ahora, estado = 'eliminado'
     where c.id in (
        select x.id from control.cambio_de_ficha x
          where x.situacion <> 'pendiente' and x.vaciado_en is null and x.resuelto_en < v_hasta
            and x.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_cambios_de_la_ficha'))
          order by x.resuelto_en
          limit p_lote
          for update of x skip locked)
    returning c.negocio_id, c.resuelto_en
  loop
    v_fichas := v_fichas + 1;
    perform nucleo.firmar_contexto(v_fila.negocio_id, null);
    perform empleo.vaciar_huellas_de_la_ficha(v_fila.resuelto_en);
    perform nucleo.firmar_contexto(null, null);
  end loop;

  -- 9. Mi gente (RF-TAL-64): la pregunta que nadie respondió y el permiso que nadie
  -- renovó pierden el nombre, y sus llamados dejan de valer. Ya no se veían: su fecha
  -- los sacó. A quien la persona está respondiendo o renovando ahora se la salta.
  v_ids := array(select x.id from empleo.mi_gente x
                  where x.situacion = 'preguntada' and x.responder_hasta <= v_ahora
                  order by x.responder_hasta limit p_lote for update skip locked)
        || array(select x.id from empleo.mi_gente x
                  where x.situacion = 'guardada' and x.vence_en <= v_ahora
                  order by x.vence_en limit p_lote for update skip locked);
  update empleo.llamado l set situacion = 'fuera', respondida_en = null, estado = 'eliminado'
    where l.mi_gente_id = any (v_ids) and l.estado = 'activo';
  update empleo.mi_gente g set situacion = 'vencida', nombre = null, puesto = null, terminada_en = v_ahora, estado = 'eliminado'
    where g.id = any (v_ids);
  get diagnostics v_vencidas = row_count;
  v_gente := v_gente + v_vencidas;
  -- Quien ya no está y cuya postulación se vació no tiene por qué seguir ligada a
  -- ese negocio. Mientras la postulación siga, la fila cuida que no se le pregunte otra vez.
  v_ids := array(select x.id from empleo.mi_gente x
                  where x.situacion in ('fuera', 'vencida') and x.postulacion_id is null
                  order by x.id limit p_lote for update skip locked);
  perform empleo.olvidar_de_mi_gente(v_ids);
  v_gente := v_gente + pg_catalog.cardinality(v_ids);

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    'mensajes', v_mensajes,
    'fichas', v_fichas,
    'gente', v_gente,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion), leyendo solo los avisos sin vaciado_en, y marca vaciado_en en el aviso terminado que ya no tiene nada por vaciar, mirando otra vez su fila (R10); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes (contado desde el reporte, si llegó con el caso ya resuelto) y la de lo que solo se contó hace más de dos días (el tope es del día del local, y un día puede durar 25 horas); y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13); y vacía lo que la gente le escribió a Coddvisor (control.mensaje_a_coddvisor), el respondido pasado talento.dias_de_mensajes_respondidos y el que nadie respondió pasado talento.dias_de_mensajes_sin_responder (RF-TAL-47); y vacía el texto de los cambios de nombre o de frase de un negocio resueltos hace más de talento.dias_de_cambios_de_la_ficha, con la huella de haberlos pedido (RF-TAL-54). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos; y vence en Mi gente la pregunta que nadie respondió y el permiso que nadie renovó, vacía la cuenta de quien ya no está y cuya postulación se vació, y a quién se invitó a un aviso que se vacía (RF-TAL-64). Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta; mensajes, las de la séptima; fichas, las de la octava; gente, las de la novena y los llamados a un aviso vaciado) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
