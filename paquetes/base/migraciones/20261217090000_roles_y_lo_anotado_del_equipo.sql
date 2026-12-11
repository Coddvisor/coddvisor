-- Los roles del equipo de Coddvisor y lo que anota (R13 de Talento,
-- RF-TAL-25, RF-TAL-06). Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo.
--
-- Cada persona del equipo tiene un rol, y su rol dice qué parte del panel ve:
-- solo las cifras, además los negocios y la cola, o además quién ve el panel.
-- Los roles y lo que ve cada uno son un catálogo con fecha en el plano de
-- control, junto a la lista del equipo (el plan, decisión 3): son datos de
-- Coddvisor, no de un negocio, y la aplicación no los lee. Los cambia una
-- migración aprobada por un administrador del repositorio (RF-TAL-25, «De
-- fábrica»). La regla de valores fijos de control.equipo_coddvisor (solo
-- «revisor») pasa a ser una clave foránea hacia el catálogo: las filas
-- «revisor» de antes siguen valiendo.
--
-- contraer: la regla de valores fijos equipo_coddvisor_rol_valido, que solo
-- aceptaba «revisor», la reemplaza la clave foránea hacia el catálogo.
-- También se quita empleo.revisar_equipo() sin parte: la reemplaza
-- empleo.revisar_equipo(parte), y sus tres llamadas piden la parte «cola».
-- Y en control.lectura_del_equipo cambian dos reglas (suma las puertas
-- «negocios» y «decision»), su cuenta deja de ser obligatoria y su
-- disparador «inmutable» pasa a uno que solo deja vaciar la cuenta.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';
-- Las tres tablas que cambian se traban al empezar, en este orden y ya en el
-- modo que pide alter table: el candado no sube de modo a mitad del archivo.
lock table control.equipo_coddvisor, control.revision_del_equipo, control.lectura_del_equipo
  in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Los roles del equipo y lo que ve cada uno (catálogos con fecha, de control)
-- ---------------------------------------------------------------------------
create table control.rol_del_equipo (
  codigo text not null constraint rol_del_equipo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint rol_del_equipo_pkey primary key (codigo)
);
comment on table control.rol_del_equipo is 'Los roles del equipo de Coddvisor en el panel de Talento (RF-TAL-25): lector (solo cifras), revisor y administrador. No son roles de un negocio: ningún negocio los da. Se cambian con una migración que aprueba un administrador del repositorio.';
comment on column control.rol_del_equipo.codigo is 'El código estable del rol: lector, revisor o administrador.';
comment on column control.rol_del_equipo.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column control.rol_del_equipo.orden is 'En qué orden se muestran.';
comment on column control.rol_del_equipo.creado_en is 'Cuándo entró al catálogo.';

