-- Las tablas de la lista del equipo de Coddvisor en Talento (RF-TAL-52,
-- RNF-PRI-06; R44, T2). Solo agrega cuatro tablas, vacías, y sus frenos. Son de
-- control: no son de ningún negocio y la aplicación no las lee ni las escribe.
-- Las puertas que las usan llegan después, cada una con sus permisos.
--
--   * control.invitacion_al_equipo: a quién se invitó y con qué rol. El correo y
--     el nombre viven solo mientras espera respuesta.
--   * control.nombre_del_equipo: cada nombre con que se mostró a una persona. Vive
--     aparte del historial porque un libro no se vacía (decisión 6 del plan).
--   * control.cambio_del_equipo: el historial, un libro. Dice quién, a quién y qué
--     con identificadores. «A quién» puede faltar: R49 anotará aquí el cambio de
--     un permiso, que es de un rol y no de una persona. Por lo mismo, los tipos no
--     son una lista cerrada.
--   * control.envio_de_correo: la bandeja. No guarda el correo ni el enlace.
--
-- Sus sellos no dicen quién (excepción a BD-09, como control.lectura_del_equipo):
-- el quién vive solo en el historial, donde se vacía pasados los años de
-- identidad.anos_de_retencion_del_equipo. En los sellos quedaría para siempre.
--
-- Van en la base pública: una tabla nueva de las cuentas nace allí (BD-15, regla 6).
-- control.equipo_coddvisor.invitacion_id no lleva clave foránea hacia la invitación:
-- esa tabla existe en las dos bases y la invitación en una. Que coincidan lo exige
-- el disparador de T4, que vive aquí.
--
-- Errores propios: ninguno (usa CV002, 23502, 23514 y 23P01).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La invitación.
-- ---------------------------------------------------------------------------
create table control.invitacion_al_equipo (
  id uuid not null,
  sistema text not null,
  correo text constraint invitacion_al_equipo_correo_en_minusculas check (correo = pg_catalog.lower(correo) and correo ~ '^[^[:space:]@]+@[^[:space:]@]+$'),
  nombre text constraint invitacion_al_equipo_nombre_escrito check (nombre ~ '[^[:space:]]'),
  rol_del_equipo text not null,
  huella_del_enlace text not null constraint invitacion_al_equipo_huella_es_resumen check (huella_del_enlace ~ '^[0-9a-f]{64}$'),
  numero_de_envio integer not null default 1 constraint invitacion_al_equipo_envio_valido check (numero_de_envio >= 1),
  vence_en timestamptz not null,
  situacion text not null default 'pendiente'
    constraint invitacion_al_equipo_situacion_valida check (situacion in ('pendiente', 'aceptada', 'vencida', 'cancelada')),
  cerrada_en timestamptz,
  invitada_por uuid,
  aceptada_por uuid,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint invitacion_al_equipo_pkey primary key (id),
  constraint invitacion_al_equipo_sistema_fkey foreign key (sistema) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint invitacion_al_equipo_rol_fkey foreign key (rol_del_equipo) references control.rol_del_equipo (codigo) on delete restrict,
  constraint invitacion_al_equipo_invitada_por_fkey foreign key (invitada_por) references control.cuenta (id) on delete restrict,
  constraint invitacion_al_equipo_aceptada_por_fkey foreign key (aceptada_por) references control.cuenta (id) on delete restrict,
  constraint invitacion_al_equipo_persona_solo_mientras_espera
    check (pg_catalog.num_nonnulls(correo, nombre) = case when situacion = 'pendiente' then 2 else 0 end),
  constraint invitacion_al_equipo_cerrada_con_su_hora check ((situacion = 'pendiente') = (cerrada_en is null)),
  constraint invitacion_al_equipo_la_acepta_quien_entra check (aceptada_por is null or situacion = 'aceptada'),
  constraint invitacion_al_equipo_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.invitacion_al_equipo is 'Cada invitación al equipo de Coddvisor (RF-TAL-52): a quién, con qué rol y cómo terminó. El correo y el nombre se vacían al cerrarse; después dice que hubo una, no a quién.';
comment on column control.invitacion_al_equipo.id is 'UUIDv7.';
comment on column control.invitacion_al_equipo.sistema is 'El sistema al que se invita.';
comment on column control.invitacion_al_equipo.correo is '[personal] El correo invitado, en minúsculas. Vacío desde que se acepta, vence o se cancela.';
comment on column control.invitacion_al_equipo.nombre is '[personal] El nombre que escribió quien invitó. Vacío desde que se acepta, vence o se cancela.';
comment on column control.invitacion_al_equipo.rol_del_equipo is 'El rol que tendrá si acepta.';
comment on column control.invitacion_al_equipo.huella_del_enlace is 'Un resumen sha256 del enlace vigente. El enlace no se guarda: se calcula. Al enviarla otra vez cambia, y el anterior deja de servir.';
comment on column control.invitacion_al_equipo.numero_de_envio is 'Cuántas veces se envió. Sirve de versión: quien mira un envío viejo lee que ya cambió.';
comment on column control.invitacion_al_equipo.vence_en is 'Hasta cuándo vale, sin incluirlo.';
comment on column control.invitacion_al_equipo.situacion is 'pendiente, aceptada, vencida o cancelada. Sale de pendiente una sola vez.';
comment on column control.invitacion_al_equipo.cerrada_en is 'Cuándo dejó de esperar. Vacío mientras espera. Lo pone la base.';
comment on column control.invitacion_al_equipo.invitada_por is 'Quién invitó. Se vacía pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.invitacion_al_equipo.aceptada_por is 'Quién la aceptó. Se vacía pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.invitacion_al_equipo.creado_en is 'Cuándo se invitó. Lo pone la base.';
comment on column control.invitacion_al_equipo.creado_por is 'Siempre vacío: quién está en invitada_por y en el historial. Lo pone la base.';
comment on column control.invitacion_al_equipo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.invitacion_al_equipo.actualizado_por is 'Siempre vacío: quién está en el historial. Lo pone la base.';
comment on column control.invitacion_al_equipo.version is 'Sube en cada cambio. La pone la base.';
alter table control.invitacion_al_equipo alter column correo set statistics 0, alter column nombre set statistics 0;

select nucleo.preparar_tabla('control.invitacion_al_equipo', 'control');
select nucleo.prohibir_borrado('control.invitacion_al_equipo');
create trigger sello before insert or update on control.invitacion_al_equipo
  for each row execute function control.sellar_sin_quien();
alter table control.invitacion_al_equipo enable always trigger sello;
create unique index invitacion_al_equipo_una_pendiente on control.invitacion_al_equipo (sistema, correo) where situacion = 'pendiente';
create index invitacion_al_equipo_por_vencer on control.invitacion_al_equipo (vence_en, id) where situacion = 'pendiente';
create index invitacion_al_equipo_rol on control.invitacion_al_equipo (rol_del_equipo);
create index invitacion_al_equipo_invitada_por on control.invitacion_al_equipo (invitada_por, creado_en);
create index invitacion_al_equipo_aceptada_por on control.invitacion_al_equipo (aceptada_por) where aceptada_por is not null;

create function control.invitacion_al_equipo_sigue_su_ciclo() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.invitada_por is null then
      raise exception 'Una invitación dice quién la hizo' using errcode = '23502';
    end if;
    if not exists (select 1 from control.rol_del_equipo r where r.codigo = new.rol_del_equipo and r.sistema = new.sistema) then
      raise exception 'El rol % no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
    end if;
    return new;
  end if;
  -- Mientras espera: se envía otra vez (enlace, envío y plazo) o se cierra, vaciando a la persona.
  if old.situacion = 'pendiente' then
    if (new.id, new.sistema, new.rol_del_equipo, new.invitada_por, new.estado)
         is not distinct from (old.id, old.sistema, old.rol_del_equipo, old.invitada_por, old.estado)
       and (new.situacion <> 'pendiente' or (new.correo, new.nombre) is not distinct from (old.correo, old.nombre))
       -- Un enlace nuevo es un envío nuevo: quien mira el anterior lee que ya cambió.
       and new.numero_de_envio = old.numero_de_envio + (new.huella_del_enlace <> old.huella_del_enlace)::integer then
      if new.situacion = 'aceptada' and (new.aceptada_por is null or pg_catalog.clock_timestamp() >= old.vence_en) then
        raise exception 'Una invitación se acepta antes de vencer, y dice quién la aceptó' using errcode = '23514';
      end if;
      if new.situacion <> 'pendiente' then
        -- La hora la pone la base: desde ella se cuentan los años de retención.
        new.cerrada_en := pg_catalog.clock_timestamp();
      end if;
      return new;
    end if;
    raise exception 'Una invitación que espera solo se envía otra vez o se cierra' using errcode = 'CV002';
  end if;
  -- Cerrada: lo único que cambia es quién, que se vacía pasados los años de retención.
  if (pg_catalog.to_jsonb(new) - array['invitada_por', 'aceptada_por', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
       = (pg_catalog.to_jsonb(old) - array['invitada_por', 'aceptada_por', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
     and (new.invitada_por is null or new.invitada_por = old.invitada_por)
     and (new.aceptada_por is null or new.aceptada_por = old.aceptada_por)
     and old.cerrada_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Una invitación cerrada no vuelve a cambiar' using errcode = 'CV002';
end
$$;
comment on function control.invitacion_al_equipo_sigue_su_ciclo() is 'Una invitación al equipo nace con quien la hizo y un rol de su sistema, y se acepta antes de vencer, por alguien (23502, 23514). Frena todo cambio de una invitación al equipo que no sea enviarla otra vez o cerrarla mientras espera, o vaciar quién pasados los años de retención (CV002; RF-TAL-52).';
revoke execute on function control.invitacion_al_equipo_sigue_su_ciclo() from public;
create trigger sigue_su_ciclo before insert or update on control.invitacion_al_equipo
  for each row execute function control.invitacion_al_equipo_sigue_su_ciclo();
alter table control.invitacion_al_equipo enable always trigger sigue_su_ciclo;

-- ---------------------------------------------------------------------------
-- El nombre con que se muestra a cada persona.
-- ---------------------------------------------------------------------------
create table control.nombre_del_equipo (
  id uuid not null,
  cuenta_id uuid not null,
  nombre text constraint nombre_del_equipo_escrito check (nombre ~ '[^[:space:]]'),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint nombre_del_equipo_pkey primary key (id),
  constraint nombre_del_equipo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint nombre_del_equipo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde),
  constraint nombre_del_equipo_uno_a_la_vez exclude using gist (cuenta_id with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&),
  constraint nombre_del_equipo_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.nombre_del_equipo is 'Cada nombre con que se mostró a una persona del equipo de Coddvisor, con su vigencia (RF-TAL-52). El historial lo nombra por su id, así al olvidar a la persona se vacía aquí y el historial sigue.';
comment on column control.nombre_del_equipo.id is 'UUIDv7.';
comment on column control.nombre_del_equipo.cuenta_id is 'De quién es el nombre.';
comment on column control.nombre_del_equipo.nombre is '[personal] El nombre que se muestra. Se vacía al olvidar la cuenta y, el anterior, pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.nombre_del_equipo.vigente_desde is 'Desde cuándo se muestra.';
comment on column control.nombre_del_equipo.vigente_hasta is 'Hasta cuándo, sin incluirlo. Vacío mientras es el de hoy.';
comment on column control.nombre_del_equipo.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.nombre_del_equipo.creado_por is 'Siempre vacío: quién está en el historial. Lo pone la base.';
comment on column control.nombre_del_equipo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.nombre_del_equipo.actualizado_por is 'Siempre vacío: quién está en el historial. Lo pone la base.';
comment on column control.nombre_del_equipo.version is 'Sube en cada cambio. La pone la base.';
alter table control.nombre_del_equipo alter column nombre set statistics 0;

select nucleo.preparar_tabla('control.nombre_del_equipo', 'control');
select nucleo.prohibir_borrado('control.nombre_del_equipo');
create trigger sello before insert or update on control.nombre_del_equipo
  for each row execute function control.sellar_sin_quien();
alter table control.nombre_del_equipo enable always trigger sello;
create index nombre_del_equipo_cuenta on control.nombre_del_equipo (cuenta_id, vigente_desde);

create function control.nombre_del_equipo_solo_se_cierra() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if (new.id, new.cuenta_id, new.vigente_desde, new.estado) is not distinct from (old.id, old.cuenta_id, old.vigente_desde, old.estado)
     and (new.nombre is null or new.nombre is not distinct from old.nombre)
     and (old.vigente_hasta is null or new.vigente_hasta is not distinct from old.vigente_hasta) then
    return new;
  end if;
  raise exception 'Un nombre del equipo no se corrige: se cierra y se anota otro' using errcode = 'CV002';
end
$$;
comment on function control.nombre_del_equipo_solo_se_cierra() is 'Frena todo cambio de un nombre del equipo que no sea cerrarlo o vaciarlo (CV002; RF-TAL-52).';
revoke execute on function control.nombre_del_equipo_solo_se_cierra() from public;
create trigger solo_se_cierra before update on control.nombre_del_equipo
  for each row execute function control.nombre_del_equipo_solo_se_cierra();
alter table control.nombre_del_equipo enable always trigger solo_se_cierra;

-- ---------------------------------------------------------------------------
-- El historial de cambios: un libro.
-- ---------------------------------------------------------------------------
create table control.cambio_del_equipo (
  id uuid not null,
  sistema text not null,
  origen text not null constraint cambio_del_equipo_origen_valido check (origen in ('panel', 'flujo')),
  tipo text not null constraint cambio_del_equipo_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  actor_id uuid,
  cuenta_id uuid,
  invitacion_id uuid,
  rol_antes text,
  rol_despues text,
  nombre_antes_id uuid,
  nombre_despues_id uuid,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint cambio_del_equipo_pkey primary key (id),
  constraint cambio_del_equipo_sistema_fkey foreign key (sistema) references control.sistema_del_equipo (codigo) on delete restrict,
  constraint cambio_del_equipo_actor_fkey foreign key (actor_id) references control.cuenta (id) on delete restrict,
  constraint cambio_del_equipo_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint cambio_del_equipo_invitacion_fkey foreign key (invitacion_id) references control.invitacion_al_equipo (id) on delete restrict,
  constraint cambio_del_equipo_rol_antes_fkey foreign key (rol_antes) references control.rol_del_equipo (codigo) on delete restrict,
  constraint cambio_del_equipo_rol_despues_fkey foreign key (rol_despues) references control.rol_del_equipo (codigo) on delete restrict,
  constraint cambio_del_equipo_nombre_antes_fkey foreign key (nombre_antes_id) references control.nombre_del_equipo (id) on delete restrict,
  constraint cambio_del_equipo_nombre_despues_fkey foreign key (nombre_despues_id) references control.nombre_del_equipo (id) on delete restrict,
  constraint cambio_del_equipo_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.cambio_del_equipo is 'El historial de cambios del equipo de Coddvisor (RF-TAL-52, RF-TAL-25): quién, a quién, qué y cuándo. Solo se anexa y solo lleva identificadores; lo único que cambia son las personas, que se vacían pasados los años de retención.';
comment on column control.cambio_del_equipo.id is 'UUIDv7.';
comment on column control.cambio_del_equipo.sistema is 'En qué sistema.';
comment on column control.cambio_del_equipo.origen is 'Por dónde se hizo: panel (una persona que administra, o quien aceptó su invitación) o flujo (el flujo revisado de un administrador del repositorio, que corre sin una cuenta).';
comment on column control.cambio_del_equipo.tipo is 'Qué pasó, como rol_cambiado. No es una lista cerrada: cada puerta que anota trae los suyos.';
comment on column control.cambio_del_equipo.actor_id is 'Quién lo hizo. Vacío en lo del flujo revisado y pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.cambio_del_equipo.cuenta_id is 'A quién se refiere. Vacío si el cambio no es de una persona, si todavía no tiene cuenta o pasados los años de identidad.anos_de_retencion_del_equipo.';
comment on column control.cambio_del_equipo.invitacion_id is 'La invitación, cuando el cambio es de una.';
comment on column control.cambio_del_equipo.rol_antes is 'El rol que tenía. Vacío si no tenía o si el cambio no es de rol.';
comment on column control.cambio_del_equipo.rol_despues is 'El rol con que quedó. Vacío si se quedó sin ninguno o si el cambio no es de rol.';
comment on column control.cambio_del_equipo.nombre_antes_id is 'El nombre anterior, por su id: el nombre no se escribe aquí.';
comment on column control.cambio_del_equipo.nombre_despues_id is 'El nombre nuevo, por su id.';
comment on column control.cambio_del_equipo.creado_en is 'Cuándo pasó. Lo pone la base.';
comment on column control.cambio_del_equipo.creado_por is 'Siempre vacío: quién está en actor_id. Lo pone la base.';
comment on column control.cambio_del_equipo.actualizado_en is 'Cuándo se vaciaron las personas, o cuándo pasó. Lo pone la base.';
comment on column control.cambio_del_equipo.actualizado_por is 'Siempre vacío. Lo pone la base.';
comment on column control.cambio_del_equipo.version is 'Sube al vaciar las personas. La pone la base.';

select nucleo.preparar_tabla('control.cambio_del_equipo', 'control');
select nucleo.prohibir_borrado('control.cambio_del_equipo');
-- Es un libro: sus filas no se desactivan ni se eliminan (BD-10).
alter table control.cambio_del_equipo add constraint cambio_del_equipo_siempre_activo check (estado = 'activo');
create trigger sello before insert or update on control.cambio_del_equipo
  for each row execute function control.sellar_sin_quien();
alter table control.cambio_del_equipo enable always trigger sello;
create index cambio_del_equipo_reciente on control.cambio_del_equipo (sistema, creado_en, id);
create index cambio_del_equipo_actor on control.cambio_del_equipo (actor_id, creado_en) where actor_id is not null;
create index cambio_del_equipo_cuenta on control.cambio_del_equipo (cuenta_id, creado_en) where cuenta_id is not null;
create index cambio_del_equipo_invitacion on control.cambio_del_equipo (invitacion_id) where invitacion_id is not null;
create index cambio_del_equipo_rol_antes on control.cambio_del_equipo (rol_antes) where rol_antes is not null;
create index cambio_del_equipo_rol_despues on control.cambio_del_equipo (rol_despues) where rol_despues is not null;
create index cambio_del_equipo_nombre_antes on control.cambio_del_equipo (nombre_antes_id) where nombre_antes_id is not null;
create index cambio_del_equipo_nombre_despues on control.cambio_del_equipo (nombre_despues_id) where nombre_despues_id is not null;

create function control.cambio_solo_vacia_la_persona() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.origen = 'panel' and new.actor_id is null then
      raise exception 'Lo que se hace en el panel dice quién lo hizo' using errcode = '23502';
    end if;
    if new.origen = 'flujo' and new.actor_id is not null then
      raise exception 'El flujo revisado corre sin una cuenta: no dice que lo hizo una' using errcode = '23514';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - array['actor_id', 'cuenta_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
       = (pg_catalog.to_jsonb(old) - array['actor_id', 'cuenta_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
     and (new.actor_id is null or new.actor_id = old.actor_id)
     and (new.cuenta_id is null or new.cuenta_id = old.cuenta_id)
     and (new.actor_id, new.cuenta_id) is distinct from (old.actor_id, old.cuenta_id)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'El historial del equipo solo se anexa: lo único que cambia son las personas, que se vacían pasados los años de retención' using errcode = 'CV002';
end
$$;
comment on function control.cambio_solo_vacia_la_persona() is 'Lo anotado en el historial del equipo dice quién lo hizo si fue en el panel, y frena todo cambio que no sea vaciar a las personas pasados los años de retención (CV002; RF-TAL-52).';
revoke execute on function control.cambio_solo_vacia_la_persona() from public;
create trigger solo_vacia_la_persona before insert or update on control.cambio_del_equipo
  for each row execute function control.cambio_solo_vacia_la_persona();
alter table control.cambio_del_equipo enable always trigger solo_vacia_la_persona;

-- ---------------------------------------------------------------------------
-- La bandeja de correos por mandar.
-- ---------------------------------------------------------------------------
create table control.envio_de_correo (
  id uuid not null,
  motivo text not null constraint envio_de_correo_motivo_valido check (motivo ~ '^[a-z][a-z_]*$'),
  invitacion_id uuid not null,
  numero_de_envio integer not null constraint envio_de_correo_numero_valido check (numero_de_envio >= 1),
  situacion text not null default 'pendiente'
    constraint envio_de_correo_situacion_valida check (situacion in ('pendiente', 'enviado', 'fallido', 'sin_efecto')),
  intentos integer not null default 0 constraint envio_de_correo_intentos_validos check (intentos >= 0),
  proximo_intento_en timestamptz not null default pg_catalog.now(),
  enviado_en timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint envio_de_correo_pkey primary key (id),
  constraint envio_de_correo_uno_por_envio unique (invitacion_id, numero_de_envio),
  constraint envio_de_correo_invitacion_fkey foreign key (invitacion_id) references control.invitacion_al_equipo (id) on delete restrict,
  constraint envio_de_correo_enviado_con_su_hora check ((situacion = 'enviado') = (enviado_en is not null)),
  constraint envio_de_correo_sin_quien check (creado_por is null and actualizado_por is null)
);
comment on table control.envio_de_correo is 'La bandeja de los correos por mandar (RF-TAL-52): de qué invitación, qué envío y cómo va. No guarda el correo ni el enlace: se leen de la invitación al mandarlo, y si ya se cerró no sale.';
comment on column control.envio_de_correo.id is 'UUIDv7. Es también la llave que evita mandarlo dos veces.';
comment on column control.envio_de_correo.motivo is 'Qué correo es, como invitacion_al_equipo. No es una lista cerrada: otra función suma el suyo.';
comment on column control.envio_de_correo.invitacion_id is 'La invitación que se manda.';
comment on column control.envio_de_correo.numero_de_envio is 'Qué envío de esa invitación es. Uno viejo no sale: su enlace ya no sirve.';
comment on column control.envio_de_correo.situacion is 'pendiente, enviado, fallido (no se reintenta más) o sin_efecto (la invitación se cerró o se envió otra vez).';
comment on column control.envio_de_correo.intentos is 'Cuántas veces se intentó.';
comment on column control.envio_de_correo.proximo_intento_en is 'Desde cuándo se puede intentar.';
comment on column control.envio_de_correo.enviado_en is 'Cuándo lo aceptó el servicio de correo.';
comment on column control.envio_de_correo.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.envio_de_correo.creado_por is 'Siempre vacío: quién está en el historial. Lo pone la base.';
comment on column control.envio_de_correo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.envio_de_correo.actualizado_por is 'Siempre vacío. Lo pone la base.';
comment on column control.envio_de_correo.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('control.envio_de_correo', 'control');
select nucleo.prohibir_borrado('control.envio_de_correo');
create trigger sello before insert or update on control.envio_de_correo
  for each row execute function control.sellar_sin_quien();
alter table control.envio_de_correo enable always trigger sello;
create index envio_de_correo_por_mandar on control.envio_de_correo (proximo_intento_en, id) where situacion = 'pendiente';

create function control.envio_de_correo_sale_una_vez() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if old.situacion = 'pendiente'
     and (new.id, new.motivo, new.invitacion_id, new.numero_de_envio, new.estado)
       is not distinct from (old.id, old.motivo, old.invitacion_id, old.numero_de_envio, old.estado)
     and new.intentos >= old.intentos then
    return new;
  end if;
  raise exception 'Un correo de la bandeja sale de pendiente una sola vez y no cambia de invitación' using errcode = 'CV002';
end
$$;
comment on function control.envio_de_correo_sale_una_vez() is 'Frena todo cambio de un correo de la bandeja que ya salió, falló o quedó sin efecto, y que uno pendiente cambie de invitación o de envío (CV002; RF-TAL-52): ninguno sale dos veces.';
revoke execute on function control.envio_de_correo_sale_una_vez() from public;
create trigger sale_una_vez before update on control.envio_de_correo
  for each row execute function control.envio_de_correo_sale_una_vez();
alter table control.envio_de_correo enable always trigger sale_una_vez;
