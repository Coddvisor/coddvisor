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
-- Errores propios: ninguno nuevo. Quien no puede ver una parte recibe CV052,
-- como hoy quien no es del equipo.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';

-- ---------------------------------------------------------------------------
-- El catálogo: los roles y lo que ve cada uno, con fecha.
-- ---------------------------------------------------------------------------
create table control.rol_del_equipo (
  codigo text not null constraint rol_del_equipo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  vigente_desde date not null,
  vigente_hasta date,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint rol_del_equipo_pkey primary key (codigo),
  constraint rol_del_equipo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.rol_del_equipo is 'Los roles del equipo de Coddvisor, con fecha. Un negocio no los ve ni los da: son del equipo y los cambia una migración que aprueba un administrador del repositorio.';
comment on column control.rol_del_equipo.codigo is 'El código estable del rol: solo_cifras, revisor o administrador.';
comment on column control.rol_del_equipo.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column control.rol_del_equipo.orden is 'En qué orden se muestran.';
comment on column control.rol_del_equipo.vigente_desde is 'Desde cuándo existe el rol.';
comment on column control.rol_del_equipo.vigente_hasta is 'Hasta cuándo, sin incluir ese día. Vacío mientras rige.';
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
comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola o quienes. El código pregunta por la parte, nunca por el nombre del rol.';
comment on column control.parte_del_rol_del_equipo.rol_codigo is 'El rol del equipo.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, cola o quienes.';
comment on column control.parte_del_rol_del_equipo.vigente_desde is 'Desde cuándo el rol ve esta parte.';
comment on column control.parte_del_rol_del_equipo.vigente_hasta is 'Hasta cuándo, sin incluir ese día. Vacío mientras rige.';
comment on column control.parte_del_rol_del_equipo.creado_en is 'Cuándo entró al catálogo.';

select nucleo.preparar_tabla('control.rol_del_equipo', 'catalogo');
select nucleo.preparar_tabla('control.parte_del_rol_del_equipo', 'catalogo');

insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde) values
  ('solo_cifras', 'identidad.roles_del_equipo.solo_cifras', 1, '2026-12-01'),
  ('revisor', 'identidad.roles_del_equipo.revisor', 2, '2026-12-01'),
  ('administrador', 'identidad.roles_del_equipo.administrador', 3, '2026-12-01');
insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
  ('solo_cifras', 'cifras', '2026-12-01'),
  ('revisor', 'cifras', '2026-12-01'),
  ('revisor', 'cola', '2026-12-01'),
  ('administrador', 'cifras', '2026-12-01'),
  ('administrador', 'cola', '2026-12-01'),
  ('administrador', 'quienes', '2026-12-01');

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
        and r.vigente_desde <= current_date
        and (r.vigente_hasta is null or current_date < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= current_date
        and (p.vigente_hasta is null or current_date < p.vigente_hasta)
      limit 1
    ), false)
  $$;
comment on function identidad.equipo_puede(text) is 'Si la persona del equipo abierta por portero.abrir_equipo tiene hoy un rol que ve esa parte del panel (cifras, cola o quienes). Sin persona abierta, falso: falla cerrado.';

grant select on control.rol_del_equipo, control.parte_del_rol_del_equipo to coddvisor_puertas_identidad;
grant execute on function nucleo.equipo_actual() to coddvisor_puertas_identidad;
grant execute on function identidad.equipo_puede(text) to coddvisor_puertas_empleo, coddvisor_app;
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