create table control.parte_del_rol_del_equipo (
  rol_codigo text not null,
  parte text not null constraint parte_del_rol_del_equipo_parte_valida check (parte ~ '^[a-z][a-z_]*$'),
  vigente_desde date not null,
  vigente_hasta date,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint parte_del_rol_del_equipo_pkey primary key (rol_codigo, parte, vigente_desde),
  constraint parte_del_rol_del_equipo_rol_fkey foreign key (rol_codigo) references control.rol_del_equipo (codigo) on delete restrict,
  constraint parte_del_rol_del_equipo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, desde y hasta cuándo (RF-TAL-25). Las partes las define el código del panel: cifras, negocios, cola y quienes. Sin una fila vigente hoy, el rol no ve esa parte.';
comment on column control.parte_del_rol_del_equipo.rol_codigo is 'El rol del equipo.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, negocios, cola o quienes.';
comment on column control.parte_del_rol_del_equipo.vigente_desde is 'Primer día en que el rol ve esta parte.';
comment on column control.parte_del_rol_del_equipo.vigente_hasta is 'Hasta qué día la ve, sin incluirlo. Vacío: sin fin.';
comment on column control.parte_del_rol_del_equipo.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('control.rol_del_equipo', 'control');
select nucleo.preparar_tabla('control.parte_del_rol_del_equipo', 'control');

insert into control.rol_del_equipo (codigo, clave_de_texto, orden) values
  ('lector', 'talento.equipo.roles.lector', 1),
  ('revisor', 'talento.equipo.roles.revisor', 2),
  ('administrador', 'talento.equipo.roles.administrador', 3);

-- Desde el 10-dic-2026, cuando la fundadora decidió los tres roles.
insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
  ('lector', 'cifras', '2026-12-10'),
  ('revisor', 'cifras', '2026-12-10'),
  ('revisor', 'negocios', '2026-12-10'),
  ('revisor', 'cola', '2026-12-10'),
  ('administrador', 'cifras', '2026-12-10'),
  ('administrador', 'negocios', '2026-12-10'),
  ('administrador', 'cola', '2026-12-10'),
  ('administrador', 'quienes', '2026-12-10');

-- ---------------------------------------------------------------------------
-- El rol de cada persona del equipo sale del catálogo
-- ---------------------------------------------------------------------------
alter table control.equipo_coddvisor drop constraint equipo_coddvisor_rol_valido;
alter table control.equipo_coddvisor add constraint equipo_coddvisor_rol_fkey
  foreign key (rol_del_equipo) references control.rol_del_equipo (codigo) on delete restrict;
create index equipo_coddvisor_rol on control.equipo_coddvisor (rol_del_equipo);
comment on column control.equipo_coddvisor.rol_del_equipo is 'Qué hace en el equipo: un rol de control.rol_del_equipo (lector, revisor o administrador; R13).';

-- ---------------------------------------------------------------------------
-- Qué parte del panel ve cada persona del equipo (RF-TAL-25)
-- ---------------------------------------------------------------------------
-- La parte la pide la puerta; el rol de hoy dice si la ve. Una persona que
-- no la ve recibe CV052, igual que quien no es del equipo: el panel no dice
-- qué existe (el plan, decisión 6).
grant select (codigo, estado) on control.rol_del_equipo to coddvisor_puertas_identidad;
grant select (rol_codigo, parte, estado, vigente_desde, vigente_hasta)
  on control.parte_del_rol_del_equipo to coddvisor_puertas_identidad;

create function identidad.equipo_puede(p_cuenta uuid, p_parte text) returns boolean
  language sql stable security definer
  set search_path = ''
  as $$
    -- Una persona tiene un solo rol: si dos filas suyas están vigentes, vale la
    -- más reciente (quien pasó de administrador a lector ve como lector). Las
    -- fechas de las partes son días UTC, como las de empleo.politica_de_hoy.
    with rol as (
      select e.rol_del_equipo
        from control.equipo_coddvisor e
       where e.cuenta_id = p_cuenta and e.estado = 'activo'
         and e.vigente_desde <= pg_catalog.now()
         and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
       order by e.vigente_desde desc, e.id desc
       limit 1)
    select p_cuenta is not null and exists (
      select 1
        from rol
        join control.rol_del_equipo r on r.codigo = rol.rol_del_equipo and r.estado = 'activo'
        join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
       where p.parte = p_parte and p.estado = 'activo'
         and p.vigente_desde <= (pg_catalog.now() at time zone 'UTC')::date
         and (p.vigente_hasta is null or (pg_catalog.now() at time zone 'UTC')::date < p.vigente_hasta))
  $$;
comment on function identidad.equipo_puede(uuid, text) is 'Si la cuenta es hoy del equipo de Coddvisor y su rol ve hoy esa parte del panel: cifras, negocios, cola o quienes (R13, RF-TAL-25). Vale su fila vigente más reciente, con su rol activo. La llaman las puertas del panel por empleo.revisar_equipo.';
grant execute on function identidad.equipo_puede(uuid, text) to coddvisor_puertas_empleo;
select nucleo.preparar_puerta('identidad.equipo_puede(uuid, text)');

create function empleo.revisar_equipo(p_parte text) returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null or not identidad.equipo_puede(v_cuenta, p_parte) then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve esta parte del panel' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_equipo(text) is 'La persona del equipo abierta por portero.abrir_equipo, si su rol de hoy ve esa parte del panel (R13, RF-TAL-25). Si no, CV052, como si no existiera.';
revoke execute on function empleo.revisar_equipo(text) from public;
grant execute on function empleo.revisar_equipo(text) to coddvisor_puertas_empleo;

-- La cola, el caso y resolver piden la parte «cola» (el plan, fila D); la
-- revisión de antes, sin parte, se quita (una función, una firma).
-- reemplaza: empleo.cola_del_equipo (20261211090000_empleo_reportes.sql) pide la parte «cola» del rol del equipo; lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.cola_del_equipo(p_limite integer)
 RETURNS TABLE(revision_id uuid, motivo_de_entrada text, puesto text, distrito text, entro_en timestamp with time zone, gravedad integer, reportes integer, motivo_mas_grave text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo('cola');
begin
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'cola');
  -- La cola cruza negocios: la lee la puerta, como dueña de las tablas, sin
  -- abrir ninguno. Entrega solo lo que hace falta para elegir un caso; el
  -- más grave primero (D1: «posible trata» va primero), después el más antiguo.
  perform nucleo.firmar_contexto(null, v_cuenta);
  -- Primero se eligen los casos con el índice de la cola, cortando en el
  -- límite; recién después se lee el aviso y se cuentan sus reportes.
  return query
    select r.id, r.motivo_de_entrada, x.puesto, x.distrito, r.creado_en,
           r.gravedad::integer, coalesce(g.reportes, 0), g.motivo
    from (select c.* from control.revision_del_equipo c
           where c.situacion = 'pendiente' and c.estado = 'activo'
           order by c.gravedad desc, c.creado_en, c.id
           limit least(greatest(coalesce(p_limite, 50), 1), 100)) r
    left join lateral (
      select sum(y.veces)::integer as reportes,
             (pg_catalog.array_agg(m.codigo order by m.gravedad desc, m.orden))[1] as motivo
        from (select rp.motivo_codigo, 1 as veces from control.reporte_de_aviso rp
               where rp.revision_id = r.id and rp.estado = 'activo'
              union all
              select d.motivo_codigo, d.de_mas from control.reportes_del_dia d
               where d.revision_id = r.id and d.estado = 'activo') y
        join empleo.motivo_de_reporte m on m.codigo = y.motivo_codigo) g on r.motivo_de_entrada = 'reporte'
    cross join lateral empleo.aviso_del_caso(r.negocio_id, r.aviso_id, v_cuenta) x
    order by r.gravedad desc, r.creado_en, r.id;
end
$function$
;

-- reemplaza: empleo.leer_caso (20261213090000_minimo_con_dias_por_semana.sql) pide la parte «cola» del rol del equipo; lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.leer_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo('cola');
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
$function$
;

-- reemplaza: empleo.resolver_revision (20261211090000_empleo_reportes.sql) pide la parte «cola» del rol del equipo y anota la decisión cuando de verdad resuelve (RF-TAL-25); lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo('cola');
  v_caso control.revision_del_equipo;
  v_decision text := case when p_aprobar then 'aprobada' else 'rechazada' end;
  v_negocio uuid;
  v_motivo_de_entrada text;
  v_ids uuid[];
  v_entrevista record;
begin
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le
  -- quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo('cola');
  select * into strict v_caso from control.revision_del_equipo r where r.id = p_revision for update;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Un caso de cancelaciones solo se marca como revisado: no hay aviso que no publicar.
  if v_caso.motivo_de_entrada = 'cancelaciones' and not p_aprobar then
    raise exception 'Un caso de cancelaciones solo se marca como revisado' using errcode = '22023';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  -- Quién decidió queda en el caso y en lo anotado, que lo olvidan pasados los
  -- años de la política (R13, RF-TAL-25).
  -- Retirar un aviso reportado pide que siga publicado o pausado: uno cerrado
  -- o rechazado ya no se muestra, y solo se desestima.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    if not exists (select 1 from empleo.aviso a
                   where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                     and a.situacion in ('publicado', 'pausado') and a.estado = 'activo') then
      raise exception 'El aviso ya no está a la vista' using errcode = 'CV054';
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Una
  -- resolución repetida volvió arriba sin anotar otra vez; si algo de abajo
  -- falla, la anotación se deshace con el caso.
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'decision');
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    return v_decision;
  end if;

  if v_caso.motivo_de_entrada = 'reporte' then
    -- Desestimar: el aviso sigue a la vista; los reportes que lleguen se suman (D4).
    if p_aprobar then
      return v_decision;
    end if;
    -- Retirar (D1 y D6): el aviso queda rechazado con su motivo y deja de mostrarse.
    perform nucleo.firmar_contexto(v_caso.negocio_id, null);
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    update empleo.aviso_publicado set situacion = 'cerrado'
      where id = v_caso.aviso_id
        and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id);
    -- Sus entrevistas vigentes se cancelan por Coddvisor, con sus postulaciones
    -- trabadas en orden de id: una propuesta o una aceptación a la vez espera o
    -- ya terminó. Una aceptada cuya hora ya pasó ya se hizo y no se toca; el
    -- celular deja de entregarse porque el aviso ya no está publicado.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    v_ids := array(select p.id from empleo.postulacion p
                    where p.aviso_publicado_id = v_caso.aviso_id order by p.id for update);
    for v_entrevista in
      update empleo.entrevista e set situacion = 'cancelada', cancelada_por = 'coddvisor', cancelada_en = pg_catalog.now()
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.now()))
        returning e.id, e.postulacion_id, e.cuenta_id
    loop
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
        values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_entrevista.cuenta_id, 'entrevista_cancelada',
                'coddvisor', pg_catalog.clock_timestamp(), v_entrevista.id);
    end loop;
    perform nucleo.cerrar_puerta();
    perform nucleo.firmar_contexto(null, v_cuenta);
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, null);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
  end if;
  if p_aprobar then
    perform empleo.exponer_aviso(v_caso.aviso_id);
  else
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$function$
;

