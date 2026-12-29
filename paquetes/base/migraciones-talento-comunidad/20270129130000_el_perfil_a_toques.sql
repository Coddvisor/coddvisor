-- El perfil a toques: lo que la persona elige, su copia y su olvido (R45 de
-- Talento, T5 a T7; RF-TAL-53, RF-TAL-08, RF-TAL-10 y RF-TAL-16).
--
-- Error propio: CV390, se pasa de un tope del perfil (el detalle dice cuál y el
-- máximo: «oficios,5»). Usa también CV051, CV057, CV058, CV070 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.perfil_postulante
  add column pais_codigo text
    constraint perfil_postulante_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  add column division_territorial text
    constraint perfil_postulante_division_valida check (
      division_territorial is null
      or (pg_catalog.btrim(division_territorial) <> '' and distrito is not null and pais_codigo is not null)),
  add column estudios text,
  add column anios_de_experiencia text,
  add column trabajos_anteriores jsonb
    constraint perfil_postulante_trabajos_validos check (
      pg_catalog.jsonb_typeof(trabajos_anteriores) = 'array' and pg_catalog.jsonb_array_length(trabajos_anteriores) <= 10),
  add column horarios text[]
    constraint perfil_postulante_horarios_largo check (pg_catalog.cardinality(horarios) <= 100),
  add column jornadas text[]
    constraint perfil_postulante_jornadas_largo check (pg_catalog.cardinality(jornadas) <= 100),
  add column distritos_donde_puede text[]
    constraint perfil_postulante_distritos_largo check (pg_catalog.cardinality(distritos_donde_puede) <= 10),
  add column sabe_hacer text[]
    constraint perfil_postulante_sabe_hacer_largo check (pg_catalog.cardinality(sabe_hacer) <= 100),
  add column puede_empezar_desde timestamptz,
  add constraint perfil_postulante_elegido_con_pais check (
    pais_codigo is not null
    or (estudios is null and anios_de_experiencia is null and trabajos_anteriores is null and horarios is null
        and jornadas is null and distritos_donde_puede is null and sabe_hacer is null)),
  add constraint perfil_postulante_olvido_de_lo_elegido check (
    olvidado_en is null
    or (pais_codigo is null and division_territorial is null and puede_empezar_desde is null));

comment on column empleo.perfil_postulante.pais_codigo is '[personal] El país de cuyas listas eligió, en ISO 3166-1 de dos letras. Vacío si nunca eligió de una.';
comment on column empleo.perfil_postulante.division_territorial is '[personal] El código del distrito donde vive, si lo eligió de la lista oficial. Vacío si lo escribió.';
comment on column empleo.perfil_postulante.estudios is '[personal] Sus estudios, de la lista estudios de empleo.opcion_de_perfil.';
comment on column empleo.perfil_postulante.anios_de_experiencia is '[personal] Cuánta experiencia tiene, de la lista anios_de_experiencia. Con sin_experiencia, sus trabajos anteriores no viajan en la copia.';
comment on column empleo.perfil_postulante.trabajos_anteriores is '[personal] Dónde trabajó antes: una lista de {oficio, negocio, tiempo}, con los códigos de empleo.oficio y de las listas tipo_de_negocio y tiempo. Nunca el nombre del negocio.';
comment on column empleo.perfil_postulante.horarios is '[personal] Cuándo puede trabajar, de la lista horario.';
comment on column empleo.perfil_postulante.jornadas is '[personal] Qué jornada busca, de la lista jornada.';
comment on column empleo.perfil_postulante.distritos_donde_puede is '[personal] A qué distritos puede ir a trabajar, por su código.';
comment on column empleo.perfil_postulante.sabe_hacer is '[personal] Lo que sabe hacer, por su código en empleo.requisito.';
comment on column empleo.perfil_postulante.puede_empezar_desde is '[personal] Cuándo marcó «Puedo empezar ya». Vale los días de talento.dias_de_empezar_ya: quien lo lee aplica el plazo.';
alter table empleo.perfil_postulante
  alter column pais_codigo set statistics 0,
  alter column division_territorial set statistics 0,
  alter column estudios set statistics 0,
  alter column anios_de_experiencia set statistics 0,
  alter column trabajos_anteriores set statistics 0,
  alter column horarios set statistics 0,
  alter column jornadas set statistics 0,
  alter column distritos_donde_puede set statistics 0,
  alter column sabe_hacer set statistics 0,
  alter column puede_empezar_desde set statistics 0;

