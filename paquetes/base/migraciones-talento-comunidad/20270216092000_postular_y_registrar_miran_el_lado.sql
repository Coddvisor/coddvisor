-- Postular, guardar el perfil y registrar un negocio miran de qué lado está la
-- cuenta, y aceptar una invitación la pasa al negocio (R53 de Talento, T3 a T6;
-- RF-TAL-60, RF-TAL-08, RF-TAL-02, RF-TAL-18 y RF-TAL-09).
--
-- Hacia buscar trabajo lo miran las puertas de empleo. Hacia el negocio, un
-- disparador de empleo sobre las membresías: cubre todo camino, y identidad
-- sigue sin conocer a empleo. Los dos lo hacen con el candado de la persona
-- tomado, así que nunca quedan las dos cosas.
--
-- Errores propios:
--   CV480  la cuenta trabaja en un negocio: no postula ni guarda un perfil.
--   CV481  la cuenta tiene un perfil o postuló: no registra un negocio.
--   CV482  aceptar retira postulaciones, y lo que se leyó falta o cambió.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant execute on function identidad.trabaja_en_un_negocio(uuid, uuid) to coddvisor_puertas_empleo;
grant execute on function identidad.es_duena_de_alguno(uuid, uuid) to coddvisor_puertas_empleo;
grant execute on function identidad.tiene_invitacion(uuid, uuid) to coddvisor_puertas_empleo;
-- Para revisar el distrito antes que el RUC (identidad.abrir_negocio).
grant select on nucleo.division_territorial to coddvisor_puertas_identidad;

create function empleo.exigir_lado_de_la_persona(p_cuenta uuid) returns void
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if empleo.una_cuenta_por_lado() and identidad.trabaja_en_un_negocio(p_cuenta) then
    raise exception 'Una cuenta que trabaja en un negocio no busca trabajo' using errcode = 'CV480';
  end if;
