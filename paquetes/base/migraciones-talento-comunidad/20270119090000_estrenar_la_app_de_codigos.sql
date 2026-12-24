-- La forma de la app de códigos (RF-NEG-15; «Estrenar el segundo paso», T1 a T3).
--
-- Una app recién anotada todavía no da accesos: espera. Desde aquí cada app dice
-- cuándo dio su primer código, desde cuándo vale para dar accesos, hasta cuándo
-- se avisa y, si se quitó, cuándo y por dónde. Su situación no se guarda: se
-- deduce de estas fechas (identidad.app_de, en la migración que sigue).
--
-- La fecha prometida se guarda una vez y no se mueve: cambiar las 48 horas no
-- atrasa a quien ya esperaba. Vacía en quien todavía no da accesos: su espera
-- empieza el día que pueda darlos.
--
-- Vive solo en la base de Talento (decisión 1 del plan): la del ERP conserva la
-- forma de antes, con su línea en DERIVA_PERMITIDA.
--
-- Errores propios: ninguno. Un estado imposible es 23514.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
-- contraer: las dos funciones de códigos equivocados cambian de firma y suman la sesión, con la de antes todavía valiendo sin ella. secreto_cifrado admite vacío, porque una app quitada pierde su clave; una viva la sigue exigiendo. Y el sello de control.segundo_paso se cambia por uno que no dice quién: la dueña de la app ya está en cuenta_id, la única columna que habrá que vaciar a los años (T62).
set local lock_timeout = '1s';
set local statement_timeout = '30s';
-- Rellena filas de una tabla en uso: primero todas las que toca o lee.
lock table control.segundo_paso in access exclusive mode;

insert into identidad.regla (clave, valor) values
  ('identidad.minutos_de_la_prueba', 10),
  ('identidad.horas_de_espera_de_la_app', 48),
  ('identidad.dias_del_aviso_de_la_app', 7),
  ('identidad.dias_de_la_alarma_de_la_app', 30),
  ('identidad.veces_de_la_alarma_de_la_app', 2),
  ('identidad.dias_sin_responder_un_caso', 2),
  ('identidad.anos_de_la_app_quitada', 2);

-- ---------------------------------------------------------------------------
-- Qué cuenta da accesos.
-- ---------------------------------------------------------------------------
create function identidad.puede_dar_accesos(p_cuenta uuid)
 returns boolean
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_membresia record;
  v_puede boolean := false;
begin
  -- El equipo de Coddvisor, en cualquiera de sus sistemas.
  if exists (select 1 from control.equipo_coddvisor e
             join control.rol_del_equipo r on r.codigo = e.rol_del_equipo and r.estado = 'activo'
             join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo and p.parte = 'accesos' and p.estado = 'activo'
               and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    return true;
  end if;
  -- Un negocio donde su rol lleva un permiso grave. Se abre cada uno solo para
  -- mirar, y al final queda abierto lo que estaba. Con la llave del sistema, uno
  -- que no lo tiene no se abre (CV148): se salta, y se mira al entrar a Talento.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_membresia in
    select m.negocio_id, m.membresia_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and (v_sistema is null or nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema))
     order by m.negocio_id
  loop
    perform nucleo.firmar_contexto(v_membresia.negocio_id, null);
    v_puede := exists (
      select 1 from identidad.asignacion a
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
      join identidad.permiso p on p.codigo = pr.permiso_codigo and p.es_grave and p.estado = 'activo'
      where a.tenant_id = v_membresia.negocio_id and a.membresia_id = v_membresia.membresia_id and a.estado = 'activo');
    exit when v_puede;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_puede;
end
$function$;
comment on function identidad.puede_dar_accesos(uuid) is 'Si la cuenta puede dar accesos hoy: su rol en algún negocio lleva un permiso grave, o administra los accesos del equipo de Coddvisor. Abre cada negocio solo para mirar y deja abierto el que estaba; con la llave del sistema, solo mira los que lo tienen. La usan las puertas de la app de códigos: la espera corre solo para quien da accesos.';
revoke execute on function identidad.puede_dar_accesos(uuid) from public;
grant execute on function identidad.puede_dar_accesos(uuid) to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- La forma.
-- ---------------------------------------------------------------------------
alter table control.segundo_paso
  add column confirmada_en timestamptz,
  add column vale_desde timestamptz,
  add column aviso_hasta timestamptz,
  add column quitada_en timestamptz,
  add column quitada_como text;