drop function empleo.revisar_equipo();

-- ---------------------------------------------------------------------------
-- Lo anotado por el equipo: también la lista de negocios y cada decisión
-- (RF-TAL-25, RF-TAL-06). Solo se anexa; lo único que cambia es su cuenta,
-- que se vacía pasados los años de la política.
-- ---------------------------------------------------------------------------
alter table control.lectura_del_equipo drop constraint lectura_del_equipo_puerta_valida;
alter table control.lectura_del_equipo add constraint lectura_del_equipo_puerta_valida
  check (puerta in ('cola', 'caso', 'negocios', 'decision'));
alter table control.lectura_del_equipo drop constraint lectura_del_equipo_caso_con_revision;
alter table control.lectura_del_equipo add constraint lectura_del_equipo_caso_con_revision
  check ((puerta in ('caso', 'decision')) = (revision_id is not null));
alter table control.lectura_del_equipo alter column cuenta_id drop not null;
comment on table control.lectura_del_equipo is 'Cada lectura y cada decisión del equipo de Coddvisor: quién, cuándo y por qué puerta (RF-TAL-06, RF-TAL-25). Solo se anexa; la escribe la misma puerta que entrega, antes de entregar, o que decide. Lo único que cambia es su cuenta, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado.';
comment on column control.lectura_del_equipo.cuenta_id is 'Quién leyó o decidió. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado: la fila sigue, sin quién (R13).';
comment on column control.lectura_del_equipo.revision_id is 'El caso que leyó o decidió. Vacío cuando leyó la cola o la lista de negocios.';
comment on column control.lectura_del_equipo.puerta is 'Por qué puerta: cola (la lista), caso (un aviso con su negocio), negocios (la lista de negocios del panel) o decision (resolvió el caso).';

