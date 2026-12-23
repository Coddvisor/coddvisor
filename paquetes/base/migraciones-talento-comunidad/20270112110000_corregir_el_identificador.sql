-- La dueña principal corrige el identificador tributario de su negocio mientras
-- no envió ningún aviso a publicar (RF-TAL-02; R29 de Talento, T5, decisión 3).
--
-- Lo manda empleo, porque «sin avisos enviados» es una regla de Talento, y el
-- cambio lo hace identidad. Lo sabido del identificador anterior deja de valer:
-- publicar y anotar una consulta solo creen en una hecha después de la última
-- corrección. «Envió un aviso» se sabe por empleo.publicacion_usada, que solo se
-- anexa: la situación no sirve, porque un aviso cerrado o rechazado vuelve a
-- borrador al editarlo.
--
-- Quien corrige dice qué identificador vio: con dos pestañas, o con dos negocios
-- de la misma cuenta, no cambia uno que no tenía delante.
--
-- Errores propios:
--   CV114  el negocio ya envió un aviso: su identificador no se corrige aquí.
--   CV116  el identificador del negocio abierto ya no es el que la persona vio.
-- Usa además CV089 (solo la dueña principal), CV095, CV051, CV090 y CV055.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.correccion_del_identificador (
  id uuid not null,
  negocio_id uuid not null,
  op_id uuid not null,
  corregido_por uuid not null,
  corregido_en timestamptz not null default pg_catalog.now(),
  identificador_anterior text not null,
  identificador_nuevo text not null,
  constraint correccion_del_identificador_pkey primary key (id),
  constraint correccion_del_identificador_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint correccion_del_identificador_cuenta_fkey foreign key (corregido_por) references control.cuenta (id) on delete restrict
);
comment on table control.correccion_del_identificador is 'Cada corrección del identificador tributario de un negocio: quién, cuándo, cuál era y cuál quedó (RF-TAL-02). Lo consultado antes de la última ya no vale. Solo se anexa.';
comment on column control.correccion_del_identificador.id is 'UUIDv7.';
comment on column control.correccion_del_identificador.negocio_id is 'El negocio. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.correccion_del_identificador.op_id is 'La operación que la pidió: repetirla se compara con lo que pidió, no con el identificador de hoy.';
comment on column control.correccion_del_identificador.corregido_por is 'La cuenta que lo corrigió.';
comment on column control.correccion_del_identificador.corregido_en is 'Cuándo se corrigió, con el candado de las publicaciones del negocio tomado.';
comment on column control.correccion_del_identificador.identificador_anterior is '[personal] El que tenía. El de una persona natural lleva su documento de identidad.';
comment on column control.correccion_del_identificador.identificador_nuevo is '[personal] El que quedó. El de una persona natural lleva su documento de identidad.';
alter table control.correccion_del_identificador alter column identificador_anterior set statistics 0;
alter table control.correccion_del_identificador alter column identificador_nuevo set statistics 0;
select nucleo.preparar_tabla('control.correccion_del_identificador', 'control');
select nucleo.prohibir_borrado('control.correccion_del_identificador');
create trigger inmutable before update on control.correccion_del_identificador
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.correccion_del_identificador enable always trigger inmutable;
create index correccion_del_identificador_ultima on control.correccion_del_identificador (negocio_id, corregido_en desc);
create index correccion_del_identificador_cuenta on control.correccion_del_identificador (corregido_por);

grant insert on control.correccion_del_identificador to coddvisor_puertas_identidad;
grant select (negocio_id, op_id, corregido_en, identificador_nuevo, estado) on control.correccion_del_identificador to coddvisor_puertas_empleo;

create function identidad.es_la_duena_principal()
 returns boolean
 language sql
 stable
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
  select exists (select 1 from identidad.membresia m
                  where m.id = identidad.membresia_vigente() and m.es_principal)
$function$;
comment on function identidad.es_la_duena_principal() is 'Si la cuenta abierta es la dueña principal, con su membresía vigente en este momento, del negocio abierto.';
select nucleo.preparar_puerta('identidad.es_la_duena_principal()');
grant execute on function identidad.es_la_duena_principal() to coddvisor_app, coddvisor_puertas_empleo;

create function identidad.cambiar_identificador_tributario(p_op_id uuid, p_visto text, p_identificador text)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_empresa uuid;
  v_anterior text;
  v_restriccion text;