alter table control.segundo_paso alter column secreto_cifrado drop not null;
comment on table control.segundo_paso is 'La app de códigos de cada cuenta que la anotó: obligatoria para el equipo de Coddvisor, y para lo que da acceso en un negocio (invitar, cambiar el rol, reactivar). Una recién anotada espera antes de dar accesos (RF-NEG-15). El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos. Una quitada pierde su secreto y no vuelve.';
comment on column control.segundo_paso.cuenta_id is 'La cuenta de la app: del equipo de Coddvisor o de quien da accesos en un negocio.';
comment on column control.segundo_paso.secreto_cifrado is '[sensible] El secreto de la app de códigos, cifrado con la llave del servidor (AES-256-GCM). Nunca en claro. Vacío solo en una app quitada.';
comment on column control.segundo_paso.confirmada_en is 'Cuándo dio su primer código correcto. Vacío mientras está pendiente. En una app anotada antes de que existiera la espera, cuándo se anotó.';
comment on column control.segundo_paso.vale_desde is 'Desde cuándo sirve para dar accesos. Se fija una sola vez, con las horas de espera de ese día. Vacío si la cuenta todavía no los da: se fija cuando pueda darlos.';
comment on column control.segundo_paso.aviso_hasta is 'Hasta cuándo se le avisa a la persona que se preparó esta app. Solo se alarga. Vacío en una app de antes: su aviso empieza la primera vez que la persona entra.';
comment on column control.segundo_paso.quitada_en is 'Cuándo se quitó. Vacío mientras está viva.';
comment on column control.segundo_paso.quitada_como is 'Por dónde se quitó: no_fui_yo o cambio_de_celular (la persona, durante la espera), no_fue_la_persona (otra persona del equipo dijo que no era suya), caso (el equipo resolvió su caso), administrador (el flujo del repositorio) o sin_primer_codigo (se descartó antes de confirmarse).';
comment on column control.segundo_paso.creado_por is 'Siempre vacío: la dueña de la app ya está en cuenta_id. Lo pone la base.';
comment on column control.segundo_paso.actualizado_por is 'Siempre vacío: por dónde se quitó lo dice quitada_como. Lo pone la base.';

create function identidad.sellar_la_app()
 returns trigger
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.actualizado_en := new.creado_en;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.actualizado_en := pg_catalog.now();
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_por := null;
  return new;
end
$function$;
comment on function identidad.sellar_la_app() is 'Los sellos de las tablas de la app de códigos (BD-09), sin quién: la persona está en su columna, la única que habrá que vaciar pasados los años de identidad.anos_de_la_app_quitada. Vaciarla llega con la solicitud 7 de «Estrenar el segundo paso» (T62); hoy no se puede.';
revoke execute on function identidad.sellar_la_app() from public;
drop trigger sello on control.segundo_paso;
create trigger sello before insert or update on control.segundo_paso
  for each row execute function identidad.sellar_la_app();

-- ---------------------------------------------------------------------------
-- Las apps de antes.
-- ---------------------------------------------------------------------------
-- La que nunca dio su primer código, y la que otra ya reemplazó, se quitan.
update control.segundo_paso
   set estado = 'eliminado', secreto_cifrado = null, bloqueado_hasta = null,
       confirmada_en = case when situacion = 'activo' then creado_en end,
       quitada_en = actualizado_en, quitada_como = 'sin_primer_codigo'
 where situacion = 'pendiente' or estado <> 'activo';
-- Las demás siguen valiendo solo si su cuenta ya daba accesos: a quien abra su
-- negocio después le toca la espera, como a cualquiera.
update control.segundo_paso s
   set confirmada_en = s.creado_en,
       vale_desde = case when identidad.puede_dar_accesos(s.cuenta_id) then s.creado_en end
 where s.situacion = 'activo' and s.estado = 'activo';

-- ---------------------------------------------------------------------------
-- Lo que no puede existir.
-- ---------------------------------------------------------------------------
alter table control.segundo_paso
  add constraint segundo_paso_confirmada_con_su_dia
    check ((situacion = 'activo') = (confirmada_en is not null)),
  add constraint segundo_paso_vale_despues_de_confirmada
    check (vale_desde is null or (confirmada_en is not null and vale_desde >= confirmada_en)),
  add constraint segundo_paso_quitada_entera
    check ((quitada_en is null) = (estado = 'activo')
       and (quitada_en is null) = (quitada_como is null)
       and (quitada_en is null) = (secreto_cifrado is not null)),
  add constraint segundo_paso_quitada_como_valida
    check (quitada_como in ('no_fui_yo', 'cambio_de_celular', 'no_fue_la_persona', 'caso', 'administrador', 'sin_primer_codigo'));

create function identidad.cuidar_la_app()
 returns trigger
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  if old.quitada_en is not null then
    raise exception 'Una app de códigos quitada no cambia ni vuelve' using errcode = '23514';
  end if;
  if new.id <> old.id or new.cuenta_id is distinct from old.cuenta_id then
    raise exception 'Una app de códigos no cambia de cuenta' using errcode = '23514';
  end if;
  if old.confirmada_en is not null and new.confirmada_en is distinct from old.confirmada_en then
    raise exception 'El día del primer código de una app no cambia' using errcode = '23514';
  end if;
  if old.vale_desde is not null and new.vale_desde is distinct from old.vale_desde then
    raise exception 'La fecha desde la que vale una app no se mueve' using errcode = '23514';
  end if;
  if new.secreto_cifrado is not null and new.secreto_cifrado is distinct from old.secreto_cifrado then
    raise exception 'La clave de una app no se cambia: sería otro celular sin su espera' using errcode = '23514';
  end if;
  if old.aviso_hasta is not null and (new.aviso_hasta is null or new.aviso_hasta < old.aviso_hasta) then
    raise exception 'El aviso de una app no se acorta' using errcode = '23514';
  end if;
  return new;
end
$function$;
comment on function identidad.cuidar_la_app() is 'Frena lo que una app de códigos no puede hacer (23514): cambiar de cuenta o de clave, mover el día de su primer código o la fecha desde la que vale, acortar su aviso, o volver después de quitada.';
revoke execute on function identidad.cuidar_la_app() from public;
create trigger cuidar_la_app before update on control.segundo_paso
  for each row execute function identidad.cuidar_la_app();
