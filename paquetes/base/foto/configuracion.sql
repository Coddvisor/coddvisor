-- La foto del esquema configuracion: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema configuracion: El módulo configuracion: los planes y sus derechos, y qué plan tiene cada negocio. No sabe de Talento ni de ventas.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_tesoreria: USAGE

-- tabla configuracion.derecho (clase catalogo; seguridad por fila: no): Lo que trae cada plan, como un número: publicaciones al mes, lecturas al día, opciones por aviso. Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.
create table configuracion.derecho (
  plan_codigo text not null,  -- El plan.
  clave text not null,  -- El derecho, modulo.concepto (por ejemplo, talento.publicaciones_al_mes).
  valor integer not null,  -- Cuánto trae el plan.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla derecho_clave_valida: CHECK ((clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'::text))
-- regla derecho_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla derecho_pkey: PRIMARY KEY (plan_codigo, clave)
-- regla derecho_plan_fkey: FOREIGN KEY (plan_codigo) REFERENCES configuracion.plan(codigo) ON DELETE RESTRICT
-- regla derecho_valor_no_negativo: CHECK ((valor >= 0))
CREATE UNIQUE INDEX derecho_pkey ON configuracion.derecho USING btree (plan_codigo, clave);
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.derecho FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.derecho FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla configuracion.plan (clase catalogo; seguridad por fila: no): Los planes. Uno es el de fábrica: el que tiene todo negocio que no eligió otro.
create table configuracion.plan (
  codigo text not null,  -- El código estable del plan.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  de_fabrica boolean not null default false,  -- Verdadero en el plan que tiene todo negocio sin otro: uno solo.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla plan_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla plan_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla plan_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX plan_pkey ON configuracion.plan USING btree (codigo);
CREATE UNIQUE INDEX plan_uno_de_fabrica ON configuracion.plan USING btree ((true)) WHERE (de_fabrica AND (estado = 'activo'::text));
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.plan FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.plan FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT
-- permisos de coddvisor_puertas_tesoreria: SELECT

-- tabla configuracion.plan_del_negocio (clase custodia; seguridad por fila: forzada): El plan que tiene cada negocio, con vigencia. Sin una fila vigente, el negocio tiene el plan de fábrica. Es custodia: la escribe solo quien cobra, nunca la aplicación.
create table configuracion.plan_del_negocio (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  plan_codigo text not null,  -- El plan.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: sin fin.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla plan_del_negocio_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla plan_del_negocio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla plan_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla plan_del_negocio_pkey: PRIMARY KEY (tenant_id, id)
-- regla plan_del_negocio_plan_fkey: FOREIGN KEY (plan_codigo) REFERENCES configuracion.plan(codigo) ON DELETE RESTRICT
-- regla plan_del_negocio_sin_cruces: EXCLUDE USING gist (tenant_id WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&) WHERE ((estado = 'activo'::text))
-- regla plan_del_negocio_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla plan_del_negocio_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX plan_del_negocio_pkey ON configuracion.plan_del_negocio USING btree (tenant_id, id);
CREATE INDEX plan_del_negocio_plan ON configuracion.plan_del_negocio USING btree (tenant_id, plan_codigo);
CREATE INDEX plan_del_negocio_sin_cruces ON configuracion.plan_del_negocio USING gist (tenant_id, tstzrange(vigente_desde, vigente_hasta, '[)'::text)) WHERE (estado = 'activo'::text);
CREATE INDEX plan_del_negocio_vigente ON configuracion.plan_del_negocio USING btree (tenant_id, vigente_desde) WHERE (estado = 'activo'::text);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON configuracion.plan_del_negocio FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON configuracion.plan_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.plan_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.plan_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT
-- permisos de coddvisor_puertas_tesoreria: SELECT

-- Cuánto trae hoy el plan del negocio abierto de un derecho. Sin plan propio vigente, el de fábrica. Un derecho que el plan no tiene es CV041, nunca un cero escondido.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION configuracion.derecho_del_negocio(p_clave text)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$
;
