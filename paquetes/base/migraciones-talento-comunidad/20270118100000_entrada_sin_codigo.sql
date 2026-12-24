-- Qué partes del panel del equipo se abren entrando con Google, sin el código
-- de la app (RF-TAL-06, RF-TAL-14, RF-TAL-24, RF-TAL-25; R50 de Talento, T3, T4 y T6).
--
-- Es un dato con fecha y no una condición escrita (plan de R50, decisión 3):
-- cerrar la regla es ponerle fin a sus filas, en una migración revisada, y desde
-- ese instante todo vuelve a pedir el código, sin publicar la web ni el servidor.
-- Aquí la tabla nace sin filas: todavía no se abre nada. Las pone
-- 20270118130000_revisar_entrando_con_google.sql.
--
-- Va solo en la base pública (decisión 5): la del ERP pide el código siempre.
-- Son las tres líneas nuevas de DERIVA_PERMITIDA.
--
-- Errores propios: ninguno. Lo que rompe una regla de la tabla falla con 23514 o 23P01.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.entrada_sin_codigo (
  sistema_codigo text not null,
  parte text not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  horas smallint not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint entrada_sin_codigo_pkey primary key (sistema_codigo, parte, vigente_desde),
  constraint entrada_sin_codigo_sistema_fkey foreign key (sistema_codigo) references control.sistema_del_equipo (codigo) on delete restrict,
  -- Abrir los accesos sin el código pide cambiar esta regla, a la vista.
  constraint entrada_sin_codigo_solo_revisar check (parte in ('cola', 'cifras', 'negocios')),
  constraint entrada_sin_codigo_solo_talento check (sistema_codigo = 'talento'),
  constraint entrada_sin_codigo_horas_validas check (horas between 1 and 24),
  constraint entrada_sin_codigo_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table control.entrada_sin_codigo is 'Qué partes del panel del equipo de Coddvisor se abren entrando con Google, sin el código de la app, por cuántas horas y desde cuándo hasta cuándo (RF-TAL-06). Una parte que no está aquí pide el código. Cada fila la pone y la cierra una migración que aprueba un administrador del repositorio; la aplicación no la lee ni la escribe. Talento no se abre al público con una fila sin cerrar (RF-TAL-33).';
comment on column control.entrada_sin_codigo.sistema_codigo is 'El sistema del panel. Solo Talento.';
comment on column control.entrada_sin_codigo.parte is 'La parte del panel que se abre: cola, cifras o negocios. Las que dan accesos, dicen quién entra o muestran los datos de una persona no caben.';
comment on column control.entrada_sin_codigo.vigente_desde is 'Desde cuándo rige, como instante.';
comment on column control.entrada_sin_codigo.vigente_hasta is 'Hasta cuándo, sin incluir ese instante. Vacío mientras rige.';
comment on column control.entrada_sin_codigo.horas is 'Cuántas horas vale una entrada, desde que nació la sesión. Usarla no las alarga. De 1 a 24.';
comment on column control.entrada_sin_codigo.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.entrada_sin_codigo.creado_por is 'Vacío: la anota una migración, sin cuenta. Lo pone la base.';
comment on column control.entrada_sin_codigo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.entrada_sin_codigo.actualizado_por is 'Vacío: la cambia una migración, sin cuenta. Lo pone la base.';
comment on column control.entrada_sin_codigo.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.entrada_sin_codigo', 'control');
select nucleo.prohibir_borrado('control.entrada_sin_codigo');
create trigger sello before insert or update on control.entrada_sin_codigo
  for each row execute function nucleo.sellar_fila_de_control();
-- Dos reglas para la misma parte no rigen a la vez.
alter table control.entrada_sin_codigo
  add constraint entrada_sin_codigo_sin_cruces
  exclude using gist (sistema_codigo with =, parte with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&)
  where (estado = 'activo');
grant select (sistema_codigo, parte, vigente_desde, vigente_hasta, horas, estado) on control.entrada_sin_codigo to coddvisor_puertas_identidad;

-- reemplaza: identidad.partes_de_la_entrada(uuid, uuid, text) (20270118090000_las_partes_que_abre_el_portero.sql). Misma firma y mismos permisos; aquí lee la tabla y la hora en que nació la sesión.
create or replace function identidad.partes_de_la_entrada(p_cuenta uuid, p_sesion uuid, p_sistema text) returns text[]
  language sql security definer
  set search_path = pg_catalog, pg_temp
as $$
  -- La hora del reloj, la misma con que se pregunta la parte: una regla que ya
  -- se cerró no abre nada, aunque la transacción haya empezado antes.
  select coalesce(pg_catalog.array_agg(r.parte order by r.parte), '{}'::text[])
    from (select pg_catalog.clock_timestamp() as ahora) h
    join control.sesion s on s.id = p_sesion and s.cuenta_id = p_cuenta and s.sistema_codigo = p_sistema
      and s.estado = 'activo' and s.vence_en > h.ahora
    join control.entrada_sin_codigo r on r.sistema_codigo = p_sistema and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and h.ahora < s.creado_en + pg_catalog.make_interval(hours => r.horas)
$$;
comment on function identidad.partes_de_la_entrada(uuid, uuid, text) is 'Qué partes del panel del equipo abre esa sesión sin el código de la app: las de control.entrada_sin_codigo que rigen hoy en el sistema, si la sesión es de la cuenta, de ese sistema, sigue abierta y nació hace menos de las horas de la regla. Cuenta desde que nació (creado_en, que pone la base): usarla no la hace reciente. La llama solo el portero.';

-- reemplaza: identidad.mis_partes_sin_codigo() (20270118090000_las_partes_que_abre_el_portero.sql). Misma firma y mismos permisos; aquí cruza las partes del rol con las de la tabla.
create or replace function identidad.mis_partes_sin_codigo() returns text[]
  language sql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
  select coalesce(pg_catalog.array_agg(r.parte order by r.parte), '{}'::text[])
    from control.entrada_sin_codigo r
   where r.sistema_codigo = nucleo.sistema_firmado() and r.estado = 'activo'
     and r.vigente_desde <= pg_catalog.now() and (r.vigente_hasta is null or pg_catalog.now() < r.vigente_hasta)
     and r.parte = any (identidad.mis_partes_del_equipo())
$$;
comment on function identidad.mis_partes_sin_codigo() is 'Qué partes del panel del equipo puede abrir la cuenta abierta entrando otra vez con Google, sin el código de la app: las de su rol que hoy están en control.entrada_sin_codigo, en el sistema de la llave. Dice qué ofrecer y no abre nada: no mira si la sesión de ahora es reciente. Sin persona, sin rol o con la regla cerrada, lista vacía.';