alter table control.segundo_paso enable always trigger cuidar_la_app;

-- La alarma cuenta las que la persona quitó en los últimos días.
create index segundo_paso_quitada on control.segundo_paso (quitada_en) where quitada_en is not null;
create index segundo_paso_de_la_cuenta on control.segundo_paso (cuenta_id, quitada_en);

-- ---------------------------------------------------------------------------
-- Probar otra vez quién es (T4).
-- ---------------------------------------------------------------------------
create table control.prueba_de_quien_es (
  id uuid not null,
  cuenta_id uuid not null,
  sesion_id uuid not null,
  sesion_de_antes_id uuid not null,
  motivo text not null,
  vence_en timestamptz not null,
  gastada_en timestamptz,
  app_id uuid,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint prueba_de_quien_es_pkey primary key (id),
  constraint prueba_de_quien_es_una_por_sesion unique (sesion_id),
  constraint prueba_de_quien_es_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint prueba_de_quien_es_sesion_fkey foreign key (sesion_id) references control.sesion (id) on delete restrict,
  constraint prueba_de_quien_es_sesion_de_antes_fkey foreign key (sesion_de_antes_id) references control.sesion (id) on delete restrict,
  constraint prueba_de_quien_es_app_fkey foreign key (app_id) references control.segundo_paso (id) on delete restrict,
  constraint prueba_de_quien_es_motivo_valido check (motivo in ('preparar_app', 'pedir_ayuda')),
  constraint prueba_de_quien_es_otra_sesion check (sesion_id <> sesion_de_antes_id),
  constraint prueba_de_quien_es_app_al_gastarla check (app_id is null or (gastada_en is not null and motivo = 'preparar_app')),
  constraint prueba_de_quien_es_gastada_en_una_app check (motivo <> 'preparar_app' or (gastada_en is null) = (app_id is null))
);
comment on table control.prueba_de_quien_es is 'Cada vez que una persona volvió a probar quién es para anotar su app de códigos o pedir ayuda con ella (RF-NEG-15): la sesión nueva que nació, la que se cerró, y si ya se usó. Vale unos minutos y una sola vez.';
comment on column control.prueba_de_quien_es.id is 'UUIDv7.';
comment on column control.prueba_de_quien_es.cuenta_id is 'La cuenta que probó quién es.';
comment on column control.prueba_de_quien_es.sesion_id is 'La sesión que nació al probarlo. Solo desde ella se usa la prueba: quien copió la de antes no la gasta.';
comment on column control.prueba_de_quien_es.sesion_de_antes_id is 'La sesión que tenía, que se cerró en la misma operación.';
comment on column control.prueba_de_quien_es.motivo is 'Para qué: preparar_app o pedir_ayuda. Una no sirve para lo otro.';
comment on column control.prueba_de_quien_es.vence_en is 'Hasta cuándo se puede usar, y hasta cuándo la app que se preparó con ella puede dar su primer código.';
comment on column control.prueba_de_quien_es.gastada_en is 'Cuándo se usó. Vacío si todavía no.';
comment on column control.prueba_de_quien_es.app_id is 'La app que se preparó con ella.';
comment on column control.prueba_de_quien_es.creado_en is 'Cuándo probó quién es. Lo pone la base.';
comment on column control.prueba_de_quien_es.creado_por is 'Siempre vacío: la persona ya está en cuenta_id. Lo pone la base.';
comment on column control.prueba_de_quien_es.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.prueba_de_quien_es.actualizado_por is 'Siempre vacío. Lo pone la base.';
comment on column control.prueba_de_quien_es.version is 'Sube en cada cambio. La pone la base.';
create index prueba_de_quien_es_cuenta on control.prueba_de_quien_es (cuenta_id);
create index prueba_de_quien_es_sesion_de_antes on control.prueba_de_quien_es (sesion_de_antes_id);
create index prueba_de_quien_es_app on control.prueba_de_quien_es (app_id);
select nucleo.preparar_tabla('control.prueba_de_quien_es', 'control');
select nucleo.prohibir_borrado('control.prueba_de_quien_es');
drop trigger if exists sello on control.prueba_de_quien_es;
create trigger sello before insert or update on control.prueba_de_quien_es
  for each row execute function identidad.sellar_la_app();
grant select, insert on control.prueba_de_quien_es to coddvisor_puertas_identidad;
grant update (gastada_en, app_id) on control.prueba_de_quien_es to coddvisor_puertas_identidad;

create function identidad.cuidar_la_prueba()
 returns trigger
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  if old.gastada_en is not null then
    raise exception 'Una prueba de quién es que ya se usó no cambia' using errcode = '23514';
  end if;
  if (new.id, new.cuenta_id, new.sesion_id, new.sesion_de_antes_id, new.motivo, new.vence_en)
     is distinct from (old.id, old.cuenta_id, old.sesion_id, old.sesion_de_antes_id, old.motivo, old.vence_en) then
    raise exception 'De una prueba de quién es solo cambia que se usó' using errcode = '23514';
  end if;
  return new;
