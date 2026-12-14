-- Los cimientos de la base, solicitud 5 (R10 de Talento, T20 y T21): lo
-- vencido no pesa, ni en la lista pública (RF-TAL-07) ni en el vaciado
-- (RF-TAL-20). Plan: arquitectura/talento/rondas/r10-cimientos-de-la-base,
-- decisiones 8 y 9.
--
-- T20, la lista pública.
-- Lo vencido sigue `visible` en empleo.aviso_publicado: la lista lo saltaba
-- con `vence_en > now()`, pero una página que no se llena (la última, o un
-- filtro poco común) recorría el índice de la lista hasta el final. Ningún
-- aviso a la vista se publicó hace más días que los del plan más largo, porque
-- publicar fija las dos fechas juntas. La consulta de la lista
-- (modulos/empleo/servidor/rutas.ts) se acota con este número y lee solo lo
-- publicado dentro de esos días.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.dias_de_publicacion_mas_largos() returns integer
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_dias integer;
begin
  select pg_catalog.max(d.valor) into v_dias
    from configuracion.derecho d
   where d.clave = 'talento.dias_publicado';
  -- Sin el derecho, la lista no se vacía en silencio: CV041, como en
  -- configuracion.derecho_del_negocio.
  if v_dias is null then
    raise exception 'Ningún plan tiene el derecho talento.dias_publicado' using errcode = 'CV041';
  end if;
  return v_dias;
end;
$$;
comment on function empleo.dias_de_publicacion_mas_largos() is 'Los días de publicación más largos de cualquier plan: el mayor talento.dias_publicado de configuracion.derecho, en cualquier estado (CV041 si ningún plan lo tiene), para no sacar de la lista un aviso que se publicó con un plan que después cambió. Acota la lista pública (RF-TAL-07): nada a la vista se publicó hace más días. Bajar los días de un plan saca de la lista, antes de vencer, los avisos ya publicados con más días: se planea junto con lo que ya está a la vista.';
grant execute on function empleo.dias_de_publicacion_mas_largos() to coddvisor_app;

-- T21, el vaciado lee solo lo pendiente (decisión 9). La fase 1 de
-- anonimizar_vencidos releía cada vuelta todo aviso terminado antes del plazo
-- y buscaba sus postulaciones sin vaciar: en el año 10, unos 9,6 millones de
-- avisos por vuelta. Ahora marca el aviso cuando ya no le queda nada, y cada
-- vuelta lee solo lo que falta.
-- La tabla queda trabada mientras dura la migración: el add column lo pide, y
-- los dos índices se crean dentro de la transacción. Vale mientras
-- aviso_publicado no esté en una base con datos de verdad; con datos, los
-- índices van en un paso aparte con create index concurrently (skill
-- base-de-datos).
lock table empleo.aviso_publicado in access exclusive mode;

alter table empleo.aviso_publicado add column vaciado_en timestamptz;
comment on column empleo.aviso_publicado.vaciado_en is 'Cuándo el trabajo anonimizar_vencidos terminó de vaciar sus postulaciones (RF-TAL-20). Vacío mientras quede algo por vaciar; volver a publicar lo deja vacío otra vez.';

-- contraer: el índice aviso_publicado_cerrado pasa a parcial, solo con lo que
-- falta vaciar. Solo lo lee la fase 1 de anonimizar_vencidos; se crea otra vez
-- con el mismo nombre en esta migración y no se pierde ningún dato.
drop index empleo.aviso_publicado_cerrado;
create index aviso_publicado_cerrado on empleo.aviso_publicado (actualizado_en)
  where situacion = 'cerrado' and vaciado_en is null;
