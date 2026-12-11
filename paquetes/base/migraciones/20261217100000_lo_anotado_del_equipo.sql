-- Lo que anota el equipo de Coddvisor y cuándo deja de decir quién (R13 de
-- Talento, solicitud 1, RF-TAL-25 y RF-TAL-06). Plan:
-- arquitectura/talento/rondas/r13-el-panel-del-equipo. Va encima de
-- 20261217090000_roles_del_equipo.sql, que trajo los roles (T1 a T3); aquí
-- van T4 a T9 y los arreglos de su revisión adversaria.
--
-- Cada decisión del equipo queda anotada con quién, cuándo y qué, y lo
-- anotado solo se anexa. Pasados los años de la política
-- talento.anios_con_nombre_en_lo_anotado (2 de fábrica), lo anotado y el caso
-- siguen, pero dejan de decir quién: lo vacía el trabajo de anonimizar, y la
-- base no deja vaciarlo antes.
--
-- contraer: en control.lectura_del_equipo cambian dos reglas (suma las
-- puertas «negocios» y «decision»), su cuenta deja de ser obligatoria y su
-- disparador «inmutable» pasa a uno que solo deja vaciar la cuenta pasado el
-- plazo. La regla revision_del_equipo_resolucion deja de exigir quién en un
-- caso resuelto: lo exige un disparador al resolver, para que pasado el
-- plazo el caso pueda quedar sin quién. Y el rol de puertas de identidad
-- deja de leer las tablas de roles enteras: lee solo las columnas que usa
-- identidad.equipo_puede (BD-14).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';
-- Las dos tablas que cambian se traban al empezar, en este orden y ya en el
-- modo que pide alter table: el candado no sube de modo a mitad del archivo.
lock table control.revision_del_equipo, control.lectura_del_equipo in access exclusive mode;
-- La política recibe una fila y el comentario de su clave: el modo que pide
-- el comentario, desde el principio (deja leer la tabla mientras tanto).
lock table empleo.politica in share update exclusive mode;

-- ---------------------------------------------------------------------------
-- El rol se mira con la hora del reloj (RF-TAL-25)
-- ---------------------------------------------------------------------------
-- resolver_revision vuelve a mirar el rol después de esperar el candado del
-- negocio. Con now(), la hora en que empezó la transacción, un rol que se
-- cerró mientras esperaba seguiría vigente; con la hora del reloj, no.
-- reemplaza: identidad.equipo_puede (20261217090000_roles_del_equipo.sql) compara las vigencias con la hora del reloj y no con la del inicio de la transacción; lo demás es igual.
create or replace function identidad.equipo_puede(p_parte text) returns boolean
  language sql volatile
  security definer
  set search_path = ''
  as $$
    select coalesce((
      select true
      from control.equipo_coddvisor e
      join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
      join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where e.cuenta_id = nucleo.equipo_actual()
        and e.estado = 'activo'
        and e.vigente_desde <= h.ahora
        and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
        and r.estado = 'activo'
        and r.vigente_desde <= h.ahora
        and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= h.ahora
        and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)
      limit 1
    ), false)
  $$;
comment on function identidad.equipo_puede(text) is 'Si la persona del equipo abierta por portero.abrir_equipo tiene, a la hora del reloj, un rol que ve esa parte del panel (cifras, cola o quienes). Sin persona abierta, falso: falla cerrado.';
select nucleo.preparar_puerta('identidad.equipo_puede(text)');

-- ---------------------------------------------------------------------------
-- Las puertas de identidad leen de los roles solo lo que usan (BD-14)
-- ---------------------------------------------------------------------------
revoke select on control.rol_del_equipo, control.parte_del_rol_del_equipo from coddvisor_puertas_identidad;
grant select (codigo, estado, vigente_desde, vigente_hasta)
  on control.rol_del_equipo to coddvisor_puertas_identidad;
grant select (rol_codigo, parte, estado, vigente_desde, vigente_hasta)
  on control.parte_del_rol_del_equipo to coddvisor_puertas_identidad;

-- reemplaza: empleo.resolver_revision (20261211090000_empleo_reportes.sql) vuelve a mirar el rol con el candado del negocio tomado, firma sin cuenta lo que escribe en las tablas del negocio y anota la decisión cuando de verdad resuelve (RF-TAL-25); lo demás es igual.
CREATE OR REPLACE FUNCTION empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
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
  v_cuenta := empleo.revisar_equipo();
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
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue a la vista) o retira el aviso (rechazar: queda rechazado con su motivo, deja de mostrarse y sus entrevistas vigentes se cancelan por Coddvisor, con su paso en la línea de tiempo; si el aviso ya no está publicado ni pausado, CV054). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.';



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
comment on column control.lectura_del_equipo.creado_en is 'Cuándo leyó o decidió. Lo pone la base.';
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
-- Los sellos nuevos (BD-09, abajo): lo anotado antes de hoy no cambió, así
-- que su actualizado_en es su creado_en. Se llenan antes de los disparadores.
alter table control.lectura_del_equipo
  add column creado_por uuid,
  add column actualizado_en timestamptz,
  add column actualizado_por uuid,
  add column version integer not null default 1;
update control.lectura_del_equipo set actualizado_en = creado_en;
alter table control.lectura_del_equipo
  alter column actualizado_en set default pg_catalog.now(),
  alter column actualizado_en set not null;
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
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes y la de lo que solo se contó hace más de un día; y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo y quién resolvió cada caso pasados los años de talento.anios_con_nombre_en_lo_anotado (R13). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo y de los reportes, que es lo único que cambia en ellos. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