begin
  perform identidad.revisar_contexto();
  if not identidad.es_la_duena_principal() then
    raise exception 'Solo la dueña principal corrige el identificador' using errcode = 'CV089';
  end if;
  select e.id, e.identificador_tributario into strict v_empresa, v_anterior from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo'
    order by e.creado_en, e.id limit 1 for update;
  if v_anterior is distinct from p_visto then
    raise exception 'El identificador ya no es el que la persona vio' using errcode = 'CV116';
  end if;
  if v_anterior = p_identificador then
    return;
  end if;
  -- La razón social y su mirada eran del identificador anterior.
  begin
    update nucleo.empresa set identificador_tributario = p_identificador,
        razon_social = null, razon_social_mirada_en = null
      where tenant_id = v_tenant and id = v_empresa;
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into control.correccion_del_identificador
      (id, negocio_id, op_id, corregido_por, corregido_en, identificador_anterior, identificador_nuevo)
    values (nucleo.uuid_nuevo(), v_tenant, p_op_id, v_cuenta, pg_catalog.clock_timestamp(), v_anterior, p_identificador);
end
$function$;
comment on function identidad.cambiar_identificador_tributario(uuid, text, text) is 'Cambia el identificador tributario de la empresa del negocio abierto si la cuenta es su dueña principal activa (CV089) y sigue siendo el que vio (CV116): vacía la razón social guardada y su mirada, y anota quién, cuándo, el anterior y el nuevo. Uno que ya tiene negocio activo en el país, CV095; el mismo de hoy no anota nada. La llama empleo.corregir_identificador_tributario, que revisa que no haya avisos enviados.';
select nucleo.preparar_puerta('identidad.cambiar_identificador_tributario(uuid, text, text)');
grant execute on function identidad.cambiar_identificador_tributario(uuid, text, text) to coddvisor_puertas_empleo;

create function empleo.ultima_correccion_del_identificador(p_negocio uuid)
 returns timestamptz
 language sql
 stable
 set search_path = pg_catalog, pg_temp
as $function$
  select coalesce(max(c.corregido_en), '-infinity'::timestamptz)
    from control.correccion_del_identificador c
   where c.negocio_id = p_negocio and c.estado = 'activo'
$function$;
comment on function empleo.ultima_correccion_del_identificador(uuid) is 'Cuándo se corrigió por última vez el identificador del negocio, o -infinity. Una consulta anterior a esa hora era del identificador anterior.';
revoke execute on function empleo.ultima_correccion_del_identificador(uuid) from public;
grant execute on function empleo.ultima_correccion_del_identificador(uuid) to coddvisor_puertas_empleo;

create function empleo.corregir_identificador_tributario(p_op_id uuid, p_visto text, p_identificador text)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedido text;
  v_de_hoy text;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar y anotar una consulta: no se cruzan.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- Quién, antes de responder un op_id ya hecho (como publicar_aviso).
  if not identidad.es_la_duena_principal() then
    raise exception 'Solo la dueña principal corrige el identificador' using errcode = 'CV089';
  end if;
  if empleo.operacion_hecha(p_op_id, 'corregir_identificador', v_tenant) then
    -- Lo que pidió esa vez. Sin anotación pidió el mismo que vio.
    select c.identificador_nuevo into v_pedido from control.correccion_del_identificador c
      where c.negocio_id = v_tenant and c.op_id = p_op_id and c.estado = 'activo';
    if not found then
      v_pedido := p_visto;
    end if;
    if v_pedido is distinct from p_identificador then
      raise exception 'El op_id % ya se usó en otra operación', p_op_id using errcode = 'CV051';
    end if;
    return;
  end if;
  -- Si el negocio abierto es otro que el que la persona mira, eso es lo primero
  -- que tiene que leer: lo demás hablaría de un negocio que no ve.
  select e.identificador_tributario into v_de_hoy from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_de_hoy is distinct from p_visto then
    raise exception 'El identificador ya no es el que la persona vio' using errcode = 'CV116';
  end if;
  if exists (select 1 from empleo.publicacion_usada p where p.tenant_id = v_tenant) then
    raise exception 'El negocio ya envió un aviso: su identificador no se corrige aquí' using errcode = 'CV114';
  end if;
  perform identidad.cambiar_identificador_tributario(p_op_id, p_visto, p_identificador);
  perform empleo.anotar_operacion(p_op_id, 'corregir_identificador', v_tenant);
