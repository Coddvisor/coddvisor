-- Talento: el mínimo mira las horas y los días de cada opción (RF-TAL-03).
-- Cada opción dice cuántos días por semana se trabaja. Cuando el promedio de
-- horas al día llega al umbral del país, el total del mes no baja del sueldo
-- mínimo mensual. En el Perú el umbral es 4 horas (Tribunal de SUNAFIL,
-- resolución 942-2022, y Casación 18749-2016), y el promedio divide las horas
-- de la semana entre la semana laboral de la empresa, 5 o 6 días (DS
-- 001-96-TR, art. 12; MTPE, informe 136-2018): 6 si la opción trabaja 6 días
-- o más, y si no 5, que protege a la persona. El total cuenta el descanso
-- semanal, que también se paga en proporción a los días trabajados (DL 713,
-- art. 4), y lleva la semana al mes con la fracción del pago por semana (30/7
-- en el Perú). El umbral, la semana laboral, el descanso y la fracción son
-- parámetros del país (paquetes/paises/pe/semillas.ts); con qué crece cada
-- unidad de pago, un dato de su catálogo. Debajo del umbral rige solo la
-- conversión por unidad, como antes. Lo explica
-- arquitectura/talento/propuestas/talento.md, «El mínimo de ley en cada
-- opción». Solo agrega. Sin errores propios nuevos: lo que falta es CV047
-- (diasPorSemana) y lo que queda debajo, CV049.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.guardar_aviso (20261212090000_integrantes.sql). Misma
-- firma; guarda también los días por semana de cada opción (diasPorSemana).
create or replace function empleo.guardar_aviso(
  p_op_id uuid,
  p_aviso_id uuid,
  p_establecimiento uuid,
  p_oficio text,
  p_puesto text,
  p_tareas text,
  p_pide_experiencia boolean,
  p_opciones jsonb,
  p_version integer
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_pais text;
  v_zona text;
  v_minimo nucleo.parametro_legal;
  v_decimales smallint;
  v_opcion jsonb;
  v_orden smallint := 0;
begin
  perform empleo.revisar_contexto();
  if p_aviso_id is null then
    raise exception 'Guardar un aviso pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if found then
    perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
    -- Uno pausado tampoco: volver a mostrarlo no revisa de nuevo lo que tiene.
    if v_aviso.situacion in ('en_revision', 'publicado', 'pausado') then
      raise exception 'Un aviso % no se cambia: ciérrelo y publique otro', v_aviso.situacion using errcode = 'CV045';
    end if;
    -- Se cambia sobre lo que vio quien guarda: si otro lo guardó antes, no lo pisa.
    if p_version is distinct from v_aviso.version then
      raise exception 'El aviso cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update empleo.aviso set establecimiento_id = p_establecimiento, oficio_codigo = p_oficio,
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), pide_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, pide_experiencia)
      values (v_tenant, p_aviso_id, p_establecimiento, p_oficio, p_puesto, coalesce(p_tareas, ''),
              coalesce(p_pide_experiencia, false));
  end if;

  -- El sueldo va en la moneda del sueldo mínimo del país del local.
  select e.pais_codigo, l.zona_horaria into v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = p_establecimiento and l.estado = 'activo';
  if not found then
    raise exception 'El local no es del negocio' using errcode = 'CV043';
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', (pg_catalog.now() at time zone v_zona)::date);
  select m.decimales into strict v_decimales from nucleo.moneda m where m.codigo = v_minimo.moneda_codigo;

  for v_opcion in select x from pg_catalog.jsonb_array_elements(p_opciones) x loop
    v_orden := v_orden + 1;
    insert into empleo.aviso_opcion (tenant_id, id, aviso_id, orden, sueldo, moneda_codigo, moneda_decimales,
        unidad_codigo, horas_por_semana, dias_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'diasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$$;
comment on function empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer) is 'Crea o cambia un aviso que no está publicado, pausado ni en revisión, con sus opciones, para quien tiene permiso de publicar en ese local; el permiso se revisa antes que el op_id. Cambiarlo pide la versión que se vio (vacía al crear): si otro lo guardó antes, CV057. Es la única puerta que escribe el aviso vivo: la aplicación solo lo lee. El mismo op_id no lo guarda dos veces.';

