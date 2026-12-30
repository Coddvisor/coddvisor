-- La foto del esquema nucleo: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema nucleo: El núcleo: lo que comparten todos los módulos (el dinero, el registro de tablas, los catálogos globales). No conoce módulos, países ni rubros.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_padron: USAGE, coddvisor_puertas_configuracion: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_nucleo: USAGE, coddvisor_puertas_tesoreria: USAGE, coddvisor_trabajos: USAGE

-- dominio importe: Un monto de dinero exacto, hasta 4 decimales (ESCALA_DE_LA_BASE), dentro del tope del Dinero del núcleo. Rechaza lo que no cabe; nunca redondea. Siempre va con moneda_codigo y moneda_decimales en su tabla.
create domain nucleo.importe as numeric
  constraint importe_exacto CHECK (((VALUE <> 'NaN'::numeric) AND ((VALUE >= '-922337203685477.5807'::numeric) AND (VALUE <= 922337203685477.5807)) AND (scale(VALUE) <= 4)));

-- tabla nucleo.division_territorial (clase catalogo; seguridad por fila: no): Los distritos de cada país (el ubigeo en el Perú), con su nombre a la vista y los nombres con que la gente los conoce. Igual para todos los negocios; lo siembra el paquete del país y solo lo cambia una migración. Un código retirado queda inactivo, nunca se borra: los locales que ya lo tienen lo conservan.
create table nucleo.division_territorial (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  codigo text not null,  -- El código oficial del distrito en su país (el ubigeo en el Perú). Es lo que guarda el local.
  nombre text not null,  -- El nombre del distrito solo: «Miraflores». Puede repetirse en otra provincia.
  nombre_a_la_vista text not null,  -- Cómo se muestra y se guarda en el local: «Miraflores, Lima». No se repite entre los activos de un país.
  otros_nombres text[] not null default '{}'::text[],  -- Los nombres con que la gente conoce el lugar y que la búsqueda también entiende: «Gamarra» para La Victoria.
  fuente text not null,  -- De dónde sale la fila: la lista oficial y quién la publica.
  fecha_de_la_fuente date not null,  -- La fecha de la lista oficial de la que salió la fila.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró la fila al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla division_territorial_codigo_presente: CHECK ((btrim(codigo) <> ''::text))
-- regla division_territorial_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla division_territorial_fuente_presente: CHECK ((btrim(fuente) <> ''::text))
-- regla division_territorial_nombre_a_la_vista_presente: CHECK ((btrim(nombre_a_la_vista) <> ''::text))
-- regla division_territorial_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla division_territorial_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla division_territorial_pkey: PRIMARY KEY (pais_codigo, codigo)
CREATE UNIQUE INDEX division_territorial_nombre_a_la_vista_unico ON nucleo.division_territorial USING btree (pais_codigo, lower(nombre_a_la_vista)) WHERE (estado = 'activo'::text);
CREATE UNIQUE INDEX division_territorial_pkey ON nucleo.division_territorial USING btree (pais_codigo, codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON nucleo.division_territorial FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON nucleo.division_territorial FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla nucleo.empresa (clase negocio; seguridad por fila: forzada): La empresa del negocio, con su identificador tributario y su país. Cómo se valida el identificador lo dice el paquete del país, no el núcleo.
create table nucleo.empresa (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  identificador_tributario text not null (estadísticas 0),  -- [personal] El identificador tributario (el RUC en el Perú), tal como lo valida el paquete del país. El de una persona natural lleva su documento de identidad.
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  razon_social text (estadísticas 0),  -- [personal] La razón social que da la consulta del identificador. En una persona natural es su nombre. Vacía hasta consultarla.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- La cuenta que la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- La cuenta que la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  razon_social_mirada_en timestamp with time zone  -- Cuándo se anotó la razón social de la consulta del país: la primera vez que se miró este identificador, o la última en que cambió. Con razon_social vacía, se miró y no se pudo leer. Vacía hasta la primera mirada.
);
-- regla empresa_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla empresa_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla empresa_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla empresa_identificador_presente: CHECK ((btrim(identificador_tributario) <> ''::text))
-- regla empresa_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla empresa_pkey: PRIMARY KEY (tenant_id, id)
-- regla empresa_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
CREATE UNIQUE INDEX empresa_pkey ON nucleo.empresa USING btree (tenant_id, id);
CREATE UNIQUE INDEX empresa_un_negocio_por_identificador ON nucleo.empresa USING btree (pais_codigo, identificador_tributario) WHERE (estado = 'activo'::text);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON nucleo.empresa FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON nucleo.empresa FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON nucleo.empresa FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON nucleo.empresa FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_nucleo: SELECT
-- permisos de coddvisor_puertas_identidad sobre identificador_tributario: UPDATE
-- permisos de coddvisor_puertas_identidad sobre razon_social: UPDATE
-- permisos de coddvisor_puertas_identidad sobre razon_social_mirada_en: UPDATE
-- permisos de coddvisor_puertas_nucleo sobre razon_social: UPDATE
-- permisos de coddvisor_puertas_nucleo sobre razon_social_mirada_en: UPDATE
-- permisos de coddvisor_puertas_tesoreria sobre creado_en: SELECT
-- permisos de coddvisor_puertas_tesoreria sobre estado: SELECT
-- permisos de coddvisor_puertas_tesoreria sobre id: SELECT
-- permisos de coddvisor_puertas_tesoreria sobre pais_codigo: SELECT
-- permisos de coddvisor_puertas_tesoreria sobre tenant_id: SELECT

-- tabla nucleo.establecimiento (clase negocio; seguridad por fila: forzada): Cada local (sede) del negocio: su dirección, su división territorial y su zona horaria. En Talento se llama «local».
create table nucleo.establecimiento (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  empresa_id uuid not null,  -- La empresa a la que pertenece.
  nombre text (estadísticas 0),  -- [personal] El nombre con que el dueño reconoce el local. El de una microempresa suele llevar el nombre de su dueña. Lo ven la persona citada a una entrevista en el local y el equipo que revisa la dirección; lo público no lo muestra. Vacío solo en un local olvidado.
  direccion text (estadísticas 0),  -- [personal] La dirección exacta. Nunca sale en lo público: el local de una microempresa suele ser la casa de la persona. Vacía solo en un local olvidado.
  division_territorial text (estadísticas 0),  -- [personal] El código de su división territorial (el ubigeo en el Perú), si se eligió del catálogo del paquete del país. Vacío mientras ese catálogo no llega (R2). Junto con la dirección, dice dónde vive la persona.
  zona_horaria text not null,  -- La zona horaria IANA del local: de ella sale el día de cada hecho.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- La cuenta que lo creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- La cuenta que lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  distrito text (estadísticas 0),  -- [personal] El nombre de su distrito, como lo escribe el dueño. Lo público muestra el distrito, nunca la dirección. Junto con la dirección, dice dónde vive la persona.
  olvidado_en timestamp with time zone  -- Cuándo se olvidó el local: su única persona pidió que la olviden y borró la dirección (RF-TAL-16). Con esta fecha, el nombre, la dirección, el distrito y su código están vacíos y el local está eliminado; sin ella, ninguno falta. No se quita.
);
-- regla establecimiento_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla establecimiento_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla establecimiento_direccion_presente: CHECK (((olvidado_en IS NOT NULL) OR (direccion IS NOT NULL)))
-- regla establecimiento_distrito_presente: CHECK (((distrito IS NULL) OR (btrim(distrito) <> ''::text)))
-- regla establecimiento_division_territorial_presente: CHECK (((division_territorial IS NULL) OR (btrim(division_territorial) <> ''::text)))
-- regla establecimiento_empresa_fkey: FOREIGN KEY (tenant_id, empresa_id) REFERENCES nucleo.empresa(tenant_id, id) ON DELETE RESTRICT
-- regla establecimiento_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla establecimiento_lugar_presente: CHECK (((olvidado_en IS NOT NULL) OR (distrito IS NOT NULL) OR (division_territorial IS NOT NULL)))
-- regla establecimiento_nombre_presente: CHECK (((olvidado_en IS NOT NULL) OR ((nombre IS NOT NULL) AND (btrim(nombre) <> ''::text))))
-- regla establecimiento_olvido: CHECK (((olvidado_en IS NULL) OR ((nombre IS NULL) AND (direccion IS NULL) AND (distrito IS NULL) AND (division_territorial IS NULL) AND (estado = 'eliminado'::text))))
-- regla establecimiento_pkey: PRIMARY KEY (tenant_id, id)
CREATE INDEX establecimiento_empresa ON nucleo.establecimiento USING btree (tenant_id, empresa_id);
CREATE UNIQUE INDEX establecimiento_nombre_unico ON nucleo.establecimiento USING btree (tenant_id, nucleo.nombre_para_comparar(nombre)) WHERE (estado = 'activo'::text);
CREATE UNIQUE INDEX establecimiento_pkey ON nucleo.establecimiento USING btree (tenant_id, id);
CREATE TRIGGER cita_antes_de_mover BEFORE UPDATE OF direccion, distrito, division_territorial ON nucleo.establecimiento FOR EACH ROW WHEN ((new.olvidado_en IS NULL)) EXECUTE FUNCTION empleo.cita_antes_de_mover_el_local();
CREATE TRIGGER distrito_de_la_lista BEFORE INSERT OR UPDATE OF division_territorial, distrito ON nucleo.establecimiento FOR EACH ROW EXECUTE FUNCTION nucleo.distrito_de_la_lista();
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON nucleo.establecimiento FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER olvidado_en_talento AFTER UPDATE OF olvidado_en ON nucleo.establecimiento FOR EACH ROW WHEN (((old.olvidado_en IS NULL) AND (new.olvidado_en IS NOT NULL))) EXECUTE FUNCTION empleo.al_olvidar_un_local();
CREATE TRIGGER olvidado_no_cambia BEFORE UPDATE ON nucleo.establecimiento FOR EACH ROW WHEN ((old.olvidado_en IS NOT NULL)) EXECUTE FUNCTION nucleo.local_olvidado_no_cambia();
CREATE TRIGGER olvidado_sin_rastro AFTER UPDATE OF olvidado_en ON nucleo.establecimiento FOR EACH ROW WHEN (((old.olvidado_en IS NULL) AND (new.olvidado_en IS NOT NULL))) EXECUTE FUNCTION empleo.vaciar_lo_del_local();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON nucleo.establecimiento FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON nucleo.establecimiento FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON nucleo.establecimiento FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER zona_horaria BEFORE INSERT OR UPDATE OF zona_horaria ON nucleo.establecimiento FOR EACH ROW EXECUTE FUNCTION nucleo.revisar_zona_horaria();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre version: UPDATE
-- permisos de coddvisor_puertas_identidad sobre direccion: UPDATE
-- permisos de coddvisor_puertas_identidad sobre distrito: UPDATE
-- permisos de coddvisor_puertas_identidad sobre division_territorial: UPDATE
-- permisos de coddvisor_puertas_identidad sobre estado: UPDATE
-- permisos de coddvisor_puertas_identidad sobre nombre: UPDATE
-- permisos de coddvisor_puertas_identidad sobre olvidado_en: UPDATE

-- tabla nucleo.moneda (clase catalogo; seguridad por fila: no): Las monedas con sus decimales. Igual para todos los negocios; solo la cambia una migración. Los decimales de una moneda en uso no cambian: lo impide la clave de cada tabla con importes.
create table nucleo.moneda (
  codigo text not null,  -- Código ISO 4217 de tres letras.
  simbolo text not null,  -- El símbolo con que se muestra un monto.
  decimales smallint not null,  -- Cuántos decimales tiene la moneda, de 0 a 4 (el 4 es ESCALA_DE_LA_BASE). Mientras ninguna fila la usa se puede corregir; desde el primer uso, no.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró la moneda al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla moneda_codigo_decimales_key: UNIQUE (codigo, decimales)
-- regla moneda_codigo_valido: CHECK ((codigo ~ '^[A-Z]{3}$'::text))
-- regla moneda_decimales_validos: CHECK (((decimales >= 0) AND (decimales <= 4)))
-- regla moneda_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla moneda_pkey: PRIMARY KEY (codigo)
-- regla moneda_simbolo_presente: CHECK ((btrim(simbolo) <> ''::text))
CREATE UNIQUE INDEX moneda_codigo_decimales_key ON nucleo.moneda USING btree (codigo, decimales);
CREATE UNIQUE INDEX moneda_pkey ON nucleo.moneda USING btree (codigo);
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla nucleo.parametro_legal (clase catalogo; seguridad por fila: no): Los valores que fija la ley de cada país, con la norma que los sustenta y la fecha desde la que rigen. Se consultan con la fecha del hecho, nunca con hoy. Los siembra el paquete del país.
create table nucleo.parametro_legal (
  pais_codigo text not null,  -- El país cuya ley fija el valor, en ISO 3166-1 de dos letras.
  clave text not null,  -- El nombre del parámetro, en minúsculas y con puntos: area.concepto (por ejemplo, laboral.sueldo_minimo.mensual).
  vigente_desde date not null,  -- Primer día en que rige, en la fecha del país. Rige hasta el día anterior a la fila siguiente de la misma clave.
  tipo text not null,  -- Cómo se lee el valor: importe (con su moneda), fraccion (numerador/denominador, exacta), entero o texto.
  valor text not null,  -- El valor escrito como texto, para no perder decimales.
  moneda_codigo text,  -- La moneda del valor cuando es un importe.
  norma_fuente text not null,  -- La norma que fija el valor, por ejemplo el decreto y su número.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se cargó la fila.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla parametro_legal_clave_valida: CHECK ((clave ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'::text))
-- regla parametro_legal_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla parametro_legal_importe_con_moneda: CHECK (((tipo = 'importe'::text) = (moneda_codigo IS NOT NULL)))
-- regla parametro_legal_moneda_fkey: FOREIGN KEY (moneda_codigo) REFERENCES nucleo.moneda(codigo) ON DELETE RESTRICT
-- regla parametro_legal_norma_presente: CHECK ((btrim(norma_fuente) <> ''::text))
-- regla parametro_legal_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla parametro_legal_pkey: PRIMARY KEY (pais_codigo, clave, vigente_desde)
-- regla parametro_legal_tipo_valido: CHECK ((tipo = ANY (ARRAY['importe'::text, 'fraccion'::text, 'entero'::text, 'texto'::text])))
-- regla parametro_legal_valor_segun_tipo: CHECK ((((tipo = 'importe'::text) AND (valor ~ '^[0-9]+(\.[0-9]{1,4})?$'::text)) OR ((tipo = 'fraccion'::text) AND (valor ~ '^[1-9][0-9]*/[1-9][0-9]*$'::text)) OR ((tipo = 'entero'::text) AND (valor ~ '^-?[0-9]+$'::text)) OR (tipo = 'texto'::text)))
CREATE UNIQUE INDEX parametro_legal_pkey ON nucleo.parametro_legal USING btree (pais_codigo, clave, vigente_desde);
CREATE TRIGGER sin_borrar BEFORE DELETE ON nucleo.parametro_legal FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON nucleo.parametro_legal FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT
-- permisos de coddvisor_puertas_nucleo: SELECT

-- tabla nucleo.tabla_registrada (clase control; seguridad por fila: no): Cada tabla del sistema con su clase. Solo se anexa. De aquí leen las herramientas; ninguna lista de tablas se escribe a mano.
create table nucleo.tabla_registrada (
  esquema text not null,  -- El esquema de la tabla: el de su módulo.
  tabla text not null,  -- El nombre de la tabla, único en todo el sistema.
  clase text not null,  -- raiz, negocio, libro, custodia, catalogo, control, comun o persona (02, «Las siete clases» y «La octava clase»). Decide aislamiento, permisos, sellos y candados.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se registró.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla tabla_registrada_clase_valida: CHECK ((clase = ANY (ARRAY['raiz'::text, 'negocio'::text, 'libro'::text, 'custodia'::text, 'catalogo'::text, 'control'::text, 'comun'::text, 'persona'::text])))
-- regla tabla_registrada_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla tabla_registrada_pkey: PRIMARY KEY (esquema, tabla)
CREATE UNIQUE INDEX tabla_registrada_pkey ON nucleo.tabla_registrada USING btree (esquema, tabla);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON nucleo.tabla_registrada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON nucleo.tabla_registrada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
-- permisos: solo su dueño

-- tabla nucleo.tenant (clase raiz; seguridad por fila: forzada): El negocio: la raíz de todo lo que es de un cliente. Nace con su empresa, su local y su dueño principal (identidad.abrir_negocio).
create table nucleo.tenant (
  id uuid not null,  -- UUIDv7. Es el tenant_id de todas las tablas del negocio.
  nombre text not null (estadísticas 0),  -- [personal] El nombre con que el dueño reconoce su negocio. En una persona natural suele ser el suyo.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- La cuenta que lo abrió. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- La cuenta que lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla sin_principal: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla sin_principal_al_cambiar: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla tenant_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla tenant_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla tenant_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla tenant_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla tenant_pkey: PRIMARY KEY (id)
CREATE UNIQUE INDEX tenant_pkey ON nucleo.tenant USING btree (id);
CREATE TRIGGER identidad BEFORE UPDATE OF id ON nucleo.tenant FOR EACH ROW WHEN ((old.id IS DISTINCT FROM new.id)) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON nucleo.tenant FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON nucleo.tenant FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE CONSTRAINT TRIGGER sin_principal AFTER INSERT ON nucleo.tenant DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.revisar_principal();
CREATE CONSTRAINT TRIGGER sin_principal_al_cambiar AFTER UPDATE OF estado ON nucleo.tenant DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.revisar_principal();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON nucleo.tenant FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_nucleo: SELECT
-- permisos de coddvisor_puertas_identidad sobre nombre: UPDATE

-- Abre la puerta firmada del negocio firmado en la transacción, firmada junto con ese contexto: mientras está abierta y siga firmado el mismo contexto, la puerta ve en las tablas de la persona solo las filas de ese negocio. Sin negocio firmado, CV098. Solo la abren las puertas definer de los módulos, que la cierran antes de devolver. La aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.abrir_puerta(p_puerta text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid := nucleo.tenant_actual();
  v_texto text;
begin
  if p_puerta is null or p_puerta !~ '^[a-z][a-z_]*\.[a-z][a-z_]*$' then
    raise exception 'Una puerta se nombra modulo.puerta' using errcode = '22023';
  end if;
  if v_negocio is null then
    raise exception 'La puerta % es de un negocio y no hay un negocio firmado', p_puerta using errcode = 'CV098';
  end if;
  v_texto := p_puerta || '|del_negocio|' || v_negocio::text || '|' || nucleo.marca_de_transaccion();
  -- Firmada junto con el contexto de ahora, que tenant_actual acaba de comprobar.
  perform pg_catalog.set_config('coddvisor.puerta', v_texto || '|' || nucleo.firma_del_contexto(
    v_texto || '|' || pg_catalog.current_setting('coddvisor.contexto', true)), true);
end
$function$
;

-- Abre la puerta firmada sin negocio: mientras está abierta, la puerta ve todas las filas de las tablas de la persona. Solo la abren las puertas de la lista APERTURAS_SIN_NEGOCIO del revisor (retirar, olvidar, anonimizar, el trabajo que revisa el RUC, las cifras del equipo, que solo suman, la que reconoce el op_id de un pedido ya olvidado y, al restaurar una copia, volver a olvidar y la que dice qué falta), que la cierran antes de devolver. No depende del contexto: vale aunque la puerta vuelva a firmar otro.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.abrir_puerta_sin_negocio(p_puerta text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text;
begin
  if p_puerta is null or p_puerta !~ '^[a-z][a-z_]*\.[a-z][a-z_]*$' then
    raise exception 'Una puerta se nombra modulo.puerta' using errcode = '22023';
  end if;
  v_texto := p_puerta || '|sin_negocio||' || nucleo.marca_de_transaccion();
  perform pg_catalog.set_config('coddvisor.puerta', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$function$
;

-- Quién actúa en la transacción: la cuenta que abrió el portero. De aquí salen creado_por y actualizado_por.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_configuracion, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_nucleo, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION nucleo.actor_actual()
 RETURNS uuid
 LANGUAGE sql
 STABLE PARALLEL RESTRICTED
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select (nucleo.contexto_firmado()).cuenta $function$
;

-- Guarda la razón social de una empresa del negocio abierto y cuándo se miró; null es que se buscó y no se pudo leer. Solo si su identificador sigue siendo ese y nadie la está cambiando: si no, dice que no. De quién es el identificador lo revisa quien la llama.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.anotar_razon_social(p_empresa uuid, p_identificador text, p_razon text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Si alguien está cambiando la empresa la salta: la corrección gana, y
  -- esperarla con otras filas ya tomadas podría trabar las dos y perder el
  -- padrón del día. Le toca en la carga siguiente.
  update nucleo.empresa set razon_social = p_razon, razon_social_mirada_en = pg_catalog.now()
    where tenant_id = nucleo.tenant_actual() and id = (
      select e.id from nucleo.empresa e
       where e.tenant_id = nucleo.tenant_actual() and e.id = p_empresa and e.estado = 'activo'
         and e.identificador_tributario = p_identificador
       for no key update skip locked);
  return found;
end
$function$
;

-- Cierra la puerta firmada. La llaman las puertas definer antes de devolver; si una falla, la transacción o su punto de guardado deshacen la apertura.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.cerrar_puerta()
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.set_config('coddvisor.puerta', '', true); $function$
;

-- El negocio y la cuenta de la transacción, si su firma cuadra con esta conexión, esta transacción y el sistema firmado. Si no, los dos vacíos: falla cerrado.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_configuracion, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION nucleo.contexto_firmado(OUT tenant uuid, OUT cuenta uuid)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto text := pg_catalog.current_setting('coddvisor.contexto', true);
  v_partes text[];
  v_texto text;
begin
  if v_contexto is null or v_contexto = '' then
    return;
  end if;
  v_partes := pg_catalog.string_to_array(v_contexto, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 then
    return;
  end if;
  -- De esta conexión y de esta transacción: copiado de otra, no vale.
  if v_partes[3] is distinct from nucleo.marca_de_transaccion() then
    return;
  end if;
  v_texto := pg_catalog.array_to_string(v_partes[1:3], '|');
  if nucleo.firma_del_contexto(v_texto || '|' || coalesce(pg_catalog.current_setting('coddvisor.sistema', true), ''))
     is distinct from v_partes[4] then
    return;
  end if;
  tenant := nullif(v_partes[1], '')::uuid;
  cuenta := nullif(v_partes[2], '')::uuid;
end
$function$
;

-- Dice si un tipo es nucleo.importe o lo lleva dentro (dominio, arreglo o tipo compuesto). La usan poner_moneda y el verificador.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.contiene_importe(p_tipo oid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    with recursive tipos(oid) as (
      select p_tipo
      union
      select x.siguiente
      from tipos
      join pg_catalog.pg_type t on t.oid = tipos.oid
      cross join lateral (
        select t.typbasetype as siguiente where t.typbasetype <> 0
        union all select t.typelem where t.typelem <> 0 and t.typlen = -1
        union all select a.atttypid from pg_catalog.pg_attribute a
          where t.typrelid <> 0 and a.attrelid = t.typrelid and a.attnum > 0 and not a.attisdropped
      ) x
    )
    select exists (select 1 from tipos where oid = 'nucleo.importe'::pg_catalog.regtype)
  $function$
;

-- La cuenta de la transacción, que abrió el portero (abrir_persona o abrir_negocio). Sin cuenta abierta, NULL.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_configuracion, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_nucleo, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION nucleo.cuenta_actual()
 RETURNS uuid
 LANGUAGE sql
 STABLE PARALLEL RESTRICTED
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select (nucleo.contexto_firmado()).cuenta $function$
;

-- El disparador del local: si su país tiene lista y el local elige o cambia su código de distrito, el código debe estar activo en la lista (CV192) y el distrito queda como lo dice la lista, «Distrito, Provincia». Si solo cambia el distrito de un local con código, vuelve el de la lista, aunque el código ya se haya retirado (RF-TAL-32).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.distrito_de_la_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pais text;
  v_nombre text;
begin
  if new.division_territorial is null
     or (tg_op = 'UPDATE'
         and new.division_territorial is not distinct from old.division_territorial
         and new.distrito is not distinct from old.distrito) then
    return new;
  end if;
  -- strict: si quien escribe no viera la empresa, falla en vez de dejar pasar un código sin revisarlo.
  select e.pais_codigo into strict v_pais from nucleo.empresa e
    where e.tenant_id = new.tenant_id and e.id = new.empresa_id;
  -- Un país sin lista todavía: el local se abre como hoy, con lo que escribió.
  if not exists (select 1 from nucleo.division_territorial d
                 where d.pais_codigo = v_pais and d.estado = 'activo') then
    return new;
  end if;
  -- Un código nuevo tiene que estar activo. El que el local ya tenía puede
  -- haberse retirado después: lo conserva, con el nombre que le da la lista.
  select d.nombre_a_la_vista into v_nombre from nucleo.division_territorial d
    where d.pais_codigo = v_pais and d.codigo = new.division_territorial
      and (d.estado = 'activo'
           or (tg_op = 'UPDATE' and d.estado = 'inactivo'
               and new.division_territorial is not distinct from old.division_territorial));
  if v_nombre is null then
    raise exception 'El distrito % no está en la lista de su país', new.division_territorial
      using errcode = 'CV192';
  end if;
  new.distrito := v_nombre;
  return new;
end
$function$
;

-- La persona del equipo de Coddvisor que abrió el portero en esta transacción, con el código de su app o con una entrada que abre alguna parte. No dice qué puede: cada función pregunta su parte con identidad.equipo_puede. Sin persona abierta, NULL: falla cerrado.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app, coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.equipo_actual()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return null;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 or v_partes[2] <> 'equipo'
     or v_partes[3] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:3], '|')) is distinct from v_partes[4] then
    return null;
  end if;
  -- La persona del equipo es la misma cuenta que abrió el portero.
  if nullif(v_partes[1], '')::uuid is distinct from nucleo.cuenta_actual() then
    return null;
  end if;
  return nullif(v_partes[1], '')::uuid;
end
$function$
;

-- El sistema en que abrió el portero a la persona del equipo en esta transacción. Sin persona abierta o con la firma rota, NULL: falla cerrado.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app, coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.equipo_sistema_actual()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo_sistema', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return null;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 5 or v_partes[2] <> 'equipo_sistema'
     or v_partes[4] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|')) is distinct from v_partes[5] then
    return null;
  end if;
  -- El sistema vale solo para la persona del equipo que abrió el portero.
  if nullif(v_partes[1], '')::uuid is distinct from nucleo.equipo_actual() then
    return null;
  end if;
  return nullif(v_partes[3], '');
end
$function$
;

-- La firma de un contexto con el secreto de la base. Solo la usan las funciones del contexto; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.firma_del_contexto(p_texto text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(s.valor || '|' || p_texto, 'UTF8')), 'hex')
    from control.secreto_del_portero s
    where s.estado = 'activo'
  $function$
;

-- Fija el negocio y la cuenta de la transacción en curso, firmados junto con el sistema firmado. Solo la llama el portero, después de revisar su llave y la membresía; la aplicación no la ejecuta. En una transacción que el portero abrió con la llave de un sistema que pide acceso, un negocio que no lo tiene no se firma (CV148): ninguna puerta lo deja abierto. Vaciar o cambiar después el sistema firmado deja sin valor el contexto.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.firmar_contexto(p_tenant uuid, p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text;
  v_sistema text;
begin
  if p_tenant is not null then
    v_sistema := nucleo.sistema_firmado();
    if v_sistema is not null and not nucleo.negocio_con_el_sistema(p_tenant, v_sistema) then
      raise exception 'Con la llave del sistema % no se abre un negocio que no lo tiene', v_sistema using errcode = 'CV148';
    end if;
  end if;
  v_texto := coalesce(p_tenant::text, '') || '|' || coalesce(p_cuenta::text, '') || '|'
    || nucleo.marca_de_transaccion();
  perform pg_catalog.set_config('coddvisor.contexto', v_texto || '|' || nucleo.firma_del_contexto(
    v_texto || '|' || coalesce(pg_catalog.current_setting('coddvisor.sistema', true), '')), true);
end
$function$
;

-- Fija la persona del equipo de Coddvisor de la transacción, firmada. Solo la llama portero.abrir_equipo; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.firmar_equipo(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$function$
;

-- Fija el sistema en que se abrió a la persona del equipo, firmado con ella y con la transacción. Solo la llama portero.abrir_equipo_de; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.firmar_equipo_de(p_cuenta uuid, p_sistema text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo_sistema|' || coalesce(p_sistema, '') || '|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo_sistema', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$function$
;

-- Fija qué partes del panel abrió el portero a la persona del equipo, firmadas con ella y con la transacción: todas («*») o solo las de la lista. Solo la llama portero.abrir_equipo_de; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.firmar_partes_del_equipo(p_cuenta uuid, p_todas boolean, p_partes text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text := coalesce(p_cuenta::text, '') || '|equipo_partes|'
    || case when p_todas then '*' else coalesce(pg_catalog.array_to_string(p_partes, ','), '') end
    || '|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.equipo_partes', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$function$
;

-- Fija el sistema de la llave con que el portero abrió la transacción, firmado con ella. Solo la llama el portero; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.firmar_sistema(p_sistema text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text := coalesce(p_sistema, '') || '|sistema|' || nucleo.marca_de_transaccion();
begin
  perform pg_catalog.set_config('coddvisor.sistema', v_texto || '|' || nucleo.firma_del_contexto(v_texto), true);
end
$function$
;

-- Si hay algo escrito en la puerta de esta transacción, valga o no. Con algo escrito, lo propio de la persona no se ve: una puerta abierta y no cerrada no le deja ver nada a la aplicación, y quien usa una puerta del negocio actúa como el negocio, no como persona.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.hay_puerta()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(pg_catalog.current_setting('coddvisor.puerta', true), '') <> ''
$function$
;

-- El negocio que dice la puerta abierta en esta transacción, si es de esa clase (del_negocio o sin_negocio) y su marca y su firma, junto con lo que la ata (el contexto firmado, para la del negocio), cuadran: el negocio, o vacío para la puerta sin negocio. Si no, NULL: falla cerrado. Solo la usan puerta_sin_negocio y negocio_de_la_puerta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.leer_puerta(p_clase text, p_atada text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_partes text[] := pg_catalog.string_to_array(pg_catalog.current_setting('coddvisor.puerta', true), '|');
begin
  if coalesce(pg_catalog.array_length(v_partes, 1), 0) <> 5 or v_partes[2] is distinct from p_clase then
    return null;
  end if;
  -- De esta conexión y de esta transacción: copiada de otra, no vale.
  if v_partes[4] is distinct from nucleo.marca_de_transaccion() then
    return null;
  end if;
  if nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|') || coalesce('|' || p_atada, ''))
     is distinct from v_partes[5] then
    return null;
  end if;
  return v_partes[3];
end
$function$
;

-- Frena (CV004) todo cambio en un local olvidado: ni quitarle su fecha, ni volver a llenarlo, ni reactivarlo (RF-TAL-16, RF-TAL-32).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.local_olvidado_no_cambia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (new.empresa_id, new.nombre, new.direccion, new.distrito, new.division_territorial, new.zona_horaria, new.estado,
      new.olvidado_en)
     is distinct from
     (old.empresa_id, old.nombre, old.direccion, old.distrito, old.division_territorial, old.zona_horaria, old.estado,
      old.olvidado_en) then
    raise exception 'Un local olvidado no cambia: para volver a tener uno, el negocio suma otro' using errcode = 'CV004';
  end if;
  return new;
end
$function$
;

-- Qué transacción es esta: la conexión, su identificador virtual (que no se repite dentro de la conexión) y cuándo empezó. Un contexto firmado vale solo en la transacción que lo firmó.
-- dueño: migrador; la ejecutan: coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION nucleo.marca_de_transaccion()
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.pg_backend_pid()::text || ':'
      || coalesce((select l.virtualxid from pg_catalog.pg_locks l
                   where l.locktype = 'virtualxid' and l.pid = pg_catalog.pg_backend_pid() and l.granted
                   limit 1), '') || ':'
      || pg_catalog.date_part('epoch', pg_catalog.transaction_timestamp())::text
  $function$
;

-- Si el negocio tiene en este momento (la hora del reloj, no la de la transacción) ese sistema. Un sistema que no pide acceso (Talento) lo tiene todo negocio; uno que no está en el catálogo o está inactivo, ninguno: falla cerrado.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.negocio_con_el_sistema(p_negocio uuid, p_sistema text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    -- Un sistema que no pide acceso lo tiene todo negocio; uno que no está en
    -- el catálogo, o está inactivo, ninguno.
    select coalesce((
      select case
        when not s.requiere_acceso then true
        else exists (select 1 from control.sistema_del_negocio n
                      where n.negocio_id = p_negocio and n.sistema_codigo = s.codigo and n.estado = 'activo'
                        and n.vigente_desde <= pg_catalog.clock_timestamp()
                        and (n.vigente_hasta is null or pg_catalog.clock_timestamp() < n.vigente_hasta))
      end
      from control.sistema_del_equipo s
     where s.codigo = p_sistema and s.estado = 'activo'), false)
  $function$
;

-- El negocio para el que una puerta abrió la puerta firmada en esta transacción, mientras siga firmado el mismo contexto. Si no, NULL: falla cerrado. La usa la política puerta_del_negocio de las tablas de la persona.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.negocio_de_la_puerta()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select nucleo.leer_puerta('del_negocio', coalesce(pg_catalog.current_setting('coddvisor.contexto', true), ''))::uuid
$function$
;

-- Un nombre como se compara con otro: en minúsculas, con la tilde de una sola forma, sin letras que no se ven y con un solo espacio entre palabras (RF-TAL-32). Vacío si no tiene nada que se vea. No cambia nunca lo que devuelve: la usa un índice.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.nombre_para_comparar(p_nombre text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(normalize(p_nombre, nfc),
      '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]+', '', 'g'),
    '[\s\u0000-\u0020\u007F-\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u2800\u3000]+', ' ', 'g')))
$function$
;

-- Lo último de una carga: anota de qué fecha es el padrón y hasta cuándo vale. CV181 si es más viejo que el cargado o de un día que no llegó; CV040 si el país no tiene sus días. Repetida con el mismo id, no anota dos veces.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION nucleo.padron_anotar_carga(p_id uuid, p_pais text, p_fecha_del_padron date, p_huella text, p_filas integer, p_sin_reconocer integer, p_publicado_en timestamp with time zone)
 RETURNS date
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_hoy date;
  v_ultima date;
  v_publicado timestamptz;
  v_hasta date;
begin
  perform nucleo.padron_trabar(p_pais);
  select c.vigente_hasta into v_hasta from control.padron_carga c where c.id = p_id;
  if found then
    return v_hasta;
  end if;
  v_hoy := (now() at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (now() at time zone 'UTC')::date)).valor)::date;
  select max(c.fecha_del_padron), max(c.publicado_en) into v_ultima, v_publicado
    from control.padron_carga c where c.pais_codigo = p_pais and c.estado = 'activo';
  -- Ni hacia atrás ni del futuro: una fecha rara alargaría o acortaría lo que
  -- vale el padrón. Un día de margen, por la hora de quien lo publica.
  if p_fecha_del_padron is null or p_fecha_del_padron > v_hoy + 1 or p_fecha_del_padron < v_ultima
     or p_publicado_en < v_publicado then
    raise exception 'El padrón de % con fecha % es más viejo que el cargado o de un día que no llegó', p_pais, p_fecha_del_padron
      using errcode = 'CV181';
  end if;
  v_hasta := p_fecha_del_padron
    + (nucleo.parametro_vigente(p_pais, 'padron.dias_de_vigencia', p_fecha_del_padron)).valor::integer;
  insert into control.padron_carga (id, pais_codigo, fecha_del_padron, vigente_hasta, huella, filas, sin_reconocer, publicado_en)
    values (p_id, p_pais, p_fecha_del_padron, v_hasta, p_huella, p_filas, p_sin_reconocer, p_publicado_en);
  return v_hasta;
end
$function$
;

-- CV183 si se intenta cambiar de una carga anotada algo que no sea su estado.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.padron_carga_solo_cambia_estado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (to_jsonb(new) - 'estado') is distinct from (to_jsonb(old) - 'estado') then
    raise exception 'Una carga del padrón anotada no se edita: solo se retira' using errcode = 'CV183';
  end if;
  return new;
end
$function$
;

-- La huella MD5 de cada bloque guardado de un país, para que la carga suba solo los que cambiaron. No es una protección: solo compara.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION nucleo.padron_huellas(p_pais text)
 RETURNS TABLE(tramo text, bloque integer, huella text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select b.tramo, b.bloque, md5(b.bits)
    from control.padron_bloque b
   where b.pais_codigo = p_pais
   order by b.tramo, b.bloque
$function$
;

-- Guarda bloques del padrón de un país: p_bits son los bloques seguidos, de 8192 bytes, en el orden de p_tramos y p_bloques. Devuelve cuántos cambiaron. CV182 si no cuadran.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION nucleo.padron_subir(p_pais text, p_tramos text[], p_bloques integer[], p_bits bytea)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuantos integer := coalesce(cardinality(p_tramos), 0);
begin
  if p_bits is null or v_cuantos <> coalesce(cardinality(p_bloques), 0)
     or octet_length(p_bits) <> v_cuantos * 8192 then
    raise exception 'Los tramos, los bloques y los bits no cuadran' using errcode = 'CV182';
  end if;
  perform nucleo.padron_trabar(p_pais);
  insert into control.padron_bloque (pais_codigo, tramo, bloque, bits)
    select p_pais, u.tramo, u.bloque, substring(p_bits from ((u.i - 1) * 8192 + 1)::integer for 8192)
      from unnest(p_tramos, p_bloques) with ordinality as u(tramo, bloque, i)
  on conflict (pais_codigo, tramo, bloque) do update set bits = excluded.bits
    where control.padron_bloque.bits is distinct from excluded.bits;
  get diagnostics v_cuantos = row_count;
  return v_cuantos;
end
$function$
;

-- Lo primero de una carga: toma el candado del país (si otra carga lo tiene, CV180) y dice la última activa que terminó, o nada; su huella viene vacía si después hubo una retirada.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION nucleo.padron_tomar_la_carga(p_pais text)
 RETURNS TABLE(fecha_del_padron date, huella text, filas integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform nucleo.padron_trabar(p_pais);
  return query
    select c.fecha_del_padron,
           -- Si la última se retiró, los bloques son suyos: ninguna huella vale
           -- y el mismo archivo bueno de antes se vuelve a cargar.
           case when c.creado_en = (select max(u.creado_en) from control.padron_carga u where u.pais_codigo = p_pais)
                then c.huella else '' end,
           c.filas
      from control.padron_carga c
     where c.pais_codigo = p_pais and c.estado = 'activo'
     order by c.creado_en desc
     limit 1;
end
$function$
;

-- Toma el candado de la carga del padrón de un país hasta el fin de la transacción. Si otra carga lo tiene, CV180.
-- dueño: migrador; la ejecutan: coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION nucleo.padron_trabar(p_pais text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Una carga a la vez por país: la segunda no espera, se niega. El candado se
  -- suelta al terminar la transacción, también si se corta.
  if not pg_try_advisory_xact_lock(hashtextextended('padron:' || p_pais, 0)) then
    raise exception 'Ya hay otra carga del padrón de % en curso', p_pais using errcode = 'CV180';
  end if;
end
$function$
;

-- El parámetro legal que rige en un país a una fecha (la del hecho). Sin una fila vigente, CV040: nada se calcula con un valor que la ley no fija.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION nucleo.parametro_vigente(p_pais_codigo text, p_clave text, p_fecha date)
 RETURNS nucleo.parametro_legal
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Las partes del panel que el portero abrió a la persona del equipo en esta transacción: «*» si dio su código, o solo las de su entrada. Sin persona abierta, sin firma o con la firma rota, ninguna: falla cerrado. La usa identidad.equipo_puede, que pide además que el rol tenga la parte.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.partes_abiertas_del_equipo()
 RETURNS text[]
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.equipo_partes', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return '{}';
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 5 or v_partes[2] <> 'equipo_partes'
     or v_partes[4] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:4], '|')) is distinct from v_partes[5] then
    return '{}';
  end if;
  -- Las partes valen solo para la persona del equipo que abrió el portero.
  if v_partes[1] = '' or v_partes[1]::uuid is distinct from nucleo.equipo_actual() then
    return '{}';
  end if;
  return pg_catalog.string_to_array(v_partes[3], ',');
end
$function$
;

-- Le pone a una tabla su columna estado (BD-18). La llama solo nucleo.preparar_tabla; nadie la escribe a mano.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.poner_estado(p_tabla regclass, p_clase text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_nombre text;
begin
  select c.relname into strict v_nombre from pg_catalog.pg_class c where c.oid = p_tabla;
  if p_clase = 'libro' then
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado = %L)',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo');
    execute format('comment on column %s.estado is %L', p_tabla,
      'Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.');
  else
    execute format('alter table %s add column estado text not null default %L constraint %I check (estado in (%L, %L, %L))',
      p_tabla, 'activo', v_nombre || '_estado_valido', 'activo', 'inactivo', 'eliminado');
    execute format('comment on column %s.estado is %L', p_tabla,
      'activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.');
  end if;
end
$function$
;

-- Ata cada columna nucleo.importe de una tabla a su moneda: el check de la fracción y la clave hacia nucleo.moneda (codigo, decimales). La llama nucleo.preparar_tabla, y quien migra la vuelve a llamar al agregar un importe a una tabla ya preparada.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.poner_moneda(p_tabla regclass)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_nombre text;
  v_columna name;
  v_restriccion text;
begin
  select c.relname into strict v_nombre from pg_catalog.pg_class c where c.oid = p_tabla;
  -- Un importe va en su propia columna: dentro de un dominio, un arreglo o un
  -- tipo compuesto esquivaría su check y su moneda.
  if exists (select 1 from pg_catalog.pg_attribute a
             where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
               and a.atttypid <> 'nucleo.importe'::pg_catalog.regtype
               and nucleo.contiene_importe(a.atttypid)) then
    raise exception '% guarda un importe dentro de otro tipo: va en una columna nucleo.importe', p_tabla
      using errcode = 'CV027';
  end if;
  if not exists (select 1 from pg_catalog.pg_attribute a
                 where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
                   and a.atttypid = 'nucleo.importe'::pg_catalog.regtype) then
    return;
  end if;
  if (select count(*) from pg_catalog.pg_attribute a
      where a.attrelid = p_tabla and a.attnotnull and not a.attisdropped
        and ((a.attname = 'moneda_codigo' and a.atttypid = 'pg_catalog.text'::pg_catalog.regtype)
          or (a.attname = 'moneda_decimales' and a.atttypid = 'pg_catalog.int2'::pg_catalog.regtype))) <> 2 then
    raise exception '% tiene importes sin moneda_codigo text not null y moneda_decimales smallint not null', p_tabla
      using errcode = 'CV027';
  end if;
  -- Se puede volver a llamar al agregar un importe a una tabla ya preparada:
  -- pone solo lo que falta.
  for v_columna in
    select a.attname from pg_catalog.pg_attribute a
    where a.attrelid = p_tabla and a.attnum > 0 and not a.attisdropped
      and a.atttypid = 'nucleo.importe'::pg_catalog.regtype
    order by a.attnum
  loop
    v_restriccion := v_nombre || '_' || v_columna || '_en_su_moneda';
    if pg_catalog.octet_length(v_restriccion) > 63 then
      raise exception 'El nombre % pasa de 63 bytes: acorte el de la tabla o el de la columna', v_restriccion
        using errcode = 'CV027';
    end if;
    if not exists (select 1 from pg_catalog.pg_constraint k where k.conrelid = p_tabla and k.conname = v_restriccion) then
      execute format('alter table %s add constraint %I check (%I = pg_catalog.round(%I, moneda_decimales))',
        p_tabla, v_restriccion, v_columna, v_columna);
    end if;
  end loop;
  if not exists (select 1 from pg_catalog.pg_constraint k where k.conrelid = p_tabla and k.conname = v_nombre || '_moneda_fkey') then
    execute format('alter table %s add constraint %I foreign key (moneda_codigo, moneda_decimales) references nucleo.moneda (codigo, decimales) on update restrict on delete restrict',
      p_tabla, v_nombre || '_moneda_fkey');
  end if;
end
$function$
;

-- Le da a una puerta (security definer con search_path = pg_catalog, pg_temp) el rol de puertas de su área como dueño, y le quita el permiso a PUBLIC. La llama solo quien migra, en la migración que crea la puerta (BD-14).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.preparar_puerta(p_funcion regprocedure)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_esquema name;
  v_definer boolean;
  v_config text[];
  v_rol name;
begin
  select n.nspname, p.prosecdef, p.proconfig
    into strict v_esquema, v_definer, v_config
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
   where p.oid = p_funcion;
  -- El valor exacto: 'pg_catalog, pg_temp' entre comillas sería un solo esquema con ese nombre,
  -- que no existe, y pg_temp volvería a ir primero.
  if not v_definer or not ('search_path=pg_catalog, pg_temp' = any (coalesce(v_config, '{}'))) then
    raise exception 'La función % no es una puerta: tiene que ser security definer con search_path = pg_catalog, pg_temp', p_funcion
      using errcode = 'CV096';
  end if;
  v_rol := nucleo.rol_de_puertas(v_esquema);
  if v_rol is null then
    raise exception 'El esquema % no tiene rol de puertas', v_esquema using errcode = 'CV097';
  end if;
  execute format('revoke execute on function %s from public', p_funcion);
  -- Cambiar el dueño pide que el nuevo pueda crear en el esquema. Se le da
  -- solo mientras dura el cambio: con create permanente, una puerta con SQL
  -- dinámico podría crear objetos.
  execute format('grant create on schema %I to %I', v_esquema, v_rol);
  execute format('alter function %s owner to %I', p_funcion, v_rol);
  execute format('revoke create on schema %I from %I', v_esquema, v_rol);
end
$function$
;

-- Registra una tabla con su clase y le aplica lo que le toca: seguridad por fila, permisos, sellos, candados, la regla del dinero y su columna estado. Una de la clase persona, además, no se borra. Se llama una vez, en la migración que crea la tabla. Solo la ejecuta quien migra.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.preparar_tabla(p_tabla regclass, p_clase text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_esquema text;
  v_nombre text;
  v_filtro text;
  v_tiene_negocio boolean;
  v_esperada text[];
  v_sellos text[];
begin
  select n.nspname, c.relname into strict v_esquema, v_nombre
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where c.oid = p_tabla;

  if v_esquema = 'public' then
    raise exception '% vive en public: cada tabla va en el esquema de su módulo', p_tabla
      using errcode = 'CV026';
  end if;
  if exists (select 1 from nucleo.tabla_registrada where esquema = v_esquema and tabla = v_nombre) then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end if;
  -- Una partición no hereda el disparador de truncate de su madre: hasta que
  -- la primera tabla particionada traiga su camino, no se prepara ninguna.
  if exists (select 1 from pg_catalog.pg_class c where c.oid = p_tabla and (c.relkind = 'p' or c.relispartition)) then
    raise exception '% es particionada: todavía no tiene camino', p_tabla using errcode = 'CV032';
  end if;

  v_tiene_negocio := exists (select 1 from pg_catalog.pg_attribute a
    where a.attrelid = p_tabla and a.attname = 'tenant_id' and not a.attisdropped);
  if v_tiene_negocio and p_clase in ('catalogo', 'comun', 'control', 'persona') then
    raise exception '% tiene tenant_id: es de un negocio, no de la clase %', p_tabla, p_clase using errcode = 'CV029';
  end if;
  -- La clave de cada clase: (tenant_id, id) en las de un negocio, (id) en la raíz y en la persona.
  v_esperada := case when p_clase in ('negocio', 'libro', 'custodia') then array['tenant_id', 'id']
                     when p_clase in ('raiz', 'persona') then array['id'] end;
  if v_esperada is not null and v_esperada is distinct from (
      select array_agg(a.attname::text order by k.n)
      from pg_catalog.pg_constraint c
      cross join lateral unnest(c.conkey) with ordinality as k(attnum, n)
      join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      where c.conrelid = p_tabla and c.contype = 'p') then
    raise exception 'La clave de % no es (%): es la de la clase %', p_tabla, array_to_string(v_esperada, ', '), p_clase
      using errcode = 'CV030';
  end if;
  -- Los sellos que la base va a llenar (y, en la persona, su cuenta).
  v_sellos := case when p_clase = 'libro' then array['creado_en', 'creado_por']
                   when p_clase in ('raiz', 'negocio', 'custodia', 'comun')
                     then array['creado_en', 'creado_por', 'actualizado_en', 'actualizado_por', 'version']
                   when p_clase = 'persona' then array['cuenta_id', 'creado_en', 'actualizado_en', 'version'] end;
  if v_sellos is not null and exists (
      select 1 from unnest(v_sellos) s(nombre)
      where not exists (select 1 from pg_catalog.pg_attribute a
                        where a.attrelid = p_tabla and a.attname = s.nombre and not a.attisdropped)) then
    raise exception 'A % le faltan sellos: lleva %', p_tabla, array_to_string(v_sellos, ', ') using errcode = 'CV031';
  end if;

  -- El check del registro rechaza una clase desconocida (23514). Dos llamadas a
  -- la vez chocan en la clave del registro: la segunda sale con CV003.
  begin
    insert into nucleo.tabla_registrada (esquema, tabla, clase) values (v_esquema, v_nombre, p_clase);
  exception when unique_violation then
    raise exception '%.% ya está registrada', v_esquema, v_nombre using errcode = 'CV003';
  end;
  execute format('revoke all on table %s from public', p_tabla);

  if p_clase in ('raiz', 'negocio', 'libro', 'custodia') then
    v_filtro := case when p_clase = 'raiz' then 'id' else 'tenant_id' end
      || ' = (select nucleo.tenant_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
  elsif p_clase = 'persona' then
    -- Lo propio se ve solo sin ninguna puerta escrita. Una puerta firmada lo
    -- deja ver solo al rol de las puertas del esquema, y solo la sin negocio:
    -- una tabla nueva no guarda su negocio, así que la puerta del negocio no
    -- la ve hasta que una migración le ponga negocio_id y su política.
    v_filtro := 'not (select nucleo.hay_puerta()) and cuenta_id = (select nucleo.cuenta_actual())';
    execute format('alter table %s enable row level security', p_tabla);
    execute format('alter table %s force row level security', p_tabla);
    execute format('create policy aislamiento on %s for all using (%s) with check (%s)', p_tabla, v_filtro, v_filtro);
    if nucleo.rol_de_puertas(v_esquema) is not null then
      execute format('create policy puerta_sin_negocio on %s for all to %I using ((select nucleo.puerta_sin_negocio())) with check ((select nucleo.puerta_sin_negocio()))',
        p_tabla, nucleo.rol_de_puertas(v_esquema));
    end if;
  end if;

  case p_clase
    when 'raiz' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'negocio' then
      execute format('grant select, insert, update on table %s to coddvisor_app', p_tabla);
      execute format('grant select on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'custodia' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of tenant_id, id on %s for each row when (old.tenant_id is distinct from new.tenant_id or old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'comun' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila()', p_tabla);
      execute format('create trigger identidad before update of id on %s for each row when (old.id is distinct from new.id) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
    when 'persona' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('create trigger sello before insert or update on %s for each row execute function nucleo.sellar_fila_de_persona()', p_tabla);
      execute format('create trigger identidad before update of id, cuenta_id on %s for each row when (old.id is distinct from new.id or (new.cuenta_id is not null and old.cuenta_id is distinct from new.cuenta_id)) execute function nucleo.rechazar_cambio_de_identidad()', p_tabla);
      perform nucleo.prohibir_borrado(p_tabla);
    when 'libro' then
      execute format('grant select on table %s to coddvisor_app', p_tabla);
      execute format('grant select, insert on table %s to coddvisor_libros', p_tabla);
      execute format('create trigger sello before insert on %s for each row execute function nucleo.sellar_libro()', p_tabla);
      execute format('create trigger inmutable before update or delete on %s for each row execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('create trigger inmutable_al_vaciar before truncate on %s for each statement execute function nucleo.rechazar_cambio_en_libro()', p_tabla);
      execute format('alter table %s enable always trigger inmutable', p_tabla);
      execute format('alter table %s enable always trigger inmutable_al_vaciar', p_tabla);
    when 'catalogo' then
      execute format('grant select on table %s to coddvisor_app, coddvisor_libros', p_tabla);
    when 'control' then
      null; -- la aplicación no tiene nada en el plano de control
  end case;

  perform nucleo.poner_moneda(p_tabla);
  perform nucleo.poner_estado(p_tabla, p_clase);
end
$function$
;

-- Le pone a una tabla los disparadores sin_borrar y sin_vaciar, siempre encendidos. La llama quien migra, después de nucleo.preparar_tabla.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.prohibir_borrado(p_tabla regclass)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  execute format('create trigger sin_borrar before delete on %s for each row execute function nucleo.rechazar_borrado()', p_tabla);
  execute format('create trigger sin_vaciar before truncate on %s for each statement execute function nucleo.rechazar_borrado()', p_tabla);
  execute format('alter table %s enable always trigger sin_borrar', p_tabla);
  execute format('alter table %s enable always trigger sin_vaciar', p_tabla);
end
$function$
;

-- Si una puerta de la lista sin negocio abrió la puerta firmada en esta transacción. Copiada de otra transacción, escrita a mano o de otra clase, falso. La usa la política puerta_sin_negocio de las tablas de la persona.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION nucleo.puerta_sin_negocio()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(nucleo.leer_puerta('sin_negocio', null) = '', false)
$function$
;

-- Frena delete y truncate en una tabla que no es un libro (CV033): eliminar es cambiar su estado.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.rechazar_borrado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  raise exception 'En %.% no se borra: eliminar es cambiar estado a eliminado', tg_table_schema, tg_table_name
    using errcode = 'CV033';
end
$function$
;

-- Frena el cambio de id o de tenant_id de una fila (CV001).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.rechazar_cambio_de_identidad()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  raise exception 'La identidad de una fila de %.% no cambia', tg_table_schema, tg_table_name
    using errcode = 'CV001';
end
$function$
;

-- Frena update, delete y truncate en lo que solo se anexa: los libros y el registro de tablas (CV002).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.rechazar_cambio_en_libro()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  raise exception '%.% solo se anexa: un error se corrige con un movimiento inverso', tg_table_schema, tg_table_name
    using errcode = 'CV002';
end
$function$
;

-- Frena (CV038) un local cuya zona horaria no es una zona IANA que la base conoce.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.revisar_zona_horaria()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.zona_horaria) then
    raise exception 'La zona horaria % no existe', new.zona_horaria using errcode = 'CV038';
  end if;
  return new;
end
$function$
;

-- El rol de puertas dueño de las puertas de un esquema, o vacío si el esquema no tiene. Lo usan nucleo.preparar_puerta y el verificador (BD-14).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.rol_de_puertas(p_esquema name)
 RETURNS name
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select case p_esquema
    when 'nucleo' then 'coddvisor_puertas_nucleo'
    when 'portero' then 'coddvisor_puertas_nucleo'
    when 'identidad' then 'coddvisor_puertas_identidad'
    when 'empleo' then 'coddvisor_puertas_empleo'
    when 'configuracion' then 'coddvisor_puertas_configuracion'
    when 'tesoreria' then 'coddvisor_puertas_tesoreria'
  end::name
$function$
;

-- Pone quién y cuándo creó y modificó cada fila, y sube version. Lo hace la base: lo que mande la aplicación en esas columnas se pisa.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.sellar_fila()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := nucleo.actor_actual();
    new.actualizado_en := new.creado_en;
    new.actualizado_por := new.creado_por;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := old.creado_por;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := nucleo.actor_actual();
    new.version := old.version + 1;
  end if;
  return new;
end
$function$
;

-- Los sellos de una tabla de control que se edita, como nucleo.sellar_fila. Corre como su dueño: el rol de Better Auth no lee el contexto.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.sellar_fila_de_control()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := nucleo.actor_actual();
    new.actualizado_en := new.creado_en;
    new.actualizado_por := new.creado_por;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := old.creado_por;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := nucleo.actor_actual();
    new.version := old.version + 1;
  end if;
  return new;
end
$function$
;

-- Pone cuándo se creó y se modificó una fila de la persona y sube version. Sin creado_por ni actualizado_por: la cuenta de la fila es la de la persona, y al olvidarla se vacía.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.sellar_fila_de_persona()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
  return new;
end
$function$
;

-- Pone quién y cuándo anexó cada fila de un libro.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.sellar_libro()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  new.creado_en := pg_catalog.now();
  new.creado_por := nucleo.actor_actual();
  return new;
end
$function$
;

-- El sistema de la llave con que el portero abrió esta transacción. Sin portero, o con la firma rota o de otra transacción, NULL.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION nucleo.sistema_firmado()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor text := pg_catalog.current_setting('coddvisor.sistema', true);
  v_partes text[];
begin
  if v_valor is null or v_valor = '' then
    return null;
  end if;
  v_partes := pg_catalog.string_to_array(v_valor, '|');
  if pg_catalog.array_length(v_partes, 1) <> 4 or v_partes[2] <> 'sistema'
     or v_partes[3] is distinct from nucleo.marca_de_transaccion()
     or nucleo.firma_del_contexto(pg_catalog.array_to_string(v_partes[1:3], '|')) is distinct from v_partes[4] then
    return null;
  end if;
  return nullif(v_partes[1], '');
end
$function$
;

-- La situación de un número en el padrón de su país: los 2 bits (0, no está), o null si no hay un padrón vigente. Es lo único del padrón que llega a la aplicación y a los trabajos.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: coddvisor_app, coddvisor_trabajos
CREATE OR REPLACE FUNCTION nucleo.situacion_en_padron(p_pais text, p_tramo text, p_numero integer)
 RETURNS smallint
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_hasta date;
  v_estado text;
  v_bits bytea;
begin
  if p_numero is null or p_numero < 0 or p_numero > 99999999 then
    raise exception 'El número % no cabe en el padrón', p_numero using errcode = '22023';
  end if;
  -- Las dos lecturas ven lo mismo: una carga que termina entre ellas no se ve
  -- (la función es stable).
  select c.vigente_hasta, c.estado into v_hasta, v_estado
    from control.padron_carga c
   where c.pais_codigo = p_pais
   order by c.creado_en desc
   limit 1;
  -- Retirada, sus bloques no valen: no responde hasta la carga siguiente.
  if not found or v_estado <> 'activo' then
    return null;
  end if;
  if (now() at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (now() at time zone 'UTC')::date)).valor)::date > v_hasta then
    return null;
  end if;
  select b.bits into v_bits
    from control.padron_bloque b
   where b.pais_codigo = p_pais and b.tramo = p_tramo and b.bloque = p_numero / 32768;
  if not found then
    return 0;
  end if;
  return (get_byte(v_bits, (p_numero % 32768) / 4) >> ((p_numero % 4) * 2)) & 3;
end
$function$
;

-- El negocio activo de la transacción, que abrió el portero con su firma. Sin negocio abierto, NULL: no se ve ninguna fila de un negocio.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_configuracion, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_nucleo, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION nucleo.tenant_actual()
 RETURNS uuid
 LANGUAGE sql
 STABLE PARALLEL RESTRICTED
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select (nucleo.contexto_firmado()).tenant $function$
;

-- Un UUIDv7 nuevo: ordenado por tiempo, para que las claves no se dispersen en el índice.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_libros, coddvisor_puertas_configuracion, coddvisor_puertas_empleo, coddvisor_puertas_identidad, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION nucleo.uuid_nuevo()
 RETURNS uuid
 LANGUAGE sql
 PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.encode(
      pg_catalog.set_bit(pg_catalog.set_bit(
        overlay(pg_catalog.uuid_send(pg_catalog.gen_random_uuid())
          placing pg_catalog.substr(pg_catalog.int8send(
            pg_catalog.floor(pg_catalog.date_part('epoch', pg_catalog.clock_timestamp()) * 1000)::bigint), 3)
          from 1 for 6),
        52, 1), 53, 1),
      'hex')::uuid
  $function$
;