end
$function$;
comment on function identidad.cuidar_la_prueba() is 'Frena lo que una prueba de quién es no puede hacer (23514): alargarse, pasar a otra sesión o a otra cuenta, o volver a servir después de usada.';
revoke execute on function identidad.cuidar_la_prueba() from public;
create trigger cuidar_la_prueba before update on control.prueba_de_quien_es
  for each row execute function identidad.cuidar_la_prueba();
alter table control.prueba_de_quien_es enable always trigger cuidar_la_prueba;

create function identidad.anotar_prueba(p_sesion uuid, p_sesion_de_antes uuid, p_motivo text)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_nueva record;
  v_antes record;
begin
  if p_motivo is null or p_motivo not in ('preparar_app', 'pedir_ayuda') then
    raise exception 'Una prueba de quién es no sirve para «%»', p_motivo using errcode = '22023';
  end if;
  -- Las sesiones de esa cuenta, en fila con todo lo que las cierra o las acorta.
  perform identidad.trabar_sesiones_de(s.cuenta_id) from control.sesion s where s.id = p_sesion_de_antes;
  perform 1 from control.sesion s where s.id in (p_sesion, p_sesion_de_antes) order by s.id for update;
  select s.cuenta_id, s.sistema_codigo, s.creado_en into v_nueva from control.sesion s
   where s.id = p_sesion and s.estado = 'activo' and s.vence_en > pg_catalog.now();
  select s.cuenta_id, s.sistema_codigo, s.creado_en, s.negocio_activo_id into v_antes from control.sesion s
   where s.id = p_sesion_de_antes and s.estado = 'activo' and s.vence_en > pg_catalog.now();
  if v_nueva.cuenta_id is null or v_antes.cuenta_id is null or p_sesion = p_sesion_de_antes
     or v_nueva.cuenta_id <> v_antes.cuenta_id or v_nueva.sistema_codigo <> v_antes.sistema_codigo
     or v_nueva.creado_en < v_antes.creado_en
     or exists (select 1 from control.prueba_de_quien_es p where p.sesion_id = p_sesion) then
    raise exception 'Esa sesión no prueba quién es la persona de la otra' using errcode = 'CV363';
  end if;
  insert into control.prueba_de_quien_es (id, cuenta_id, sesion_id, sesion_de_antes_id, motivo, vence_en)
    values (nucleo.uuid_nuevo(), v_nueva.cuenta_id, p_sesion, p_sesion_de_antes, p_motivo,
            pg_catalog.clock_timestamp() + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_la_prueba')));
  -- Sigue en el mismo negocio, y la sesión de antes, también la copiada, se cierra.
  update control.sesion set negocio_activo_id = v_antes.negocio_activo_id where id = p_sesion;
  update control.sesion set estado = 'eliminado' where id = p_sesion_de_antes;
end
$function$;
comment on function identidad.anotar_prueba(uuid, uuid, text) is 'Anota que la persona volvió a probar quién es: la sesión nueva es de la misma cuenta y del mismo sistema que la de antes, y no es la misma (CV363). En una operación deja la prueba, que vale los minutos de identidad.minutos_de_la_prueba, pasa el negocio abierto a la sesión nueva y cierra la de antes. La llama la entrada, nunca la aplicación.';
select nucleo.preparar_puerta('identidad.anotar_prueba(uuid, uuid, text)');
grant execute on function identidad.anotar_prueba(uuid, uuid, text) to coddvisor_autenticacion;

-- ---------------------------------------------------------------------------
-- En qué está la app: una sola función lo dice, y todas las puertas la usan (T5).
-- ---------------------------------------------------------------------------
create function identidad.app_de(p_cuenta uuid, out app_id uuid, out situacion text, out confirmada_en timestamptz,
  out vale_desde timestamptz, out aviso_hasta timestamptz, out bloqueada boolean)
 returns record
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
begin
  select s.id, s.confirmada_en, s.vale_desde, s.aviso_hasta, coalesce(s.bloqueado_hasta > pg_catalog.clock_timestamp(), false)
    into app_id, confirmada_en, vale_desde, aviso_hasta, bloqueada
    from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo';
  bloqueada := coalesce(bloqueada, false);
  situacion := case
    when app_id is null or confirmada_en is null then 'no_tiene'
    when vale_desde is null or vale_desde > pg_catalog.clock_timestamp() then 'espera'
    else 'vale' end;
end
$function$;
comment on function identidad.app_de(uuid) is 'La app de códigos viva de una cuenta y su situación: no_tiene (ninguna, o una sin su primer código), espera (todavía no da accesos) o vale. No se guarda en ningún lado: toda puerta la pregunta aquí.';
revoke execute on function identidad.app_de(uuid) from public;
grant execute on function identidad.app_de(uuid) to coddvisor_puertas_identidad;

create function identidad.exigir_app_que_vale(p_cuenta uuid)
 returns void
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_app record;
begin
  -- Compartido: dos accesos a la vez no se esperan. Quitar la app lo toma
  -- entero, así que ningún acceso nace mientras se quita.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || p_cuenta::text, 0));
  select * into v_app from identidad.app_de(p_cuenta);
  -- También con la hora en que empezó la operación, que es la que queda escrita
  -- en lo que se da: si la espera termina a la mitad, todavía no se da. Si no,
  -- nacería una invitación de antes de que la app valiera, que nadie puede aceptar.
  if v_app.situacion = 'espera' or v_app.vale_desde > pg_catalog.now() then
    raise exception 'La app de códigos todavía no da accesos' using errcode = 'CV361',
      detail = coalesce(pg_catalog.to_char(v_app.vale_desde at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  elsif v_app.situacion <> 'vale' then
    raise exception 'La cuenta no tiene una app de códigos que sirva' using errcode = 'CV360';
  end if;
end
$function$;
comment on function identidad.exigir_app_que_vale(uuid) is 'Frena a quien va a dar un acceso con una app de códigos que todavía no sirve: ninguna, CV360; una que espera, o que empezó a valer a mitad de la operación, CV361, con el día desde el que vale en el detalle. Toma compartido el candado de la app hasta el fin de la transacción: quitarla espera, y al revés.';
revoke execute on function identidad.exigir_app_que_vale(uuid) from public;
grant execute on function identidad.exigir_app_que_vale(uuid) to coddvisor_puertas_identidad;

create function identidad.empezar_la_espera(p_cuenta uuid)
 returns void
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_espera interval := pg_catalog.make_interval(hours => identidad.regla_de('identidad.horas_de_espera_de_la_app'));
  v_aviso interval := pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'));
begin
  if not exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo'
                   and s.confirmada_en is not null and s.vale_desde is null)
     or not identidad.puede_dar_accesos(p_cuenta) then
    return;
  end if;
  update control.segundo_paso s
     set vale_desde = pg_catalog.now() + v_espera,
         aviso_hasta = greatest(s.aviso_hasta, pg_catalog.now() + v_espera + v_aviso)
   where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.confirmada_en is not null and s.vale_desde is null;
end
$function$;
comment on function identidad.empezar_la_espera(uuid) is 'Si la cuenta ya puede dar accesos y su app confirmada no tiene fecha, se la pone: ahora más las horas de espera, y el aviso vuelve a salir. Una sola vez. Se llama con el candado de la app tomado.';
revoke execute on function identidad.empezar_la_espera(uuid) from public;
grant execute on function identidad.empezar_la_espera(uuid) to coddvisor_puertas_identidad;

-- ---------------------------------------------------------------------------
-- Preparar la app y dar su primer código (T6).
-- ---------------------------------------------------------------------------
create function identidad.poner_app_pendiente(p_cuenta uuid, p_secreto_cifrado text)
 returns uuid
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_id uuid := nucleo.uuid_nuevo();
begin
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo'
               and s.bloqueado_hasta > pg_catalog.now()) then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.situacion = 'activo') then
    raise exception 'La cuenta ya tiene su app de códigos' using errcode = 'CV053';
  end if;
  update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = pg_catalog.now(), quitada_como = 'sin_primer_codigo'
    where cuenta_id = p_cuenta and estado = 'activo' and situacion = 'pendiente';
  insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (v_id, p_cuenta, p_secreto_cifrado);
  return v_id;
