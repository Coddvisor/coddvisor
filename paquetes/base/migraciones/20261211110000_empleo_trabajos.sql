-- El módulo empleo (ola 5, rebanada R5, segunda parte): lo que hacen los dos
-- trabajos de fondo, en funciones SQL. pg-boss solo los programa, los reparte
-- y los reintenta (aplicaciones/servidor/src/trabajos.ts); la lógica vive aquí.
--   revisar_ruc (RF-TAL-04, sin que nadie publique): cada hora se buscan los
--     negocios con avisos a la vista cuya última consulta del RUC es más vieja
--     que talento.horas_entre_revisiones_de_ruc; por cada uno, el proceso lee
--     su RUC, consulta al país fuera de toda transacción y anota lo que dijo.
--     Si dejó de estar activo y habido, sus avisos públicos se pausan en la
--     misma transacción. Nunca los reanuda: eso lo hace publicar.
--   anonimizar_vencidos (RF-TAL-20, decisiones D7 y D8 de la fundadora; los
--     plazos, pendientes del abogado): vacía lo que pasó su plazo, por fases y
--     en lotes: las postulaciones de avisos que terminaron hace más de
--     talento.dias_para_anonimizar_postulacion, la postulación de las vistas
--     más viejas que talento.dias_de_vistas (la lectura sigue contada), el
--     perfil sin uso por talento.dias_perfil_sin_uso (olvido completo, por el
--     camino de olvidar_persona y sus reglas de integrantes) y la cuenta de
--     los reportes resueltos hace más de talento.dias_de_reportes.
-- No hay un trabajo que cierre los avisos vencidos: se ocultan al leer (D9).
-- Las funciones de los trabajos se llaman empleo.trabajo_*, son las únicas
-- que ejecuta coddvisor_trabajos y sellan como el sistema (sin cuenta), como
-- olvidar. Llamadas con otro rol o con un negocio o una persona abiertos
-- por el portero, CV083; la aplicación ni siquiera puede ejecutarlas.
-- Error propio nuevo:
--   CV083  una función de los trabajos se llamó fuera de su rol o con un contexto abierto
-- Usa también CV043 y CV070.
-- El orden de los candados: el de la fila (for update skip locked, en orden
-- de id) y después, sin esperar, el de la persona (pg_try_advisory_xact_lock
-- de empleo.persona|cuenta): si otra operación de la persona lo tiene, esa
-- fila queda para la próxima vuelta. El del negocio, como publicar.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant usage on schema empleo to coddvisor_trabajos;

-- ---------------------------------------------------------------------------
-- La política, con fecha y país (D7). Plazos pendientes de confirmar con el
-- abogado: están en «La lista para abrir» de arquitectura/propuestas/talento.md.
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.horas_entre_revisiones_de_ruc', '2026-12-07', 24,
   'RF-TAL-04 y decisión D7 de la fundadora del 7-dic-2026 (plan de R5)'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_para_anonimizar_postulacion', '2026-12-07', 730,
   'RF-TAL-20 y decisión D7 de la fundadora del 7-dic-2026 (plan de R5), pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_vistas', '2026-12-07', 730,
   'RF-TAL-20 y decisión D7 de la fundadora del 7-dic-2026 (plan de R5), pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_perfil_sin_uso', '2026-12-07', 730,
   'RF-TAL-20 y decisiones D7 y D8 de la fundadora del 7-dic-2026 (plan de R5), pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_reportes', '2026-12-07', 180,
   'RF-TAL-20 y decisión D7 de la fundadora del 7-dic-2026 (plan de R5), pendiente de confirmar con el abogado');
-- Con cero, todo vencería al nacer (o se consultaría el RUC sin parar).
alter table empleo.politica add constraint politica_trabajos_desde_uno
  check (clave not in ('talento.horas_entre_revisiones_de_ruc', 'talento.dias_para_anonimizar_postulacion',
                       'talento.dias_de_vistas', 'talento.dias_perfil_sin_uso', 'talento.dias_de_reportes')
         or valor >= 1);
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso o talento.dias_de_reportes.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día.';

-- ---------------------------------------------------------------------------
-- Los índices de los trabajos (BD-11)
-- ---------------------------------------------------------------------------
create index aviso_publicado_vence on empleo.aviso_publicado (vence_en);
create index aviso_publicado_cerrado on empleo.aviso_publicado (actualizado_en) where situacion = 'cerrado';
create index operacion_resultado on empleo.operacion (tenant_id, resultado_id);
create index postulacion_sin_olvidar on empleo.postulacion (aviso_publicado_id) where situacion <> 'olvidada';
create index postulacion_vista_leida on control.postulacion_vista (leido_en) where postulacion_id is not null;
create index sesion_de_la_cuenta on control.sesion (cuenta_id, actualizado_en);
create index reporte_de_aviso_del_caso_con_cuenta on control.reporte_de_aviso (revision_id) where cuenta_id is not null;