comment on index empleo.aviso_publicado_cerrado is 'Los avisos cerrados que falta vaciar, por cuándo se cerraron: los busca la fase 1 de anonimizar_vencidos (RF-TAL-20).';
-- aviso_publicado_vence se queda como está: también lo lee la cifra de avisos
-- vigentes del panel del equipo (vence_en > ahora). El vaciado tiene el suyo.
create index aviso_publicado_por_vaciar on empleo.aviso_publicado (vence_en) where vaciado_en is null;
comment on index empleo.aviso_publicado_por_vaciar is 'Los avisos que falta vaciar, por su vencimiento: los busca la fase 1 de anonimizar_vencidos (RF-TAL-20). Lo ya vaciado no está.';

-- reemplaza: empleo.exponer_aviso (20261213090000_minimo_con_dias_por_semana.sql). Volver a publicar deja vaciado_en vacío: el aviso queda pendiente de vaciar cuando termine otra vez. Lo demás es igual.
create or replace function empleo.exponer_aviso(p_aviso_id uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_lugar record;
  v_ver record;
  v_numero integer;
  v_visible boolean;
  v_dueno uuid;
  v_dias integer := configuracion.derecho_del_negocio('talento.dias_publicado');
begin
  -- La fila pública es del negocio que la expuso primero: otro con el mismo id no la toca.
  insert into control.aviso_publicado_de (aviso_publicado_id, negocio_id) values (p_aviso_id, v_tenant)
    on conflict (aviso_publicado_id) do nothing;
  select d.negocio_id into strict v_dueno from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso_id;
  if v_dueno <> v_tenant then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- RF-TAL-04: sin el RUC activo y habido según su última consulta, queda pausado, nunca visible.
  select v.situacion, v.persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, pide_experiencia,
      nombre_publico, ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.pide_experiencia, case when v_ver.persona_natural then null else v_lugar.nombre end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      pide_experiencia = excluded.pide_experiencia, nombre_publico = excluded.nombre_publico,
      ruc_activo_y_habido = excluded.ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo', vaciado_en = null;

  update empleo.opcion_publicada p set estado = 'eliminado'
    where p.aviso_publicado_id = p_aviso_id and p.estado = 'activo'
      and not exists (select 1 from empleo.aviso_opcion o
                      where o.tenant_id = v_tenant and o.id = p.id and o.aviso_id = p_aviso_id and o.estado = 'activo');
  insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales,
      unidad_codigo, horas_por_semana, dias_por_semana, personas)
    select o.id, p_aviso_id, o.orden, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo,
           o.horas_por_semana, o.dias_por_semana, o.personas
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
    on conflict (id) do update set orden = excluded.orden, sueldo = excluded.sueldo,
      moneda_codigo = excluded.moneda_codigo, moneda_decimales = excluded.moneda_decimales,
      unidad_codigo = excluded.unidad_codigo, horas_por_semana = excluded.horas_por_semana,
      dias_por_semana = excluded.dias_por_semana,
      personas = excluded.personas, estado = 'activo';
end
$$;

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20261224090000_primera_entrevista_por_llamada.sql). La fase 1 lee solo los avisos con vaciado_en vacío y, al terminar, marca el aviso terminado que ya no tiene nada por vaciar (1b). Lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO pg_catalog, pg_temp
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
  -- que todavía no se vaciaron (vaciado_en vacío, R10 decisión 9).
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
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.actualizado_en < v_hasta)
        and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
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
                        where c.vaciado_en is null and c.situacion = 'cerrado' and c.actualizado_en < v_hasta)
          and least(x.vence_en, case when x.situacion = 'cerrado' then x.actualizado_en end)
              < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
          and not exists (select 1 from empleo.postulacion p
                           where p.aviso_publicado_id = x.id and p.situacion <> 'olvidada')
        order by x.id
        limit p_lote
        for no key update of x skip locked)
      and a.vaciado_en is null
      and (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
      and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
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
  -- Lo que solo se contó con una cuenta: pasado el día, ya no cuenta para su tope.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '1 day'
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

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$
;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion), leyendo solo los avisos sin vaciado_en, y marca vaciado_en en el aviso terminado que ya no tiene nada por vaciar, mirando otra vez su fila (R10); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes y la de lo que solo se contó hace más de un día; y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
