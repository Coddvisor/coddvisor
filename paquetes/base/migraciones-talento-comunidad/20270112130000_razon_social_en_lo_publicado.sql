-- La ficha pública de una empresa muestra la razón social del padrón debajo del
-- nombre que escribió el negocio (RF-TAL-04; R29 de Talento, T9, decisión 6).
--
-- Se copia al publicar, como el nombre, y nunca la de una persona natural. La
-- carga del padrón la pone al día con una puerta de empleo, en la transacción
-- que la guarda: el núcleo no sabe de avisos. La puerta compara todo lo
-- publicado y no solo lo que cambió hoy: si un aviso salió a la vez que la
-- carga, la carga siguiente lo alcanza.
--
-- La columna nace vacía y sin valor por defecto: no reescribe la tabla. Lo ya
-- publicado la recibe con la próxima carga.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.aviso_publicado add column razon_social text;
alter table empleo.aviso_publicado alter column razon_social set statistics 0;
comment on column empleo.aviso_publicado.razon_social is '[personal] La razón social de la empresa en la consulta de su país, copia de nucleo.empresa, solo para la ficha. Vacía si el RUC es de una persona natural o si todavía no se leyó (RF-TAL-04).';

-- reemplaza: empleo.exponer_aviso(uuid). Mismo cuerpo; copia además la razón social de la empresa.
CREATE OR REPLACE FUNCTION empleo.exponer_aviso(p_aviso_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  select v.situacion, v.es_persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre, e.razon_social
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia,
      nombre_publico, razon_social, tiene_ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.requiere_experiencia, case when v_ver.es_persona_natural then null else v_lugar.nombre end,
            case when v_ver.es_persona_natural then null else v_lugar.razon_social end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      requiere_experiencia = excluded.requiere_experiencia, nombre_publico = excluded.nombre_publico,
      razon_social = excluded.razon_social,
      tiene_ruc_activo_y_habido = excluded.tiene_ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo', vaciado_en = null,
      -- El aviso vuelve: ya no se está corrigiendo (RF-TAL-23).
      corregir_hasta = null;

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
$function$;

-- reemplaza: empleo.publicar_aviso(uuid,uuid,text). Mismo cuerpo; el aviso que vuelve de la pausa trae además la razón social de hoy.
CREATE OR REPLACE FUNCTION empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid, p_desde text)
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
      and v.consultado_en > empleo.ultima_correccion_del_identificador(v_tenant)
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
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end,
        razon_social = case when v_persona_natural then null
                            else (select e.razon_social from nucleo.establecimiento l
                                    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
                                   where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id) end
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


create function empleo.padron_publicar_razones_sociales(p_pais text)
 returns integer
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_negocio uuid;
  v_cuantos integer;
  v_aviso record;
  v_avisos uuid[] := '{}';
  v_razones text[] := '{}';
begin
  -- Primero recorre los negocios sin trabar nada: son todos, aunque hoy cambie
  -- uno, y quien postula traba la cara pública de su aviso (RF-TAL-08).
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) loop
    perform nucleo.firmar_contexto(v_negocio, null);
    for v_aviso in
      select p.id, e.razon_social
        from control.aviso_publicado_de d
        join empleo.aviso_publicado p on p.id = d.aviso_publicado_id
        join empleo.aviso a on a.tenant_id = d.negocio_id and a.id = d.aviso_publicado_id
        join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
        join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
       where d.negocio_id = v_negocio and p.pais_codigo = p_pais
         and p.situacion in ('visible', 'pausado') and p.razon_social is distinct from e.razon_social
    loop
      v_avisos := array_append(v_avisos, v_aviso.id);
      v_razones := array_append(v_razones, v_aviso.razon_social);
    end loop;
  end loop;
  perform nucleo.firmar_contexto(null, null);
  -- Después toma solo lo que cambia y lo escribe de una vez. En orden de id,
  -- como lo toma empleo.anotar_verificacion_de al pausarlos: así no se traban.
  -- Vuelve a mirar la situación: lo que se cerró mientras tanto no se toca, ya
  -- no se muestra y su última fecha de cambio decide cuándo se vacía.
  perform 1 from empleo.aviso_publicado p
    where p.id = any(v_avisos) and p.situacion in ('visible', 'pausado')
    order by p.id for no key update of p;
  update empleo.aviso_publicado p set razon_social = n.razon_social
    from unnest(v_avisos, v_razones) as n(id, razon_social)
    where p.id = n.id and p.situacion in ('visible', 'pausado');
  get diagnostics v_cuantos = row_count;
  return v_cuantos;
end
$function$;
comment on function empleo.padron_publicar_razones_sociales(text) is 'Pone en los avisos a la vista o pausados de las empresas del país la razón social que hoy tiene su empresa, y dice cuántos cambió. La llama la carga del padrón después de empleo.padron_anotar_razones_sociales. Nunca toca los de una persona natural ni los cerrados.';
select nucleo.preparar_puerta('empleo.padron_publicar_razones_sociales(text)');
grant execute on function empleo.padron_publicar_razones_sociales(text) to coddvisor_padron;