end
$$;
comment on function empleo.exigir_lado_de_la_persona(uuid) is 'Frena (CV480) a la cuenta que trabaja en un negocio, activa o suspendida, si la regla de una cuenta para cada lado ya rige (RF-TAL-60). Se llama con la persona trabada. La aplicación no la ejecuta.';
revoke execute on function empleo.exigir_lado_de_la_persona(uuid) from public;
grant execute on function empleo.exigir_lado_de_la_persona(uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.postular(uuid, uuid, integer, integer), de 20270209182000_el_perfil_a_toques.sql. Frena a quien trabaja en un negocio (CV480).
CREATE OR REPLACE FUNCTION empleo.postular(p_op_id uuid, p_opcion uuid, p_numero_de_version integer, p_consentimiento integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_id uuid;
  v_aviso empleo.aviso_publicado;
  v_negocio uuid;
  v_perfil empleo.perfil_postulante;
  v_fecha date;
  v_edad integer;
  v_cupo integer;
  v_ocupadas integer;
  v_libera timestamptz;
  v_dias integer;
  v_huella text;
  v_hecha jsonb;
  v_consentimiento integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('opcion', p_opcion, 'numeroDeVersion', p_numero_de_version,
    'consentimiento', p_consentimiento));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'postular', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  -- Con la persona trabada: nadie la suma a un negocio mientras tanto.
  perform empleo.exigir_lado_de_la_persona(v_cuenta);

  -- El aviso es visible y no venció. Se lee trabando solo su fila pública
  -- (for share of p), nunca la opción: exponer_aviso escribe el aviso y después
  -- las opciones. Si el negocio lo cierra a la vez, esta postulación entra a
  -- ese cierre o recibe que el aviso ya no se muestra (R8, decisión 9).
  select p.* into v_aviso from empleo.opcion_publicada o
    join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where o.id = p_opcion and o.estado = 'activo'
      and p.estado = 'activo' and p.situacion = 'visible' and p.vence_en > pg_catalog.now()
    for share of p;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  select d.negocio_id into v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso.id;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  -- Bloqueó a este negocio (RF-TAL-13). Se dice antes que lo demás: no tiene
  -- que completar su perfil ni liberar su cupo para saberlo. Bloquear toma el
  -- mismo candado de la persona: a la vez, una espera a la otra.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'La persona bloqueó a este negocio' using errcode = 'CV176';
  end if;
  -- Lo que acepta es lo que se muestra hoy.
  -- El detalle dice las vigentes (versión del aviso, consentimiento): la
  -- pantalla vuelve a pedir que acepte esas, sin esperar a su caché.
  v_consentimiento := empleo.consentimiento_vigente();
  if p_numero_de_version is distinct from v_aviso.numero_de_version
     or p_consentimiento is distinct from v_consentimiento then
    raise exception 'El aviso o el consentimiento cambiaron desde que se abrieron' using errcode = 'CV062',
      detail = v_aviso.numero_de_version::text || ',' || v_consentimiento::text;
  end if;
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found or v_perfil.nombre is null or v_perfil.fecha_nacimiento is null or v_perfil.distrito is null
     or v_perfil.celular is null then
    raise exception 'El perfil no está completo' using errcode = 'CV063';
  end if;
  -- La edad mínima es la mayor entre la de la ley del país y la de la política, al día del local.
  v_fecha := (pg_catalog.now() at time zone empleo.zona_del_aviso(v_negocio, v_aviso.id, v_cuenta, v_tenant))::date;
  v_edad := greatest(
    (nucleo.parametro_vigente(v_aviso.pais_codigo, 'laboral.edad_minima_para_postular', v_fecha)).valor::integer,
    empleo.politica_vigente(v_aviso.pais_codigo, 'talento.edad_minima', v_fecha));
  if v_perfil.fecha_nacimiento + pg_catalog.make_interval(years => v_edad) > v_fecha then
    raise exception 'La persona no cumple la edad mínima para postular' using errcode = 'CV059';
  end if;
  if exists (select 1 from control.membresia_de_cuenta m
             where m.negocio_id = v_negocio and m.cuenta_id = v_cuenta
               and m.estado_de_la_membresia = 'activo' and m.situacion_de_la_membresia in ('activa', 'suspendida')) then
    raise exception 'Un integrante del negocio no postula a sus avisos' using errcode = 'CV071';
  end if;
  if exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.aviso_publicado_id = v_aviso.id) then
    raise exception 'La persona ya postuló a este aviso' using errcode = 'CV060';
  end if;
  -- RF-TAL-15: ocupa cupo lo enviado y no vencido a avisos del mismo país,
  -- con la política de hoy: lo mismo que muestra empleo.mi_cupo.
  v_cupo := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.cupo_de_postulaciones');
  select c.ocupadas, c.se_libera_en into v_ocupadas, v_libera from empleo.cupo_ocupado(v_cuenta, v_aviso.pais_codigo) c;
  if v_ocupadas >= v_cupo then
    raise exception 'La persona tiene su cupo de postulaciones lleno' using errcode = 'CV061',
      detail = coalesce(pg_catalog.to_char(v_libera at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  end if;
  v_dias := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.dias_sin_respuesta');

  v_id := nucleo.uuid_nuevo();
  insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
      consentimiento_version, copia, celular_enviado, tiene_la_edad_minima, situacion, enviada_en, vence_en)
    values (v_id, v_cuenta, v_aviso.id, p_opcion, p_numero_de_version, p_consentimiento,
            empleo.copia_del_perfil(v_perfil, p_consentimiento),
            v_perfil.celular, true, 'enviada', pg_catalog.now(),
            pg_catalog.now() + pg_catalog.make_interval(days => v_dias));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), v_id, v_cuenta, 'enviada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'postular', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$;

-- reemplaza: empleo.guardar_perfil(uuid, jsonb, integer), de 20270209182000_el_perfil_a_toques.sql. Frena a quien trabaja en un negocio (CV480).
create or replace function empleo.guardar_perfil(p_op_id uuid, p_datos jsonb, p_version integer) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text;
  v_hecha jsonb;
  -- Lo guardado, y sobre eso lo que llega: al final se escribe entero.
  v_antes empleo.perfil_postulante;
  v_perfil empleo.perfil_postulante;
  v_existe boolean;
  v_version integer;