end
$function$;
comment on function identidad.poner_app_pendiente(uuid, text) is 'Deja una app nueva pendiente de su primer código y quita la que no llegó a darlo. Una confirmada no se cambia (CV053); bloqueada, tampoco (CV056). Se llama con el candado de la app tomado.';
revoke execute on function identidad.poner_app_pendiente(uuid, text) from public;
grant execute on function identidad.poner_app_pendiente(uuid, text) to coddvisor_puertas_identidad;

-- reemplaza: identidad.anotar_mi_segundo_paso(text). Misma firma y mismos errores; la que reemplaza queda quitada, sin su clave.
create or replace function identidad.anotar_mi_segundo_paso(p_secreto_cifrado text)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  perform identidad.poner_app_pendiente(v_cuenta, p_secreto_cifrado);
end
$function$;

create function identidad.preparar_mi_app(p_sesion uuid, p_secreto_cifrado text)
 returns uuid
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_prueba uuid;
  v_app uuid;
begin
  if v_cuenta is null then
    raise exception 'Preparar la app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select p.id into v_prueba from control.prueba_de_quien_es p
    join control.sesion s on s.id = p.sesion_id and s.estado = 'activo' and s.sistema_codigo = nucleo.sistema_firmado()
   where p.sesion_id = p_sesion and p.cuenta_id = v_cuenta and p.motivo = 'preparar_app'
     and p.gastada_en is null and p.vence_en > pg_catalog.clock_timestamp()
   for update of p;
  if v_prueba is null then
    raise exception 'Antes de preparar la app hay que probar otra vez quién es' using errcode = 'CV363';
  end if;
  v_app := identidad.poner_app_pendiente(v_cuenta, p_secreto_cifrado);
  update control.prueba_de_quien_es set gastada_en = pg_catalog.clock_timestamp(), app_id = v_app where id = v_prueba;
  return v_app;
end
$function$;
comment on function identidad.preparar_mi_app(uuid, text) is 'Prepara la app de códigos de la cuenta abierta con la prueba de quién es de esa sesión (CV363 si falta, venció, ya se usó o es de otra sesión), y la gasta. Una confirmada no se cambia (CV053); bloqueada, tampoco (CV056). Devuelve el id de la app, que falta confirmar con su primer código desde la misma sesión y antes de que venza la prueba.';
select nucleo.preparar_puerta('identidad.preparar_mi_app(uuid, text)');
grant execute on function identidad.preparar_mi_app(uuid, text) to coddvisor_app;