create function empleo.lectura_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Lo anotado por el equipo dice quién' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.revision_id, new.puerta, new.creado_en, new.estado)
         is not distinct from (old.id, old.revision_id, old.puerta, old.creado_en, old.estado)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$$;
comment on function empleo.lectura_solo_vacia_la_cuenta() is 'Lo anotado nace con quién, y frena todo cambio de control.lectura_del_equipo que no sea vaciar su cuenta pasados los años de talento.anios_con_nombre_en_lo_anotado (R13).';
drop trigger inmutable on control.lectura_del_equipo;
create trigger solo_vacia_la_cuenta before insert or update on control.lectura_del_equipo
  for each row execute function empleo.lectura_solo_vacia_la_cuenta();
alter table control.lectura_del_equipo enable always trigger solo_vacia_la_cuenta;

-- ---------------------------------------------------------------------------
-- Pasados 2 años, lo anotado y el caso dejan de decir quién (RF-TAL-25)
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.anios_con_nombre_en_lo_anotado', '2026-12-10', 2,
   'Decisión de la fundadora del 10-dic-2026, aclarada el 11-dic-2026 (R13 de Talento): el nombre se guarda 2 años, en lo anotado y en el caso');
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes o talento.anios_con_nombre_en_lo_anotado.';

-- Lo anotado ya no es inmutable: lleva los cinco sellos (BD-09). Quién
-- leyó o decidió vive solo en su cuenta: los sellos no repiten la persona,
-- así que al vaciar la cuenta el nombre no queda en ningún lado.
alter table control.lectura_del_equipo
  add column creado_por uuid,
  add column actualizado_en timestamptz not null default pg_catalog.now(),
  add column actualizado_por uuid,
  add column version integer not null default 1;
comment on column control.lectura_del_equipo.creado_por is 'Siempre vacío: quién leyó o decidió está en cuenta_id, que se vacía pasados los años de la política. Lo pone la base.';
comment on column control.lectura_del_equipo.actualizado_en is 'Cuándo cambió por última vez (cuando se vació su cuenta). Lo pone la base.';
comment on column control.lectura_del_equipo.actualizado_por is 'Siempre vacío: lo único que cambia es la cuenta, y la vacía el sistema. Lo pone la base.';
comment on column control.lectura_del_equipo.version is 'Sube en cada cambio. La pone la base.';

