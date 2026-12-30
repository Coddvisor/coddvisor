-- El perfil de la dueña se borra pasado un plazo desde que lee el aviso, y lo que
-- la web necesita saber de una cuenta (R53 de Talento, T7 y T8; RF-TAL-60 y
-- RF-TAL-20).
--
-- Error propio: CV484, no hay un perfil por borrar que avisar.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.vaciar_perfil_de(p_cuenta uuid) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  if not nucleo.puerta_sin_negocio() then
    raise exception 'Vaciar un perfil pide la puerta sin negocio' using errcode = 'CV099';
  end if;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, pais_codigo = null, division_territorial = null,
      estudios = null, anios_de_experiencia = null, trabajos_anteriores = null, horarios = null, jornadas = null,
      distritos_donde_puede = null, sabe_hacer = null, puede_empezar_desde = null, se_borra_en = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
  return found;
end
$$;
comment on function empleo.vaciar_perfil_de(uuid) is 'Vacía el perfil de una cuenta, todas sus columnas, y lo deja eliminado y sin ella. Lo usan olvidar (empleo.olvidar_persona_de) y borrar el de la dueña (empleo.trabajo_borrar_perfiles): una columna nueva del perfil se vacía aquí. Pide la puerta sin negocio abierta (CV099). La aplicación no la ejecuta.';
revoke execute on function empleo.vaciar_perfil_de(uuid) from public;
grant execute on function empleo.vaciar_perfil_de(uuid) to coddvisor_puertas_empleo;

-- reemplaza: empleo.olvidar_persona_de(uuid, boolean), de 20270213090000_hasta_que_novedad_vio.sql. Vacía el perfil con empleo.vaciar_perfil_de; lo demás, igual.
create or replace function empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 set search_path = pg_catalog, pg_temp
AS $$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
  v_olvidada boolean;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform empleo.trabar_persona(p_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Olvidar sella como el sistema: su cuenta no queda en actualizado_por de nada.
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja
  -- escribirla. Se abre antes de juntar lo suyo: así lo ve entero, venga de
  -- donde venga la llamada, y no depende de la puerta de quien llamó.
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = p_cuenta order by p.id for update);
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- A quién bloqueó.
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = p_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = p_cuenta;
  -- Lo que le escribió a Coddvisor, respondido o no: sale de la cola y queda vacío (RF-TAL-47).
  update control.mensaje_a_coddvisor
     set cuenta_id = null, texto = null, vaciado_en = pg_catalog.now(), estado = 'eliminado',
         situacion = case when situacion = 'pendiente' then 'cerrado' else situacion end
   where cuenta_id = p_cuenta;
  -- Los términos que aceptó como persona. Lo que aceptó por un negocio es un
  -- libro de ese negocio, y ahí se queda.
  update empleo.terminos_aceptados set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63).
  update empleo.novedades_vistas
     set cuenta_id = null, negocio_id = null, visto_hasta = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  perform empleo.vaciar_perfil_de(p_cuenta);
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  perform nucleo.cerrar_puerta();
  if p_anotar_olvido then
    insert into control.olvido (id, tipo, resumen)
      values (nucleo.uuid_nuevo(), 'cuenta', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  -- Sus códigos para entrar, por la huella de su correo: antes de vaciarlo, que
  -- después ya no se encuentran (RF-TAL-55).
  perform identidad.olvidar_codigos_de(p_cuenta);
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$$;

create function empleo.en_curso(p_cuenta uuid) returns integer
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select count(*)::integer from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
   where p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null
     and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) in ('enviada', 'me_interesa')
     and not empleo.negocio_bloqueado(p.cuenta_id, p.negocio_id)
$$;
comment on function empleo.en_curso(uuid) is 'Cuántas postulaciones de la cuenta siguen en curso (RF-TAL-60): la enviada con su aviso abierto y la que está en Me interesa. Para la próxima ya terminó: el negocio respondió. La de un negocio que la persona bloqueó, también.';
revoke execute on function empleo.en_curso(uuid) from public;
grant execute on function empleo.en_curso(uuid) to coddvisor_puertas_empleo;