end
$function$;
comment on function empleo.corregir_identificador_tributario(uuid, text, text) is 'La dueña principal del negocio abierto corrige su identificador tributario mientras no envió ningún aviso a publicar (CV114), con el candado de las publicaciones. Dice qué identificador vio: si ya no es ese, CV116. Repetirla con el mismo op_id no hace nada; con otro identificador, CV051. El identificador llega ya revisado con la regla del país.';
select nucleo.preparar_puerta('empleo.corregir_identificador_tributario(uuid, text, text)');
grant execute on function empleo.corregir_identificador_tributario(uuid, text, text) to coddvisor_app;

-- reemplaza: empleo.publicar_aviso(uuid,uuid,text). Mismo cuerpo; la consulta del RUC que vale es posterior a la última corrección.
create or replace FUNCTION empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid, p_desde text)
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

-- reemplaza: empleo.negocios_del_equipo(text,integer). Mismo cuerpo; no muestra como del RUC de hoy lo que se consultó del anterior.
CREATE OR REPLACE FUNCTION empleo.negocios_del_equipo(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_grupo integer := 0;
  v_despues uuid;
  v_ids uuid[];
  v_grupos integer[];
  v_n uuid;
  v_i integer;
  v_situacion text;
  v_desde timestamptz;
  v_nombre text;
  v_estado text;
  v_filas jsonb := '[]'::jsonb;
  v_cursor text;
begin
  if p_cursor is not null then
    if p_cursor !~ '^[01]\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_grupo := pg_catalog.split_part(p_cursor, '|', 1)::integer;
    v_despues := pg_catalog.split_part(p_cursor, '|', 2)::uuid;
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'negocios');

  -- Grupo 0, lo que espera al equipo: son pocos, del índice de la cola.
  -- Grupo 1, los demás que consultaron su RUC, del índice de la verificación
  -- (negocio_id, consultado_en). Uno de más dice que hay otra página.
  with espera as (
    select distinct r.negocio_id
      from control.revision_del_equipo r
     where r.situacion = 'pendiente' and r.estado = 'activo'
       and exists (select 1 from control.verificacion_negocio v where v.negocio_id = r.negocio_id)
  ), pagina as (
    (select e.negocio_id, 0 as grupo
       from espera e
      where v_grupo = 0 and (v_despues is null or e.negocio_id < v_despues)
      order by e.negocio_id desc
      limit v_limite + 1)
    union all
    (select v.negocio_id, 1 as grupo
       from control.verificacion_negocio v
      where (v_grupo = 0 or v_despues is null or v.negocio_id < v_despues)
        and not exists (select 1 from espera e where e.negocio_id = v.negocio_id)
      group by v.negocio_id
      order by v.negocio_id desc
      limit v_limite + 1)
  ), primeras as (
    select x.negocio_id, x.grupo from pagina x order by x.grupo, x.negocio_id desc limit v_limite + 1
  )
  select coalesce(pg_catalog.array_agg(x.negocio_id order by x.grupo, x.negocio_id desc), '{}'),
         coalesce(pg_catalog.array_agg(x.grupo order by x.grupo, x.negocio_id desc), '{}')
    into v_ids, v_grupos
    from primeras x;

  if pg_catalog.cardinality(v_ids) > v_limite then
    v_ids := v_ids[1:v_limite];
    v_grupos := v_grupos[1:v_limite];
    v_cursor := v_grupos[v_limite]::text || '|' || v_ids[v_limite]::text;
  end if;

  for v_i in 1 .. coalesce(pg_catalog.cardinality(v_ids), 0) loop
    v_n := v_ids[v_i];
    -- Cómo figura según la última consulta, y desde la primera consulta
    -- seguida que dijo lo mismo: si dejó de estar habido y volvió, desde la
    -- vuelta. «Seguida» va en el mismo orden que elige la última (cuándo y
    -- después el id), así dos consultas de la misma hora no dejan «desde» vacío.
    -- Lo consultado antes de la última corrección del RUC era del anterior: sin
    -- una consulta del nuevo, la situación va vacía.
    -- Una sola sentencia: la situación y su «desde» salen de la misma foto.
    with ultima as (
      select v.situacion, v.consultado_en, v.id
        from control.verificacion_negocio v
       where v.negocio_id = v_n and v.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
       order by v.consultado_en desc, v.id desc
       limit 1
    ), otra as (
      select w.consultado_en, w.id
        from control.verificacion_negocio w, ultima u
       where w.negocio_id = v_n and w.situacion <> u.situacion
         and w.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
       order by w.consultado_en desc, w.id desc
       limit 1
    )
    select u.situacion,
           (select min(v.consultado_en)
              from control.verificacion_negocio v
             where v.negocio_id = v_n and v.situacion = u.situacion
               and v.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
               and (not exists (select 1 from otra)
                    or (v.consultado_en, v.id) > (select o.consultado_en, o.id from otra o)))
      into v_situacion, v_desde
      from ultima u;
    -- El nombre del negocio se lee con ese negocio abierto solo para leerlo.
    perform nucleo.firmar_contexto(v_n, v_cuenta);
    select t.nombre, t.estado into v_nombre, v_estado from nucleo.tenant t where t.id = v_n;
    perform nucleo.firmar_contexto(null, v_cuenta);
    if v_estado is distinct from 'eliminado' then
      v_filas := v_filas || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'id', v_n, 'nombre', v_nombre, 'situacionDelRuc', v_situacion, 'desde', v_desde,
        'esperaRevision', v_grupos[v_i] = 0));
    end if;
  end loop;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', v_cursor);