-- ---------------------------------------------------------------------------
-- La puerta de identidad: qué cuentas no entran desde una fecha
-- ---------------------------------------------------------------------------
create function identidad.ultima_entrada_antes_de(p_fecha timestamptz, p_cursor uuid, p_lote integer)
  returns setof uuid
  language sql stable
  set search_path = ''
  as $$
    select c.id from control.cuenta c
      where c.estado <> 'eliminado' and c.creado_en < p_fecha
        and (p_cursor is null or c.id > p_cursor)
        and not exists (select 1 from control.sesion s
                        where s.cuenta_id = c.id and greatest(s.creado_en, s.actualizado_en) >= p_fecha)
      order by c.id
      limit p_lote
  $$;
comment on function identidad.ultima_entrada_antes_de(timestamptz, uuid, integer) is 'Las cuentas vivas que nacieron antes de la fecha y no entraron ni usaron una sesión desde entonces, en orden de id, después del cursor (vacío: desde el principio) y hasta el lote. Es la puerta de identidad para saber qué perfiles no se usan (RF-TAL-20): empleo no lee control.sesion. La llama solo empleo.trabajo_anonimizar_vencidos; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- Quién llama a un trabajo
-- ---------------------------------------------------------------------------
create function empleo.revisar_trabajo() returns void
  language plpgsql stable
  set search_path = ''
  as $$
begin
  -- El rol con que se llamó (set role), que una función security definer no cambia.
  if pg_catalog.current_setting('role') is distinct from 'coddvisor_trabajos'
     or nucleo.tenant_actual() is not null or nucleo.cuenta_actual() is not null then
    raise exception 'Una función de los trabajos corre solo con coddvisor_trabajos y sin contexto abierto'
      using errcode = 'CV083';
  end if;
  -- Los candados cuentan después de esperar solo en read committed.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
end
$$;
comment on function empleo.revisar_trabajo() is 'Frena con CV083 una función de los trabajos llamada con otro rol que coddvisor_trabajos o con un negocio o una persona abiertos por el portero, y con CV055 fuera de read committed.';

create function empleo.plazo_menor_de_hoy(p_clave text) returns integer
  language sql stable
  set search_path = ''
  as $$
    select pg_catalog.min(empleo.politica_de_hoy(x.pais_codigo, p_clave))
      from (select distinct p.pais_codigo from empleo.politica p where p.clave = p_clave) x
  $$;
comment on function empleo.plazo_menor_de_hoy(text) is 'El valor más chico vigente hoy de una política de empleo en todos los países que la tienen (y la de todo país). Los trabajos lo usan para filtrar por rango con su índice antes de mirar el plazo de cada país.';

create function empleo.revisar_lote(p_lote integer) returns void
  language plpgsql immutable
  set search_path = ''
  as $$
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote de un trabajo va de 1 a 1000' using errcode = '22023';
  end if;
end
$$;
comment on function empleo.revisar_lote(integer) is 'Frena con 22023 un lote de trabajo vacío, menor que 1 o mayor que 1000.';

-- ---------------------------------------------------------------------------
-- revisar_ruc (RF-TAL-04)
-- ---------------------------------------------------------------------------
create function empleo.trabajo_negocios_por_revisar(p_lote integer) returns setof uuid
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  return query
    with vistos as (
      select distinct d.negocio_id, p.pais_codigo
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
        where p.situacion = 'visible' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
    )
    select v.negocio_id from vistos v
      cross join lateral (select max(r.consultado_en) as ultima from control.verificacion_negocio r
                          where r.negocio_id = v.negocio_id and r.estado = 'activo') u
      where u.ultima is null
         or u.ultima < pg_catalog.now()
                       - pg_catalog.make_interval(hours => empleo.politica_de_hoy(v.pais_codigo, 'talento.horas_entre_revisiones_de_ruc'))
      order by u.ultima nulls first, v.negocio_id
      limit p_lote;
end
$$;
comment on function empleo.trabajo_negocios_por_revisar(integer) is 'Los negocios con avisos a la vista y sin vencer cuya última consulta del RUC es más vieja que talento.horas_entre_revisiones_de_ruc de su país, vigente hoy (sin una, CV070): primero el de la consulta más vieja, hasta el lote (de 1 a 1000). Solo coddvisor_trabajos sin contexto (CV083).';
grant execute on function empleo.trabajo_negocios_por_revisar(integer) to coddvisor_trabajos;

create function empleo.trabajo_ruc_de(p_negocio uuid, out pais_codigo text, out identificador text, out consultado_en timestamptz)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
begin
  perform empleo.revisar_trabajo();
  -- La empresa es del negocio: se abre solo para leerla, sin cuenta.
  perform nucleo.firmar_contexto(p_negocio, null);
  select e.pais_codigo, e.identificador_tributario into pais_codigo, identificador
    from nucleo.empresa e
    where e.tenant_id = p_negocio and e.estado = 'activo'
    order by e.creado_en, e.id
    limit 1;
  perform nucleo.firmar_contexto(null, null);
  -- La hora de la consulta la da el reloj de la base antes de consultar, el
  -- mismo que compara la anotación: manda la consulta más reciente.
  consultado_en := pg_catalog.clock_timestamp();