grant select on nucleo.division_territorial to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Piezas de guardar: una lista de códigos, su tope y su catálogo
-- ---------------------------------------------------------------------------
create function empleo.codigos_elegidos(p_datos jsonb, p_campo text) returns text[]
language plpgsql
immutable
set search_path = pg_catalog, pg_temp
as $$
declare
  v_codigos text[];
begin
  if pg_catalog.jsonb_typeof(p_datos -> p_campo) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_datos -> p_campo) is distinct from 'array'
     or exists (select 1 from pg_catalog.jsonb_array_elements(p_datos -> p_campo) e
                 where pg_catalog.jsonb_typeof(e) <> 'string') then
    raise exception '% va en una lista de códigos', p_campo using errcode = '22023';
  end if;
  v_codigos := array(select pg_catalog.jsonb_array_elements_text(p_datos -> p_campo));
  if (select count(distinct c) from pg_catalog.unnest(v_codigos) c) <> pg_catalog.cardinality(v_codigos) then
    raise exception '% trae un código repetido', p_campo using errcode = '22023';
  end if;
  return nullif(v_codigos, '{}'::text[]);
end
$$;
comment on function empleo.codigos_elegidos(jsonb, text) is 'La lista de códigos de un campo de lo que se guarda, sin repetir (22023 si no es una lista de textos). Vacío si el campo es null o una lista sin nada.';
revoke all on function empleo.codigos_elegidos(jsonb, text) from public;
grant execute on function empleo.codigos_elegidos(jsonb, text) to coddvisor_puertas_empleo;

create function empleo.revisar_tope_del_perfil(p_campo text, p_nuevos text[], p_antes text[], p_tope integer) returns void
language plpgsql
immutable
set search_path = pg_catalog, pg_temp
as $$
begin
  -- Quien ya tenía más que el tope guarda lo suyo y puede quitar; lo que no puede es sumar.
  if pg_catalog.cardinality(p_nuevos) > p_tope and not (p_nuevos <@ coalesce(p_antes, '{}'::text[])) then
    raise exception 'Se pasa del máximo de %', p_campo using errcode = 'CV390',
      detail = p_campo || ',' || p_tope::text;
  end if;
end
$$;
comment on function empleo.revisar_tope_del_perfil(text, text[], text[], integer) is 'Se niega (CV390, con el campo y el máximo en el detalle) si lo elegido pasa del tope y trae algo que la persona no tenía guardado (RF-TAL-53).';
revoke all on function empleo.revisar_tope_del_perfil(text, text[], text[], integer) from public;
grant execute on function empleo.revisar_tope_del_perfil(text, text[], text[], integer) to coddvisor_puertas_empleo;

create function empleo.revisar_opciones_del_perfil(p_pais_codigo text, p_lista text, p_nuevos text[], p_antes text[]) returns void
language plpgsql
stable
set search_path = pg_catalog, pg_temp
as $$
begin
  if exists (select 1 from pg_catalog.unnest(p_nuevos) n(codigo)
              -- is not true: con un vacío entre lo de antes, «<> all» daría nulo y dejaría pasar todo.
              where (n.codigo = any (p_antes)) is not true
                and not exists (select 1 from empleo.opcion_de_perfil o
                                 where o.pais_codigo = p_pais_codigo and o.lista = p_lista and o.codigo = n.codigo
                                   and o.estado = 'activo')) then
    raise exception 'Una opción no está en la lista %', p_lista using errcode = '22023';
  end if;
end
$$;
comment on function empleo.revisar_opciones_del_perfil(text, text, text[], text[]) is 'Se niega (22023) si algo de lo elegido no está activo en la lista del país, salvo lo que la persona ya tenía: lo que Coddvisor retiró después no le impide guardar lo demás (RF-TAL-53).';
revoke all on function empleo.revisar_opciones_del_perfil(text, text, text[], text[]) from public;
grant execute on function empleo.revisar_opciones_del_perfil(text, text, text[], text[]) to coddvisor_puertas_empleo;