-- reemplaza: identidad.dar_mi_segundo_paso(uuid, bigint). Misma firma. El primer código anota su día y empieza la espera; el de una app preparada con su prueba se da desde esa sesión y a tiempo (CV363).
create or replace function identidad.dar_mi_segundo_paso(p_sesion uuid, p_paso bigint)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  -- Una app sin confirmar que nació de una prueba se descarta con ella.
  if v_app.confirmada_en is null
     and exists (select 1 from control.prueba_de_quien_es p where p.app_id = v_app.app_id
                   and (p.sesion_id is distinct from p_sesion or p.vence_en <= pg_catalog.clock_timestamp())) then
    raise exception 'Esa app no llegó a dar su primer código a tiempo' using errcode = 'CV363';
  end if;
  update control.segundo_paso s
     set situacion = 'activo', ultimo_paso = p_paso, intentos_fallidos = 0, bloqueado_hasta = null,
         confirmada_en = coalesce(s.confirmada_en, pg_catalog.now()),
         aviso_hasta = case when s.confirmada_en is null
                            then pg_catalog.now()
                                 + pg_catalog.make_interval(hours => identidad.regla_de('identidad.horas_de_espera_de_la_app'))
                                 + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'))
                            else s.aviso_hasta end
    where s.id = v_app.app_id and s.ultimo_paso < p_paso
      and (s.bloqueado_hasta is null or s.bloqueado_hasta <= pg_catalog.clock_timestamp());
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos anotada' using errcode = 'CV053';
  end if;
  perform identidad.empezar_la_espera(v_cuenta);
  if not exists (select 1 from control.sesion s where s.id = p_sesion and s.cuenta_id = v_cuenta and s.estado = 'activo'
                   and s.sistema_codigo = nucleo.sistema_firmado()) then
    raise exception 'La sesión no es de la cuenta en el sistema de la llave' using errcode = 'CV052';
  end if;
  insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (nucleo.uuid_nuevo(), v_cuenta, p_sesion,
            pg_catalog.now() + pg_catalog.make_interval(hours => (identidad.ajuste_del_segundo_paso(v_cuenta)).horas));
end
$function$;
comment on function identidad.dar_mi_segundo_paso(uuid, bigint) is 'Anota que la cuenta abierta dio un código válido en su sesión (el servidor lo revisó) y abre el segundo paso por las horas de su ajuste. El primero confirma la app: anota su día y, si la cuenta da accesos, empieza la espera (RF-NEG-15); si la app se preparó con una prueba de quién es, se da desde esa sesión y antes de que venza (CV363). Un paso igual o anterior al último usado es CV053. La sesión tiene que ser de la cuenta y del sistema de la llave con que abrió el portero (CV052): la llave de un sistema no da el segundo paso en una sesión del otro.';

-- ---------------------------------------------------------------------------
-- Lo que lee la pantalla (T7).
-- ---------------------------------------------------------------------------
create function identidad.mi_app(out app_id uuid, out situacion text, out preparada_en timestamptz, out vale_desde timestamptz,
  out aviso_hasta timestamptz, out bloqueada boolean, out otra_desde timestamptz, out otra_hasta timestamptz)
 returns record
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  select * into v_app from identidad.app_de(v_cuenta);
  -- Solo cuando falta una fecha: leer la pantalla no escribe cada vez.
  if v_app.confirmada_en is not null and (v_app.vale_desde is null or v_app.aviso_hasta is null) then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    perform identidad.empezar_la_espera(v_cuenta);
    -- Una app de antes: su aviso empieza hoy, que es la primera vez que entra.
    update control.segundo_paso s
       set aviso_hasta = pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'))
     where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.confirmada_en is not null and s.aviso_hasta is null;
    select * into v_app from identidad.app_de(v_cuenta);
  end if;
  app_id := v_app.app_id;
  situacion := v_app.situacion;
  preparada_en := v_app.confirmada_en;
  vale_desde := v_app.vale_desde;
  aviso_hasta := v_app.aviso_hasta;
  bloqueada := v_app.bloqueada;
  if v_app.confirmada_en is not null then
    select s.confirmada_en, s.quitada_en into otra_desde, otra_hasta from control.segundo_paso s
     where s.cuenta_id = v_cuenta and s.quitada_en is not null and s.confirmada_en is not null
     order by s.quitada_en desc limit 1;
  end if;