create function empleo.perfil_por_borrar(p_cuenta uuid) returns boolean
language sql
set search_path = pg_catalog, pg_temp
as $$
  select empleo.una_cuenta_por_lado()
     and exists (select 1 from empleo.perfil_postulante p where p.cuenta_id = p_cuenta and p.estado = 'activo')
     and empleo.en_curso(p_cuenta) = 0
     and identidad.es_duena_de_alguno(p_cuenta)
$$;
comment on function empleo.perfil_por_borrar(uuid) is 'Si el perfil de esa cuenta se tiene que borrar (RF-TAL-60): la regla rige, es la dueña principal de un negocio y no le queda ninguna postulación en curso. El de quien trabaja en un negocio ajeno se guarda.';
revoke execute on function empleo.perfil_por_borrar(uuid) from public;
grant execute on function empleo.perfil_por_borrar(uuid) to coddvisor_puertas_empleo;

create function empleo.borrado_que_vale(p_cuenta uuid, p_fecha timestamptz) returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select p_fecha is not null
     and not exists (select 1 from empleo.postulacion p
                      where p.cuenta_id = p_cuenta and p.estado = 'activo'
                        and p.respondida_en > p_fecha
                              - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_para_borrar_el_perfil')))
$$;
comment on function empleo.borrado_que_vale(uuid, timestamptz) is 'Si la fecha que la dueña leyó sigue valiendo (RF-TAL-60): no, si después de leerla un negocio le respondió una postulación, porque entonces algo volvió a estar en curso y el plazo empieza otra vez.';
revoke execute on function empleo.borrado_que_vale(uuid, timestamptz) from public;
grant execute on function empleo.borrado_que_vale(uuid, timestamptz) to coddvisor_puertas_empleo;

create function empleo.leer_aviso_de_borrado() returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_fecha timestamptz;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if not empleo.perfil_por_borrar(v_cuenta) then
    raise exception 'Esta cuenta no tiene un perfil por borrar' using errcode = 'CV484';
  end if;
  -- La primera lectura fija la fecha; las demás la repiten.
  update empleo.perfil_postulante p
     set se_borra_en = pg_catalog.now()
           + pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_para_borrar_el_perfil'))
   where p.cuenta_id = v_cuenta and p.estado = 'activo' and not empleo.borrado_que_vale(v_cuenta, p.se_borra_en);
  select p.se_borra_en into strict v_fecha from empleo.perfil_postulante p
   where p.cuenta_id = v_cuenta and p.estado = 'activo';
  return v_fecha;
end
$$;
comment on function empleo.leer_aviso_de_borrado() is 'La dueña leyó que su perfil se va a borrar (RF-TAL-60): fija la fecha, a los días de talento.dias_para_borrar_el_perfil, y la devuelve. Leerlo otra vez da la misma. Si no hay un perfil por borrar, CV484.';
select nucleo.preparar_puerta('empleo.leer_aviso_de_borrado()');
grant execute on function empleo.leer_aviso_de_borrado() to coddvisor_app;

create function empleo.mi_lado() returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_trabaja boolean := identidad.trabaja_en_un_negocio(v_cuenta);
  v_perfil empleo.perfil_postulante;
  v_tiene boolean;
  v_por_borrar boolean := empleo.perfil_por_borrar(v_cuenta);
begin
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  v_tiene := found;
  return pg_catalog.jsonb_build_object(
    'rige', empleo.una_cuenta_por_lado(),
    'trabaja', v_trabaja,
    'tienePerfil', v_tiene,
    'enCurso', empleo.en_curso(v_cuenta),
    'puedeRegistrar', not empleo.una_cuenta_por_lado()
      or not (v_tiene or exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.estado = 'activo'))
      or identidad.es_duena_de_alguno(v_cuenta),
    'porAvisar', v_por_borrar and not empleo.borrado_que_vale(v_cuenta, v_perfil.se_borra_en),
    'seBorraEn', case when v_por_borrar and empleo.borrado_que_vale(v_cuenta, v_perfil.se_borra_en)
                      then v_perfil.se_borra_en end);