create function empleo.puede_empezar_ya(p_desde timestamptz, p_pais_codigo text) returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select p_desde is not null
     and p_desde > pg_catalog.now() - pg_catalog.make_interval(days => empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_empezar_ya'))
$$;
comment on function empleo.puede_empezar_ya(timestamptz, text) is 'Si «Puedo empezar ya» sigue en su plazo (talento.dias_de_empezar_ya). Se apaga al leerlo, sin un trabajo de fondo (RF-TAL-53).';
revoke all on function empleo.puede_empezar_ya(timestamptz, text) from public;
grant execute on function empleo.puede_empezar_ya(timestamptz, text) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Guardar
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.guardar_perfil (20261209100000_empleo_postulaciones.sql). Misma firma, dueño y permisos. Lo que no llega no se toca, y suma lo que se elige.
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
        puede_empezar_desde = v_perfil.puede_empezar_desde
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
comment on function empleo.guardar_perfil(uuid, jsonb, integer) is 'La persona abierta por el portero guarda su perfil (RF-TAL-08 y RF-TAL-53). Pide la versión que vio (vacía la primera vez; si cambió, CV057). Un campo que no llega queda como estaba y uno vacío se quita: una página abierta desde antes no borra lo que no conoce. Lo elegido sale de las listas activas de su país, o ya lo tenía (22023); por encima de un tope solo queda lo que ya tenía (CV390, con el campo y el máximo). Con un distrito de la lista, su nombre sale de ella. Repetir el op_id con los mismos datos devuelve lo guardado (con otros, CV051).';

create function empleo.trabajos_elegidos(p_pais_codigo text, p_trabajos jsonb, p_antes jsonb) returns jsonb
language plpgsql
stable
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tope integer;
  -- Lo que no tenía: cada trabajo que ahora aparece más veces que antes.
  v_sumados jsonb;
begin
  if pg_catalog.jsonb_typeof(p_trabajos) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_trabajos) is distinct from 'array' then
    raise exception 'Los trabajos anteriores van en una lista' using errcode = '22023';
  end if;
  -- Solo sus tres códigos: nada más entra, tampoco el nombre del negocio.
  if exists (select 1 from pg_catalog.jsonb_array_elements(p_trabajos) t
              where pg_catalog.jsonb_typeof(t) <> 'object'
                 or t is distinct from pg_catalog.jsonb_build_object('oficio', t ->> 'oficio', 'negocio', t ->> 'negocio',
                      'tiempo', t ->> 'tiempo')
                 or t ->> 'oficio' is null or t ->> 'negocio' is null or t ->> 'tiempo' is null) then
    raise exception 'Un trabajo anterior lleva qué hizo, en qué tipo de negocio y cuánto tiempo' using errcode = '22023';
  end if;
  -- Dos trabajos iguales son dos trabajos: se cuentan, no solo se buscan.
  v_sumados := coalesce((
    select pg_catalog.jsonb_agg(n.trabajo) from (
      select t as trabajo, count(*) as veces from pg_catalog.jsonb_array_elements(p_trabajos) t group by t) n
     where n.veces > (select count(*) from pg_catalog.jsonb_array_elements(coalesce(p_antes, '[]'::jsonb)) a
                       where a = n.trabajo)), '[]'::jsonb);
  if exists (select 1 from pg_catalog.jsonb_array_elements(v_sumados) t
              where not exists (select 1 from empleo.oficio o where o.codigo = t ->> 'oficio' and o.estado = 'activo')) then
    raise exception 'Un oficio no está en el catálogo' using errcode = '22023';
  end if;
  perform empleo.revisar_opciones_del_perfil(p_pais_codigo, 'tipo_de_negocio',
    array(select t ->> 'negocio' from pg_catalog.jsonb_array_elements(v_sumados) t), null);
  perform empleo.revisar_opciones_del_perfil(p_pais_codigo, 'tiempo',
    array(select t ->> 'tiempo' from pg_catalog.jsonb_array_elements(v_sumados) t), null);
  v_tope := empleo.politica_de_hoy(p_pais_codigo, 'talento.trabajos_anteriores_del_perfil');
  if pg_catalog.jsonb_array_length(p_trabajos) > v_tope and v_sumados <> '[]'::jsonb then
    raise exception 'Se pasa del máximo de trabajos anteriores' using errcode = 'CV390',
      detail = 'trabajosAnteriores,' || v_tope::text;
  end if;
  return nullif(p_trabajos, '[]'::jsonb);
