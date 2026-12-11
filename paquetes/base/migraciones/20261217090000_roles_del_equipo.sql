-- Los roles del equipo de Coddvisor como catálogo con fecha (R13, solicitud 1,
-- RF-TAL-25). Hasta hoy, quien era del equipo leía la cola de Talento sin más:
-- control.equipo_coddvisor solo aceptaba el rol «revisor» por una regla de
-- valores fijos. Aquí cada rol es una fila y dice qué parte del panel ve:
--   solo_cifras    cifras
--   revisor        cifras y cola (la cola, los casos y resolver)
--   administrador  cifras, cola y quienes (quién ve el panel y lo anotado)
-- Las filas «revisor» de hoy siguen valiendo, porque «revisor» es un rol del
-- catálogo. El rol lo cambia una migración que aprueba un administrador del
-- repositorio, nunca el panel.
--
-- Las vigencias son instantes (timestamptz) y se comparan con now(), igual que
-- las de la persona del equipo: no dependen de la zona de la sesión.
--
-- Errores propios: ninguno nuevo. Quien no puede ver una parte recibe CV052,
-- como hoy quien no es del equipo. Lo que rompe una regla del catálogo falla
-- con 23514 o 23P01.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- El catálogo: los roles y lo que ve cada uno, con fecha. Es del plano de
-- control: la aplicación no lee nada de aquí (solo lo leen las puertas), y
-- nada se borra.
-- ---------------------------------------------------------------------------
create table control.rol_del_equipo (
  codigo text not null constraint rol_del_equipo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint rol_del_equipo_pkey primary key (codigo),
  constraint rol_del_equipo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.rol_del_equipo is 'Los roles del equipo de Coddvisor, con fecha. Un negocio no los ve ni los da: son del equipo y los cambia una migración que aprueba un administrador del repositorio.';
comment on column control.rol_del_equipo.codigo is 'El código estable del rol: solo_cifras, revisor o administrador.';
comment on column control.rol_del_equipo.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column control.rol_del_equipo.orden is 'En qué orden se muestran.';
comment on column control.rol_del_equipo.vigente_desde is 'Desde cuándo existe el rol, como instante.';
comment on column control.rol_del_equipo.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column control.rol_del_equipo.creado_en is 'Cuándo entró al catálogo.';

create table control.parte_del_rol_del_equipo (
  rol_codigo text not null,
  parte text not null constraint parte_del_rol_del_equipo_parte_valida check (parte ~ '^[a-z][a-z_]*$'),
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint parte_del_rol_del_equipo_pkey primary key (rol_codigo, parte, vigente_desde),
  constraint parte_del_rol_del_equipo_rol_fkey foreign key (rol_codigo) references control.rol_del_equipo (codigo) on delete restrict,
  constraint parte_del_rol_del_equipo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola o quienes. El código pregunta por la parte, nunca por el nombre del rol.';
comment on column control.parte_del_rol_del_equipo.rol_codigo is 'El rol del equipo.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, cola o quienes.';
comment on column control.parte_del_rol_del_equipo.vigente_desde is 'Desde cuándo el rol ve esta parte, como instante.';
comment on column control.parte_del_rol_del_equipo.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column control.parte_del_rol_del_equipo.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('control.rol_del_equipo', 'control');
select nucleo.preparar_tabla('control.parte_del_rol_del_equipo', 'control');
select nucleo.prohibir_borrado('control.rol_del_equipo');
select nucleo.prohibir_borrado('control.parte_del_rol_del_equipo');

-- Dos periodos activos de la misma parte del mismo rol no se cruzan. Es un
-- disparador y no una restricción de exclusión: esa pide btree_gist, que deja
-- en el esquema público funciones que no son nuestras y que el verificador
-- exige comentar. El candado por rol y parte evita que dos migraciones a la
-- vez pasen la revisión.
create function control.parte_sin_cruces() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.parte_del_rol_del_equipo|' || new.rol_codigo || '|' || new.parte));
  if new.estado = 'activo' and exists (
       select 1 from control.parte_del_rol_del_equipo p
       where p.rol_codigo = new.rol_codigo and p.parte = new.parte and p.estado = 'activo'
         and p.vigente_desde <> new.vigente_desde
         and pg_catalog.tstzrange(p.vigente_desde, p.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'La parte % del rol % ya tiene otro periodo que se cruza con este', new.parte, new.rol_codigo
      using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function control.parte_sin_cruces() is 'Dos periodos activos de la misma parte del mismo rol del equipo no se cruzan (23P01).';
create trigger parte_sin_cruces before insert or update on control.parte_del_rol_del_equipo
  for each row execute function control.parte_sin_cruces();

-- Una parte rige dentro de la vigencia de su rol, ni antes ni después.
create function control.parte_dentro_del_rol() returns trigger
  language plpgsql
  set search_path = ''
  as $$
declare
  v_desde timestamptz;
  v_hasta timestamptz;
begin
  select r.vigente_desde, r.vigente_hasta into v_desde, v_hasta
    from control.rol_del_equipo r where r.codigo = new.rol_codigo for share;
  if new.vigente_desde < v_desde
     or (v_hasta is not null and (new.vigente_hasta is null or new.vigente_hasta > v_hasta)) then
    raise exception 'La parte % del rol % tiene que regir dentro de la vigencia del rol', new.parte, new.rol_codigo
      using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.parte_dentro_del_rol() is 'Una parte de un rol del equipo rige dentro de la vigencia del rol (23514).';
create trigger parte_dentro_del_rol before insert or update on control.parte_del_rol_del_equipo
  for each row execute function control.parte_dentro_del_rol();

-- Un rol no nace sin ninguna parte: no vería nada y nadie se enteraría. Se
-- comprueba al terminar la transacción, para poder sembrar el rol y sus partes juntos.
create function control.rol_con_partes() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if not exists (select 1 from control.parte_del_rol_del_equipo p where p.rol_codigo = new.codigo) then
    raise exception 'El rol % del equipo no tiene ninguna parte', new.codigo using errcode = '23514';
  end if;
  return null;
end
$$;
comment on function control.rol_con_partes() is 'Un rol del equipo tiene al menos una parte al terminar la transacción (23514).';
create constraint trigger rol_con_partes after insert on control.rol_del_equipo
  deferrable initially deferred
  for each row execute function control.rol_con_partes();

insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde) values
  ('solo_cifras', 'identidad.roles_del_equipo.solo_cifras', 1, timestamptz '2026-12-01 00:00:00+00'),
  ('revisor', 'identidad.roles_del_equipo.revisor', 2, timestamptz '2026-12-01 00:00:00+00'),
  ('administrador', 'identidad.roles_del_equipo.administrador', 3, timestamptz '2026-12-01 00:00:00+00');
insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
  ('solo_cifras', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
  ('revisor', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
  ('revisor', 'cola', timestamptz '2026-12-01 00:00:00+00'),
  ('administrador', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
  ('administrador', 'cola', timestamptz '2026-12-01 00:00:00+00'),
  ('administrador', 'quienes', timestamptz '2026-12-01 00:00:00+00');

-- ---------------------------------------------------------------------------
-- El rol de cada persona del equipo deja de ser una lista fija y pasa a ser
-- una clave hacia el catálogo. La fila «revisor» de antes sigue valiendo.
-- ---------------------------------------------------------------------------
-- contraer: la regla de valores fijos de control.equipo_coddvisor.rol_del_equipo (solo «revisor») pasa a clave foránea hacia control.rol_del_equipo, que sí trae «revisor»: lo que valía antes sigue valiendo.
alter table control.equipo_coddvisor drop constraint equipo_coddvisor_rol_valido;
alter table control.equipo_coddvisor
  add constraint equipo_coddvisor_rol_fkey foreign key (rol_del_equipo) references control.rol_del_equipo (codigo) on delete restrict;
create index equipo_coddvisor_rol on control.equipo_coddvisor (rol_del_equipo);
comment on column control.equipo_coddvisor.rol_del_equipo is 'Qué hace en el equipo: un rol de control.rol_del_equipo (solo_cifras, revisor o administrador), que dice qué parte del panel ve.';

-- Una persona tiene un solo rol vigente a la vez (RF-TAL-25). Por la misma
-- razón de arriba, es un disparador con su candado por cuenta.
create function control.un_rol_vigente_del_equipo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || new.cuenta_id::text));
  if new.estado = 'activo' and exists (
       select 1 from control.equipo_coddvisor e
       where e.cuenta_id = new.cuenta_id and e.estado = 'activo' and e.id <> new.id
         and pg_catalog.tstzrange(e.vigente_desde, e.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'La persona del equipo ya tiene otro rol vigente en ese periodo' using errcode = '23P01';
  end if;
  return new;
end
$$;
comment on function control.un_rol_vigente_del_equipo() is 'Una persona del equipo tiene un solo rol vigente a la vez (23P01).';
create trigger un_rol_vigente_del_equipo before insert or update of cuenta_id, vigente_desde, vigente_hasta, estado on control.equipo_coddvisor
  for each row execute function control.un_rol_vigente_del_equipo();

-- Nadie entra al equipo con un rol que ya no está activo en el catálogo.
create function control.equipo_con_rol_activo() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if new.estado = 'activo' and not exists (
       select 1 from control.rol_del_equipo r where r.codigo = new.rol_del_equipo and r.estado = 'activo') then
    raise exception 'El rol % del equipo no está activo en el catálogo', new.rol_del_equipo using errcode = '23514';
  end if;
  return new;
end
$$;
comment on function control.equipo_con_rol_activo() is 'Una persona del equipo activa tiene un rol activo del catálogo (23514).';
create trigger equipo_con_rol_activo before insert or update of rol_del_equipo, estado on control.equipo_coddvisor
  for each row execute function control.equipo_con_rol_activo();

-- ---------------------------------------------------------------------------
-- identidad.equipo_puede(parte): si la persona del equipo abierta en esta
-- transacción tiene hoy un rol que ve esa parte. Sin persona abierta, falso.
-- ---------------------------------------------------------------------------
create function identidad.equipo_puede(p_parte text) returns boolean
  language sql stable
  security definer
  set search_path = ''
  as $$
    select coalesce((
      select true
      from control.equipo_coddvisor e
      join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
      join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
      where e.cuenta_id = nucleo.equipo_actual()
        and e.estado = 'activo'
        and e.vigente_desde <= pg_catalog.now()
        and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
        and r.estado = 'activo'
        and r.vigente_desde <= pg_catalog.now()
        and (r.vigente_hasta is null or pg_catalog.now() < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= pg_catalog.now()
        and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
      limit 1
    ), false)
  $$;
comment on function identidad.equipo_puede(text) is 'Si la persona del equipo abierta por portero.abrir_equipo tiene hoy un rol que ve esa parte del panel (cifras, cola o quienes). Sin persona abierta, falso: falla cerrado.';

grant select on control.rol_del_equipo, control.parte_del_rol_del_equipo to coddvisor_puertas_identidad;
grant execute on function nucleo.equipo_actual() to coddvisor_puertas_identidad;
grant execute on function identidad.equipo_puede(text) to coddvisor_puertas_empleo;
select nucleo.preparar_puerta('identidad.equipo_puede(text)');

-- ---------------------------------------------------------------------------
-- empleo.revisar_equipo(): la cola, el caso y resolver piden la parte «cola».
-- Queda sin parámetro para no tocar a quienes ya la llaman; la parte la
-- pone ella. Las partes nuevas del panel entrarán con empleo.revisar_equipo(text).
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.revisar_equipo() (20261208110000_equipo_de_coddvisor.sql). Misma firma y mismo error CV052, y además pide que el rol de la persona del equipo vea la parte «cola»: quien solo ve las cifras ya no recibe la cola.
create or replace function empleo.revisar_equipo() returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null or not identidad.equipo_puede('cola') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que revisa, lee la cola' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_equipo() is 'La persona del equipo abierta por portero.abrir_equipo cuyo rol ve la parte «cola», o CV052.';
