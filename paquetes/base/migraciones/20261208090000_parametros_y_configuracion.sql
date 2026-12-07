-- Los parámetros legales con su fecha y los derechos del plan (ola 5,
-- rebanada R2). Solo agrega. Lo explica arquitectura/modulos/empleo.md.
-- Ni una fila de un país vive aquí (05, regla 5): nucleo.parametro_legal nace
-- vacía y la siembra el paquete de cada país (paquetes/paises/pe).
-- Errores propios nuevos:
--   CV040  un parámetro legal que la ley del país no tiene a esa fecha
--   CV041  un derecho que el plan del negocio no tiene
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Los parámetros legales (03, «Nada fijo en el código»; skill dinero-y-leyes).
-- Una fila rige desde su fecha hasta el día anterior a la fila siguiente de la
-- misma clave: así dos filas nunca se pisan y no hace falta una exclusión.
-- ---------------------------------------------------------------------------
create table nucleo.parametro_legal (
  pais_codigo text not null constraint parametro_legal_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  clave text not null constraint parametro_legal_clave_valida check (clave ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  vigente_desde date not null,
  tipo text not null constraint parametro_legal_tipo_valido check (tipo in ('importe', 'fraccion', 'entero', 'texto')),
  valor text not null,
  moneda_codigo text,
  norma_fuente text not null constraint parametro_legal_norma_presente check (pg_catalog.btrim(norma_fuente) <> ''),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint parametro_legal_pkey primary key (pais_codigo, clave, vigente_desde),
  constraint parametro_legal_moneda_fkey foreign key (moneda_codigo) references nucleo.moneda (codigo) on delete restrict,
  constraint parametro_legal_importe_con_moneda check ((tipo = 'importe') = (moneda_codigo is not null)),
  -- Un importe es un número exacto con punto; una fracción, dos enteros
  -- positivos; un entero, un entero. Se leen sin redondear.
  constraint parametro_legal_valor_segun_tipo check (
    (tipo = 'importe' and valor ~ '^[0-9]+(\.[0-9]{1,4})?$')
    or (tipo = 'fraccion' and valor ~ '^[1-9][0-9]*/[1-9][0-9]*$')
    or (tipo = 'entero' and valor ~ '^-?[0-9]+$')
    or tipo = 'texto')
);
comment on table nucleo.parametro_legal is 'Los valores que fija la ley de cada país, con la norma que los sustenta y la fecha desde la que rigen. Se consultan con la fecha del hecho, nunca con hoy. Los siembra el paquete del país.';
comment on column nucleo.parametro_legal.pais_codigo is 'El país cuya ley fija el valor, en ISO 3166-1 de dos letras.';
comment on column nucleo.parametro_legal.clave is 'El nombre del parámetro, en minúsculas y con puntos: area.concepto (por ejemplo, laboral.sueldo_minimo.mensual).';
comment on column nucleo.parametro_legal.vigente_desde is 'Primer día en que rige, en la fecha del país. Rige hasta el día anterior a la fila siguiente de la misma clave.';
comment on column nucleo.parametro_legal.tipo is 'Cómo se lee el valor: importe (con su moneda), fraccion (numerador/denominador, exacta), entero o texto.';
comment on column nucleo.parametro_legal.valor is 'El valor escrito como texto, para no perder decimales.';
comment on column nucleo.parametro_legal.moneda_codigo is 'La moneda del valor cuando es un importe.';
comment on column nucleo.parametro_legal.norma_fuente is 'La norma que fija el valor, por ejemplo el decreto y su número.';
comment on column nucleo.parametro_legal.creado_en is 'Cuándo se cargó la fila.';

select nucleo.preparar_tabla('nucleo.parametro_legal', 'catalogo');
select nucleo.prohibir_borrado('nucleo.parametro_legal');

create function nucleo.parametro_vigente(p_pais_codigo text, p_clave text, p_fecha date)
  returns nucleo.parametro_legal
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_fila nucleo.parametro_legal;
begin
  select * into v_fila from nucleo.parametro_legal p
    where p.pais_codigo = p_pais_codigo and p.clave = p_clave and p.vigente_desde <= p_fecha
      and p.estado = 'activo'
    order by p.vigente_desde desc
    limit 1;
  if not found then
    raise exception 'El país % no tiene % a la fecha %', p_pais_codigo, p_clave, p_fecha
      using errcode = 'CV040';
  end if;
  return v_fila;
end
$$;
comment on function nucleo.parametro_vigente(text, text, date) is 'El parámetro legal que rige en un país a una fecha (la del hecho). Sin una fila vigente, CV040: nada se calcula con un valor que la ley no fija.';
grant execute on function nucleo.parametro_vigente(text, text, date) to coddvisor_app, coddvisor_libros;

-- ---------------------------------------------------------------------------
-- configuracion: los planes y sus derechos (RF-PLA-01 y 02). Lo que varía por
-- plan es un derecho, nunca un ajuste del negocio, y el programa pregunta por
-- el derecho, nunca por el nombre del plan.
-- ---------------------------------------------------------------------------
create schema configuracion;
revoke all on schema configuracion from public;
grant usage on schema configuracion to coddvisor_app, coddvisor_libros;
comment on schema configuracion is 'El módulo configuracion: los planes y sus derechos, y qué plan tiene cada negocio. No sabe de Talento ni de ventas.';

create table configuracion.plan (
  codigo text not null constraint plan_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  de_fabrica boolean not null default false,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint plan_pkey primary key (codigo)
);
comment on table configuracion.plan is 'Los planes. Uno es el de fábrica: el que tiene todo negocio que no eligió otro.';
comment on column configuracion.plan.codigo is 'El código estable del plan.';
comment on column configuracion.plan.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column configuracion.plan.de_fabrica is 'Verdadero en el plan que tiene todo negocio sin otro: uno solo.';
comment on column configuracion.plan.creado_en is 'Cuándo entró al catálogo.';

create table configuracion.derecho (
  plan_codigo text not null,
  clave text not null constraint derecho_clave_valida check (clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'),
  valor integer not null constraint derecho_valor_no_negativo check (valor >= 0),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint derecho_pkey primary key (plan_codigo, clave),
  constraint derecho_plan_fkey foreign key (plan_codigo) references configuracion.plan (codigo) on delete restrict
);
comment on table configuracion.derecho is 'Lo que trae cada plan, como un número: publicaciones al mes, lecturas al día, opciones por aviso. Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.';
comment on column configuracion.derecho.plan_codigo is 'El plan.';
comment on column configuracion.derecho.clave is 'El derecho, modulo.concepto (por ejemplo, talento.publicaciones_al_mes).';
comment on column configuracion.derecho.valor is 'Cuánto trae el plan.';
comment on column configuracion.derecho.creado_en is 'Cuándo entró al catálogo.';

create table configuracion.plan_del_negocio (
  tenant_id uuid not null,
  id uuid not null,
  plan_codigo text not null,
  vigente_desde timestamptz not null,
  vigente_hasta timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint plan_del_negocio_pkey primary key (tenant_id, id),
  constraint plan_del_negocio_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint plan_del_negocio_plan_fkey foreign key (plan_codigo) references configuracion.plan (codigo) on delete restrict,
  constraint plan_del_negocio_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint plan_del_negocio_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint plan_del_negocio_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde)
);
comment on table configuracion.plan_del_negocio is 'El plan que tiene cada negocio, con vigencia. Sin una fila vigente, el negocio tiene el plan de fábrica. Es custodia: la escribe solo quien cobra, nunca la aplicación.';
comment on column configuracion.plan_del_negocio.tenant_id is 'El negocio.';
comment on column configuracion.plan_del_negocio.id is 'UUIDv7.';
comment on column configuracion.plan_del_negocio.plan_codigo is 'El plan.';
comment on column configuracion.plan_del_negocio.vigente_desde is 'Desde cuándo vale.';
comment on column configuracion.plan_del_negocio.vigente_hasta is 'Hasta cuándo vale, sin incluirlo. Vacío: sin fin.';
comment on column configuracion.plan_del_negocio.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column configuracion.plan_del_negocio.creado_por is 'Quién la creó. Lo pone la base.';
comment on column configuracion.plan_del_negocio.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column configuracion.plan_del_negocio.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column configuracion.plan_del_negocio.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('configuracion.plan', 'catalogo');
select nucleo.preparar_tabla('configuracion.derecho', 'catalogo');
select nucleo.preparar_tabla('configuracion.plan_del_negocio', 'custodia');
select nucleo.prohibir_borrado('configuracion.plan');
select nucleo.prohibir_borrado('configuracion.derecho');
select nucleo.prohibir_borrado('configuracion.plan_del_negocio');

create unique index plan_uno_de_fabrica on configuracion.plan ((true)) where de_fabrica and estado = 'activo';
create index plan_del_negocio_vigente on configuracion.plan_del_negocio (tenant_id, vigente_desde)
  where estado = 'activo';
create index plan_del_negocio_plan on configuracion.plan_del_negocio (tenant_id, plan_codigo);
-- Un solo plan abierto por negocio: dos vigentes sin fin a la vez no conviven.
create unique index plan_del_negocio_uno_abierto on configuracion.plan_del_negocio (tenant_id)
  where vigente_hasta is null and estado = 'activo';

create function configuracion.derecho_del_negocio(p_clave text) returns integer
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_plan text;
  v_valor integer;
begin
  if v_tenant is null then
    raise exception 'Un derecho se pide con un negocio abierto por el portero' using errcode = 'CV041';
  end if;
  select p.plan_codigo into v_plan from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
    order by p.vigente_desde desc
    limit 1;
  if v_plan is null then
    select p.codigo into v_plan from configuracion.plan p where p.de_fabrica and p.estado = 'activo';
  end if;
  select d.valor into v_valor from configuracion.derecho d
    where d.plan_codigo = v_plan and d.clave = p_clave and d.estado = 'activo';
  if v_valor is null then
    raise exception 'El plan % no tiene el derecho %', v_plan, p_clave using errcode = 'CV041';
  end if;
  return v_valor;
end
$$;
comment on function configuracion.derecho_del_negocio(text) is 'Cuánto trae hoy el plan del negocio abierto de un derecho. Sin plan propio vigente, el de fábrica. Un derecho que el plan no tiene es CV041, nunca un cero escondido.';
grant execute on function configuracion.derecho_del_negocio(text) to coddvisor_app;

-- Los planes de arquitectura/propuestas/talento-planes-y-pagos.md. Las
-- lecturas al día y las opciones por aviso son de la ola 5; los revisa la
-- fundadora antes de cobrar.
insert into configuracion.plan (codigo, clave_de_texto, de_fabrica) values
  ('gratis', 'talento.planes.gratis', true),
  ('contrata_seguido', 'talento.planes.contrata_seguido', false),
  ('varias_sedes', 'talento.planes.varias_sedes', false);
insert into configuracion.derecho (plan_codigo, clave, valor) values
  ('gratis', 'talento.publicaciones_al_mes', 3),
  ('gratis', 'talento.opciones_por_aviso', 3),
  ('gratis', 'talento.lecturas_al_dia', 30),
  ('gratis', 'talento.dias_publicado', 30),
  ('contrata_seguido', 'talento.publicaciones_al_mes', 12),
  ('contrata_seguido', 'talento.opciones_por_aviso', 5),
  ('contrata_seguido', 'talento.lecturas_al_dia', 120),
  ('contrata_seguido', 'talento.dias_publicado', 30),
  ('varias_sedes', 'talento.publicaciones_al_mes', 30),
  ('varias_sedes', 'talento.opciones_por_aviso', 5),
  ('varias_sedes', 'talento.lecturas_al_dia', 300),
  ('varias_sedes', 'talento.dias_publicado', 30);
