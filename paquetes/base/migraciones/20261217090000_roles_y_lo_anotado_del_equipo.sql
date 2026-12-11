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
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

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
lock table control.equipo_coddvisor in share row exclusive mode;
alter table control.equipo_coddvisor drop constraint equipo_coddvisor_rol_valido;
alter table control.equipo_coddvisor add constraint equipo_coddvisor_rol_fkey
  foreign key (rol_del_equipo) references control.rol_del_equipo (codigo) on delete restrict;
create index equipo_coddvisor_rol on control.equipo_coddvisor (rol_del_equipo);
comment on column control.equipo_coddvisor.rol_del_equipo is 'Qué hace en el equipo: un rol de control.rol_del_equipo (lector, revisor o administrador; R13).';
