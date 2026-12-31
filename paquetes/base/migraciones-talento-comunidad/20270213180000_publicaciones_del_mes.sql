-- R43 de Talento, solicitud 2, T13 (RF-TAL-05). Plan:
-- arquitectura/talento/rondas/r43-mis-avisos-como-la-maqueta, decisión 5.
--
-- Mis avisos va a decir cuántas publicaciones del mes usó el negocio y cuántas
-- trae su plan. Lo cuenta una sola función, y publicar decide con ella: así la
-- pantalla y el límite no se contradicen.
--
-- reemplaza: empleo.publicar_aviso(uuid, uuid, text), de 20270209140000_publicar_un_borrador_ya_retirado.sql (R21). Compara lo usado con lo que trae el plan con empleo.publicaciones_del_mes, en vez de contarlo aquí. Lo demás es igual, letra por letra.
--
-- No hay tabla ni columna nueva, ni cambia cuándo se publica y cuándo no.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.publicaciones_del_mes(p_dia date)
  returns table (usadas integer, del_mes integer)
  language plpgsql stable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  -- Sin el día no se sabe de qué mes: un cero diría que le quedan todas.
  if p_dia is null then
    raise exception 'Falta el día para saber de qué mes son las publicaciones' using errcode = '22004';
  end if;
  return query
    select (select pg_catalog.count(*)::integer from empleo.publicacion_usada p
             where p.tenant_id = nucleo.tenant_actual()
               and p.fecha_del_mes = pg_catalog.date_trunc('month', p_dia)::date),
           configuracion.derecho_del_negocio('talento.publicaciones_al_mes');
end
$$;
comment on function empleo.publicaciones_del_mes(date) is 'Cuántas publicaciones usó el negocio abierto por el portero en el mes de ese día, contadas en su libro, y cuántas trae hoy su plan (RF-TAL-05). El día es el del local, con su zona horaria: lo dice quien la llama. Es la única cuenta: empleo.publicar_aviso decide con ella, y las pantallas que dicen cuántas usó o cuántas le quedan la leen (RF-TAL-51). Puede haber usado más de las que trae, si el plan bajó. Un día vacío es 22004, y sin un negocio abierto, CV041. No revisa el permiso de quien pregunta: eso lo hace la ruta (RF-TAL-18).';
grant execute on function empleo.publicaciones_del_mes(date) to coddvisor_app, coddvisor_puertas_empleo;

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
  v_estado_del_local text;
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
  v_al_restaurar boolean := false;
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

  select e.pais_codigo, l.zona_horaria, l.estado into strict v_pais, v_zona, v_estado_del_local
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  -- Ningún aviso se publica, se renueva ni vuelve de la pausa en un local que
  -- ya no está (RF-TAL-32).
  if v_estado_del_local <> 'activo' then
    raise exception 'El local del aviso ya no está: el aviso pide otro' using errcode = 'CV198';
  end if;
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
  if (select c.usadas >= c.del_mes from empleo.publicaciones_del_mes(v_fecha) c) then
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
  -- RF-TAL-16: al restaurar la base, un aviso que el equipo había retirado
  -- puede haber vuelto a ser un borrador que nunca salió. Nadie lo pudo retirar
  -- otra vez: la huella no dice de qué negocio es. Va a la cola, y sigue yendo
  -- hasta que el equipo lo apruebe y salga. Entra como primer aviso y no como
  -- retirado: la cuenta de arriba compara vueltas con retiros, y una vuelta sin
  -- su retiro dejaría pasar el siguiente.
  -- Solo cuenta un retiro de después de que nació este aviso. El id lo elige quien
  -- lo guarda: otro negocio que usara el de uno ajeno sabría si se retiró.
  if not exists (select 1 from control.aviso_publicado_de d
                  where d.negocio_id = v_tenant and d.aviso_publicado_id = p_aviso_id) then
    v_al_restaurar := control.acceso_ya_retirado('aviso', p_aviso_id, v_aviso.creado_en);
  end if;
  if not v_retirado and not v_al_restaurar
     and empleo.equipo_ya_aprobo(v_tenant) then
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
comment on function empleo.publicar_aviso(uuid, uuid, text) is 'Publica, vuelve a mostrar o renueva un aviso del negocio abierto, solo si sigue en la situación en que lo vio la persona (p_desde, RF-TAL-04); si ya cambió, no hace nada, no gasta ni anota la operación y devuelve la situación de ahora, y una situación vacía es 22004. En una sola transacción: revisa el permiso en su local, el RUC activo y habido, que su local siga activo (CV198, RF-TAL-32), cada opción entera (con sus días por semana) y sobre el mínimo vigente a la fecha del local, por unidad y, cuando el promedio de horas al día sobre la semana laboral llega al umbral (los dos, del país), también en el total del mes con el descanso pagado en proporción, y una publicación del mes (empleo.publicaciones_del_mes) con el negocio trabado. Anexa la publicación usada y la versión. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola; un aviso que el equipo retiró por un reporte (RF-TAL-17) también, como aviso_retirado, hasta que el equipo apruebe su vuelta; y uno que nunca salió pero que el equipo ya había retirado antes de restaurar una copia (control.acceso_retirado, R21, RF-TAL-16), como primer_aviso, aunque el negocio ya esté aprobado. El mismo op_id no publica dos veces. Devuelve la situación del aviso.';