create function empleo.sellar_lo_anotado() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := null;
    new.actualizado_en := new.creado_en;
    new.actualizado_por := null;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := null;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := null;
    new.version := old.version + 1;
  end if;
  return new;
end
$$;
comment on function empleo.sellar_lo_anotado() is 'Los sellos de control.lectura_del_equipo (BD-09), sin repetir quién: la persona vive solo en cuenta_id, que se vacía pasados los años de la política (R13).';
create trigger sello before insert or update on control.lectura_del_equipo
  for each row execute function empleo.sellar_lo_anotado();
alter table control.lectura_del_equipo enable always trigger sello;

-- El trabajo vacía la cuenta de lo anotado y quién resolvió cada caso.
grant select (id, cuenta_id, creado_en) on control.lectura_del_equipo to coddvisor_puertas_empleo;
grant update (cuenta_id) on control.lectura_del_equipo to coddvisor_puertas_empleo;

-- Un caso resuelto puede quedar sin quién (pasados los años de la política),
-- pero resolverlo siempre dice quién: lo exige un disparador al resolver.
alter table control.revision_del_equipo drop constraint revision_del_equipo_resolucion;
alter table control.revision_del_equipo add constraint revision_del_equipo_resolucion check (
    (situacion = 'pendiente' and resuelto_por is null and resuelto_en is null and motivo_codigo is null)
    or (situacion = 'aprobada' and resuelto_en is not null and motivo_codigo is null)
    or (situacion = 'rechazada' and resuelto_en is not null and motivo_codigo is not null)
    or (situacion = 'retirada' and resuelto_en is not null and motivo_codigo is null));
comment on column control.revision_del_equipo.resuelto_por is 'La cuenta del equipo que la resolvió. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13): el caso sigue diciendo qué y cuándo.';

create function empleo.resolver_dice_quien() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    if new.situacion in ('aprobada', 'rechazada') and new.resuelto_por is null then
      raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Resolver, o cambiar lo resuelto, dice quién.
  if new.situacion in ('aprobada', 'rechazada') and new.resuelto_por is null
     and old.situacion is distinct from new.situacion then
    raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
  end if;
  if old.situacion <> 'pendiente' then
    -- Un caso resuelto no cambia de persona ni recupera la que perdió.
    if new.resuelto_por is not null and new.resuelto_por is distinct from old.resuelto_por then
      raise exception 'Un caso ya resuelto no cambia quién lo resolvió' using errcode = 'CV002';
    end if;
    -- Y la pierde solo pasados los años de la política, sin cambiar qué ni cuándo.
    if old.resuelto_por is not null and new.resuelto_por is null
       and ((new.situacion, new.resuelto_en, new.motivo_codigo)
              is distinct from (old.situacion, old.resuelto_en, old.motivo_codigo)
            or old.resuelto_en >= pg_catalog.now() - pg_catalog.make_interval(
                 years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'))) then
      raise exception 'Un caso resuelto pierde quién solo pasados los años de la política' using errcode = 'CV002';
    end if;
  end if;
  return new;
end
$$;
comment on function empleo.resolver_dice_quien() is 'Resolver un caso de la cola, al crearlo o al cambiarlo, dice quién; un caso resuelto no cambia de persona, y la pierde solo pasados los años de talento.anios_con_nombre_en_lo_anotado, sin recuperarla (R13).';
create trigger resolver_dice_quien before insert or update on control.revision_del_equipo
  for each row execute function empleo.resolver_dice_quien();
alter table control.revision_del_equipo enable always trigger resolver_dice_quien;

-- Lo que la fase 6 busca, de lo más viejo a lo más nuevo: solo lo que todavía dice quién.
create index lectura_del_equipo_con_quien on control.lectura_del_equipo (creado_en) where cuenta_id is not null;
create index revision_del_equipo_con_quien on control.revision_del_equipo (resuelto_en) where resuelto_por is not null;

-- reemplaza: empleo.trabajo_anonimizar_vencidos (20261216090000_puerta_del_negocio.sql) suma la fase 6, que quita el nombre de lo anotado por el equipo y de cada caso resuelto pasados los años de la política, y devuelve cuántos en «equipo»; lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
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