end
$$;
comment on function empleo.trabajos_elegidos(text, jsonb, jsonb) is 'Los trabajos anteriores que se guardan, ya revisados: cada uno con su oficio, su tipo de negocio y su tiempo, de lo activo en sus listas, salvo el que la persona ya tenía tal cual (22023), y sin pasar del tope (CV390) (RF-TAL-53).';
revoke all on function empleo.trabajos_elegidos(text, jsonb, jsonb) from public;
grant execute on function empleo.trabajos_elegidos(text, jsonb, jsonb) to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- Leer lo suyo
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.mi_perfil (20261209100000_empleo_postulaciones.sql). Misma firma, dueño y permisos. Suma lo que se elige.
create or replace function empleo.mi_perfil() returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  return (select pg_catalog.jsonb_build_object('id', p.id, 'nombre', p.nombre,
            'fechaNacimiento', p.fecha_nacimiento::text, 'distrito', p.distrito, 'celular', p.celular,
            'presentacion', p.presentacion, 'oficios', pg_catalog.to_jsonb(coalesce(p.oficios, '{}'::text[])),
            'experiencia', p.experiencia, 'version', p.version,
            'pais', p.pais_codigo, 'distritoCodigo', p.division_territorial, 'estudios', p.estudios,
            'aniosDeExperiencia', p.anios_de_experiencia,
            'trabajosAnteriores', coalesce(p.trabajos_anteriores, '[]'::jsonb),
            'horarios', pg_catalog.to_jsonb(coalesce(p.horarios, '{}'::text[])),
            'jornadas', pg_catalog.to_jsonb(coalesce(p.jornadas, '{}'::text[])),
            'distritosDondePuede', coalesce((
              select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', d.codigo, 'nombre', d.nombre_a_la_vista) order by e.n)
                from pg_catalog.unnest(p.distritos_donde_puede) with ordinality e(codigo, n)
                join nucleo.division_territorial d on d.pais_codigo = p.pais_codigo and d.codigo = e.codigo), '[]'::jsonb),
            'sabeHacer', pg_catalog.to_jsonb(coalesce(p.sabe_hacer, '{}'::text[])),
            'puedeEmpezarYa', empleo.puede_empezar_ya(p.puede_empezar_desde, p.pais_codigo),
            -- Lo que ya no se ofrece y la persona todavía tiene: su nombre, que las listas de hoy no traen.
            'retiradas', coalesce((
              select pg_catalog.jsonb_agg(r.fila order by r.fila ->> 'lista', r.fila ->> 'codigo') from (
                select pg_catalog.jsonb_build_object('lista', o.lista, 'codigo', o.codigo, 'nombre', o.nombre) as fila
                  from empleo.opcion_de_perfil o
                 where o.pais_codigo = p.pais_codigo and o.estado <> 'activo'
                   and case o.lista
                         when 'estudios' then o.codigo = p.estudios
                         when 'anios_de_experiencia' then o.codigo = p.anios_de_experiencia
                         when 'horario' then o.codigo = any (p.horarios)
                         when 'jornada' then o.codigo = any (p.jornadas)
                         when 'tipo_de_negocio' then p.trabajos_anteriores @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('negocio', o.codigo))
                         when 'tiempo' then p.trabajos_anteriores @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('tiempo', o.codigo))
                       end
                union all
                select pg_catalog.jsonb_build_object('lista', 'sabe_hacer', 'codigo', q.codigo, 'nombre', q.nombre)
                  from empleo.requisito q
                 where q.pais_codigo = p.pais_codigo and q.codigo = any (p.sabe_hacer)
                   and not (q.estado = 'activo' and q.es_para_el_perfil and q.grupos && array['indispensable', 'suma'])) r), '[]'::jsonb))
          from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo');
end
$$;
comment on function empleo.mi_perfil() is 'El perfil de la persona abierta por el portero, con su versión, o vacío si todavía no lo tiene. «Puedo empezar ya» sale solo dentro de su plazo, y lo que Coddvisor retiró de una lista sale con su nombre en retiradas (RF-TAL-53).';

-- ---------------------------------------------------------------------------
-- La copia que recibe el negocio
-- ---------------------------------------------------------------------------
create function empleo.copia_del_perfil(p_perfil empleo.perfil_postulante, p_consentimiento integer) returns jsonb
language plpgsql
stable
set search_path = pg_catalog, pg_temp
as $$
declare
  v_copia jsonb;
  v_incluye boolean;
