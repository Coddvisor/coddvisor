-- R56 de Talento, T1 y T2 (RF-TAL-63, RF-TAL-59 y RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r56-novedades, decisiones 1 y 2.
--
-- Hasta qué novedad vio cada cuenta: una fila como persona, con el negocio vacío,
-- y una en cada negocio donde trabaja. Es de la persona: olvidarla la vacía sin
-- abrir ningún negocio.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table empleo.novedades_vistas (
  id uuid not null,
  cuenta_id uuid,
  negocio_id uuid,
  visto_hasta timestamptz,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint novedades_vistas_pkey primary key (id),
  constraint novedades_vistas_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint novedades_vistas_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint novedades_vistas_olvido check (
    case when olvidado_en is null then cuenta_id is not null and visto_hasta is not null
         else cuenta_id is null and negocio_id is null and visto_hasta is null end)
);
comment on table empleo.novedades_vistas is 'Hasta qué novedad vio cada cuenta en Novedades (RF-TAL-63), para decir cuáles están sin leer: una fila como persona y una por cada negocio donde trabaja. La escribe solo empleo.marcar_novedades_vistas. Al olvidarla queda vacía y eliminado.';
comment on column empleo.novedades_vistas.id is 'UUIDv7.';
comment on column empleo.novedades_vistas.cuenta_id is 'La cuenta que miró. Vacía al olvidarla.';
comment on column empleo.novedades_vistas.negocio_id is 'El negocio cuyas novedades miró. Vacío si miró las suyas, como quien busca trabajo, y al olvidarla.';
comment on column empleo.novedades_vistas.visto_hasta is '[personal] La fecha de la novedad más nueva que se le mostró. Nunca retrocede. Vacía al olvidarla.';
comment on column empleo.novedades_vistas.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.novedades_vistas.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.novedades_vistas.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.novedades_vistas.version is 'Sube en cada cambio. La pone la base.';
alter table empleo.novedades_vistas alter column visto_hasta set statistics 0;

select nucleo.preparar_tabla('empleo.novedades_vistas', 'persona');
alter table empleo.novedades_vistas add constraint novedades_vistas_estado_y_olvido
  check (estado = case when olvidado_en is null then 'activo' else 'eliminado' end);
-- El negocio vacío también cuenta como un valor: una sola fila como persona.
create unique index novedades_vistas_una_por_lado on empleo.novedades_vistas (cuenta_id, negocio_id)
  nulls not distinct where cuenta_id is not null;
create index novedades_vistas_negocio on empleo.novedades_vistas (negocio_id) where negocio_id is not null;
-- Como en las demás tablas de la persona con negocio: lo de un negocio no pasa a otro; solo queda vacío al olvidarla.
create trigger negocio_no_cambia before update of negocio_id on empleo.novedades_vistas for each row
  when (old.negocio_id is distinct from new.negocio_id and new.olvidado_en is null)
  execute function nucleo.rechazar_cambio_de_identidad();
alter table empleo.novedades_vistas enable always trigger negocio_no_cambia;
grant select, insert, update on table empleo.novedades_vistas to coddvisor_puertas_empleo;

create function empleo.marcar_novedades_vistas(p_hasta timestamptz) returns void
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  if p_hasta is null then
    raise exception 'Falta hasta qué novedad vio' using errcode = '22004';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  insert into empleo.novedades_vistas as n (id, cuenta_id, negocio_id, visto_hasta)
    values (nucleo.uuid_nuevo(), v_cuenta, nucleo.tenant_actual(), least(p_hasta, pg_catalog.now()))
    on conflict (cuenta_id, negocio_id) where cuenta_id is not null
    do update set visto_hasta = excluded.visto_hasta where n.visto_hasta < excluded.visto_hasta;
end
$$;
comment on function empleo.marcar_novedades_vistas(timestamptz) is 'La cuenta abierta por el portero vio sus novedades hasta esa fecha, la de la más nueva que se le mostró (RF-TAL-63). El lado sale de cómo se abrió: con un negocio abierto, las de ese negocio; sin uno, las suyas como persona. Nunca retrocede ni pasa de la hora de la base, y repetirla no cambia nada: por eso no pide op_id. Vacía, 22004; sin cuenta, CV058.';
select nucleo.preparar_puerta('empleo.marcar_novedades_vistas(timestamptz)');
grant execute on function empleo.marcar_novedades_vistas(timestamptz) to coddvisor_app;

-- reemplaza: empleo.olvidar_persona_de(uuid, boolean), de 20270201215000_volver_a_olvidar.sql. Misma firma. Suma empleo.novedades_vistas a lo que vacía.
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
$$;

-- reemplaza: empleo.queda_algo_de(uuid, uuid), de 20270201215000_volver_a_olvidar.sql. Misma firma. Suma empleo.novedades_vistas a lo que mira.
create or replace function empleo.queda_algo_de(p_cuenta uuid, p_antes_de uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 set search_path = pg_catalog, pg_temp
AS $$
  select exists (select 1 from empleo.perfil_postulante x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion_evento x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.entrevista x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mensaje x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.celular_visto x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.silencio x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.bloqueo x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.operacion_de_persona x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.terminos_aceptados x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.novedades_vistas x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_de_aviso x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_contado_de_cuenta x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.mensaje_a_coddvisor x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
$$;

-- reemplaza: empleo.olvidar_persona(uuid), de 20270117130000_olvidar_repetido_no_borra_lo_nuevo.sql. Misma firma. Suma empleo.novedades_vistas a lo que guardó después de olvidarse: un pedido repetido no lo borra.
create or replace function empleo.olvidar_persona(p_op_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 set search_path = pg_catalog, pg_temp
AS $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_fila uuid := nucleo.uuid_nuevo();
  v_repetido boolean := false;
  v_olvidada boolean;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  -- El candado va antes de buscar: de dos iguales a la vez, la segunda ve lo
  -- que anotó la primera.
  perform empleo.trabar_persona(v_cuenta);
  if exists (select 1 from control.olvido o where o.resumen =
       pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    v_repetido := exists (select 1 from empleo.operacion_de_persona o
                          where o.cuenta_id is null and o.op_id = p_op_id and o.tipo = 'olvidar_persona');
    perform nucleo.cerrar_puerta();
  end if;
  -- Repetido, y con algo que guardó después: ni lo borra ni dice que la olvidó.
  if v_repetido
     and (exists (select 1 from empleo.operacion_de_persona o where o.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_de_aviso r where r.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_contado_de_cuenta k where k.cuenta_id = v_cuenta)
          or exists (select 1 from empleo.novedades_vistas n where n.cuenta_id = v_cuenta)
          or exists (select 1 from control.mensaje_a_coddvisor m where m.cuenta_id = v_cuenta)) then
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;
  v_olvidada := empleo.olvidar_persona_de(v_cuenta, true);
  if not v_repetido then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    insert into empleo.operacion_de_persona (id, op_id, tipo, resultado_id, estado)
      values (v_fila, p_op_id, 'olvidar_persona', v_fila, 'eliminado');
    perform nucleo.cerrar_puerta();
  end if;
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, los términos que aceptó, su perfil, sus operaciones guardadas y sus códigos para entrar (identidad.olvidar_codigos_de), sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido, con tipo «cuenta». Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona, el trabajo anonimizar_vencidos y, al restaurar una copia, empleo.volver_a_olvidar; la aplicación no la ejecuta. También vacía hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63).';
comment on function empleo.queda_algo_de(uuid, uuid) is 'Si algo de Talento guardado antes que ese id todavía nombra a esa cuenta (RF-TAL-16): su perfil, sus postulaciones con lo que cuelga de ellas, sus bloqueos, sus operaciones, los términos que aceptó, sus reportes y lo que le escribió a Coddvisor. No mira control.cuenta: quien es integrante de un negocio la conserva al olvidarse. Lo que guardó después de olvidarse no cuenta, porque puede volver a usar Talento. Se mide por el id, un UUIDv7 que nace al guardar, y no por creado_en, que es cuando empezó la transacción: una que empezó antes de olvidarla y guardó después, con su turno, parecería anterior para siempre. Pide la puerta sin negocio abierta: sin ella no ve nada. Una tabla nueva con la cuenta de una persona se suma aquí: lo exige volver-a-olvidar.test.ts. También mira hasta qué novedad vio (RF-TAL-63).';
comment on function empleo.olvidar_persona(uuid) is 'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), la cuenta de sus reportes (que quedan en su caso), la de los términos que aceptó (eliminados), lo que le escribió a Coddvisor, sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id y lo anota sin la cuenta: el mismo pedido repetido la olvida igual si no guardó nada después y, si guardó algo, es CV051 y no toca nada; con otro op_id, la olvida otra vez. Cuando responde, siempre la olvidó. Haber mirado sus novedades después (RF-TAL-63) también cuenta como algo guardado.';