begin
  if pg_catalog.jsonb_typeof(p_datos) is distinct from 'object' then
    raise exception 'El perfil va en un objeto' using errcode = '22023';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('datos', p_datos, 'version', p_version));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'guardar_perfil', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  perform empleo.exigir_lado_de_la_persona(v_cuenta);

  select * into v_antes from empleo.perfil_postulante p
    where p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  v_existe := found;
  -- Se cambia sobre lo que vio la persona: si lo guardó en otra pestaña, no lo pisa.
  if p_version is distinct from v_antes.version then
    raise exception 'El perfil cambió desde que se abrió' using errcode = 'CV057';
  end if;
  v_perfil := v_antes;

  -- El país de las listas. Si cambia, lo elegido en las del otro ya no vale.
  if nullif(p_datos ->> 'pais', '') is not null and p_datos ->> 'pais' is distinct from v_antes.pais_codigo then
    v_antes.division_territorial := null;
    v_antes.estudios := null;
    v_antes.anios_de_experiencia := null;
    v_antes.trabajos_anteriores := null;
    v_antes.horarios := null;
    v_antes.jornadas := null;
    v_antes.distritos_donde_puede := null;
    v_antes.sabe_hacer := null;
    v_perfil := v_antes;
    v_perfil.pais_codigo := p_datos ->> 'pais';
  end if;
  if v_perfil.pais_codigo is null
     and exists (select 1 from pg_catalog.jsonb_each(p_datos) d
                  where d.key in ('distritoCodigo', 'estudios', 'aniosDeExperiencia', 'trabajosAnteriores', 'horarios',
                                  'jornadas', 'distritosDondePuede', 'sabeHacer')
                    -- Vaciar algo no pide país: quien escribe su distrito a mano borra el código.
                    and d.value not in ('null'::jsonb, '[]'::jsonb, '""'::jsonb)) then
    raise exception 'Lo que se elige de una lista lleva su país' using errcode = '22023';
  end if;

  -- Lo que se escribe. Un campo que no llega queda como estaba; uno vacío se quita.
  if p_datos ? 'nombre' then
    v_perfil.nombre := nullif(pg_catalog.btrim(p_datos ->> 'nombre'), '');
  end if;
  if p_datos ? 'fechaNacimiento' then
    v_perfil.fecha_nacimiento := nullif(p_datos ->> 'fechaNacimiento', '')::date;
  end if;
  if p_datos ? 'celular' then
    v_perfil.celular := nullif(pg_catalog.btrim(p_datos ->> 'celular'), '');
  end if;
  if p_datos ? 'presentacion' then
    v_perfil.presentacion := nullif(pg_catalog.btrim(p_datos ->> 'presentacion'), '');
  end if;
  if p_datos ? 'experiencia' then
    v_perfil.experiencia := nullif(pg_catalog.btrim(p_datos ->> 'experiencia'), '');
  end if;

  -- El distrito donde vive: con un código, manda la lista; escrito, va sin código.
  if p_datos ? 'distrito' then
    v_perfil.distrito := nullif(pg_catalog.btrim(p_datos ->> 'distrito'), '');
    if v_perfil.distrito is distinct from v_antes.distrito then
      v_perfil.division_territorial := null;
    end if;
  end if;
  if p_datos ? 'distritoCodigo' then
    v_perfil.division_territorial := nullif(p_datos ->> 'distritoCodigo', '');
    if v_perfil.division_territorial is not null then
      select d.nombre_a_la_vista into v_perfil.distrito from nucleo.division_territorial d
        where d.pais_codigo = v_perfil.pais_codigo and d.codigo = v_perfil.division_territorial
          and (d.estado = 'activo' or d.codigo = v_antes.division_territorial);
      if not found then
        raise exception 'El distrito no está en la lista de su país' using errcode = '22023';
      end if;
    end if;
  end if;

  -- Los oficios que busca.
  if p_datos ? 'oficios' then
    v_perfil.oficios := coalesce(empleo.codigos_elegidos(p_datos, 'oficios'), '{}'::text[]);
    if exists (select 1 from pg_catalog.unnest(v_perfil.oficios) o(codigo)
                where o.codigo <> all (coalesce(v_antes.oficios, '{}'::text[]))
                  and not exists (select 1 from empleo.oficio x where x.codigo = o.codigo and x.estado = 'activo')) then
      raise exception 'Un oficio no está en el catálogo' using errcode = '22023';
    end if;
    perform empleo.revisar_tope_del_perfil('oficios', v_perfil.oficios, v_antes.oficios,
      empleo.politica_de_hoy(v_perfil.pais_codigo, 'talento.oficios_del_perfil'));
  end if;

  -- Las listas de una sola respuesta.
  if p_datos ? 'estudios' then
    v_perfil.estudios := nullif(p_datos ->> 'estudios', '');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'estudios',
      pg_catalog.array_remove(array[v_perfil.estudios], null), array[v_antes.estudios]);
  end if;
  if p_datos ? 'aniosDeExperiencia' then
    v_perfil.anios_de_experiencia := nullif(p_datos ->> 'aniosDeExperiencia', '');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'anios_de_experiencia',
      pg_catalog.array_remove(array[v_perfil.anios_de_experiencia], null), array[v_antes.anios_de_experiencia]);
  end if;

  -- Los trabajos anteriores: tres códigos cada uno, y nada más que eso.
  if p_datos ? 'trabajosAnteriores' then
    v_perfil.trabajos_anteriores := empleo.trabajos_elegidos(v_perfil.pais_codigo, p_datos -> 'trabajosAnteriores',
      v_antes.trabajos_anteriores);
  end if;

  -- Cuándo y dónde puede.
  if p_datos ? 'horarios' then
    v_perfil.horarios := empleo.codigos_elegidos(p_datos, 'horarios');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'horario', v_perfil.horarios, v_antes.horarios);
  end if;
  if p_datos ? 'jornadas' then
    v_perfil.jornadas := empleo.codigos_elegidos(p_datos, 'jornadas');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'jornada', v_perfil.jornadas, v_antes.jornadas);
  end if;
  if p_datos ? 'distritosDondePuede' then
    v_perfil.distritos_donde_puede := empleo.codigos_elegidos(p_datos, 'distritosDondePuede');
    if exists (select 1 from pg_catalog.unnest(v_perfil.distritos_donde_puede) n(codigo)
                where n.codigo <> all (coalesce(v_antes.distritos_donde_puede, '{}'::text[]))
                  and not exists (select 1 from nucleo.division_territorial d
                                   where d.pais_codigo = v_perfil.pais_codigo and d.codigo = n.codigo
                                     and d.estado = 'activo')) then
      raise exception 'Un distrito no está en la lista de su país' using errcode = '22023';
    end if;
    perform empleo.revisar_tope_del_perfil('distritos', v_perfil.distritos_donde_puede, v_antes.distritos_donde_puede,
      empleo.politica_de_hoy(v_perfil.pais_codigo, 'talento.distritos_del_perfil'));
  end if;
  if p_datos ? 'puedeEmpezarYa' then
    -- Marcado y en su plazo, sigue desde cuando se marcó: guardar otra cosa no lo renueva.
    v_perfil.puede_empezar_desde := case
      when not coalesce((p_datos ->> 'puedeEmpezarYa')::boolean, false) then null
      when empleo.puede_empezar_ya(v_antes.puede_empezar_desde, v_perfil.pais_codigo) then v_antes.puede_empezar_desde
      else pg_catalog.now() end;
  end if;

  -- Lo que sabe hacer: de la lista de requisitos, sin lo que solo se enseña en el
  -- local ni lo que no va en un perfil. No se compara con sus oficios: al cambiarlos
  -- no pierde lo que ya había marcado.
  if p_datos ? 'sabeHacer' then
    v_perfil.sabe_hacer := empleo.codigos_elegidos(p_datos, 'sabeHacer');
    if exists (select 1 from pg_catalog.unnest(v_perfil.sabe_hacer) n(codigo)
                where n.codigo <> all (coalesce(v_antes.sabe_hacer, '{}'::text[]))
                  and not exists (select 1 from empleo.requisito r
                                   where r.pais_codigo = v_perfil.pais_codigo and r.codigo = n.codigo and r.estado = 'activo'
                                     and r.es_para_el_perfil and r.grupos && array['indispensable', 'suma'])) then
      raise exception 'Algo de lo que sabe hacer no está en la lista' using errcode = '22023';
    end if;
  end if;

  if v_existe then
    update empleo.perfil_postulante set
        nombre = v_perfil.nombre, fecha_nacimiento = v_perfil.fecha_nacimiento, distrito = v_perfil.distrito,
        celular = v_perfil.celular, presentacion = v_perfil.presentacion, oficios = v_perfil.oficios,
        experiencia = v_perfil.experiencia, pais_codigo = v_perfil.pais_codigo,
        division_territorial = v_perfil.division_territorial, estudios = v_perfil.estudios,
        anios_de_experiencia = v_perfil.anios_de_experiencia, trabajos_anteriores = v_perfil.trabajos_anteriores,
        horarios = v_perfil.horarios, jornadas = v_perfil.jornadas,
        distritos_donde_puede = v_perfil.distritos_donde_puede, sabe_hacer = v_perfil.sabe_hacer,
        puede_empezar_desde = v_perfil.puede_empezar_desde,
        -- La fecha en que se borraba vale para lo que tenía cuando la leyó (RF-TAL-60).
        se_borra_en = null
      where id = v_perfil.id and cuenta_id = v_cuenta
      returning version into v_version;
  else
    v_perfil.id := nucleo.uuid_nuevo();
    insert into empleo.perfil_postulante (id, cuenta_id, nombre, fecha_nacimiento, distrito, celular, presentacion,
        oficios, experiencia, pais_codigo, division_territorial, estudios, anios_de_experiencia, trabajos_anteriores,
        horarios, jornadas, distritos_donde_puede, sabe_hacer, puede_empezar_desde)
      values (v_perfil.id, v_cuenta, v_perfil.nombre, v_perfil.fecha_nacimiento, v_perfil.distrito, v_perfil.celular,
        v_perfil.presentacion, v_perfil.oficios, v_perfil.experiencia, v_perfil.pais_codigo,
        v_perfil.division_territorial, v_perfil.estudios, v_perfil.anios_de_experiencia, v_perfil.trabajos_anteriores,
        v_perfil.horarios, v_perfil.jornadas, v_perfil.distritos_donde_puede, v_perfil.sabe_hacer,
        v_perfil.puede_empezar_desde)
      returning version into v_version;
  end if;
  v_hecha := pg_catalog.jsonb_build_object('id', v_perfil.id, 'version', v_version);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'guardar_perfil', v_perfil.id, v_huella, v_hecha);
  return v_hecha;