begin
  v_copia := pg_catalog.jsonb_build_object('nombre', p_perfil.nombre, 'distrito', p_perfil.distrito,
    'oficios', pg_catalog.to_jsonb(coalesce(p_perfil.oficios, '{}'::text[])),
    'experiencia', p_perfil.experiencia, 'presentacion', p_perfil.presentacion);
  -- Solo lo que dice el texto que aceptó. Una versión que no lo dice no lo envía.
  select c.incluye_lo_elegido into v_incluye from empleo.consentimiento_version c where c.numero = p_consentimiento;
  if v_incluye is not true then
    return v_copia;
  end if;
  -- Va el nombre de cada opción, no solo su código: el negocio lee lo que se envió
  -- aunque la lista cambie. Lo que la persona no llenó no entra. Lo elegido y
  -- después retirado conserva su nombre.
  return v_copia || pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
    'estudios', (select o.nombre from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'estudios' and o.codigo = p_perfil.estudios),
    'aniosDeExperiencia', (select o.nombre from empleo.opcion_de_perfil o
                            where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'anios_de_experiencia'
                              and o.codigo = p_perfil.anios_de_experiencia),
    'trabajosAnteriores', case when p_perfil.anios_de_experiencia is distinct from 'sin_experiencia' then (
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oficio', t.trabajo ->> 'oficio', 'negocio', n.nombre,
                                  'tiempo', u.nombre) order by t.n)
        from pg_catalog.jsonb_array_elements(p_perfil.trabajos_anteriores) with ordinality t(trabajo, n)
        join empleo.opcion_de_perfil n on n.pais_codigo = p_perfil.pais_codigo and n.lista = 'tipo_de_negocio'
                                      and n.codigo = t.trabajo ->> 'negocio'
        join empleo.opcion_de_perfil u on u.pais_codigo = p_perfil.pais_codigo and u.lista = 'tiempo'
                                      and u.codigo = t.trabajo ->> 'tiempo') end,
    'horarios', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'horario' and o.codigo = any (p_perfil.horarios)),
    'jornadas', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'jornada' and o.codigo = any (p_perfil.jornadas)),
    'distritosDondePuede', (
      select pg_catalog.jsonb_agg(d.nombre_a_la_vista order by e.n)
        from pg_catalog.unnest(p_perfil.distritos_donde_puede) with ordinality e(codigo, n)
        join nucleo.division_territorial d on d.pais_codigo = p_perfil.pais_codigo and d.codigo = e.codigo),
    'sabeHacer', (select pg_catalog.jsonb_agg(q.nombre order by q.orden, q.codigo) from empleo.requisito q
                   where q.pais_codigo = p_perfil.pais_codigo and q.codigo = any (p_perfil.sabe_hacer)),
    'puedeEmpezarYa', case when empleo.puede_empezar_ya(p_perfil.puede_empezar_desde, p_perfil.pais_codigo) then true end));
end
$$;
comment on function empleo.copia_del_perfil(empleo.perfil_postulante, integer) is 'Lo que el negocio recibe del perfil (RF-TAL-10 y RF-TAL-53): nunca el correo, el celular ni la fecha de nacimiento. Lo elegido de las listas entra solo si la versión del consentimiento que se aceptó lo incluye, con su nombre y sin lo que no se llenó. Sin experiencia, los trabajos anteriores no van.';
revoke all on function empleo.copia_del_perfil(empleo.perfil_postulante, integer) from public;
grant execute on function empleo.copia_del_perfil(empleo.perfil_postulante, integer) to coddvisor_puertas_empleo;

comment on column empleo.postulacion.copia is '[personal] La copia de lo que envió: nombre, distrito, oficios, experiencia y presentación. Nunca la fecha de nacimiento. Se vacía al retirarse o al olvidarla. Si aceptó un texto que lo dice, también lo que eligió de las listas, por su nombre (RF-TAL-53).';

-- reemplaza: empleo.postular (20270110090000_cerrar_con_motivo.sql). Misma firma, dueño y permisos. La copia la arma empleo.copia_del_perfil.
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

-- reemplaza: empleo.olvidar_persona_de (20270123090000_la_lista_de_olvidados_dice_que_es.sql). Misma firma, dueño y permisos. Vacía también lo que eligió de las listas.
CREATE OR REPLACE FUNCTION empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, pais_codigo = null, division_territorial = null,
      estudios = null, anios_de_experiencia = null, trabajos_anteriores = null, horarios = null, jornadas = null,
      distritos_donde_puede = null, sabe_hacer = null, puede_empezar_desde = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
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
$function$;