end
$$;
comment on function empleo.trabajo_ruc_de(uuid) is 'El país y el RUC de un negocio (vacíos si no tiene empresa activa) y la hora de la base antes de consultarlo, para el trabajo revisar_ruc. Solo coddvisor_trabajos sin contexto (CV083).';
grant execute on function empleo.trabajo_ruc_de(uuid) to coddvisor_trabajos;

create function empleo.trabajo_anotar_verificacion(
  p_trabajo_id uuid,
  p_negocio uuid,
  p_ruc text,
  p_situacion text,
  p_persona_natural boolean,
  p_fuente text,
  p_consultado_en timestamptz
) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_anotada boolean;
begin
  perform empleo.revisar_trabajo();
  if p_trabajo_id is null or p_negocio is null or p_ruc is null or p_consultado_en is null then
    raise exception 'Anotar una consulta del RUC pide el trabajo, el negocio, el RUC y la hora' using errcode = '22004';
  end if;
  perform nucleo.firmar_contexto(p_negocio, null);
  -- Lo consultado es el RUC de este negocio: si cambió mientras se consultaba, no se anota.
  if not exists (select 1 from nucleo.empresa e
                 where e.tenant_id = p_negocio and e.identificador_tributario = p_ruc and e.estado = 'activo') then
    perform nucleo.firmar_contexto(null, null);
    return 'otro_ruc';
  end if;
  v_anotada := empleo.anotar_verificacion_de(p_negocio, p_situacion, p_persona_natural, p_fuente, p_consultado_en, p_trabajo_id);
  perform nucleo.firmar_contexto(null, null);
  return case when v_anotada then 'anotada' else 'repetida' end;
end
$$;
comment on function empleo.trabajo_anotar_verificacion(uuid, uuid, text, text, boolean, text, timestamptz) is 'El trabajo revisar_ruc anota lo que dijo la consulta del RUC de un negocio (RF-TAL-04), sellando como el sistema: si no es más su RUC, otro_ruc y no anota; si el mismo trabajo ya la anotó (se reintentó), repetida; si no, anotada. Una respuesta vieja queda en el registro pero no manda. Si el RUC no está activo y habido, pausa sus avisos públicos en la misma transacción, con el candado del negocio; nunca los reanuda. Solo coddvisor_trabajos sin contexto (CV083).';
grant execute on function empleo.trabajo_anotar_verificacion(uuid, uuid, text, text, boolean, text, timestamptz) to coddvisor_trabajos;

-- ---------------------------------------------------------------------------
-- anonimizar_vencidos (RF-TAL-20)
-- ---------------------------------------------------------------------------
create function empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_vence y aviso_publicado_cerrado); después rige el de cada país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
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
  -- (D8), con sus reglas de integrantes. Una persona no es de un país: rige
  -- el plazo de todo país. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez.
  for v_cuenta in
    select u from identidad.ultima_entrada_antes_de(
      v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso')),
      p_cursor, p_lote) u
  loop
    v_leidas := v_leidas + 1;
    v_cursor := v_cuenta;
    continue when not exists (select 1 from empleo.perfil_postulante f where f.cuenta_id = v_cuenta);
    -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
    continue when exists (select 1 from control.equipo_coddvisor e
                          where e.cuenta_id = v_cuenta and e.estado = 'activo'
                            and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
    continue when not pg_catalog.pg_try_advisory_xact_lock(
      pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
    perform empleo.olvidar_persona_de(v_cuenta, false);
    -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
    perform nucleo.abrir_puerta('empleo.anonimizar_vencidos');
    v_perfiles := v_perfiles + 1;
  end loop;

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

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    -- Si se leyó un lote entero de cuentas sin uso, la próxima llamada sigue desde aquí.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$$;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido, saltando a quien es del equipo de Coddvisor), desde el cursor; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes. Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, los dos sin esperar: si otra operación los tiene, la salta y no traba nada suyo. Sella como el sistema. Nunca toca los libros. Devuelve cuántas filas vació por fase y el cursor de las cuentas sin uso (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
grant execute on function empleo.trabajo_anonimizar_vencidos(integer, uuid) to coddvisor_trabajos;

-- identidad.olvidar_cuenta ahora la llama empleo.olvidar_persona_de (olvidarme y el perfil sin uso).
comment on function identidad.olvidar_cuenta(uuid) is 'Vacía el navegador de las sesiones de la cuenta y, si nunca fue integrante de un negocio (activa, suspendida o de baja; una invitación sin aceptar no cuenta), olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor y el correo de su alta permitida por olvidado:<id>, y cierra sus sesiones. Con una membresía, conserva su nombre y su correo, que los libros del negocio nombran. Devuelve si la cuenta quedó olvidada. La llama solo empleo.olvidar_persona_de (olvidarme y el trabajo anonimizar_vencidos), con el candado de la persona; la aplicación no la ejecuta.';