end
$$;

-- reemplaza: identidad.abrir_negocio(uuid,text,text,text,text,text,text,text,text), de 20270112090000_tope_de_negocios_por_cuenta.sql. La membresía nace antes que la empresa.
create or replace function identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
  v_restriccion text;
  v_tope integer;
  v_abiertos integer := 0;
  v_abierto uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- En repeatable read la foto es de antes del candado y el conteo del tope no
  -- vería la apertura que lo hizo esperar.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Las aperturas de una cuenta van en fila. Es una clave propia: la de la
  -- persona la toman olvidar y aceptar una invitación.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.abrir|' || v_cuenta::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    -- Lo mismo que portero.abrir_negocio: se abre para mirar con la seguridad
    -- por fila de ese negocio, y se cierra si la membresía no está vigente.
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    if not exists (select 1 from identidad.membresia m
                   join nucleo.tenant t on t.id = m.tenant_id
                   where m.tenant_id = v_tenant and m.cuenta_id = v_cuenta
                     and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      perform nucleo.firmar_contexto(null, v_cuenta);
      raise exception 'El negocio de esa operación ya no está abierto para esta cuenta'
        using errcode = 'CV037';
    end if;
    return v_tenant;
  end if;

  -- La zona horaria se revisa antes que el RUC: si no, un RUC con negocio
  -- respondería distinto que uno libre sin abrir nada, y cualquiera podría
  -- averiguar qué RUC tienen negocio (revisión adversaria de R10, solicitud 4).
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona_horaria) then
    raise exception 'La zona horaria % no existe', p_zona_horaria using errcode = 'CV038';
  end if;
  -- El distrito también va antes que el RUC, por lo mismo que la zona horaria.
  if p_division_territorial is not null
     and exists (select 1 from nucleo.division_territorial d where d.pais_codigo = p_pais_codigo and d.estado = 'activo')
     and not exists (select 1 from nucleo.division_territorial d
                      where d.pais_codigo = p_pais_codigo and d.codigo = p_division_territorial and d.estado = 'activo') then
    raise exception 'El distrito no está en la lista de su país' using errcode = 'CV192';
  end if;

  -- El tope, también antes del RUC: pasado el tope la respuesta no dice nada de
  -- otros negocios. Cada alta se mira con la seguridad por fila de su negocio.
  v_tope := identidad.regla_de('identidad.negocios_abiertos_por_cuenta');
  for v_abierto in
    select a.negocio_id from control.alta_de_negocio a
     where a.cuenta_id = v_cuenta and a.estado = 'activo'
     order by a.negocio_id
  loop
    perform nucleo.firmar_contexto(v_abierto, v_cuenta);
    if exists (select 1 from identidad.membresia m
               join nucleo.tenant t on t.id = m.tenant_id
               where m.tenant_id = v_abierto and m.cuenta_id = v_cuenta and m.es_principal
                 and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      v_abiertos := v_abiertos + 1;
    end if;
    exit when v_abiertos >= v_tope;
  end loop;
  perform nucleo.firmar_contexto(null, v_cuenta);
  if v_abiertos >= v_tope then
    raise exception 'La cuenta ya abrió los negocios que se permiten' using errcode = 'CV113';
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  -- La membresía va antes que la empresa: lo que otro módulo frene al nacer
  -- una membresía se lee sin que la respuesta diga si ese RUC ya tiene un
  -- negocio.
  insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  -- Un RUC, un negocio: el índice único lo cumple sin mirar la seguridad por
  -- fila, y aquí se vuelve CV095. De otro negocio solo se sabe que existe.
  begin
    insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
      values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$function$;

-- reemplaza: identidad.aceptar_invitacion(uuid, text), de 20270121100000_las_puertas_miran_la_app.sql. Los dos ids nacen antes de sumarla; lo demás, igual.
CREATE OR REPLACE FUNCTION identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_membresia identidad.membresia;
  v_id uuid;
  -- Nace antes de sumarla: lo que otro módulo haga en ese momento no se nota en
  -- la distancia entre los dos ids, que llevan la hora.
  v_asignacion uuid := nucleo.uuid_nuevo();
  v_nueva uuid := nucleo.uuid_nuevo();
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Primero la persona, sin esperar: si otra operación la tiene (olvidarla, el
  -- trabajo anonimizar_vencidos), «intente de nuevo» antes de trabar el negocio,
  -- para que suspender o invitar en ese negocio no esperen por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo'
    for update of i;
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  -- Repetida por la misma cuenta: la misma membresía, si sigue activa. Si ya no
  -- (suspendida o de baja), el enlace ya no vale y el negocio no queda abierto.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    if exists (select 1 from identidad.membresia m
               where m.tenant_id = p_negocio and m.id = v_invitacion.membresia_id
                 and m.situacion = 'activa' and m.estado = 'activo') then
      return v_invitacion.membresia_id;
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  -- Con el candado tomado, el reloj: la invitación pudo vencer mientras se esperaba.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  if v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo') then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  end if;
  -- Quien invitó tiene que poder dar ese acceso todavía: suspendido, de baja o
  -- con otro rol, su enlace ya no vale.
  if not identidad.puede_dar(v_invitacion.invito_membresia_id, v_invitacion.rol_codigo,
                              v_invitacion.establecimiento_id) then
    raise exception 'Quien invitó ya no da ese rol' using errcode = 'CV085';
  end if;
  if not identidad.invito_con_una_app_que_sirve(v_invitacion.invito_membresia_id, v_invitacion.creado_en) then
    raise exception 'La app de códigos con que se invitó ya no es de quien invitó' using errcode = 'CV085';
  end if;
  -- El plan pudo cambiar desde que se invitó: el tope otra vez, con el candado
  -- tomado (esta invitación ya cuenta: pasa de pendiente a membresía).
  perform identidad.revisar_tope(0);

  select m.* into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado <> 'eliminado' for update;
  if found then
    if v_membresia.situacion <> 'de_baja' then
      raise exception 'La cuenta ya es integrante del negocio' using errcode = 'CV091';
    end if;
    -- Quien estuvo de baja vuelve con la misma membresía y el rol nuevo.
    v_id := v_membresia.id;
    update identidad.membresia set situacion = 'activa' where tenant_id = p_negocio and id = v_id;
  else
    v_id := v_nueva;
    insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
      values (p_negocio, v_id, v_cuenta, false, 'activa');
  end if;
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (p_negocio, v_asignacion, v_id, v_invitacion.rol_codigo, v_invitacion.establecimiento_id);
  update identidad.invitacion set situacion = 'aceptada', correo = null, aceptada_por = v_cuenta, membresia_id = v_id
    where tenant_id = p_negocio and id = v_invitacion.id;
  perform identidad.olvidar_correo_de_invitacion(v_invitacion.id, 'aceptada');
  return v_id;
end
$function$;

-- ---------------------------------------------------------------------------
-- Lo que se retira al aceptar una invitación
-- ---------------------------------------------------------------------------
create function empleo.por_retirar(p_cuenta uuid, p_negocio uuid) returns uuid[]
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select coalesce(pg_catalog.array_agg(p.id order by p.id), '{}'::uuid[]) from empleo.postulacion p
   where p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null
     and p.negocio_id <> p_negocio
     -- Lo que ella misma podría retirar, según el catálogo de pasos; lo que terminó con su aviso, también.
     and (p.situacion in ('aviso_cerrado', 'aviso_vencido')
          or exists (select 1 from empleo.transicion t
                      where t.desde = p.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo'))
$$;
comment on function empleo.por_retirar(uuid, uuid) is 'Las postulaciones de la cuenta a otros negocios que ella todavía podría retirar (RF-TAL-60): las que empleo.transicion le deja y las que terminaron con su aviso, menos las que ya quitó de su lista y las de p_negocio. La aplicación no la ejecuta.';
revoke execute on function empleo.por_retirar(uuid, uuid) from public;
grant execute on function empleo.por_retirar(uuid, uuid) to coddvisor_puertas_empleo;

create function empleo.lo_que_se_retira(p_cuenta uuid, p_ids uuid[]) returns jsonb
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', p.id, 'situacion', p.situacion, 'entrevista', e.id, 'entrevistaEn', e.situacion) order by p.id), '[]'::jsonb)
    from empleo.postulacion p
    left join lateral (select x.id, x.situacion from empleo.entrevista x
                        where x.postulacion_id = p.id and x.cuenta_id = p_cuenta and x.estado = 'activo'
                          and x.situacion in ('propuesta', 'aceptada') and x.inicia_en > pg_catalog.now()
                        order by x.id limit 1) e on true
   where p.id = any(p_ids)
$$;
comment on function empleo.lo_que_se_retira(uuid, uuid[]) is 'Cómo están esas postulaciones: su situación y su entrevista por venir, si la hay. De aquí sale la huella de lo que la persona lee antes de aceptar una invitación (RF-TAL-60): si un negocio le respondió o le propuso una entrevista después, ya no es lo mismo. La aplicación no la ejecuta.';
revoke execute on function empleo.lo_que_se_retira(uuid, uuid[]) from public;
grant execute on function empleo.lo_que_se_retira(uuid, uuid[]) to coddvisor_puertas_empleo;

create function empleo.al_aceptar(p_negocio uuid) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_cruza boolean := empleo.una_cuenta_por_lado() and not identidad.trabaja_en_un_negocio(v_cuenta);
  v_ids uuid[] := case when v_cruza then empleo.por_retirar(v_cuenta, p_negocio) else '{}'::uuid[] end;
  v_como jsonb := empleo.lo_que_se_retira(v_cuenta, v_ids);
begin
  -- Sin una invitación vigente no dice nada: con un negocio cualquiera, cuántas
  -- se retiran diría de qué negocio es un aviso.
  if not identidad.tiene_invitacion(v_cuenta, p_negocio) then
    raise exception 'La cuenta no tiene una invitación de ese negocio' using errcode = 'CV043';
  end if;
  return pg_catalog.jsonb_build_object(
    'retira', pg_catalog.cardinality(v_ids),
    'entrevistas', (select count(*) from pg_catalog.jsonb_array_elements(v_como) x where x ->> 'entrevista' is not null),
    'guardaElPerfil', v_cruza and exists (select 1 from empleo.perfil_postulante p
                                           where p.cuenta_id = v_cuenta and p.estado = 'activo'),
    'enterado', empleo.huella(v_como));
end
$$;
comment on function empleo.al_aceptar(uuid) is 'Qué pasa con lo de la persona si acepta la invitación de ese negocio (RF-TAL-60): cuántas postulaciones se retiran y cuántas entrevistas por venir se cancelan con ellas, si su perfil queda guardado, y la huella de lo que leyó, que se devuelve al aceptar. Sin una invitación vigente de ese negocio a su correo, CV043, exista o no. Con la regla apagada, o si ya trabaja en un negocio, no se retira nada.';
select nucleo.preparar_puerta('empleo.al_aceptar(uuid)');
grant execute on function empleo.al_aceptar(uuid) to coddvisor_app;

create function empleo.al_sumarse_a_un_negocio() returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
begin
  -- Solo cuando la cuenta entra a trabajar: nace activa, o vuelve de una baja.
  if new.situacion <> 'activa' or new.estado <> 'activo'
     or (tg_op = 'UPDATE' and old.estado = 'activo' and old.situacion in ('activa', 'suspendida')) then
    return null;
  end if;
  if not empleo.una_cuenta_por_lado() then
    return null;
  end if;
  -- El candado de la persona ya lo tomó identidad.copiar_membresia, que corre
  -- antes por su nombre. Lo suyo se lee como ella, sin ningún negocio abierto.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(null, new.cuenta_id);
  if new.es_principal then
    -- Registra un negocio: quien ya es dueña principal de otro ya pasó de lado.
    if (exists (select 1 from empleo.perfil_postulante p where p.cuenta_id = new.cuenta_id and p.estado = 'activo')
        or exists (select 1 from empleo.postulacion p where p.cuenta_id = new.cuenta_id and p.estado = 'activo'))
       and not identidad.es_duena_de_alguno(new.cuenta_id, new.id) then
      raise exception 'Una cuenta que busca trabajo no registra un negocio' using errcode = 'CV481';
    end if;
  elsif not identidad.trabaja_en_un_negocio(new.cuenta_id, new.id) then
    -- Acepta una invitación y cruza de lado: se retira lo que otros negocios
    -- todavía leen, si eso es lo que la persona leyó antes de aceptar.
    v_ids := empleo.por_retirar(new.cuenta_id, new.tenant_id);
    -- Todas trabadas antes de mirarlas, y sin esperar: con los integrantes de este
    -- negocio ya trabados, esperar a otro negocio frenaría suspender o invitar
    -- aquí. Si una está ocupada, 55P03: «intente de nuevo».
    perform 1 from empleo.postulacion p where p.id = any(v_ids) order by p.id for update nowait;
    if pg_catalog.cardinality(v_ids) > 0
       and nullif(pg_catalog.current_setting('coddvisor.enterado', true), '')
           is distinct from empleo.huella(empleo.lo_que_se_retira(new.cuenta_id, v_ids)) then
      raise exception 'Lo que se retira al aceptar no es lo que la persona leyó' using errcode = 'CV482';
    end if;
    foreach v_id in array v_ids loop
      perform empleo.retirar_postulacion_de(new.cuenta_id, v_id, null);
    end loop;
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$$;
comment on function empleo.al_sumarse_a_un_negocio() is 'Lo que Talento hace cuando una cuenta entra a trabajar en un negocio (RF-TAL-60), en la misma transacción. Si lo registra y tiene un perfil o postuló, CV481, salvo que ya sea dueña principal de otro. Si acepta una invitación y no trabajaba en ninguno, retira por ella sus postulaciones a otros negocios (empleo.retirar_postulacion_de); si hay alguna y la transacción no trae la huella de haberlas leído (coddvisor.enterado, de empleo.al_aceptar), CV482. Si otra operación tiene una de ellas, 55P03, sin esperarla. No toca su perfil. Reactivar a quien estaba suspendido no hace nada.';
select nucleo.preparar_puerta('empleo.al_sumarse_a_un_negocio()');
-- Va después de copia_en_el_indice por su nombre: PostgreSQL los corre en ese orden.
create trigger el_lado_de_la_cuenta after insert or update of situacion, estado on identidad.membresia
  for each row execute function empleo.al_sumarse_a_un_negocio();
alter table identidad.membresia enable always trigger el_lado_de_la_cuenta;
