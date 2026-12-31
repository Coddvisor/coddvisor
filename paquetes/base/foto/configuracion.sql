-- La foto del esquema configuracion: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema configuracion: El módulo configuracion: los planes y sus derechos, y qué plan tiene cada negocio. No sabe de Talento ni de ventas.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_puertas_configuracion: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_tesoreria: USAGE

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

-- tabla configuracion.modulo (clase catalogo; seguridad por fila: no): Los módulos que un negocio ve encendidos o apagados en Ajustes (RF-REG-03). Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.
create table configuracion.modulo (
  codigo text not null,  -- El código estable del módulo, el de su esquema.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  permite_apagarse boolean not null,  -- Falso en un módulo que siempre está encendido: Ajustes no ofrece apagarlo y la base no lo deja.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla modulo_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla modulo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla modulo_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX modulo_pkey ON configuracion.modulo USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.modulo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.modulo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_configuracion: SELECT

-- tabla configuracion.modulo_de_fabrica (clase catalogo; seguridad por fila: no): Los módulos que trae cada plan y si nacen encendidos, con su fecha. Cambiarlo es agregar una fila: rige para los negocios que se abren después. Un plan sin ninguna fila vigente toma las del plan de fábrica; si tiene alguna, lo que no nombra no lo trae. Una fila inactiva lo quita desde su fecha.
create table configuracion.modulo_de_fabrica (
  plan_codigo text not null,  -- El plan.
  modulo_codigo text not null,  -- El módulo que trae.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo rige, hasta la fila siguiente del mismo plan y módulo.
  esta_encendido boolean not null,  -- Verdadero si el negocio nace con el módulo encendido. Falso: lo trae apagado, y el dueño lo puede encender.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla modulo_de_fabrica_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla modulo_de_fabrica_modulo_fkey: FOREIGN KEY (modulo_codigo) REFERENCES configuracion.modulo(codigo) ON DELETE RESTRICT
-- regla modulo_de_fabrica_pkey: PRIMARY KEY (plan_codigo, modulo_codigo, vigente_desde)
-- regla modulo_de_fabrica_plan_fkey: FOREIGN KEY (plan_codigo) REFERENCES configuracion.plan(codigo) ON DELETE RESTRICT
CREATE INDEX modulo_de_fabrica_modulo ON configuracion.modulo_de_fabrica USING btree (modulo_codigo);
CREATE UNIQUE INDEX modulo_de_fabrica_pkey ON configuracion.modulo_de_fabrica USING btree (plan_codigo, modulo_codigo, vigente_desde);
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.modulo_de_fabrica FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.modulo_de_fabrica FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_configuracion: SELECT

-- tabla configuracion.modulo_del_negocio (clase custodia; seguridad por fila: forzada): Si cada módulo está encendido en el negocio, por tramos con fecha (RF-REG-03, RNF-CFG-02). Cada cambio cierra el tramo abierto y abre otro: lo de antes no se pisa. Es custodia: la escriben solo las puertas de configuracion, nunca la aplicación. Encendido no es el estado de la fila.
create table configuracion.modulo_del_negocio (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  modulo_codigo text not null,  -- El módulo.
  numero integer not null,  -- El número del tramo en ese módulo: 1 al nacer y uno más en cada cambio. Es la versión que ve la pantalla; version, en cambio, cuenta los cambios de la fila.
  esta_encendido boolean not null,  -- Verdadero si el módulo está encendido en ese tramo.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: es como está hoy.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién hizo el cambio. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla modulo_del_negocio_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla modulo_del_negocio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla modulo_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla modulo_del_negocio_modulo_fkey: FOREIGN KEY (modulo_codigo) REFERENCES configuracion.modulo(codigo) ON DELETE RESTRICT
-- regla modulo_del_negocio_numero_positivo: CHECK ((numero > 0))
-- regla modulo_del_negocio_numero_unico: UNIQUE (tenant_id, modulo_codigo, numero)
-- regla modulo_del_negocio_pkey: PRIMARY KEY (tenant_id, id)
-- regla modulo_del_negocio_sin_cruces: EXCLUDE USING gist (tenant_id WITH =, modulo_codigo WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&) WHERE ((estado = 'activo'::text))
-- regla modulo_del_negocio_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla modulo_del_negocio_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX modulo_del_negocio_numero_unico ON configuracion.modulo_del_negocio USING btree (tenant_id, modulo_codigo, numero);
CREATE UNIQUE INDEX modulo_del_negocio_pkey ON configuracion.modulo_del_negocio USING btree (tenant_id, id);
CREATE INDEX modulo_del_negocio_sin_cruces ON configuracion.modulo_del_negocio USING gist (tenant_id, modulo_codigo, tstzrange(vigente_desde, vigente_hasta, '[)'::text)) WHERE (estado = 'activo'::text);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON configuracion.modulo_del_negocio FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON configuracion.modulo_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.modulo_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.modulo_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_configuracion: INSERT, SELECT, UPDATE

-- tabla configuracion.plan (clase catalogo; seguridad por fila: no): Los planes. Uno es el de fábrica: el que tiene todo negocio que no eligió otro.
create table configuracion.plan (
  codigo text not null,  -- El código estable del plan.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  es_de_fabrica boolean not null default false,  -- Verdadero en el plan que tiene todo negocio sin otro: uno solo.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla plan_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla plan_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla plan_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX plan_pkey ON configuracion.plan USING btree (codigo);
CREATE UNIQUE INDEX plan_uno_de_fabrica ON configuracion.plan USING btree ((true)) WHERE (es_de_fabrica AND (estado = 'activo'::text));
CREATE TRIGGER sin_borrar BEFORE DELETE ON configuracion.plan FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON configuracion.plan FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_configuracion: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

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
-- permisos de coddvisor_puertas_configuracion: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- Enciende o apaga un módulo del negocio abierto desde este momento, sobre la versión que se vio (CV057), y devuelve la nueva. Si ya está así, no cambia nada. A un negocio sin sembrar le da primero sus módulos. Un módulo que no existe o que el plan no trae es CV140; uno que no se puede apagar, CV141. No revisa el permiso: la ejecuta solo el rol de puertas de identidad, detrás de identidad.encender_modulo.
-- dueño: coddvisor_puertas_configuracion; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION configuracion.anotar_modulo(p_modulo text, p_encendido boolean, p_version integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := configuracion.trabar_modulos();
  v_vio integer := p_version;
  v_hoy record;
  v_momento timestamptz;
  v_numero integer;
begin
  if p_modulo is null or p_encendido is null then
    raise exception 'Falta el módulo o si se enciende' using errcode = '22004';
  end if;
  -- Un negocio de antes de los módulos recibe primero los suyos: si no, este
  -- cambio sería su único módulo anotado y la siembra ya no completaría los
  -- demás. Quien lo vio sin sembrar mandó la versión 0, que ahora es la 1.
  if configuracion.sembrar_modulos() and p_version = 0 then
    v_vio := 1;
  end if;
  select m.se_puede_apagar, m.encendido, m.version into v_hoy
    from configuracion.modulos_del_negocio() m where m.codigo = p_modulo;
  if not found then
    raise exception 'El módulo % no existe para este negocio', p_modulo using errcode = 'CV140';
  end if;
  if not p_encendido and not v_hoy.se_puede_apagar then
    raise exception 'El módulo % no se puede apagar', p_modulo using errcode = 'CV141';
  end if;
  if v_vio is distinct from v_hoy.version then
    raise exception 'El módulo % cambió desde que se abrió', p_modulo using errcode = 'CV057';
  end if;
  if p_encendido = v_hoy.encendido then
    return v_hoy.version;
  end if;
  -- La hora del momento y no la de now(), que es de antes de esperar el
  -- candado; y siempre después del tramo que se cierra.
  select greatest(pg_catalog.clock_timestamp(), pg_catalog.max(n.vigente_desde) + interval '1 microsecond'),
         coalesce(pg_catalog.max(n.numero), 0) + 1
    into v_momento, v_numero
    from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant and n.modulo_codigo = p_modulo;
  update configuracion.modulo_del_negocio set vigente_hasta = v_momento
    where tenant_id = v_tenant and modulo_codigo = p_modulo and estado = 'activo' and vigente_hasta is null;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde)
    values (v_tenant, nucleo.uuid_nuevo(), p_modulo, v_numero, p_encendido, v_momento);
  return v_numero;
end
$function$
;

-- Cuánto trae hoy el plan del negocio abierto de un derecho. Sin plan propio vigente, el de fábrica. Un derecho que el plan no tiene es CV041, nunca un cero escondido.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION configuracion.derecho_del_negocio(p_clave text)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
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
    select p.codigo into v_plan from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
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

-- Los módulos del negocio abierto: si cada uno está encendido, si se puede apagar y la versión que pide identidad.encender_modulo. Sin fecha, como están hoy; con fecha, como estaban entonces (RNF-CFG-02). Sale lo que su plan trae y lo que traía cuando el negocio lo tomó: cambiar un plan no les quita nada a los de antes. Lo que su plan nunca trajo no sale (RF-PLA-02). Un negocio sin sembrar los ve como nacerán, con la versión 0; lo que el plan sumó después de sembrarlo sale apagado, también con la versión 0. La lee todo integrante: de aquí sale el menú. Sin un negocio abierto, CV090.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_configuracion
CREATE OR REPLACE FUNCTION configuracion.modulos_del_negocio(p_en timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(codigo text, clave text, se_puede_apagar boolean, encendido boolean, version integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_en timestamptz := coalesce(p_en, pg_catalog.now());
  v_sembrado timestamptz;
  v_plan record;
begin
  if v_tenant is null then
    raise exception 'Los módulos se leen con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select pg_catalog.min(n.vigente_desde) into v_sembrado
    from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant and n.estado = 'activo';
  select p.codigo, p.de_fabrica,
         p.desde as tomado,
         -- Desde cuándo tiene sus módulos con este plan.
         least(greatest(p.desde, v_sembrado), v_en) as desde
    into v_plan from configuracion.plan_vigente(v_en) p;
  return query
    with trae as (
      select h.codigo, h.encendido from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_en) h
      union all
      -- Lo que el plan traía cuando el negocio lo tomó y hoy ya no: cambiar un
      -- plan no les quita nada a los negocios de antes (RF-REG-03).
      select a.codigo, false from (
        select e.codigo from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_plan.desde) e
        union
        -- Y lo que ya anotó con este plan, por si la fila que lo quita trae
        -- una fecha de antes de publicarse.
        select n.modulo_codigo from configuracion.modulo_del_negocio n
         where n.tenant_id = v_tenant and n.estado = 'activo' and n.vigente_desde <= v_en
           and (v_plan.tomado is null or n.vigente_desde >= v_plan.tomado)) a
       where not exists (select 1 from configuracion.modulos_del_plan(v_plan.codigo, v_plan.de_fabrica, v_en) h
                          where h.codigo = a.codigo)
    )
    select m.codigo, m.clave_de_texto, m.permite_apagarse,
           -- Sin sembrar, como nacerá; sembrado y sin su fila, apagado.
           not m.permite_apagarse or coalesce(n.esta_encendido, v_sembrado is null and t.encendido),
           coalesce(n.numero, 0)
      from trae t
      join configuracion.modulo m on m.codigo = t.codigo and m.estado = 'activo'
      -- Sin fecha, el tramo abierto y no el de now(): un cambio de esta misma
      -- transacción empieza después de now().
      left join configuracion.modulo_del_negocio n
        on n.tenant_id = v_tenant and n.modulo_codigo = t.codigo and n.estado = 'activo'
       and case when p_en is null then n.vigente_hasta is null
                else n.vigente_desde <= p_en and (n.vigente_hasta is null or p_en < n.vigente_hasta) end
     order by m.codigo;
end
$function$
;

-- Los módulos que en esa fecha trae un plan, y si nacen encendidos. Un plan sin módulos propios trae los del plan de fábrica.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_configuracion
CREATE OR REPLACE FUNCTION configuracion.modulos_del_plan(p_plan text, p_de_fabrica text, p_en timestamp with time zone)
 RETURNS TABLE(codigo text, encendido boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    with vigente as (
      -- Primero la última fila de cada módulo y después su estado: una fila
      -- inactiva quita el módulo, no deja valer a la anterior.
      select u.plan_codigo, u.modulo_codigo, u.esta_encendido from (
        select distinct on (f.plan_codigo, f.modulo_codigo) f.plan_codigo, f.modulo_codigo, f.esta_encendido, f.estado
          from configuracion.modulo_de_fabrica f
         where f.plan_codigo in (p_plan, p_de_fabrica) and f.vigente_desde <= p_en
         order by f.plan_codigo, f.modulo_codigo, f.vigente_desde desc) u
       where u.estado = 'activo'
    )
    select v.modulo_codigo, v.esta_encendido from vigente v
     where v.plan_codigo = case when exists (select 1 from vigente p where p.plan_codigo = p_plan)
                                then p_plan else p_de_fabrica end
  $function$
;

-- El código del plan que tiene un negocio sin otro: al que se vuelve solo, sin pedirlo (RF-TAL-62, RF-PLA-02). Vacío si no hay uno activo. Otro módulo lo pide aquí, sin leer la tabla.
-- dueño: migrador; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION configuracion.plan_de_fabrica()
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select p.codigo from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo'
$function$
;

-- El plan que tiene el negocio abierto en una fecha (sin fecha, hoy), desde cuándo, y cuál es el de fábrica. Sin plan propio, el de fábrica, desde que terminó el último propio o con la fecha vacía si nunca tuvo. Sin un negocio abierto, CV090.
-- dueño: coddvisor_puertas_configuracion; la ejecutan: coddvisor_app, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION configuracion.plan_vigente(p_en timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(codigo text, desde timestamp with time zone, de_fabrica text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_en timestamptz := coalesce(p_en, pg_catalog.now());
begin
  if v_tenant is null then
    raise exception 'El plan se lee con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select p.codigo into de_fabrica from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
  select p.plan_codigo, p.vigente_desde into codigo, desde from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= v_en and (p.vigente_hasta is null or v_en < p.vigente_hasta)
    order by p.vigente_desde desc limit 1;
  if codigo is null then
    codigo := de_fabrica;
    select pg_catalog.max(p.vigente_hasta) into desde from configuracion.plan_del_negocio p
      where p.tenant_id = v_tenant and p.estado = 'activo' and p.vigente_hasta <= v_en;
  end if;
  return next;
end
$function$
;

-- Los planes que tienen alguno de los derechos pedidos, con cuánto trae cada uno, y cuál es el del negocio abierto (RF-TAL-62, RF-PLA-02). Salen los activos y, siempre, el suyo, aunque ya no se ofrezca o no tenga ninguno. La fecha de fin va solo en el suyo, sin incluirla: la del último tramo seguido del mismo plan; vacía si no vence o si es el de fábrica, al que se vuelve solo. Otro módulo lo pide aquí, sin leer las tablas. No revisa el permiso de quien pregunta: eso lo hace la ruta. Sin un negocio abierto, CV090; sin un plan de fábrica activo, CV041.
-- dueño: migrador; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION configuracion.planes_del_negocio(p_claves text[])
 RETURNS TABLE(codigo text, clave_de_texto text, es_el_suyo boolean, vigente_hasta timestamp with time zone, derechos jsonb)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_suyo text;
  v_de_fabrica text;
  v_desde timestamptz;
  v_hasta timestamptz;
begin
  if v_tenant is null then
    raise exception 'Los planes se leen con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  select p.plan_codigo, p.vigente_desde into v_suyo, v_desde from configuracion.plan_del_negocio p
    where p.tenant_id = v_tenant and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
    order by p.vigente_desde desc limit 1;
  select p.codigo into v_de_fabrica from configuracion.plan p where p.es_de_fabrica and p.estado = 'activo';
  v_suyo := coalesce(v_suyo, v_de_fabrica);
  if v_suyo is null then
    raise exception 'No hay un plan de fábrica activo' using errcode = 'CV041';
  end if;
  -- Al de fábrica se vuelve solo: no vence, aunque su tramo tenga fin.
  if v_suyo is distinct from v_de_fabrica then
    -- Hasta el primer fin que no sigue con el mismo plan: pagar otro mes antes
    -- de que venza deja dos tramos seguidos. Si el que sigue no tiene fin,
    -- ninguno queda, y tampoco hay fecha.
    select pg_catalog.min(p.vigente_hasta) into v_hasta from configuracion.plan_del_negocio p
      where p.tenant_id = v_tenant and p.estado = 'activo' and p.plan_codigo = v_suyo
        and p.vigente_desde >= v_desde
        and not exists (select 1 from configuracion.plan_del_negocio s
                        where s.tenant_id = v_tenant and s.estado = 'activo' and s.plan_codigo = v_suyo
                          and s.vigente_desde = p.vigente_hasta);
  end if;
  return query
    select p.codigo, p.clave_de_texto, p.codigo = v_suyo,
           case when p.codigo = v_suyo then nullif(v_hasta, 'infinity') end,
           coalesce(pg_catalog.jsonb_object_agg(d.clave, d.valor) filter (where d.clave is not null), '{}')
      from configuracion.plan p
      left join configuracion.derecho d on d.plan_codigo = p.codigo and d.estado = 'activo' and d.clave = any (p_claves)
     where p.codigo = v_suyo or (p.estado = 'activo' and d.clave is not null)
     group by p.codigo, p.clave_de_texto
     order by p.codigo;
end
$function$
;

-- Le da al negocio abierto los módulos que trae hoy su plan, encendidos o apagados como nacen, y dice si los dio. La llama el servidor al abrir un negocio, en la misma transacción. Se puede repetir: si el negocio ya tiene algún módulo anotado, no hace nada. No pide permiso: solo escribe lo que dice el plan.
-- dueño: coddvisor_puertas_configuracion; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION configuracion.sembrar_modulos()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  -- Se llama cada vez que alguien entra al negocio: si ya tiene sus módulos, no
  -- espera a quien los esté cambiando ni lo hace esperar.
  if exists (select 1 from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  v_tenant := configuracion.trabar_modulos();
  -- Otra vez, ya con el candado: pudo sembrarlos quien lo tenía. Todo o nada: con un solo módulo anotado, el negocio ya nació. Completar lo
  -- que falta le cambiaría a uno de antes lo que su plan trae desde después.
  if exists (select 1 from configuracion.modulo_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  insert into configuracion.modulo_del_negocio (tenant_id, id, modulo_codigo, numero, esta_encendido, vigente_desde)
    select v_tenant, nucleo.uuid_nuevo(), p.codigo, 1, p.encendido, pg_catalog.now()
      from configuracion.plan_vigente() v,
           lateral configuracion.modulos_del_plan(v.codigo, v.de_fabrica, pg_catalog.now()) p;
  return found;
end
$function$
;

-- El primer candado de toda puerta que cambia los módulos de un negocio: van en fila. Devuelve el negocio abierto. Sin él, CV090; fuera de read committed, donde el candado no protege, CV055.
-- dueño: migrador; la ejecutan: coddvisor_puertas_configuracion, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION configuracion.trabar_modulos()
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los módulos se cambian con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Los módulos se cambian en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('configuracion.modulos|' || v_tenant::text, 0));
  return v_tenant;
end
$function$
;