end
$function$;
comment on function identidad.mi_app() is 'La app de códigos de la cuenta abierta, para la pantalla: su situación, cuándo se preparó, desde cuándo da accesos, hasta cuándo se avisa, si está bloqueada, y si reemplazó a otra, desde cuándo y hasta cuándo fue. La primera vez que la cuenta puede dar accesos, empieza su espera. Nunca su clave.';
select nucleo.preparar_puerta('identidad.mi_app()');
grant execute on function identidad.mi_app() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- «No fui yo» (T8) y «Comprobar que es la mía» (T9).
-- ---------------------------------------------------------------------------
create function identidad.quitar_la_app(p_app uuid, p_por text)
 returns void
 language plpgsql
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_app record;
begin
  select s.cuenta_id, s.confirmada_en into v_app from control.segundo_paso s where s.id = p_app and s.estado = 'activo';
  if not found then
    return;
  end if;
  -- Las sesiones de esa cuenta, en fila con todo lo que las cierra o las acorta.
  perform identidad.trabar_sesiones_de(v_app.cuenta_id);
  update control.segundo_paso
     set estado = 'eliminado', secreto_cifrado = null, bloqueado_hasta = null, quitada_en = pg_catalog.clock_timestamp(), quitada_como = p_por
   where id = p_app;
  -- La app es la misma en todos los sistemas: lo que abrió un código suyo no sigue abierto en ninguno.
  update control.sesion s set estado = 'eliminado'
   where s.cuenta_id = v_app.cuenta_id and s.estado = 'activo'
     and exists (select 1 from control.segundo_paso_dado d
                 where d.sesion_id = s.id and d.cuenta_id = s.cuenta_id and d.estado = 'activo'
                   and d.creado_en >= v_app.confirmada_en and d.vence_en > pg_catalog.now());
end
$function$;
comment on function identidad.quitar_la_app(uuid, text) is 'Quita una app viva: pierde su clave y dice por dónde se quitó. Cierra, en cualquier sistema, las sesiones que tienen vigente un código dado con ella; las demás son de quien la llama. Se llama con el candado de la app tomado.';
revoke execute on function identidad.quitar_la_app(uuid, text) from public;
grant execute on function identidad.quitar_la_app(uuid, text) to coddvisor_puertas_identidad;

create function identidad.no_fui_yo(p_app uuid, p_motivo text)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  if p_motivo is null or p_motivo not in ('no_fui_yo', 'cambio_de_celular') then
    raise exception 'Una app no se quita por «%»', p_motivo using errcode = '22023';
  end if;
  if p_app is null then
    raise exception 'Quitar una app pide cuál' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.app_id is distinct from p_app then
    -- El mismo toque repetido: ya se quitó, y no hay otra encima.
    if v_app.app_id is null and exists (select 1 from control.segundo_paso s where s.id = p_app and s.cuenta_id = v_cuenta
                                          and s.quitada_como in ('no_fui_yo', 'cambio_de_celular')) then
      return;
    end if;
    raise exception 'La app de códigos cambió mientras tanto' using errcode = 'CV365';
  end if;
  if v_app.situacion = 'vale' then
    raise exception 'Esa app ya sirve: la quita el equipo de Coddvisor' using errcode = 'CV364';
  end if;
  perform identidad.quitar_la_app(p_app, p_motivo);
  -- Todas, también la de quien lo tocó: no se sabe cuál es la de la otra persona.
  update control.sesion set estado = 'eliminado'
   where cuenta_id = v_cuenta and estado = 'activo' and sistema_codigo = nucleo.sistema_firmado();
end
$function$;
comment on function identidad.no_fui_yo(uuid, text) is 'La persona dice que la app que está viendo no la preparó ella (no_fui_yo) o que cambió de celular (cambio_de_celular), mientras todavía no da accesos: la quita y cierra todas sus sesiones en este sistema, y en los demás, las que dieron un código con ella. No pide código, y funciona con la app bloqueada. Sobre una que ya vale, CV364; si ya no es la que vio, CV365. Repetirlo da lo mismo.';
select nucleo.preparar_puerta('identidad.no_fui_yo(uuid, text)');
grant execute on function identidad.no_fui_yo(uuid, text) to coddvisor_app;

create function identidad.comprobar_mi_app(p_app uuid, p_paso bigint)
 returns void
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  -- El código se revisó con la clave de una app: si en medio cambió, no dice nada de la otra.
  if v_app.app_id is not null and v_app.app_id is distinct from p_app then
    raise exception 'La app de códigos cambió mientras tanto' using errcode = 'CV365';
  end if;
  update control.segundo_paso s set ultimo_paso = p_paso, intentos_fallidos = 0
   where s.id = v_app.app_id and s.confirmada_en is not null and s.ultimo_paso < p_paso;
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos que comprobar' using errcode = 'CV053';
  end if;
end
$function$;
comment on function identidad.comprobar_mi_app(uuid, bigint) is 'Anota que la cuenta abierta comprobó que la app es la suya, con un código que el servidor ya revisó. Dice con qué app se revisó: si ya es otra, CV365. Gasta el código (CV053 si ya se usó) y no da el segundo paso.';
select nucleo.preparar_puerta('identidad.comprobar_mi_app(uuid, bigint)');
grant execute on function identidad.comprobar_mi_app(uuid, bigint) to coddvisor_app;