end
$function$;

-- reemplaza: empleo.es_persona_juridica(uuid). Mismo cuerpo; no cree en una consulta anterior a la última corrección.
create or replace FUNCTION empleo.es_persona_juridica(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce((
      select v.situacion = 'activo_y_habido' and v.es_persona_natural = false
      from control.verificacion_negocio v
      where v.negocio_id = p_negocio and v.estado = 'activo'
        and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
      order by v.consultado_en desc, v.id desc
      limit 1), false)
  $function$;

-- reemplaza: empleo.anotar_verificacion(text,text,boolean,text,timestamptz). Mismo cuerpo; compara el RUC con el candado ya tomado, para que una corrección que confirma en medio no se quede con la consulta del anterior.
create or replace FUNCTION empleo.anotar_verificacion(p_identificador text, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  -- Anota quien puede publicar en algún local del negocio; un vendedor, no (CV044).
  if not identidad.tiene_permiso('talento.publicar_avisos', null) then
    raise exception 'La cuenta no tiene el permiso talento.publicar_avisos' using errcode = 'CV044';
  end if;
  -- El candado, antes de comparar: si una corrección lo tiene, espera y lee el nuevo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- Lo consultado es el RUC de este negocio: si la sesión cambió de negocio
  -- mientras se consultaba, lo de uno no se anota en otro.
  if p_consultado_en is null or not exists (
       select 1 from nucleo.empresa e
       where e.tenant_id = v_tenant and e.identificador_tributario = p_identificador and e.estado = 'activo') then
    raise exception 'La consulta no es del RUC de este negocio' using errcode = 'CV043';
  end if;
  perform empleo.anotar_verificacion_de(v_tenant, p_situacion, p_persona_natural, p_fuente, p_consultado_en, null);
end
$function$;

-- reemplaza: empleo.anotar_verificacion_de(uuid,text,boolean,text,timestamptz,uuid). Mismo cuerpo; una consulta anterior a la última corrección se anota y no manda, y los avisos que pausa se toman en orden.
create or replace FUNCTION empleo.anotar_verificacion_de(p_negocio uuid, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone, p_trabajo_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_consultado_en timestamptz := least(p_consultado_en, pg_catalog.now());
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente, consultado_en, trabajo_id)
    values (nucleo.uuid_nuevo(), p_negocio, p_situacion, p_persona_natural, p_fuente, v_consultado_en, p_trabajo_id)
    on conflict (trabajo_id) do nothing;
  -- El mismo trabajo, reintentado: ya está anotada y ya pausó lo que debía.
  if not found then
    return false;
  end if;
  -- Una consulta de antes de la última corrección era del identificador anterior.
  if v_consultado_en <= empleo.ultima_correccion_del_identificador(p_negocio) then
    return true;
  end if;
  -- Una respuesta vieja que llega tarde queda en el registro, pero no manda.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_negocio and v.estado = 'activo' and v.consultado_en > v_consultado_en) then
    return true;
  end if;
  if p_situacion <> 'activo_y_habido' then
    -- En orden de id, como los toma la carga del padrón: así no se traban.
    perform 1 from empleo.aviso_publicado p join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
      where d.negocio_id = p_negocio and p.situacion = 'visible' order by p.id for no key update of p;
    update empleo.aviso_publicado p set situacion = 'pausado'
      from control.aviso_publicado_de d
      where d.aviso_publicado_id = p.id and d.negocio_id = p_negocio and p.situacion = 'visible';
    update empleo.aviso set situacion = 'pausado' where tenant_id = p_negocio and situacion = 'publicado';
  end if;
  return true;
end
$function$;