end
$$;
comment on function empleo.mi_lado() is 'De qué lado está la cuenta abierta y qué le queda del otro (RF-TAL-60): si la regla ya rige, si trabaja en un negocio, si tiene un perfil guardado, cuántas postulaciones siguen en curso, si puede registrar un negocio, si falta avisarle que su perfil se borra y, si ya lo leyó, cuándo. Solo de ella: nada de su equipo.';
select nucleo.preparar_puerta('empleo.mi_lado()');
grant execute on function empleo.mi_lado() to coddvisor_app;

create function empleo.de_que_lado() returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select pg_catalog.jsonb_build_object('rige', empleo.una_cuenta_por_lado(),
                                       'trabaja', identidad.trabaja_en_un_negocio(empleo.revisar_persona()))
$$;
comment on function empleo.de_que_lado() is 'Si la regla de una cuenta para cada lado rige y si la cuenta abierta trabaja en un negocio (RF-TAL-60): lo poco que cada página necesita para su menú. Lo demás lo dice empleo.mi_lado.';
select nucleo.preparar_puerta('empleo.de_que_lado()');
grant execute on function empleo.de_que_lado() to coddvisor_app;

create function empleo.trabajo_borrar_perfiles(p_lote integer) returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid;
  v_fecha timestamptz;
  v_borrados integer := 0;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  if not empleo.una_cuenta_por_lado() then
    return 0;
  end if;
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_borrar_perfiles');
  -- También las que todavía no llegan: si algo volvió a estar en curso, su fecha
  -- se quita en esta vuelta y no el día en que vencía.
  for v_cuenta, v_fecha in
    select p.cuenta_id, p.se_borra_en from empleo.perfil_postulante p
     where p.se_borra_en is not null and p.cuenta_id is not null
     order by p.se_borra_en
     limit p_lote
  loop
    continue when v_fecha > pg_catalog.now()
      and empleo.en_curso(v_cuenta) = 0 and empleo.borrado_que_vale(v_cuenta, v_fecha);
    -- Si la persona hace algo ahora, queda para la próxima vuelta.
    continue when not pg_catalog.pg_try_advisory_xact_lock(
      pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
    -- Con su candado se vuelve a mirar: si ya no es dueña o tiene algo en curso,
    -- no se borra y el plazo empieza otra vez cuando vuelva a leer el aviso.
    -- La fecha se lee otra vez: pudo cambiar mientras tanto.
    select p.se_borra_en into v_fecha from empleo.perfil_postulante p where p.cuenta_id = v_cuenta;
    continue when v_fecha is null;
    if v_fecha <= pg_catalog.now() and empleo.borrado_que_vale(v_cuenta, v_fecha) and empleo.perfil_por_borrar(v_cuenta) then
      perform empleo.vaciar_perfil_de(v_cuenta);
      -- Repetir un guardado de antes no lo trae de vuelta (CV051).
      update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
        where cuenta_id = v_cuenta and tipo = 'guardar_perfil';
      v_borrados := v_borrados + 1;
    else
      update empleo.perfil_postulante set se_borra_en = null where cuenta_id = v_cuenta;
    end if;
  end loop;
  perform nucleo.cerrar_puerta();
  return v_borrados;
end
$$;
comment on function empleo.trabajo_borrar_perfiles(integer) is 'Borra el perfil de la dueña de un negocio cuando pasó la fecha que se le dijo (RF-TAL-60, RF-TAL-20), hasta el lote. Antes vuelve a mirar, con la persona trabada: si ya no es dueña principal, tiene una postulación en curso o se la respondieron después de leer el aviso, quita la fecha y no borra. Lo mira también antes de que la fecha llegue. Borra solo el perfil: su cuenta, su negocio y sus postulaciones siguen. A quien está haciendo algo lo deja para la próxima vuelta. Con la regla apagada no hace nada. Devuelve cuántos borró. Solo coddvisor_trabajos sin contexto (CV083).';
select nucleo.preparar_puerta('empleo.trabajo_borrar_perfiles(integer)');
grant execute on function empleo.trabajo_borrar_perfiles(integer) to coddvisor_trabajos;