-- Una sola firma, para que ninguna llamada quede con dos candidatas. La sesión es opcional: el servidor que todavía no la
-- manda sigue contando sus códigos equivocados mientras llega el nuevo.
drop function identidad.codigo_equivocado();
drop function identidad.mi_codigo_equivocado();
create function identidad.mi_codigo_equivocado(p_sesion uuid default null)
 returns boolean
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_ajuste record;
  v_bloqueada boolean;
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  -- En fila con dar un código, comprobar la app y quitarla. Ya bloqueada, este
  -- código no cuenta ni cierra nada: la sesión que la bloqueó ya se cerró.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  if (identidad.app_de(v_cuenta)).bloqueada then
    return true;
  end if;
  v_ajuste := identidad.ajuste_del_segundo_paso(v_cuenta);
  update control.segundo_paso s
     set intentos_fallidos = case when s.intentos_fallidos + 1 >= v_ajuste.intentos then 0 else s.intentos_fallidos + 1 end,
         bloqueado_hasta = case when s.intentos_fallidos + 1 >= v_ajuste.intentos
                                then pg_catalog.now() + pg_catalog.make_interval(mins => v_ajuste.minutos)
                                else s.bloqueado_hasta end
   where s.cuenta_id = v_cuenta and s.estado = 'activo'
  returning coalesce(s.bloqueado_hasta > pg_catalog.now(), false) into v_bloqueada;
  if v_bloqueada then
    update control.sesion set estado = 'eliminado'
     where id = p_sesion and cuenta_id = v_cuenta and estado = 'activo' and sistema_codigo = nucleo.sistema_firmado();
  end if;
  return coalesce(v_bloqueada, false);
end
$function$;
comment on function identidad.mi_codigo_equivocado(uuid) is 'Cuenta un código equivocado de la cuenta abierta. Al llegar al tope de su ajuste, bloquea la app de códigos por sus minutos y cierra la sesión que los mandó, si es del sistema de la llave (RF-NEG-15); ninguna otra. Una ya bloqueada no cuenta el código ni cierra la sesión. Devuelve si quedó bloqueada.';
select nucleo.preparar_puerta('identidad.mi_codigo_equivocado(uuid)');
grant execute on function identidad.mi_codigo_equivocado(uuid) to coddvisor_app;

create function identidad.codigo_equivocado(p_sesion uuid default null)
 returns boolean
 language plpgsql
 security definer
 set search_path = pg_catalog, pg_temp
as $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  return identidad.mi_codigo_equivocado(p_sesion);
end
$function$;
comment on function identidad.codigo_equivocado(uuid) is 'Cuenta un código equivocado de la persona del equipo abierta. Al llegar al tope de su fila del equipo, bloquea la app de códigos por sus minutos de bloqueo y cierra la sesión que los mandó (RF-NEG-15). Devuelve si quedó bloqueada.';
select nucleo.preparar_puerta('identidad.codigo_equivocado(uuid)');
grant execute on function identidad.codigo_equivocado(uuid) to coddvisor_app;

-- reemplaza: identidad.olvidar_cuenta(uuid). Misma firma y lo mismo que hacía; primero toma el candado de sus sesiones, para no trabarse con identidad.anotar_prueba, que cierra una y toca otra.
CREATE OR REPLACE FUNCTION identidad.olvidar_cuenta(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_correo text;
  v_contexto record;
  v_alta record;
begin
  if p_cuenta is null then
    raise exception 'Olvidar pide la cuenta' using errcode = '22004';
  end if;
  -- Sus sesiones, en fila con probar quién es y con lo que las cierra o las acorta.
  perform identidad.trabar_sesiones_de(p_cuenta);
  -- Sus sesiones no guardan el navegador ni el aparato, sea o no integrante.
  -- La IP ya nunca se guarda en la sesión (sesion_sin_ip).
  update control.sesion set agente = null where cuenta_id = p_cuenta and agente is not null;
  select c.correo into v_correo from control.cuenta c where c.id = p_cuenta and c.estado <> 'eliminado';
  -- Sus invitaciones pendientes no la nombran en ningún libro: se vencen y se
  -- vacían, en cada negocio (abierto solo para eso, sin cuenta). Se encuentran
  -- por sus altas, que son del plano de control. Con el candado de la persona
  -- tomado: aceptar lo prueba antes de trabar la invitación.
  if v_correo is not null then
    select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
    for v_alta in
      select a.invitacion_id, a.negocio_id from control.alta_permitida a
        where a.correo = pg_catalog.lower(v_correo) and a.invitacion_id is not null
        order by a.negocio_id, a.invitacion_id
    loop
      perform nucleo.firmar_contexto(v_alta.negocio_id, null);
      update identidad.invitacion set situacion = 'vencida', correo = null
        where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
          and situacion = 'pendiente' and estado = 'activo';
      perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    end loop;
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- Quien es o fue integrante de un negocio (activa, suspendida o de baja)
  -- sigue con su nombre y su correo: los libros del negocio lo nombran. Una
  -- invitación que no aceptó no la nombra en ningún libro. Se lee con el
  -- candado de la persona tomado: una membresía que nace a la vez espera, y al
  -- seguir ve la cuenta olvidada (CV073).
  if exists (select 1 from control.membresia_de_cuenta m
             where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then
    return false;
  end if;
  if v_correo is null then
    return true;
  end if;
  -- El alta permitida de su correo tampoco lo guarda: su correo no admite
  -- vacío, así que se cambia por un marcador que no es el correo, y el alta
  -- queda eliminada (volver a entrar pide un alta nueva).
  update control.alta_permitida set correo = 'olvidado:' || id::text, estado = 'eliminado' where correo = v_correo;
  update control.cuenta set nombre = '', correo = 'olvidado:' || id::text, imagen = null, estado = 'eliminado'
    where id = p_cuenta;
  update control.proveedor_cuenta set id_en_proveedor = 'olvidado:' || id::text, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update control.sesion set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  return true;
end
$function$;
