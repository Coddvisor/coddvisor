-- La foto del esquema contabilidad: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema contabilidad: El módulo contabilidad: el asiento de cada hecho, con cuentas y reglas que son datos por país. No llama a ningún módulo: cada uno le entrega su hecho por contabilidad.contabilizar.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_puertas_contabilidad: USAGE, coddvisor_puertas_tesoreria: USAGE

-- tabla contabilidad.asiento (clase libro; seguridad por fila: forzada): El libro de los asientos (RF-CON-01): uno por hecho, en la misma transacción que el hecho. Anular deja otro asiento, inverso y enlazado; ninguno se edita. Lo escriben solo las puertas de contabilidad.
create table contabilidad.asiento (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  tipo_de_hecho text not null,  -- Qué hecho asienta: pago, anulacion_de_pago y los que vengan.
  hecho_id uuid not null,  -- El id del hecho en su módulo. Sin clave foránea: es de otro módulo (05, regla 2).
  fecha date not null,  -- El día del asiento, en la fecha del país: la del pago, o la de la anulación en un reverso.
  moneda_codigo text not null,  -- La moneda de sus líneas.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda (BD-07).
  revierte_a_id uuid,  -- Si es un reverso, el asiento que revierte. Uno solo por asiento.
  creado_en timestamp with time zone not null,  -- Cuándo se asentó. Lo pone la base.
  creado_por uuid,  -- Quién hizo el hecho. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla asiento_con_su_moneda: UNIQUE (tenant_id, id, moneda_codigo, moneda_decimales)
-- regla asiento_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla asiento_estado_valido: CHECK ((estado = 'activo'::text))
-- regla asiento_no_se_revierte_a_si_mismo: CHECK ((revierte_a_id IS DISTINCT FROM id))
-- regla asiento_pkey: PRIMARY KEY (tenant_id, id)
-- regla asiento_revierte_fkey: FOREIGN KEY (tenant_id, revierte_a_id) REFERENCES contabilidad.asiento(tenant_id, id) ON DELETE RESTRICT
-- regla asiento_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla asiento_tipo_valido: CHECK ((tipo_de_hecho ~ '^[a-z][a-z_]*$'::text))
-- regla asiento_un_hecho_un_asiento: UNIQUE (tenant_id, tipo_de_hecho, hecho_id)
-- regla asiento_un_solo_reverso: UNIQUE (tenant_id, revierte_a_id)
-- regla cuadra: TRIGGER DEFERRABLE INITIALLY DEFERRED
CREATE UNIQUE INDEX asiento_con_su_moneda ON contabilidad.asiento USING btree (tenant_id, id, moneda_codigo, moneda_decimales);
CREATE UNIQUE INDEX asiento_pkey ON contabilidad.asiento USING btree (tenant_id, id);
CREATE UNIQUE INDEX asiento_un_hecho_un_asiento ON contabilidad.asiento USING btree (tenant_id, tipo_de_hecho, hecho_id);
CREATE UNIQUE INDEX asiento_un_solo_reverso ON contabilidad.asiento USING btree (tenant_id, revierte_a_id);
CREATE CONSTRAINT TRIGGER cuadra AFTER INSERT ON contabilidad.asiento DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION contabilidad.revisar_cuadre();
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON contabilidad.asiento FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON contabilidad.asiento FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON contabilidad.asiento FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_contabilidad: INSERT, SELECT

-- tabla contabilidad.cuenta (clase catalogo; seguridad por fila: no): Las cuentas mínimas de cada país, con la fecha desde la que rigen. Las siembra el paquete del país, con la constancia del contador asesor (RNF-CFG-02).
create table contabilidad.cuenta (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  codigo text not null,  -- El código de la cuenta en el plan de cuentas del país.
  vigente_desde date not null,  -- Primer día en que rige, en la fecha del país.
  nombre text not null,  -- El nombre de la cuenta en el plan del país.
  naturaleza text not null,  -- Si su saldo crece por el debe (deudora) o por el haber (acreedora).
  constancia text not null,  -- Quién la confirmó y dónde consta: el contador asesor y su documento.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla cuenta_codigo_valido: CHECK ((codigo ~ '^[A-Za-z0-9][A-Za-z0-9._-]*$'::text))
-- regla cuenta_constancia_presente: CHECK ((btrim(constancia) <> ''::text))
-- regla cuenta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cuenta_naturaleza_valida: CHECK ((naturaleza = ANY (ARRAY['deudora'::text, 'acreedora'::text])))
-- regla cuenta_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla cuenta_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla cuenta_pkey: PRIMARY KEY (pais_codigo, codigo, vigente_desde)
CREATE UNIQUE INDEX cuenta_pkey ON contabilidad.cuenta USING btree (pais_codigo, codigo, vigente_desde);
CREATE TRIGGER identidad BEFORE UPDATE OF pais_codigo, codigo, vigente_desde ON contabilidad.cuenta FOR EACH ROW WHEN (((old.pais_codigo IS DISTINCT FROM new.pais_codigo) OR (old.codigo IS DISTINCT FROM new.codigo) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sin_borrar BEFORE DELETE ON contabilidad.cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON contabilidad.cuenta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_contabilidad: SELECT

-- tabla contabilidad.cuenta_por_clave (clase catalogo; seguridad por fila: no): Qué cuenta corresponde a cada clave en un país, desde una fecha. Una clave junta una parte del hecho y su valor: concepto.gasto, concepto.compra, destino.caja. Así una regla de asiento no nombra cuentas.
create table contabilidad.cuenta_por_clave (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  clave text not null,  -- La parte del hecho y su valor, separadas por un punto (concepto.gasto, destino.caja).
  vigente_desde date not null,  -- Primer día en que rige, en la fecha del país.
  cuenta_codigo text not null,  -- La cuenta del país (contabilidad.cuenta) que rige ese día.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla con_su_cuenta: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla cuenta_por_clave_clave_valida: CHECK ((clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'::text))
-- regla cuenta_por_clave_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cuenta_por_clave_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla cuenta_por_clave_pkey: PRIMARY KEY (pais_codigo, clave, vigente_desde)
CREATE UNIQUE INDEX cuenta_por_clave_pkey ON contabilidad.cuenta_por_clave USING btree (pais_codigo, clave, vigente_desde);
CREATE CONSTRAINT TRIGGER con_su_cuenta AFTER INSERT OR UPDATE ON contabilidad.cuenta_por_clave DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION contabilidad.revisar_cuenta_por_clave();
CREATE TRIGGER identidad BEFORE UPDATE OF pais_codigo, clave, vigente_desde ON contabilidad.cuenta_por_clave FOR EACH ROW WHEN (((old.pais_codigo IS DISTINCT FROM new.pais_codigo) OR (old.clave IS DISTINCT FROM new.clave) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sin_borrar BEFORE DELETE ON contabilidad.cuenta_por_clave FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON contabilidad.cuenta_por_clave FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_contabilidad: SELECT

-- tabla contabilidad.linea_de_asiento (clase libro; seguridad por fila: forzada): Las líneas de cada asiento: una cuenta y un importe, en el debe o en el haber. Al final de la transacción, el debe y el haber de cada asiento son iguales (CV150).
create table contabilidad.linea_de_asiento (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  asiento_id uuid not null,  -- El asiento de la línea.
  cuenta_codigo text not null,  -- La cuenta del país que regía el día del asiento (contabilidad.cuenta). Se guarda el código: una cuenta nueva con fecha no cambia lo asentado.
  debe nucleo.importe not null,  -- El importe en el debe, o 0.
  haber nucleo.importe not null,  -- El importe en el haber, o 0.
  categoria_id uuid,  -- La categoría del hecho en su módulo, si tiene: así una cuenta por categoría llega después como dato. Sin clave foránea: es de otro módulo.
  moneda_codigo text not null,  -- La moneda del asiento: la copia la base.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda (BD-07): los copia la base.
  creado_en timestamp with time zone not null,  -- Cuándo se asentó. Lo pone la base.
  creado_por uuid,  -- Quién hizo el hecho. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla cuadra: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla linea_de_asiento_asiento_fkey: FOREIGN KEY (tenant_id, asiento_id, moneda_codigo, moneda_decimales) REFERENCES contabilidad.asiento(tenant_id, id, moneda_codigo, moneda_decimales) ON DELETE RESTRICT
-- regla linea_de_asiento_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla linea_de_asiento_debe_en_su_moneda: CHECK (((debe)::numeric = round((debe)::numeric, (moneda_decimales)::integer)))
-- regla linea_de_asiento_estado_valido: CHECK ((estado = 'activo'::text))
-- regla linea_de_asiento_haber_en_su_moneda: CHECK (((haber)::numeric = round((haber)::numeric, (moneda_decimales)::integer)))
-- regla linea_de_asiento_moneda_fkey: FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales) ON UPDATE RESTRICT ON DELETE RESTRICT
-- regla linea_de_asiento_pkey: PRIMARY KEY (tenant_id, id)
-- regla linea_de_asiento_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla linea_de_asiento_un_lado: CHECK (((((debe)::numeric > (0)::numeric) AND ((haber)::numeric = (0)::numeric)) OR (((debe)::numeric = (0)::numeric) AND ((haber)::numeric > (0)::numeric))))
CREATE INDEX linea_de_asiento_asiento ON contabilidad.linea_de_asiento USING btree (tenant_id, asiento_id, moneda_codigo, moneda_decimales);
CREATE UNIQUE INDEX linea_de_asiento_pkey ON contabilidad.linea_de_asiento USING btree (tenant_id, id);
CREATE TRIGGER con_la_moneda_del_asiento BEFORE INSERT ON contabilidad.linea_de_asiento FOR EACH ROW EXECUTE FUNCTION contabilidad.moneda_del_asiento();
CREATE TRIGGER con_una_cuenta_que_rige BEFORE INSERT ON contabilidad.linea_de_asiento FOR EACH ROW EXECUTE FUNCTION contabilidad.revisar_cuenta_de_la_linea();
CREATE CONSTRAINT TRIGGER cuadra AFTER INSERT ON contabilidad.linea_de_asiento DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION contabilidad.revisar_cuadre();
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON contabilidad.linea_de_asiento FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON contabilidad.linea_de_asiento FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON contabilidad.linea_de_asiento FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_contabilidad: INSERT, SELECT

-- tabla contabilidad.regla_de_asiento (clase catalogo; seguridad por fila: no): Las líneas que lleva cada tipo de hecho en un país, desde una fecha. Cada línea dice su lado y de qué parte del hecho sale su cuenta: con la parte concepto y un gasto, la cuenta de concepto.gasto. Una regla con fecha nueva rige desde ese día, entera.
create table contabilidad.regla_de_asiento (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  tipo_de_hecho text not null,  -- El hecho que asienta: pago, anulacion_de_pago y los que vengan.
  vigente_desde date not null,  -- Primer día en que rige, en la fecha del país. Rigen juntas todas las líneas de esa fecha.
  orden integer not null,  -- El lugar de la línea en el asiento.
  lado text not null,  -- Debe o haber.
  parte text not null,  -- De qué parte del hecho sale la cuenta (concepto, destino): su valor arma la clave de cuenta_por_clave.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla regla_de_asiento_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla regla_de_asiento_lado_valido: CHECK ((lado = ANY (ARRAY['debe'::text, 'haber'::text])))
-- regla regla_de_asiento_orden_positivo: CHECK ((orden > 0))
-- regla regla_de_asiento_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla regla_de_asiento_parte_valida: CHECK ((parte ~ '^[a-z][a-z_]*$'::text))
-- regla regla_de_asiento_pkey: PRIMARY KEY (pais_codigo, tipo_de_hecho, vigente_desde, orden)
-- regla regla_de_asiento_tipo_valido: CHECK ((tipo_de_hecho ~ '^[a-z][a-z_]*$'::text))
CREATE UNIQUE INDEX regla_de_asiento_pkey ON contabilidad.regla_de_asiento USING btree (pais_codigo, tipo_de_hecho, vigente_desde, orden);
CREATE TRIGGER identidad BEFORE UPDATE OF pais_codigo, tipo_de_hecho, vigente_desde, orden ON contabilidad.regla_de_asiento FOR EACH ROW WHEN (((old.pais_codigo IS DISTINCT FROM new.pais_codigo) OR (old.tipo_de_hecho IS DISTINCT FROM new.tipo_de_hecho) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde) OR (old.orden IS DISTINCT FROM new.orden))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sin_borrar BEFORE DELETE ON contabilidad.regla_de_asiento FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON contabilidad.regla_de_asiento FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_contabilidad: SELECT

-- Asienta un hecho del negocio abierto con la regla de su país que rige en la fecha del hecho: cada línea toma la cuenta de la clave parte.valor (p_partes: {"concepto": "gasto", "destino": "caja"}). Repetirla con el mismo hecho, la misma moneda y el mismo importe devuelve el mismo asiento. Errores: CV090, CV151 (sin regla), CV152 (una clave sin una cuenta que rija), CV154 (el mismo hecho con otra moneda u otro importe), CV155 (moneda que no existe) y, al confirmar, CV150.
-- dueño: coddvisor_puertas_contabilidad; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION contabilidad.contabilizar(p_tipo_de_hecho text, p_hecho_id uuid, p_fecha date, p_moneda text, p_importe nucleo.importe, p_partes jsonb, p_categoria_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pais text;
  v_desde date;
  v_asiento uuid;
  v_decimales smallint;
  v_regla record;
  v_clave text;
  v_cuenta text;
begin
  if v_tenant is null then
    raise exception 'Sin un negocio abierto' using errcode = 'CV090';
  end if;
  -- El mismo hecho, el mismo asiento, si llega con lo mismo.
  select a.id into v_asiento from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.tipo_de_hecho = p_tipo_de_hecho and a.hecho_id = p_hecho_id;
  if found then
    return contabilidad.el_mismo_asiento(v_asiento, p_moneda, p_importe);
  end if;

  select e.pais_codigo into v_pais from nucleo.empresa e
   where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  -- Rige entera la regla de la última fecha que no pasa del hecho.
  select pg_catalog.max(r.vigente_desde) into v_desde from contabilidad.regla_de_asiento r
   where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde <= p_fecha;
  if v_desde is null or not exists (
       select 1 from contabilidad.regla_de_asiento r
        where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde = v_desde
          and r.estado = 'activo') then
    raise exception 'El país % no tiene regla de asiento para % el %', v_pais, p_tipo_de_hecho, p_fecha
      using errcode = 'CV151', detail = p_tipo_de_hecho;
  end if;
  select m.decimales into v_decimales from nucleo.moneda m where m.codigo = p_moneda;
  if not found then
    raise exception 'La moneda % no existe', p_moneda using errcode = 'CV155', detail = p_moneda;
  end if;

  v_asiento := nucleo.uuid_nuevo();
  insert into contabilidad.asiento (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales)
  values (v_tenant, v_asiento, p_tipo_de_hecho, p_hecho_id, p_fecha, p_moneda, v_decimales)
  on conflict (tenant_id, tipo_de_hecho, hecho_id) do nothing;
  if not found then
    -- Otro lo asentó mientras tanto: se devuelve el suyo, si es lo mismo.
    select a.id into v_asiento from contabilidad.asiento a
     where a.tenant_id = v_tenant and a.tipo_de_hecho = p_tipo_de_hecho and a.hecho_id = p_hecho_id;
    return contabilidad.el_mismo_asiento(v_asiento, p_moneda, p_importe);
  end if;

  for v_regla in
    select r.orden, r.lado, r.parte from contabilidad.regla_de_asiento r
     where r.pais_codigo = v_pais and r.tipo_de_hecho = p_tipo_de_hecho and r.vigente_desde = v_desde
       and r.estado = 'activo'
     order by r.orden
  loop
    v_clave := v_regla.parte || '.' || coalesce(p_partes ->> v_regla.parte, '');
    select c.cuenta_codigo into v_cuenta from contabilidad.cuenta_por_clave c
     where c.pais_codigo = v_pais and c.clave = v_clave and c.vigente_desde <= p_fecha
       and c.estado = 'activo'
       and c.vigente_desde = (select pg_catalog.max(c2.vigente_desde) from contabilidad.cuenta_por_clave c2
                               where c2.pais_codigo = v_pais and c2.clave = v_clave and c2.vigente_desde <= p_fecha);
    if v_cuenta is null or not contabilidad.cuenta_rige(v_pais, v_cuenta, p_fecha) then
      raise exception 'La clave % no tiene una cuenta que rija en % el %', v_clave, v_pais, p_fecha
        using errcode = 'CV152', detail = v_clave;
    end if;
    insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber, categoria_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_asiento, v_cuenta,
            case v_regla.lado when 'debe' then p_importe else 0 end,
            case v_regla.lado when 'haber' then p_importe else 0 end,
            p_categoria_id);
  end loop;
  return v_asiento;
end
$function$
;

-- Si la cuenta rige en el país ese día: su última fila hasta ese día está activa.
-- dueño: migrador; la ejecutan: coddvisor_puertas_contabilidad
CREATE OR REPLACE FUNCTION contabilidad.cuenta_rige(p_pais text, p_codigo text, p_fecha date)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce((
    select c.estado = 'activo' from contabilidad.cuenta c
     where c.pais_codigo = p_pais and c.codigo = p_codigo and c.vigente_desde <= p_fecha
     order by c.vigente_desde desc limit 1), false)
$function$
;

-- Devuelve el asiento ya hecho si tiene esa moneda y ese importe en su debe; si no, CV154.
-- dueño: migrador; la ejecutan: coddvisor_puertas_contabilidad
CREATE OR REPLACE FUNCTION contabilidad.el_mismo_asiento(p_asiento uuid, p_moneda text, p_importe nucleo.importe)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not exists (
       select 1 from contabilidad.asiento a
        where a.tenant_id = nucleo.tenant_actual() and a.id = p_asiento and a.moneda_codigo = p_moneda
          and (select pg_catalog.sum(l.debe) from contabilidad.linea_de_asiento l
                where l.tenant_id = a.tenant_id and l.asiento_id = a.id) = p_importe) then
    raise exception 'El hecho ya tiene su asiento, con otra moneda u otro importe'
      using errcode = 'CV154', detail = p_asiento::text;
  end if;
  return p_asiento;
end
$function$
;

-- Copia en la línea la moneda de su asiento antes de guardarla.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION contabilidad.moneda_del_asiento()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  select a.moneda_codigo, a.moneda_decimales into new.moneda_codigo, new.moneda_decimales
    from contabilidad.asiento a
   where a.tenant_id = new.tenant_id and a.id = new.asiento_id;
  return new;
end
$function$
;

-- Guarda el asiento inverso de uno del negocio abierto, enlazado a él y con la fecha del hecho que lo revierte (la anulación): las mismas cuentas, con el debe y el haber cambiados. Repetirla devuelve el mismo reverso. Errores: CV090, CV153 y CV156 (fecha anterior a la del asiento). Si el hecho que revierte ya tiene otro asiento, la base responde 23505: un hecho, un asiento.
-- dueño: coddvisor_puertas_contabilidad; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION contabilidad.revertir(p_asiento_id uuid, p_tipo_de_hecho text, p_hecho_id uuid, p_fecha date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_original contabilidad.asiento;
  v_inverso uuid;
begin
  if v_tenant is null then
    raise exception 'Sin un negocio abierto' using errcode = 'CV090';
  end if;
  select a.* into v_original from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.id = p_asiento_id;
  if not found or v_original.revierte_a_id is not null then
    raise exception 'El asiento no existe en este negocio o ya es un reverso' using errcode = 'CV153';
  end if;
  if p_fecha < v_original.fecha then
    raise exception 'El reverso no puede ser anterior al asiento que revierte' using errcode = 'CV156';
  end if;
  -- Un asiento, un solo reverso: repetirlo devuelve el que ya está.
  select a.id into v_inverso from contabilidad.asiento a
   where a.tenant_id = v_tenant and a.revierte_a_id = p_asiento_id;
  if found then
    return v_inverso;
  end if;

  v_inverso := nucleo.uuid_nuevo();
  insert into contabilidad.asiento
    (tenant_id, id, tipo_de_hecho, hecho_id, fecha, moneda_codigo, moneda_decimales, revierte_a_id)
  values (v_tenant, v_inverso, p_tipo_de_hecho, p_hecho_id, p_fecha,
          v_original.moneda_codigo, v_original.moneda_decimales, p_asiento_id)
  on conflict (tenant_id, revierte_a_id) do nothing;
  if not found then
    select a.id into v_inverso from contabilidad.asiento a
     where a.tenant_id = v_tenant and a.revierte_a_id = p_asiento_id;
    return v_inverso;
  end if;
  insert into contabilidad.linea_de_asiento (tenant_id, id, asiento_id, cuenta_codigo, debe, haber, categoria_id)
  select v_tenant, nucleo.uuid_nuevo(), v_inverso, l.cuenta_codigo, l.haber, l.debe, l.categoria_id
    from contabilidad.linea_de_asiento l
   where l.tenant_id = v_tenant and l.asiento_id = p_asiento_id;
  return v_inverso;
end
$function$
;

-- Al final de la transacción, frena un asiento sin líneas o cuyo debe y haber no son iguales (CV150).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION contabilidad.revisar_cuadre()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_asiento uuid;
  v_debe numeric;
  v_haber numeric;
  v_lineas integer;
begin
  -- Cada tabla tiene su columna: plpgsql no deja nombrar la de la otra.
  if tg_table_name = 'asiento' then
    v_asiento := new.id;
  else
    v_asiento := new.asiento_id;
  end if;
  select coalesce(pg_catalog.sum(l.debe), 0), coalesce(pg_catalog.sum(l.haber), 0), pg_catalog.count(*)
    into v_debe, v_haber, v_lineas
    from contabilidad.linea_de_asiento l
   where l.tenant_id = new.tenant_id and l.asiento_id = v_asiento;
  if v_lineas = 0 or v_debe <> v_haber then
    raise exception 'El asiento no cuadra: debe %, haber %', v_debe, v_haber
      using errcode = 'CV150', detail = v_asiento::text;
  end if;
  return null;
end
$function$
;

-- Frena una línea cuya cuenta no rige en el país del negocio el día de su asiento (CV152).
-- dueño: coddvisor_puertas_contabilidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION contabilidad.revisar_cuenta_de_la_linea()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pais text;
  v_fecha date;
begin
  -- Sin un negocio abierto solo escribe aquí quien se salta la seguridad por
  -- fila (el dueño de la base): los roles del sistema siempre tienen uno.
  if nucleo.tenant_actual() is null then
    return new;
  end if;
  select a.fecha into v_fecha from contabilidad.asiento a
   where a.tenant_id = new.tenant_id and a.id = new.asiento_id;
  select e.pais_codigo into v_pais from nucleo.empresa e
   where e.tenant_id = new.tenant_id and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_fecha is null or not contabilidad.cuenta_rige(v_pais, new.cuenta_codigo, v_fecha) then
    raise exception 'La cuenta % no rige en % el %', new.cuenta_codigo, v_pais, v_fecha
      using errcode = 'CV152', detail = new.cuenta_codigo;
  end if;
  return new;
end
$function$
;

-- Al final de la transacción, frena una clave cuya cuenta no rige en su país el día que la clave empieza a regir (23503).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION contabilidad.revisar_cuenta_por_clave()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not contabilidad.cuenta_rige(new.pais_codigo, new.cuenta_codigo, new.vigente_desde) then
    raise exception 'La cuenta % no rige en % el %', new.cuenta_codigo, new.pais_codigo, new.vigente_desde
      using errcode = '23503';
  end if;
  return null;
end
$function$
;