-- reemplaza: empleo.exponer_aviso (20261208100000_empleo_avisos.sql). Misma
-- firma; copia también los días por semana a lo público.
create or replace function empleo.exponer_aviso(p_aviso_id uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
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
      estado = 'activo';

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
comment on function empleo.exponer_aviso(uuid) is 'Pone el aviso del negocio abierto en lo público, sin la dirección ni el negocio en la lista, con su vencimiento según el plan. Si el RUC ya no está activo y habido, lo deja pausado. Una fila pública de otro negocio con el mismo id es CV043. La llaman solo publicar_aviso y la aprobación del equipo; la aplicación no la ejecuta. No vuelve a mirar el sueldo mínimo: se revisa una vez, el día en que el negocio publica (RF-TAL-03, decisión del 8-dic-2026).';

-- reemplaza: empleo.publicar_aviso (20261211090000_empleo_reportes.sql).
-- Misma firma; una opción sin días por semana es CV047, y cuando el promedio
-- de horas al día llega al umbral del país, el total del mes no baja del
-- mínimo (CV049). La versión anota los días.
create or replace function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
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

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra
  -- publicación, y sin volver a mirar el mínimo: se revisó el día en que se
  -- publicó (RF-TAL-03, decisión del 8-dic-2026).
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', ruc_activo_y_habido = true,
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
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.pide_experiencia,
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
                    and r.situacion = 'rechazada' and r.estado = 'activo')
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
$$;
comment on function empleo.publicar_aviso(uuid, uuid) is 'Publica o renueva un aviso del negocio abierto, en una sola transacción: revisa el permiso en su local, el RUC activo y habido, cada opción entera (con sus días por semana) y sobre el mínimo vigente a la fecha del local, por unidad y, cuando el promedio de horas al día sobre la semana laboral llega al umbral (los dos, del país), también en el total del mes con el descanso pagado en proporción, y una publicación del mes con el negocio trabado. Anexa la publicación usada y la versión. El mínimo se revisa solo aquí: ni la aprobación del equipo ni volver a mostrar un aviso pausado lo miran otra vez. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola; un aviso que el equipo retiró por un reporte (RF-TAL-17) también, como aviso_retirado, hasta que el equipo apruebe su vuelta. El mismo op_id no publica dos veces. Devuelve la situación del aviso.';

-- reemplaza: empleo.leer_caso (20261211090000_empleo_reportes.sql). Misma
-- firma; el equipo ve también los días por semana de cada opción.
create or replace function empleo.leer_caso(p_revision uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_dias integer;
  v_desde timestamptz;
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
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones ni la dirección exacta.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.pide_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones ni la dirección; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';

-- ---------------------------------------------------------------------------
-- Lo que cambia en tablas que ya existen, al final: sus candados se toman lo
-- más tarde posible y en el orden de la aplicación, que escribe la opción y
-- después revisa su unidad por la clave foránea (guardar_aviso y
-- exponer_aviso). Así la migración no se cruza con un guardado en curso. Estas
-- tablas no llegaron todavía a una base con datos: por eso los «check» van sin
-- «not valid» y la copia pública nace con sus días obligatorios. Cuando
-- lleguen, un cambio así irá con «not valid» y su «validate constraint»
-- aparte, y una columna obligatoria, con su relleno.
-- ---------------------------------------------------------------------------
-- Los días por semana de cada opción, al lado de sus horas. Vacíos en un
-- borrador; publicar los exige (CV047).
alter table empleo.aviso_opcion
  add column dias_por_semana smallint constraint aviso_opcion_dias_validos check (dias_por_semana between 1 and 7),
  add constraint aviso_opcion_horas_caben_en_los_dias
    check (horas_por_semana is null or dias_por_semana is null or horas_por_semana <= 24 * dias_por_semana);
comment on table empleo.aviso_opcion is 'Cada opción de un aviso: su sueldo bruto, su unidad de pago, sus horas y sus días por semana y cuántas personas busca. En un borrador puede faltar algo; publicar lo exige todo (RF-TAL-03).';
comment on column empleo.aviso_opcion.dias_por_semana is 'Cuántos días por semana se trabaja, de 1 a 7; las horas por semana caben en ellos. Vacío en un borrador.';

-- Lo público sale entero, como sus horas: no hay opción pública sin sus días.
alter table empleo.opcion_publicada
  add column dias_por_semana smallint not null constraint opcion_publicada_dias_validos check (dias_por_semana between 1 and 7),
  add constraint opcion_publicada_horas_caben_en_los_dias check (horas_por_semana <= 24 * dias_por_semana);
comment on table empleo.opcion_publicada is 'Las opciones de un aviso publicado, con su sueldo, sus horas y sus días por semana a la vista. Su id es el de la opción del aviso.';
comment on column empleo.opcion_publicada.dias_por_semana is 'Cuántos días por semana se trabaja, de 1 a 7; las horas por semana caben en ellos.';

-- Con qué crece lo que se cobra en la semana: por hora, con las horas; por
-- día, con los días; al mes o por semana, con nada, porque ese sueldo ya paga
-- el descanso. Se agrega vacía, se llena y después no puede quedar vacía: una
-- unidad nueva tiene que decir la suya.
alter table empleo.unidad_de_pago
  add column escala_con text constraint unidad_de_pago_escala_con_valida check (escala_con in ('horas', 'dias', 'ninguna'));
comment on column empleo.unidad_de_pago.escala_con is 'Con qué crece lo que se cobra en la semana: horas (se paga por hora), dias (se paga por día) o ninguna (el sueldo es de la semana o del mes y ya paga el descanso). Lo usa la regla del mínimo cuando el promedio de horas al día llega al umbral del país (RF-TAL-03).';
update empleo.unidad_de_pago set escala_con = 'horas' where codigo = 'hora';
update empleo.unidad_de_pago set escala_con = 'dias' where codigo = 'dia';
update empleo.unidad_de_pago set escala_con = 'ninguna' where codigo in ('semana', 'mes');
alter table empleo.unidad_de_pago alter column escala_con set not null;
