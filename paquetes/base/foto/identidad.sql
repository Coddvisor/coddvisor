-- La foto del esquema identidad: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema identidad: El módulo identidad: quién entra a cada negocio, con qué rol y en qué local. No sabe de Talento ni de ventas.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_autenticacion: USAGE, coddvisor_libros: USAGE, coddvisor_olvidos: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_nucleo: USAGE, coddvisor_puertas_tesoreria: USAGE, coddvisor_trabajos: USAGE

-- tabla identidad.asignacion (clase custodia; seguridad por fila: forzada): Qué rol tiene cada membresía, en todo el negocio o en un local. Es custodia: la escriben solo las puertas de identidad, nunca la aplicación (RF-NEG-05).
create table identidad.asignacion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  membresia_id uuid not null,  -- La membresía.
  rol_codigo text not null,  -- El rol de fábrica.
  establecimiento_id uuid,  -- El local donde vale. Vacío: en todo el negocio.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla acortar_sesiones: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla asignacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla asignacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla asignacion_establecimiento_fkey: FOREIGN KEY (tenant_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla asignacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla asignacion_membresia_fkey: FOREIGN KEY (tenant_id, membresia_id) REFERENCES identidad.membresia(tenant_id, id) ON DELETE RESTRICT
-- regla asignacion_pkey: PRIMARY KEY (tenant_id, id)
-- regla asignacion_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
-- regla sin_principal: TRIGGER DEFERRABLE INITIALLY DEFERRED
CREATE INDEX asignacion_establecimiento ON identidad.asignacion USING btree (tenant_id, establecimiento_id);
CREATE INDEX asignacion_membresia ON identidad.asignacion USING btree (tenant_id, membresia_id);
CREATE UNIQUE INDEX asignacion_pkey ON identidad.asignacion USING btree (tenant_id, id);
CREATE UNIQUE INDEX asignacion_unica ON identidad.asignacion USING btree (tenant_id, membresia_id, rol_codigo, establecimiento_id) NULLS NOT DISTINCT WHERE (estado <> 'eliminado'::text);
CREATE TRIGGER acceso_retirado AFTER UPDATE OF estado ON identidad.asignacion FOR EACH ROW WHEN (((old.estado = 'activo'::text) AND (new.estado <> 'activo'::text))) EXECUTE FUNCTION identidad.anotar_rol_retirado();
CREATE CONSTRAINT TRIGGER acortar_sesiones AFTER INSERT OR UPDATE ON identidad.asignacion DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.acortar_por_asignacion();
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON identidad.asignacion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON identidad.asignacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.asignacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE CONSTRAINT TRIGGER sin_principal AFTER INSERT OR UPDATE ON identidad.asignacion DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.revisar_principal();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.asignacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla identidad.invitacion (clase custodia; seguridad por fila: forzada): Las invitaciones a sumarse a un negocio con un rol (RF-TAL-18). Es custodia: la escriben y la leen solo las puertas de identidad (la aplicación no la lee directo). Aquí queda el resumen del token del enlace, nunca el token.
create table identidad.invitacion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  correo text (estadísticas 0),  -- [personal] El correo invitado, en minúsculas. Solo mientras está pendiente: se vacía al aceptar, cancelar o vencer, y al olvidar a la persona.
  token_resumen text not null,  -- SHA-256 en hexadecimal del token del enlace, que la base deriva del op_id con su secreto (identidad.token_de_invitacion). Nunca el token en claro.
  rol_codigo text not null,  -- El rol que da al aceptar.
  establecimiento_id uuid,  -- El local donde vale el rol. Vacío: en todo el negocio.
  vence_en timestamp with time zone not null,  -- Hasta cuándo se puede aceptar (identidad.dias_de_la_invitacion). El alta permitida del correo vence a la misma hora.
  situacion text not null default 'pendiente'::text,  -- pendiente, aceptada, cancelada o vencida.
  invito_membresia_id uuid not null,  -- La membresía que invitó.
  aceptada_por uuid,  -- La cuenta que aceptó. Vacía si no se aceptó.
  membresia_id uuid,  -- La membresía que nació o volvió al aceptar. Vacía si no se aceptó.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla invitacion_aceptada_con_membresia: CHECK (((situacion = 'aceptada'::text) = ((membresia_id IS NOT NULL) AND (aceptada_por IS NOT NULL))))
-- regla invitacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla invitacion_correo_solo_pendiente: CHECK (((situacion = 'pendiente'::text) = (correo IS NOT NULL)))
-- regla invitacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla invitacion_cuenta_fkey: FOREIGN KEY (aceptada_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla invitacion_establecimiento_fkey: FOREIGN KEY (tenant_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla invitacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla invitacion_invito_fkey: FOREIGN KEY (tenant_id, invito_membresia_id) REFERENCES identidad.membresia(tenant_id, id) ON DELETE RESTRICT
-- regla invitacion_membresia_fkey: FOREIGN KEY (tenant_id, membresia_id) REFERENCES identidad.membresia(tenant_id, id) ON DELETE RESTRICT
-- regla invitacion_pkey: PRIMARY KEY (tenant_id, id)
-- regla invitacion_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
-- regla invitacion_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'aceptada'::text, 'cancelada'::text, 'vencida'::text])))
-- regla invitacion_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla invitacion_token_es_resumen: CHECK ((token_resumen ~ '^[0-9a-f]{64}$'::text))
CREATE INDEX invitacion_cuenta ON identidad.invitacion USING btree (tenant_id, aceptada_por);
CREATE INDEX invitacion_establecimiento ON identidad.invitacion USING btree (tenant_id, establecimiento_id);
CREATE INDEX invitacion_invito ON identidad.invitacion USING btree (tenant_id, invito_membresia_id);
CREATE INDEX invitacion_membresia ON identidad.invitacion USING btree (tenant_id, membresia_id);
CREATE INDEX invitacion_pendiente ON identidad.invitacion USING btree (tenant_id, vence_en) WHERE ((situacion = 'pendiente'::text) AND (estado = 'activo'::text));
CREATE UNIQUE INDEX invitacion_pkey ON identidad.invitacion USING btree (tenant_id, id);
CREATE INDEX invitacion_rol ON identidad.invitacion USING btree (tenant_id, rol_codigo);
CREATE UNIQUE INDEX invitacion_token ON identidad.invitacion USING btree (tenant_id, token_resumen);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON identidad.invitacion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON identidad.invitacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.invitacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.invitacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla identidad.membresia (clase custodia; seguridad por fila: forzada): La cuenta en un negocio. Un negocio tiene siempre un solo dueño principal activo (RF-NEG-04).
create table identidad.membresia (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta.
  es_principal boolean not null default false,  -- Verdadero en el dueño principal: uno solo, activo, por negocio.
  situacion text not null default 'activa'::text,  -- invitada, activa, suspendida o de_baja. El portero abre el negocio solo a una membresía activa, en cada pedido.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla acortar_sesiones: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla membresia_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla membresia_pkey: PRIMARY KEY (tenant_id, id)
-- regla membresia_situacion_valida: CHECK ((situacion = ANY (ARRAY['invitada'::text, 'activa'::text, 'suspendida'::text, 'de_baja'::text])))
-- regla membresia_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla sin_principal: TRIGGER DEFERRABLE INITIALLY DEFERRED
CREATE INDEX membresia_cuenta ON identidad.membresia USING btree (cuenta_id) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX membresia_cuenta_unica ON identidad.membresia USING btree (tenant_id, cuenta_id) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX membresia_pkey ON identidad.membresia USING btree (tenant_id, id);
CREATE UNIQUE INDEX membresia_un_principal ON identidad.membresia USING btree (tenant_id) WHERE (es_principal AND (situacion = 'activa'::text) AND (estado = 'activo'::text));
CREATE TRIGGER acceso_retirado AFTER UPDATE OF situacion, estado ON identidad.membresia FOR EACH ROW WHEN (((old.estado = 'activo'::text) AND (((new.situacion = ANY (ARRAY['suspendida'::text, 'de_baja'::text])) AND (new.situacion IS DISTINCT FROM old.situacion)) OR ((new.estado <> 'activo'::text) AND (old.situacion <> 'de_baja'::text))))) EXECUTE FUNCTION identidad.anotar_membresia_retirada();
CREATE CONSTRAINT TRIGGER acortar_sesiones AFTER INSERT OR UPDATE OF situacion, estado ON identidad.membresia DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.acortar_por_membresia();
CREATE TRIGGER copia_en_el_indice AFTER INSERT OR UPDATE ON identidad.membresia FOR EACH ROW EXECUTE FUNCTION identidad.copiar_membresia();
CREATE TRIGGER el_lado_de_la_cuenta AFTER INSERT OR UPDATE OF situacion, estado ON identidad.membresia FOR EACH ROW EXECUTE FUNCTION empleo.al_sumarse_a_un_negocio();
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON identidad.membresia FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON identidad.membresia FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.membresia FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE CONSTRAINT TRIGGER sin_principal AFTER INSERT OR UPDATE ON identidad.membresia DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.revisar_principal();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.membresia FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE
-- permisos de coddvisor_puertas_nucleo: SELECT

-- tabla identidad.operacion (clase custodia; seguridad por fila: forzada): Cada operación de identidad ya hecha en un negocio, por su op_id: repetirla responde lo mismo (principio 7). Guarda la huella de lo pedido, firmada con el secreto de la base, y lo que respondió, sin datos de personas. La leen solo las puertas de identidad.
create table identidad.operacion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  op_id uuid not null,  -- El número de la operación, que manda el cliente.
  tipo text not null,  -- Qué operación: invitar, cancelar_invitacion, cambiar_rol, cambiar_situacion, agregar_local, olvidar_locales, encender_modulo o cambiar_tiempo_de_sesion.
  huella text not null (estadísticas 0),  -- [personal] La huella de lo pedido, firmada con el secreto de la base (identidad.huella): el mismo op_id con otros datos es CV051. La de invitar lleva el correo mientras la invitación está pendiente; al vaciarla, pasa a la huella sin el correo. La de agregar un local lleva su nombre y su dirección hasta que el local se olvida.
  resultado jsonb not null,  -- Lo que respondió: identificadores y versiones, nunca un correo.
  creado_en timestamp with time zone not null,  -- Cuándo se hizo. Lo pone la base.
  creado_por uuid,  -- Quién la hizo. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla operacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla operacion_huella_es_resumen: CHECK ((huella ~ '^[0-9a-f]{64}$'::text))
-- regla operacion_pkey: PRIMARY KEY (tenant_id, id)
-- regla operacion_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla operacion_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
CREATE INDEX operacion_de_invitar ON identidad.operacion USING btree (tenant_id, ((resultado ->> 'id'::text))) WHERE (tipo = 'invitar'::text);
CREATE UNIQUE INDEX operacion_pkey ON identidad.operacion USING btree (tenant_id, id);
CREATE UNIQUE INDEX operacion_unica ON identidad.operacion USING btree (tenant_id, op_id) WHERE (estado = 'activo'::text);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON identidad.operacion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON identidad.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.operacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla identidad.permiso (clase catalogo; seguridad por fila: no): Lo que se puede hacer, por su código: modulo.accion.
create table identidad.permiso (
  codigo text not null,  -- El código estable del permiso, como talento.publicar_avisos.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  es_grave boolean not null default false  -- Verdadero si las puertas que dan acceso con este permiso piden el segundo paso de la sesión. Lo que quita acceso no lo pide (02, «Lo grave»).
);
-- regla permiso_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'::text))
-- regla permiso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla permiso_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX permiso_pkey ON identidad.permiso USING btree (codigo);
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.permiso_de_rol (clase catalogo; seguridad por fila: no): Qué permisos trae cada rol de fábrica.
create table identidad.permiso_de_rol (
  rol_codigo text not null,  -- El rol.
  permiso_codigo text not null,  -- El permiso.
  es_solo_de_su_local boolean not null default false,  -- Verdadero: el permiso vale solo en el local de la asignación (el encargado).
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla permiso_de_rol_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla permiso_de_rol_permiso_fkey: FOREIGN KEY (permiso_codigo) REFERENCES identidad.permiso(codigo) ON DELETE RESTRICT
-- regla permiso_de_rol_pkey: PRIMARY KEY (rol_codigo, permiso_codigo)
-- regla permiso_de_rol_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
CREATE UNIQUE INDEX permiso_de_rol_pkey ON identidad.permiso_de_rol USING btree (rol_codigo, permiso_codigo);
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.regla (clase catalogo; seguridad por fila: no): Las reglas de identidad que son iguales en todo negocio, como números: cuántos días vale una invitación, cuántas horas vale el segundo paso. Las cambia una migración que aprueba un administrador.
create table identidad.regla (
  clave text not null,  -- La regla, modulo.concepto.
  valor integer not null,  -- Su valor.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla regla_clave_valida: CHECK ((clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'::text))
-- regla regla_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla regla_pkey: PRIMARY KEY (clave)
-- regla regla_valor_positivo: CHECK ((valor > 0))
CREATE UNIQUE INDEX regla_pkey ON identidad.regla USING btree (clave);
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.regla FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.regla FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.rol (clase catalogo; seguridad por fila: no): Los roles de fábrica. Un negocio no inventa roles en la ola 5.
create table identidad.rol (
  codigo text not null,  -- El código estable del rol.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  alcance text not null default 'negocio'::text,  -- negocio: el rol vale en todo el negocio y se da sin local. local: se da en un local, que es obligatorio.
  es_solo_del_principal boolean not null default false  -- Verdadero si dar, quitar, suspender o dar de baja a alguien con este rol lo hace solo el dueño principal (RF-NEG-04).
);
-- regla rol_alcance_valido: CHECK ((alcance = ANY (ARRAY['negocio'::text, 'local'::text])))
-- regla rol_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla rol_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla rol_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX rol_pkey ON identidad.rol USING btree (codigo);
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.rol_que_se_da (clase catalogo; seguridad por fila: no): Qué rol puede dar cada rol al invitar o al cambiar el rol de un integrante (RF-NEG-05). Un dato: el código nunca pregunta por el nombre del rol.
create table identidad.rol_que_se_da (
  rol_codigo text not null,  -- El rol de quien da.
  rol_dado text not null,  -- El rol que puede dar.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla rol_que_se_da_dado_fkey: FOREIGN KEY (rol_dado) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
-- regla rol_que_se_da_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla rol_que_se_da_pkey: PRIMARY KEY (rol_codigo, rol_dado)
-- regla rol_que_se_da_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
CREATE INDEX rol_que_se_da_dado ON identidad.rol_que_se_da USING btree (rol_dado);
CREATE UNIQUE INDEX rol_que_se_da_pkey ON identidad.rol_que_se_da USING btree (rol_codigo, rol_dado);
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.rol_que_se_da FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.rol_que_se_da FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.sesion_de_rol (clase catalogo; seguridad por fila: no): Cuánto dura la sesión del sistema de cada rol (RF-NEG-13): el tiempo sin uso de fábrica, que es también el máximo, y el tope total, que no se configura. Un rol sin fila usa los más cortos del catálogo. Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.
create table identidad.sesion_de_rol (
  rol_codigo text not null,  -- El rol.
  minutos_sin_uso integer not null,  -- Cuántos minutos sin uso aguanta la sesión, de fábrica. Es también el máximo: la dueña solo lo acorta, con uno de identidad.sin_uso_permitido.
  minutos_de_tope integer not null,  -- Cuántos minutos puede vivir la sesión en total, aunque se use, para que una robada no viva para siempre. Al llegar espera una pausa (identidad.minutos_de_pausa_al_tope) y nunca pasa de identidad.minutos_de_mas_al_tope más. No lo configura el negocio.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla sesion_de_rol_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sesion_de_rol_pkey: PRIMARY KEY (rol_codigo)
-- regla sesion_de_rol_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
-- regla sesion_de_rol_sin_uso_dentro_del_tope: CHECK ((minutos_sin_uso <= minutos_de_tope))
-- regla sesion_de_rol_sin_uso_fkey: FOREIGN KEY (rol_codigo, minutos_sin_uso) REFERENCES identidad.sin_uso_permitido(rol_codigo, minutos) ON DELETE RESTRICT
-- regla sesion_de_rol_tope_positivo: CHECK ((minutos_de_tope > 0))
CREATE UNIQUE INDEX sesion_de_rol_pkey ON identidad.sesion_de_rol USING btree (rol_codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.sesion_de_rol FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.sesion_de_rol FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- tabla identidad.sesion_del_negocio (clase custodia; seguridad por fila: forzada): Cuántos minutos sin uso aguanta la sesión del sistema de cada rol en el negocio, por tramos con fecha (RF-NEG-13, RNF-CFG-02). Cada cambio cierra el tramo abierto y abre otro: lo de antes no se pisa. Es custodia: la escriben solo las puertas de identidad, nunca la aplicación. Solo acepta un tiempo de la lista corta (identidad.sin_uso_permitido) y nunca mayor que el máximo del rol (CV144).
create table identidad.sesion_del_negocio (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  rol_codigo text not null,  -- El rol.
  minutos_sin_uso integer not null,  -- Cuántos minutos sin uso aguanta la sesión de ese rol en este negocio, de la lista corta.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: es como está hoy.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién hizo el cambio. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla acortar_sesiones: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla sesion_del_negocio_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sesion_del_negocio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sesion_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sesion_del_negocio_permitido_fkey: FOREIGN KEY (rol_codigo, minutos_sin_uso) REFERENCES identidad.sin_uso_permitido(rol_codigo, minutos) ON DELETE RESTRICT
-- regla sesion_del_negocio_pkey: PRIMARY KEY (tenant_id, id)
-- regla sesion_del_negocio_sin_cruces: EXCLUDE USING gist (tenant_id WITH =, rol_codigo WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&) WHERE ((estado = 'activo'::text))
-- regla sesion_del_negocio_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla sesion_del_negocio_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX sesion_del_negocio_pkey ON identidad.sesion_del_negocio USING btree (tenant_id, id);
CREATE INDEX sesion_del_negocio_sin_cruces ON identidad.sesion_del_negocio USING gist (tenant_id, rol_codigo, tstzrange(vigente_desde, vigente_hasta, '[)'::text)) WHERE (estado = 'activo'::text);
CREATE CONSTRAINT TRIGGER acortar_sesiones AFTER INSERT OR UPDATE ON identidad.sesion_del_negocio DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.acortar_por_tiempos();
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON identidad.sesion_del_negocio FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON identidad.sesion_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.sesion_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_uso_dentro_del_maximo BEFORE INSERT OR UPDATE OF rol_codigo, minutos_sin_uso ON identidad.sesion_del_negocio FOR EACH ROW EXECUTE FUNCTION identidad.revisar_sin_uso_del_negocio();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.sesion_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla identidad.sin_uso_permitido (clase catalogo; seguridad por fila: no): Los tiempos sin uso que la dueña puede elegir para cada rol de su negocio: una lista corta (RF-NEG-13). Lo cambia una migración que aprueba un administrador del repositorio, nunca el negocio.
create table identidad.sin_uso_permitido (
  rol_codigo text not null,  -- El rol.
  minutos integer not null,  -- Un tiempo sin uso que se puede elegir, en minutos. Nunca mayor que el de fábrica del rol (identidad.sesion_de_rol), que es el máximo.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla sin_uso_permitido_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sin_uso_permitido_minutos_positivos: CHECK ((minutos > 0))
-- regla sin_uso_permitido_pkey: PRIMARY KEY (rol_codigo, minutos)
-- regla sin_uso_permitido_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES identidad.rol(codigo) ON DELETE RESTRICT
CREATE UNIQUE INDEX sin_uso_permitido_pkey ON identidad.sin_uso_permitido USING btree (rol_codigo, minutos);
CREATE TRIGGER sin_borrar BEFORE DELETE ON identidad.sin_uso_permitido FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON identidad.sin_uso_permitido FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_identidad: SELECT

-- Abre un negocio para la cuenta abierta por el portero: el negocio, su empresa, su local y su dueña principal, todo o nada. Repetirla con el mismo op_id devuelve el mismo negocio. Pasado identidad.negocios_abiertos_por_cuenta (cuentan los que abrió, siguen activos y donde sigue siendo la dueña principal), CV113 sin decir nada de otros negocios; un identificador con otro negocio activo en el país, CV095; una zona horaria que no existe, CV038; fuera de read committed, CV055. Deja abierto el negocio nuevo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.abrir_negocio(p_op_id uuid, p_nombre text, p_identificador_tributario text, p_pais_codigo text, p_local_nombre text, p_local_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_tenant uuid;
  v_empresa uuid := nucleo.uuid_nuevo();
  v_local uuid := nucleo.uuid_nuevo();
  v_membresia uuid := nucleo.uuid_nuevo();
  v_restriccion text;
  v_tope integer;
  v_abiertos integer := 0;
  v_abierto uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Abrir un negocio pide una cuenta abierta por el portero, sin negocio activo'
      using errcode = 'CV036';
  end if;
  if p_op_id is null then
    raise exception 'Abrir un negocio pide su op_id' using errcode = '22004';
  end if;
  -- En repeatable read la foto es de antes del candado y el conteo del tope no
  -- vería la apertura que lo hizo esperar.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Las aperturas de una cuenta van en fila. Es una clave propia: la de la
  -- persona la toman olvidar y aceptar una invitación.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.abrir|' || v_cuenta::text, 0));
  select a.negocio_id into v_tenant from control.alta_de_negocio a
    where a.cuenta_id = v_cuenta and a.op_id = p_op_id and a.estado = 'activo';
  if found then
    -- Lo mismo que portero.abrir_negocio: se abre para mirar con la seguridad
    -- por fila de ese negocio, y se cierra si la membresía no está vigente.
    perform nucleo.firmar_contexto(v_tenant, v_cuenta);
    if not exists (select 1 from identidad.membresia m
                   join nucleo.tenant t on t.id = m.tenant_id
                   where m.tenant_id = v_tenant and m.cuenta_id = v_cuenta
                     and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      perform nucleo.firmar_contexto(null, v_cuenta);
      raise exception 'El negocio de esa operación ya no está abierto para esta cuenta'
        using errcode = 'CV037';
    end if;
    return v_tenant;
  end if;

  -- La zona horaria se revisa antes que el RUC: si no, un RUC con negocio
  -- respondería distinto que uno libre sin abrir nada, y cualquiera podría
  -- averiguar qué RUC tienen negocio (revisión adversaria de R10, solicitud 4).
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zona_horaria) then
    raise exception 'La zona horaria % no existe', p_zona_horaria using errcode = 'CV038';
  end if;
  -- El distrito, junto a la zona horaria.
  if p_division_territorial is not null
     and exists (select 1 from nucleo.division_territorial d where d.pais_codigo = p_pais_codigo and d.estado = 'activo')
     and not exists (select 1 from nucleo.division_territorial d
                      where d.pais_codigo = p_pais_codigo and d.codigo = p_division_territorial and d.estado = 'activo') then
    raise exception 'El distrito no está en la lista de su país' using errcode = 'CV192';
  end if;

  -- El tope, también antes del RUC: pasado el tope la respuesta no dice nada de
  -- otros negocios. Cada alta se mira con la seguridad por fila de su negocio.
  v_tope := identidad.regla_de('identidad.negocios_abiertos_por_cuenta');
  for v_abierto in
    select a.negocio_id from control.alta_de_negocio a
     where a.cuenta_id = v_cuenta and a.estado = 'activo'
     order by a.negocio_id
  loop
    perform nucleo.firmar_contexto(v_abierto, v_cuenta);
    if exists (select 1 from identidad.membresia m
               join nucleo.tenant t on t.id = m.tenant_id
               where m.tenant_id = v_abierto and m.cuenta_id = v_cuenta and m.es_principal
                 and m.situacion = 'activa' and m.estado = 'activo' and t.estado = 'activo') then
      v_abiertos := v_abiertos + 1;
    end if;
    exit when v_abiertos >= v_tope;
  end loop;
  perform nucleo.firmar_contexto(null, v_cuenta);
  if v_abiertos >= v_tope then
    raise exception 'La cuenta ya abrió los negocios que se permiten' using errcode = 'CV113';
  end if;

  v_tenant := nucleo.uuid_nuevo();
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  insert into nucleo.tenant (id, nombre) values (v_tenant, p_nombre);
  -- La membresía va antes que la empresa: así, lo
  -- que otro módulo frene al nacer una membresía se responde antes que nada.
  insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
    values (v_tenant, v_membresia, v_cuenta, true, 'activa');
  -- Un RUC, un negocio: el índice único lo cumple sin mirar la seguridad por
  -- fila, y aquí se vuelve CV095. De otro negocio solo se sabe que existe.
  begin
    insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
      values (v_tenant, v_empresa, p_identificador_tributario, p_pais_codigo);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_local, v_empresa, p_local_nombre, p_local_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), v_membresia, 'dueno', null);
  insert into control.alta_de_negocio (id, cuenta_id, op_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, v_tenant);
  return v_tenant;
end
$function$
;

-- La cuenta abierta acepta la invitación de su enlace, si sigue pendiente y vigente al reloj (CV085), es para su correo (CV086), quien invitó sigue activo y todavía da ese rol con identidad.invitar en ese local (identidad.puede_dar; si no, CV085), la app de códigos con que invitó sigue siendo la suya (RF-NEG-15; si no, CV085) y el plan la admite (CV084): nace su membresía activa con el rol y el local de la invitación, o vuelve la suya si estaba de baja (si está activa o suspendida, CV091). Vacía el correo de la invitación, el de su alta (aceptada:<id>) y la huella de invitar. Repetirla con la misma cuenta devuelve la misma membresía si sigue activa; si no, CV085 sin dejar el negocio abierto. Prueba primero el candado de la persona sin esperar (55P03 si está ocupado: «intente de nuevo»). Deja abierto ese negocio, como abrir_negocio; el portero lo revisa otra vez en cada pedido.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.aceptar_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_membresia identidad.membresia;
  v_id uuid;
  -- Nace antes de sumarla: lo que otro módulo haga en ese momento no se nota en
  -- la distancia entre los dos ids, que llevan la hora.
  v_asignacion uuid := nucleo.uuid_nuevo();
  v_nueva uuid := nucleo.uuid_nuevo();
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- Primero la persona, sin esperar: si otra operación la tiene (olvidarla, el
  -- trabajo anonimizar_vencidos), «intente de nuevo» antes de trabar el negocio,
  -- para que suspender o invitar en ese negocio no esperen por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo'
    for update of i;
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  -- Repetida por la misma cuenta: la misma membresía, si sigue activa. Si ya no
  -- (suspendida o de baja), el enlace ya no vale y el negocio no queda abierto.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    if exists (select 1 from identidad.membresia m
               where m.tenant_id = p_negocio and m.id = v_invitacion.membresia_id
                 and m.situacion = 'activa' and m.estado = 'activo') then
      return v_invitacion.membresia_id;
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  -- Con el candado tomado, el reloj: la invitación pudo vencer mientras se esperaba.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  end if;
  if v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo') then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  end if;
  -- Quien invitó tiene que poder dar ese acceso todavía: suspendido, de baja o
  -- con otro rol, su enlace ya no vale.
  if not identidad.puede_dar(v_invitacion.invito_membresia_id, v_invitacion.rol_codigo,
                              v_invitacion.establecimiento_id) then
    raise exception 'Quien invitó ya no da ese rol' using errcode = 'CV085';
  end if;
  if not identidad.invito_con_una_app_que_sirve(v_invitacion.invito_membresia_id, v_invitacion.creado_en) then
    raise exception 'La app de códigos con que se invitó ya no es de quien invitó' using errcode = 'CV085';
  end if;
  -- El plan pudo cambiar desde que se invitó: el tope otra vez, con el candado
  -- tomado (esta invitación ya cuenta: pasa de pendiente a membresía).
  perform identidad.revisar_tope(0);

  select m.* into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado <> 'eliminado' for update;
  if found then
    if v_membresia.situacion <> 'de_baja' then
      raise exception 'La cuenta ya es integrante del negocio' using errcode = 'CV091';
    end if;
    -- Quien estuvo de baja vuelve con la misma membresía y el rol nuevo.
    v_id := v_membresia.id;
    update identidad.membresia set situacion = 'activa' where tenant_id = p_negocio and id = v_id;
  else
    v_id := v_nueva;
    insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
      values (p_negocio, v_id, v_cuenta, false, 'activa');
  end if;
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (p_negocio, v_asignacion, v_id, v_invitacion.rol_codigo, v_invitacion.establecimiento_id);
  update identidad.invitacion set situacion = 'aceptada', correo = null, aceptada_por = v_cuenta, membresia_id = v_id
    where tenant_id = p_negocio and id = v_invitacion.id;
  perform identidad.olvidar_correo_de_invitacion(v_invitacion.id, 'aceptada');
  return v_id;
end
$function$
;

-- La persona invitada, con su cuenta abierta y sin negocio, acepta su invitación al equipo de Coddvisor y recibe su lugar en el sistema de la llave (RF-TAL-52). El enlace vigente (CV460) no alcanza: la cuenta es la del correo invitado (CV468, que no dice cuál), la sesión nació con Google (CV469) y tiene su propia app de códigos (sin ella, CV111; sin su primer código, CV112; bloqueada, CV056) con el código de esta sesión (CV088). Si ya no vale, CV467, con el detalle aceptada, vencida, cancelada o sin_efecto. Repetirla da su lugar de hoy. Una cuenta que ya no está activa, CV100.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.aceptar_invitacion_al_equipo(p_invitacion uuid, p_resumen text, p_sesion uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_correo text;
  v_invitacion control.invitacion_al_equipo;
  v_app record;
  v_lugar uuid;
  v_nombre record;
  v_ahora timestamptz;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Aceptar una invitación al equipo pide una cuenta abierta, sin negocio' using errcode = 'CV052';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  -- El candado de la persona, el mismo que toma olvidarla; después, el de su lugar en el equipo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  -- Con los candados se lee otra vez: pudo olvidarse o suspenderse mientras esperaba.
  select c.correo into v_correo from control.cuenta c where c.id = v_cuenta and c.estado = 'activo' and c.situacion = 'activa';
  if not found then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  perform identidad.trabar_invitaciones_de(v_correo);
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.huella_del_enlace = p_resumen and i.sistema = v_sistema for update;
  if not found then
    raise exception 'Ese enlace no abre ninguna invitación' using errcode = 'CV460';
  end if;
  -- Repetida por la misma persona: su lugar de hoy, si lo tiene.
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    select e.id into v_lugar from control.equipo_coddvisor e
      where e.cuenta_id = v_cuenta and e.sistema = v_sistema and e.estado = 'activo'
        and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp());
    if found then
      return v_lugar;
    end if;
  end if;
  if v_invitacion.situacion <> 'pendiente' then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = v_invitacion.situacion;
  end if;
  if v_invitacion.correo <> v_correo then
    raise exception 'La invitación es para otro correo' using errcode = 'CV468';
  end if;
  if v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'vencida';
  end if;
  if not exists (select 1 from control.sesion s
                 where s.id = p_sesion and s.cuenta_id = v_cuenta and s.sistema_codigo = v_sistema
                   and s.estado = 'activo' and s.entro_con = 'google') then
    raise exception 'Al equipo se entra con Google' using errcode = 'CV469';
  end if;
  -- Su propia app ya dio su primer código, y el de esta sesión sigue vigente.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.app_id is null then
    raise exception 'Para aceptar, prepare primero su app de códigos' using errcode = 'CV111';
  elsif v_app.confirmada_en is null then
    raise exception 'Confirme primero su app de códigos con un código' using errcode = 'CV112';
  elsif v_app.bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  elsif not identidad.segundo_paso_vigente(p_sesion) then
    raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
  end if;

  -- Al final, con todos los candados: mientras se esperaban, a quien la mandó pudieron quitarle el acceso.
  if not identidad.invitacion_al_equipo_da_acceso(p_invitacion) then
    raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'sin_efecto';
  end if;
  v_ahora := pg_catalog.clock_timestamp();
  v_lugar := nucleo.uuid_nuevo();
  -- Recibir el lugar deja la invitación aceptada y sin el correo ni el nombre: el nombre pasa a mostrarse.
  v_nombre := identidad.poner_nombre_del_equipo(v_cuenta, v_invitacion.nombre, v_ahora);
  begin
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, invitacion_id)
      values (v_lugar, v_cuenta, v_invitacion.rol_del_equipo, v_ahora, v_sistema, 'panel', p_invitacion);
  exception when check_violation then
    -- El plazo se cumplió entre que se miró y que se escribió: la base no la deja aceptar, y se dice por qué.
    if v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
      raise exception 'La invitación ya no vale' using errcode = 'CV467', detail = 'vencida';
    end if;
    raise;
  end;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, invitacion_id, rol_despues, nombre_antes_id, nombre_despues_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_aceptada', v_cuenta, v_cuenta, p_invitacion,
            v_invitacion.rol_del_equipo, v_nombre.antes, v_nombre.despues);
  return v_lugar;
end
$function$
;

-- Al final de la transacción en que un negocio recibe o pierde un sistema, acorta las sesiones de su gente si les toca.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_por_acceso()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform identidad.acortar_sesiones_del_negocio(new.negocio_id);
  return null;
end
$function$
;

-- Al final de la transacción en que una asignación nace o cambia (un rol nuevo, otro rol), acorta las sesiones de su cuenta si les toca.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_por_asignacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid;
begin
  -- El índice del plano de control: sin depender del negocio abierto.
  select m.cuenta_id into v_cuenta from control.membresia_de_cuenta m
   where m.negocio_id = new.tenant_id and m.membresia_id = new.membresia_id;
  if v_cuenta is not null then
    perform identidad.trabar_gente_del_negocio(new.tenant_id, true);
    perform identidad.acortar_sesiones_de(v_cuenta);
  end if;
  return null;
end
$function$
;

-- Al final de la transacción en que una membresía nace o cambia de situación o de estado, acorta las sesiones de su cuenta si les toca.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_por_membresia()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform identidad.trabar_gente_del_negocio(new.tenant_id, true);
  perform identidad.acortar_sesiones_de(new.cuenta_id);
  return null;
end
$function$
;

-- Al final de la transacción en que cambian los tiempos de la sesión de un negocio, acorta las sesiones de su gente si les toca.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_por_tiempos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform identidad.acortar_sesiones_del_negocio(new.tenant_id);
  return null;
end
$function$
;

-- Acorta las sesiones abiertas de la cuenta en cada sistema con tiempos, si con sus tiempos de hoy les toca uno más corto, contando este momento como un uso: quien está trabajando tiene todo el tiempo nuevo por delante (decisión 2). Nunca las alarga. Con el candado de las sesiones de la cuenta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_sesiones_de(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_sistema text;
  v_tiempos record;
  v_ahora timestamptz;
begin
  perform identidad.trabar_sesiones_de(p_cuenta);
  v_ahora := pg_catalog.clock_timestamp();
  for v_sistema in
    select distinct s.sistema_codigo from control.sesion s
      join control.sistema_del_equipo q on q.codigo = s.sistema_codigo and q.requiere_acceso
     where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.vence_en > v_ahora
     order by s.sistema_codigo
  loop
    select t.minutos_sin_uso, t.minutos_de_tope into v_tiempos
      from identidad.tiempos_de_sesion(p_cuenta, v_sistema) t;
    -- Lo que daría un uso en este momento, si es menos que lo que tiene.
    update control.sesion s
       set vence_en = identidad.calcular_vencimiento(s.creado_en, v_ahora,
                        v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope)
     where s.cuenta_id = p_cuenta and s.sistema_codigo = v_sistema and s.estado = 'activo'
       and s.vence_en > v_ahora
       and identidad.calcular_vencimiento(s.creado_en, v_ahora,
             v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope) < s.vence_en;
  end loop;
end
$function$
;

-- Acorta, si les toca, las sesiones abiertas de cada cuenta que trabaja o trabajó en el negocio y tiene una sesión abierta de un sistema con tiempos, en orden de cuenta. Primero toma, sin compartir, el candado de la gente del negocio.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.acortar_sesiones_del_negocio(p_negocio uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid;
begin
  -- Antes de leer la lista: quien se suma al negocio a la vez espera a que
  -- esto se confirme, y entonces ve el cambio del negocio.
  perform identidad.trabar_gente_del_negocio(p_negocio, false);
  -- Solo quien tiene una sesión abierta de un sistema con tiempos: los demás
  -- no tienen nada que acortar, y no se les toma el candado. En orden, para
  -- que dos que acortan a la vez no se esperen en círculo.
  for v_cuenta in
    select distinct m.cuenta_id from control.membresia_de_cuenta m
     where m.negocio_id = p_negocio
       and exists (select 1 from control.sesion s
                     join control.sistema_del_equipo q on q.codigo = s.sistema_codigo and q.requiere_acceso
                    where s.cuenta_id = m.cuenta_id and s.estado = 'activo'
                      and s.vence_en > pg_catalog.clock_timestamp())
     order by m.cuenta_id
  loop
    perform identidad.acortar_sesiones_de(v_cuenta);
  end loop;
end
$function$
;

-- Si la cuenta abierta por el portero administra hoy todo el negocio abierto, no solo un local. Sin membresía vigente, no. La usa quien entrega su identificador tributario y, en Talento, la ficha del negocio (RF-TAL-54, RF-TAL-04).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.administra_el_negocio()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select identidad.tiene_permiso_en_todo('identidad.administrar') $function$
;

-- La cuenta con identidad.administrar en todo el negocio suma un local a la primera empresa del negocio abierto. La zona horaria la revisa la tabla (CV038). No da acceso: no pide el segundo paso. El mismo op_id devuelve el mismo local.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.agregar_local(p_op_id uuid, p_nombre text, p_direccion text, p_distrito text, p_division_territorial text, p_zona_horaria text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_empresa uuid;
  v_id uuid;
begin
  perform identidad.revisar_contexto();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('nombre', p_nombre, 'direccion', p_direccion,
    'distrito', p_distrito, 'division', p_division_territorial, 'zona', p_zona_horaria));
  v_hecha := identidad.operacion_hecha(p_op_id, 'agregar_local', v_huella);
  perform identidad.exigir_permiso('identidad.administrar', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select e.id into v_empresa from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_empresa is null then
    raise exception 'El negocio no tiene empresa' using errcode = 'CV090';
  end if;
  v_id := nucleo.uuid_nuevo();
  insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, division_territorial, zona_horaria)
    values (v_tenant, v_id, v_empresa, p_nombre, p_direccion, p_distrito, p_division_territorial, p_zona_horaria);
  perform identidad.anotar_operacion(p_op_id, 'agregar_local', v_huella, pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$
;

-- Cuántas horas vale el segundo paso, cuántos códigos equivocados aguanta y cuántos minutos se bloquea, para la cuenta: los de su fila del equipo de Coddvisor si es del equipo, o los de identidad.regla.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.ajuste_del_segundo_paso(p_cuenta uuid, OUT horas integer, OUT intentos integer, OUT minutos integer)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  select min(e.horas_del_segundo_paso), min(e.intentos_del_segundo_paso), min(e.minutos_de_bloqueo)
    into horas, intentos, minutos
    from control.equipo_coddvisor e
    where e.cuenta_id = p_cuenta and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  horas := coalesce(horas, identidad.regla_de('identidad.horas_del_segundo_paso'));
  intentos := coalesce(intentos, identidad.regla_de('identidad.intentos_del_segundo_paso'));
  minutos := coalesce(minutos, identidad.regla_de('identidad.minutos_de_bloqueo'));
end
$function$
;

-- Una anotación nace con quién, y frena todo cambio que no sea vaciar a la persona pasados los años de identidad.anos_de_retencion_del_equipo (RF-NEG-12).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.anotacion_solo_vacia_la_persona()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.actor_id is null or new.cuenta_id is null then
      raise exception 'Lo anotado por el equipo dice quién' using errcode = '23502';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - 'actor_id' - 'cuenta_id') = (pg_catalog.to_jsonb(old) - 'actor_id' - 'cuenta_id')
     and (new.actor_id is null or new.actor_id = old.actor_id)
     and (new.cuenta_id is null or new.cuenta_id = old.cuenta_id)
     and (new.actor_id, new.cuenta_id) is distinct from (old.actor_id, old.cuenta_id)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es quién, que se vacía pasados los años de retención' using errcode = 'CV002';
end
$function$
;

-- El trabajo anota cómo le fue a un correo que tomó: enviado, fallido (no se intenta más) o pendiente, con cuántos segundos espera el próximo intento (de 1 a 43200) y si este intento o uno anterior quizá salió. Verdadero si lo anotó. Falso si ya no espera, porque salió, falló o la invitación se cerró, o si otro lo tomó después: quien llega tarde solo puede decir que sí salió (RF-TAL-52). Otra cosa, 22023. La ejecuta solo el trabajo; la aplicación no.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION identidad.anotar_correo_al_equipo(p_correo uuid, p_intento integer, p_como text, p_espera integer, p_quiza_salio boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_como is null or p_como not in ('enviado', 'fallido', 'pendiente')
     or (p_como = 'pendiente') is distinct from (p_espera is not null)
     or (p_como = 'pendiente') is distinct from (p_quiza_salio is not null)
     or p_espera < 1 or p_espera > 43200 then
    raise exception 'Un correo queda enviado, fallido o pendiente: con su espera, de 1 segundo a 12 horas, y si quizá salió' using errcode = '22023';
  end if;
  update control.envio_de_correo e
     set situacion = p_como,
         enviado_en = case when p_como = 'enviado' then pg_catalog.clock_timestamp() end,
         pudo_salir_en = case when p_quiza_salio is false then null else e.pudo_salir_en end,
         proximo_intento_en = case when p_como = 'pendiente'
           then pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_espera) else e.proximo_intento_en end
    where e.id = p_correo and e.situacion = 'pendiente'
      and (e.intentos = p_intento or (p_como = 'enviado' and e.intentos > p_intento));
  return found;
end
$function$
;

-- Dice si el correo de ese código salió o no. Lo que salió queda así, y uno que ya se acertó no pasa a no haber salido. Si el proveedor no respondió no se sabe, y entonces no se llama: cuenta como si hubiera salido. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.anotar_envio_del_codigo(p_id uuid, p_salio boolean)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  update control.codigo_de_entrada set envio = case when p_salio then 'salio' else 'no_salio' end
   where id = p_id and p_salio is not null and envio <> 'salio' and vaciado_en is null
     -- Uno que se acertó llegó, diga lo que diga el proveedor.
     and (p_salio or situacion not in ('acertado', 'usado'))
$function$
;

-- El disparador de identidad.membresia que anota en control.acceso_retirado que un integrante quedó suspendido o de baja (RF-TAL-16), por cualquier camino. Reactivar o invitar otra vez no anota nada ni borra lo anotado.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.anotar_membresia_retirada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('membresia', new.id,
    -- Una fila que deja de estar activa no da acceso: vuelve a quedar de baja.
    case when new.estado = 'activo' and new.situacion = 'suspendida' then 'suspendida' else 'de_baja' end,
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- Anota el secreto cifrado de la app de códigos de la cuenta abierta, pendiente de confirmar. Una ya activa no se cambia desde la aplicación (CV053); bloqueada, tampoco (CV056).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.anotar_mi_segundo_paso(p_secreto_cifrado text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  perform identidad.poner_app_pendiente(v_cuenta, p_secreto_cifrado);
end
$function$
;

-- Anota que la operación con ese op_id ya se hizo y lo que respondió.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.anotar_operacion(p_op_id uuid, p_tipo text, p_huella text, p_resultado jsonb)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into identidad.operacion (tenant_id, id, op_id, tipo, huella, resultado)
    values (nucleo.tenant_actual(), nucleo.uuid_nuevo(), p_op_id, p_tipo, p_huella, p_resultado)
  $function$
;

-- Anota una operación hecha de la persona del equipo abierta, con lo que respondió: solo identificadores y fechas (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.anotar_operacion_del_equipo(p_op_id uuid, p_tipo text, p_huella text, p_resultado jsonb)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), nucleo.equipo_actual(), p_op_id, p_tipo, p_huella, p_resultado)
$function$
;

-- Anota que la persona volvió a probar quién es: la sesión nueva es de la misma cuenta y del mismo sistema que la de antes, y no es la misma (CV363). En una operación deja la prueba, que vale los minutos de identidad.minutos_de_la_prueba, pasa el negocio abierto a la sesión nueva y cierra la de antes. La llama la entrada, nunca la aplicación.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.anotar_prueba(p_sesion uuid, p_sesion_de_antes uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_nueva record;
  v_antes record;
begin
  if p_motivo is null or p_motivo not in ('preparar_app', 'pedir_ayuda') then
    raise exception 'Una prueba de quién es no sirve para «%»', p_motivo using errcode = '22023';
  end if;
  -- Las sesiones de esa cuenta, en fila con todo lo que las cierra o las acorta.
  perform identidad.trabar_sesiones_de(s.cuenta_id) from control.sesion s where s.id = p_sesion_de_antes;
  perform 1 from control.sesion s where s.id in (p_sesion, p_sesion_de_antes) order by s.id for update;
  select s.cuenta_id, s.sistema_codigo, s.creado_en into v_nueva from control.sesion s
   where s.id = p_sesion and s.estado = 'activo' and s.vence_en > pg_catalog.now();
  select s.cuenta_id, s.sistema_codigo, s.creado_en, s.negocio_activo_id into v_antes from control.sesion s
   where s.id = p_sesion_de_antes and s.estado = 'activo' and s.vence_en > pg_catalog.now();
  if v_nueva.cuenta_id is null or v_antes.cuenta_id is null or p_sesion = p_sesion_de_antes
     or v_nueva.cuenta_id <> v_antes.cuenta_id or v_nueva.sistema_codigo <> v_antes.sistema_codigo
     or v_nueva.creado_en < v_antes.creado_en
     or exists (select 1 from control.prueba_de_quien_es p where p.sesion_id = p_sesion) then
    raise exception 'Esa sesión no prueba quién es la persona de la otra' using errcode = 'CV363';
  end if;
  insert into control.prueba_de_quien_es (id, cuenta_id, sesion_id, sesion_de_antes_id, motivo, vence_en)
    values (nucleo.uuid_nuevo(), v_nueva.cuenta_id, p_sesion, p_sesion_de_antes, p_motivo,
            pg_catalog.clock_timestamp() + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_la_prueba')));
  -- Sigue en el mismo negocio, y la sesión de antes, también la copiada, se cierra.
  update control.sesion set negocio_activo_id = v_antes.negocio_activo_id where id = p_sesion;
  update control.sesion set estado = 'eliminado' where id = p_sesion_de_antes;
end
$function$
;

-- El disparador de identidad.asignacion que anota en control.acceso_retirado que a un integrante se le archivó un rol (RF-TAL-16), con la huella de su membresía: al restaurar una copia queda sin rol, y el dueño le vuelve a dar el suyo. También al darlo de baja, que archiva sus roles.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.anotar_rol_retirado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('membresia', new.membresia_id, 'sin_rol', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- Anota el secreto cifrado de la app de códigos de la persona del equipo abierta, pendiente de confirmar. Uno ya activo no se cambia desde la aplicación (CV053).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.anotar_segundo_paso(p_secreto_cifrado text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  perform identidad.anotar_mi_segundo_paso(p_secreto_cifrado);
end
$function$
;

-- Anota qué sesión abrió un código, en la misma transacción en que nace (RF-TAL-55). La sesión tiene que decir que nació con un código y ser de la cuenta activa de ese correo, y el código no puede tener otra: si no, CV380, y se deshace todo. Así un código nunca deja dos sesiones vivas. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.anotar_sesion_del_codigo(p_id uuid, p_op_id uuid, p_sesion uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  update control.codigo_de_entrada c set sesion_id = p_sesion
   where c.id = p_id and c.situacion = 'usado' and c.entrada_op_id = p_op_id and c.sesion_id is null
     and c.vaciado_en is null
     and not exists (select 1 from control.codigo_de_entrada o where o.sesion_id = p_sesion)
     and exists (select 1 from control.sesion s join control.cuenta u on u.id = s.cuenta_id
                  where s.id = p_sesion and s.estado = 'activo' and s.entro_con = 'codigo'
                    and u.estado = 'activo' and u.situacion = 'activa'
                    and identidad.huella_del_correo(u.correo) = c.huella_del_correo);
  if not found then
    raise exception 'Esa sesión no es la que abrió ese código' using errcode = 'CV380';
  end if;
end
$function$
;

-- Anota que la persona abierta usó su sesión del sistema hace tantos segundos, y devuelve cuándo vence y cuántos minutos sin uso aguanta hoy (decisiones 2 y 3). Un uso nunca adelanta el cierre; uno del futuro cuenta como ahora; uno de antes del último no cambia nada; y uno que llega tarde no revive una sesión vencida o cerrada. Una sesión de Talento, o de un sistema que no es el de la llave del portero, no cambia y no dice minutos; la de quien ya no trabaja en ningún negocio con el sistema no se alarga. Una sesión que no es de la persona, o sin persona abierta, CV090.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.anotar_uso_de_sesion(p_sesion uuid, p_hace_segundos integer, OUT vence_en timestamp with time zone, OUT minutos_sin_uso integer)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sesion record;
  v_tiempos record;
  v_ahora timestamptz;
  v_uso timestamptz;
  v_vence timestamptz;
begin
  if v_cuenta is null then
    raise exception 'Un uso se anota con la persona abierta por el portero' using errcode = 'CV090';
  end if;
  -- En fila con entrar y con acortar los tiempos de esta cuenta. También con
  -- sus negocios: quien acorta uno mira si hay sesiones antes de pedir el
  -- candado de cada cuenta, y la que se alarga justo al vencer no se ve.
  perform identidad.trabar_gente_y_sesiones_de(v_cuenta);
  select s.cuenta_id, s.sistema_codigo, s.creado_en, s.ultimo_uso_en, s.vence_en, s.estado into v_sesion
    from control.sesion s where s.id = p_sesion
    for update;
  if not found or v_sesion.cuenta_id <> v_cuenta then
    raise exception 'Esa no es una sesión de la persona abierta' using errcode = 'CV090';
  end if;
  vence_en := v_sesion.vence_en;
  -- Una sesión de un sistema sin tiempos (Talento) no cambia; tampoco la de un
  -- sistema que no es el de la llave con que abrió el portero.
  if not exists (select 1 from control.sistema_del_equipo q
                  where q.codigo = v_sesion.sistema_codigo and q.requiere_acceso and q.estado = 'activo')
     or v_sesion.sistema_codigo is distinct from nucleo.sistema_firmado() then
    return;
  end if;
  select t.minutos_sin_uso, t.minutos_de_tope into v_tiempos
    from identidad.tiempos_de_sesion(v_cuenta, v_sesion.sistema_codigo) t;
  minutos_sin_uso := v_tiempos.minutos_sin_uso;
  -- La hora de ahora, no la de now(): pudo esperar el candado.
  v_ahora := pg_catalog.clock_timestamp();
  -- Un uso que llega tarde no revive una sesión vencida o cerrada.
  if v_sesion.estado <> 'activo' or v_sesion.vence_en <= v_ahora then
    return;
  end if;
  -- Quien ya no trabaja en ningún negocio con el sistema no la alarga.
  if not identidad.trabaja_con_el_sistema(v_cuenta, v_sesion.sistema_codigo) then
    return;
  end if;
  -- Uno del futuro cuenta como ahora; uno de antes del último no cambia nada.
  v_uso := v_ahora - pg_catalog.make_interval(secs => greatest(coalesce(p_hace_segundos, 0), 0));
  if v_sesion.ultimo_uso_en is not null and v_uso <= v_sesion.ultimo_uso_en then
    return;
  end if;
  -- Nunca adelanta el cierre.
  v_vence := greatest(v_sesion.vence_en,
    identidad.calcular_vencimiento(v_sesion.creado_en, v_uso, v_tiempos.minutos_sin_uso, v_tiempos.minutos_de_tope));
  update control.sesion s set ultimo_uso_en = v_uso, vence_en = v_vence where s.id = p_sesion;
  vence_en := v_vence;
end
$function$
;

-- La app de códigos viva de una cuenta y su situación: no_tiene (ninguna, o una sin su primer código), espera (todavía no da accesos) o vale. No se guarda en ningún lado: toda puerta la pregunta aquí.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.app_de(p_cuenta uuid, OUT app_id uuid, OUT situacion text, OUT confirmada_en timestamp with time zone, OUT vale_desde timestamp with time zone, OUT aviso_hasta timestamp with time zone, OUT bloqueada boolean)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  select s.id, s.confirmada_en, s.vale_desde, s.aviso_hasta, coalesce(s.bloqueado_hasta > pg_catalog.clock_timestamp(), false)
    into app_id, confirmada_en, vale_desde, aviso_hasta, bloqueada
    from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo';
  bloqueada := coalesce(bloqueada, false);
  situacion := case
    when app_id is null or confirmada_en is null then 'no_tiene'
    when vale_desde is null or vale_desde > pg_catalog.clock_timestamp() then 'espera'
    else 'vale' end;
end
$function$
;

-- Cuándo vence una sesión que nació y se usó por última vez en esos momentos, con esos tiempos: lo más temprano entre el último uso más el tiempo sin uso; el tope, o el último uso más la pausa, lo que llegue después; y el tope más el día de más (decisión 2).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.calcular_vencimiento(p_creada timestamp with time zone, p_ultimo_uso timestamp with time zone, p_minutos_sin_uso integer, p_minutos_de_tope integer)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select least(
      p_ultimo_uso + pg_catalog.make_interval(mins => p_minutos_sin_uso),
      greatest(p_creada + pg_catalog.make_interval(mins => p_minutos_de_tope),
               p_ultimo_uso + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_pausa_al_tope'))),
      p_creada + pg_catalog.make_interval(mins => p_minutos_de_tope)
        + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_de_mas_al_tope')))
  $function$
;

-- Cambia el identificador tributario de la empresa del negocio abierto si la cuenta es su dueña principal activa (CV089) y sigue siendo el que vio (CV116): vacía la razón social guardada y su mirada, y anota quién, cuándo, el anterior y el nuevo. Uno que ya tiene negocio activo en el país, CV095; el mismo de hoy no anota nada. La llama empleo.corregir_identificador_tributario, que revisa que no haya avisos enviados.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.cambiar_identificador_tributario(p_op_id uuid, p_visto text, p_identificador text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_empresa uuid;
  v_anterior text;
  v_restriccion text;
begin
  perform identidad.revisar_contexto();
  if not identidad.es_la_duena_principal() then
    raise exception 'Solo la dueña principal corrige el identificador' using errcode = 'CV089';
  end if;
  select e.id, e.identificador_tributario into strict v_empresa, v_anterior from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo'
    order by e.creado_en, e.id limit 1 for update;
  if v_anterior is distinct from p_visto then
    raise exception 'El identificador ya no es el que la persona vio' using errcode = 'CV116';
  end if;
  if v_anterior = p_identificador then
    return;
  end if;
  -- La razón social y su mirada eran del identificador anterior.
  begin
    update nucleo.empresa set identificador_tributario = p_identificador,
        razon_social = null, razon_social_mirada_en = null
      where tenant_id = v_tenant and id = v_empresa;
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'empresa_un_negocio_por_identificador' then
      raise exception 'Ese identificador tributario ya tiene un negocio activo en el país'
        using errcode = 'CV095';
    end if;
    raise;
  end;
  insert into control.correccion_del_identificador
      (id, negocio_id, op_id, corregido_por, corregido_en, identificador_anterior, identificador_nuevo)
    values (nucleo.uuid_nuevo(), v_tenant, p_op_id, v_cuenta, pg_catalog.clock_timestamp(), v_anterior, p_identificador);
end
$function$
;

-- Pone el nombre del negocio abierto (RF-TAL-54). Es la única puerta que lo cambia después de abrirlo. Con la cuenta del negocio firmada pide administrar todo el negocio (CV044); firmado sin cuenta, es el equipo que aprobó el cambio. No sabe si el nombre tiene que esperar: eso lo decide empleo, la única que la ejecuta. La aplicación no la llama.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.cambiar_nombre_del_negocio(p_nombre text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Cambiar el nombre pide un negocio abierto' using errcode = 'CV042';
  end if;
  -- Con una cuenta firmada, la del negocio que guarda: administra todo el negocio.
  -- Sin cuenta, firma el sistema: es el equipo de Coddvisor, que aprueba.
  if nucleo.cuenta_actual() is not null and not identidad.tiene_permiso_en_todo('identidad.administrar') then
    raise exception 'Solo quien administra todo el negocio cambia su nombre' using errcode = 'CV044';
  end if;
  if pg_catalog.btrim(coalesce(p_nombre, '')) = '' then
    raise exception 'El nombre del negocio no puede quedar vacío' using errcode = '22023';
  end if;
  update nucleo.tenant set nombre = p_nombre where id = v_tenant and nombre is distinct from p_nombre;
end
$function$
;

-- La cuenta con identidad.administrar, con su segundo paso en esta sesión (CV088), le da a otro integrante un rol que puede dar (CV087, CV089) en lugar del que tenía, sobre la versión que vio (CV057). Nunca la propia ni la del principal; a otro dueño, solo el principal (revisar_sobre). Devuelve la versión nueva de la membresía. El mismo op_id devuelve lo mismo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cambiar_rol(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_rol text, p_local uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_membresia identidad.membresia;
  v_version integer;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'membresia', p_membresia, 'version', p_version, 'rol', p_rol, 'local', p_local));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_rol', v_huella);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.id = p_membresia and m.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.administrar', null, false, p_sesion, true);
    raise exception 'El integrante no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.administrar', p_local, p_local is null, p_sesion, true);
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform identidad.revisar_sobre(v_actor, v_membresia);
  if v_membresia.situacion = 'de_baja' then
    raise exception 'A quien está de baja se lo vuelve a invitar' using errcode = 'CV092', detail = 'de_baja';
  end if;
  if p_version is distinct from v_membresia.version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  perform identidad.revisar_rol_que_doy(v_actor, p_rol, p_local);
  -- El rol de antes se archiva (con quién y cuándo, en sus sellos) y nace el nuevo.
  update identidad.asignacion set estado = 'eliminado'
    where tenant_id = v_tenant and membresia_id = p_membresia and estado = 'activo';
  insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id)
    values (v_tenant, nucleo.uuid_nuevo(), p_membresia, p_rol, p_local);
  -- La membresía sube de versión: quien la vio antes no pisa este cambio.
  update identidad.membresia set situacion = situacion where tenant_id = v_tenant and id = p_membresia
    returning version into v_version;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$function$
;

-- Cambia el rol de una persona del equipo en el sistema abierto, sobre el lugar que se vio: lo cierra y abre otro en el mismo instante (RF-TAL-52). Pide la parte sumar_al_equipo (CV052) y un código nuevo de la app (CV088, CV053, CV056, CV360, CV361). Si no está, CV470; uno mismo, CV471; del piso, CV472; ya cambió, CV466; un rol que no se ofrece, CV465. Repetir con el mismo op_id da lo mismo, y dar el que ya tiene no cambia nada. Devuelve su lugar de ahora.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cambiar_rol_del_equipo(p_op_id uuid, p_paso bigint, p_lugar uuid, p_rol text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'cambiar_rol', nucleo.equipo_sistema_actual(), 'lugar', p_lugar, 'rol', p_rol));
  v_hecha jsonb;
  v_lugar record;
  v_ahora timestamptz;
  v_nuevo uuid;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'cambiar_rol', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'lugar')::uuid;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  -- Mientras esperaba los candados, a quien lo pide pudieron quitarle el acceso.
  perform identidad.revisar_quien_suma();
  perform identidad.exigir_lugar_abierto(v_lugar.origen, v_lugar.vigente_hasta);
  if v_lugar.rol = p_rol then
    -- También se anota: ese op_id ya no sirve para otro cambio.
    perform identidad.anotar_operacion_del_equipo(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('lugar', p_lugar));
    return p_lugar;
  end if;
  if not identidad.rol_del_equipo_vigente(p_rol, v_sistema, true) then
    raise exception 'Ese rol no se da desde el panel en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_codigo_del_equipo(p_paso);
  v_ahora := pg_catalog.clock_timestamp();
  update control.equipo_coddvisor set vigente_hasta = v_ahora where id = p_lugar;
  v_nuevo := nucleo.uuid_nuevo();
  -- El insert va aquí y no en una ayuda: así el verificador ve que esta puerta da un acceso y gasta un código.
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id,
      horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
    select v_nuevo, e.cuenta_id, p_rol, v_ahora, e.sistema, 'panel', e.id,
           e.horas_del_segundo_paso, e.intentos_del_segundo_paso, e.minutos_de_bloqueo
      from control.equipo_coddvisor e where e.id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_antes, rol_despues)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'rol_cambiado', v_actor, v_lugar.cuenta_id, v_lugar.rol, p_rol);
  perform identidad.cancelar_lo_que_mando(v_actor, v_lugar.cuenta_id, v_sistema);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'cambiar_rol', v_huella, pg_catalog.jsonb_build_object('lugar', v_nuevo));
  return v_nuevo;
end
$function$
;

-- La cuenta con identidad.administrar suspende, reactiva (solo a quien está suspendido) o da de baja a otro integrante, sobre la versión que vio (CV057). Suspender y dar de baja no piden el segundo paso y cancelan sus invitaciones pendientes; reactivar pide el segundo paso (CV088) y cuenta en el tope del plan (CV084). Dar de baja archiva sus roles; a quien está de baja no se lo reactiva: se le invita otra vez (CV092 con de_baja en el detalle). Nunca la propia ni la del principal; a otro dueño, solo el principal. Un paso que no está en la lista es CV092. Vale desde el pedido siguiente: el portero revisa la membresía en cada uno. Devuelve la versión nueva.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cambiar_situacion(p_op_id uuid, p_sesion uuid, p_membresia uuid, p_version integer, p_hacia text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_membresia identidad.membresia;
  v_version integer;
  v_da_acceso boolean := p_hacia = 'activa';
begin
  perform identidad.revisar_contexto();
  if p_hacia is null or p_hacia not in ('activa', 'suspendida', 'de_baja') then
    raise exception 'La situación % no existe', p_hacia using errcode = '22023';
  end if;
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'membresia', p_membresia, 'version', p_version, 'hacia', p_hacia));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_situacion', v_huella);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.id = p_membresia and m.estado = 'activo' for update;
  -- Suspender y dar de baja quitan acceso: no piden el segundo paso, para que
  -- se pueda en una emergencia. Reactivar lo da: lo pide.
  v_actor := identidad.exigir_permiso('identidad.administrar', null, false, p_sesion, v_da_acceso);
  if v_membresia.id is null then
    raise exception 'El integrante no existe para esta cuenta' using errcode = 'CV090';
  end if;
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  perform identidad.revisar_sobre(v_actor, v_membresia);
  -- De baja no se vuelve por esta puerta: se le invita otra vez, con su correo
  -- y el rol que se le dé (talento.integrantes.baja_texto).
  if v_membresia.situacion = 'de_baja' then
    raise exception 'A quien está de baja se lo vuelve a invitar' using errcode = 'CV092', detail = 'de_baja';
  end if;
  if p_version is distinct from v_membresia.version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  if (v_membresia.situacion, p_hacia) not in (('activa', 'suspendida'), ('activa', 'de_baja'),
      ('suspendida', 'activa'), ('suspendida', 'de_baja')) then
    raise exception 'De % no se pasa a %', v_membresia.situacion, p_hacia using errcode = 'CV092';
  end if;
  if v_da_acceso then
    perform identidad.revisar_tope(1);
    update identidad.membresia set situacion = p_hacia where tenant_id = v_tenant and id = p_membresia;
  elsif identidad.quitar_acceso_de(v_tenant, p_membresia, p_hacia) <> 'quitado' then
    raise exception 'De % no se pasa a %', v_membresia.situacion, p_hacia using errcode = 'CV092';
  end if;
  select m.version into v_version from identidad.membresia m where m.tenant_id = v_tenant and m.id = p_membresia;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_situacion', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$function$
;

-- La cuenta con identidad.tiempos_de_sesion en todo el negocio (hoy, solo el dueño; CV044) elige cuántos minutos sin uso aguanta la sesión del sistema de un rol, de la lista corta de ese rol y nunca más que su máximo (CV145). Rige desde este momento, también en las sesiones abiertas de ese rol en este negocio, al final de la transacción: quien está trabajando tiene todo el tiempo nuevo por delante. Sin una membresía vigente, CV090. Devuelve los minutos. El mismo op_id devuelve lo mismo; con otros datos, CV051.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cambiar_tiempo_de_sesion(p_op_id uuid, p_rol text, p_minutos integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid;
  v_huella text;
  v_hecha jsonb;
  v_hoy integer;
  v_momento timestamptz;
begin
  perform identidad.revisar_contexto();
  -- Antes de mirar el permiso: si hay que esperar a otro dueño, el permiso se
  -- revisa después de la espera.
  v_tenant := identidad.trabar_tiempos_de_sesion();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('rol', p_rol, 'minutos', p_minutos));
  v_hecha := identidad.operacion_hecha(p_op_id, 'cambiar_tiempo_de_sesion', v_huella);
  perform identidad.exigir_permiso('identidad.tiempos_de_sesion', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'minutos')::integer;
  end if;
  if p_rol is null or p_minutos is null then
    raise exception 'Falta el rol o el tiempo' using errcode = '22004';
  end if;
  if not exists (select 1 from identidad.sin_uso_permitido p
                   join identidad.sesion_de_rol r on r.rol_codigo = p.rol_codigo and r.estado = 'activo'
                  where p.rol_codigo = p_rol and p.minutos = p_minutos and p.estado = 'activo'
                    and p.minutos <= r.minutos_sin_uso) then
    raise exception 'Ese tiempo no está en la lista del rol %', p_rol using errcode = 'CV145';
  end if;
  perform identidad.sembrar_tiempos_de_sesion();
  select n.minutos_sin_uso into v_hoy from identidad.sesion_del_negocio n
   where n.tenant_id = v_tenant and n.rol_codigo = p_rol and n.estado = 'activo' and n.vigente_hasta is null;
  if v_hoy is distinct from p_minutos then
    -- La hora del momento y no la de now(), que es de antes de esperar el
    -- candado; y siempre después del tramo que se cierra.
    select greatest(pg_catalog.clock_timestamp(), pg_catalog.max(n.vigente_desde) + interval '1 microsecond')
      into v_momento
      from identidad.sesion_del_negocio n where n.tenant_id = v_tenant and n.rol_codigo = p_rol;
    update identidad.sesion_del_negocio set vigente_hasta = v_momento
     where tenant_id = v_tenant and rol_codigo = p_rol and estado = 'activo' and vigente_hasta is null;
    insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde)
      values (v_tenant, nucleo.uuid_nuevo(), p_rol, p_minutos, v_momento);
  end if;
  perform identidad.anotar_operacion(p_op_id, 'cambiar_tiempo_de_sesion', v_huella,
    pg_catalog.jsonb_build_object('minutos', p_minutos));
  return p_minutos;
end
$function$
;

-- La cuenta con identidad.invitar en el lugar de la invitación la cancela si sigue pendiente (CV085 si no); la de un rol que maneja solo el principal, solo él (CV089). Vacía su correo, el de su alta permitida (que queda inactiva con cancelada:<id>) y la huella de invitar. No da acceso: no pide el segundo paso. El mismo op_id no la cancela dos veces.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cancelar_invitacion(p_op_id uuid, p_invitacion uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('invitacion', p_invitacion));
  v_hecha jsonb;
  v_invitacion identidad.invitacion;
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  perform identidad.trabar_integrantes(v_tenant);
  v_hecha := identidad.operacion_hecha(p_op_id, 'cancelar_invitacion', v_huella);
  select * into v_invitacion from identidad.invitacion i
    where i.tenant_id = v_tenant and i.id = p_invitacion and i.estado = 'activo' for update;
  if not found then
    perform identidad.exigir_permiso('identidad.invitar', null, false, null, false);
    raise exception 'La invitación no existe para esta cuenta' using errcode = 'CV090';
  end if;
  v_actor := identidad.exigir_permiso('identidad.invitar', v_invitacion.establecimiento_id,
                                      v_invitacion.establecimiento_id is null, null, false);
  -- La invitación con un rol que maneja solo el principal la cancela solo él (RF-NEG-04).
  if exists (select 1 from identidad.rol r where r.codigo = v_invitacion.rol_codigo and r.es_solo_del_principal)
     and not identidad.es_principal(v_actor) then
    raise exception 'Solo el dueño principal cancela una invitación con el rol %', v_invitacion.rol_codigo using errcode = 'CV089';
  end if;
  if v_hecha is not null then
    return;
  end if;
  if not identidad.cancelar_invitacion_de(p_invitacion) then
    raise exception 'La invitación ya no está pendiente' using errcode = 'CV085';
  end if;
  perform identidad.anotar_operacion(p_op_id, 'cancelar_invitacion', v_huella, '{}'::jsonb);
end
$function$
;

-- Cancela una invitación al equipo que espera, sobre el envío que se vio: se vacían el correo y el nombre, su enlace deja de servir y la cuenta de ese correo ya no puede nacer con ella (RF-TAL-52). La cancela quien ve quiénes son del equipo (CV052), sin código. Si no existe, CV460; si ya cambió, CV466; si ya no espera, CV467. Repetir con el mismo op_id no cambia nada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.cancelar_invitacion_al_equipo(p_op_id uuid, p_invitacion uuid, p_envio integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'cancelar_al_equipo', nucleo.equipo_sistema_actual(), 'invitacion', p_invitacion, 'envio', p_envio));
begin
  perform identidad.revisar_quienes();
  if identidad.operacion_del_equipo_hecha(p_op_id, 'cancelar', v_huella) is not null then
    return;
  end if;
  perform identidad.invitacion_que_espera(nucleo.equipo_sistema_actual(), p_invitacion, p_envio);
  perform identidad.revisar_quienes();
  update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null where id = p_invitacion;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), nucleo.equipo_sistema_actual(), 'panel', 'invitacion_cancelada', nucleo.equipo_actual(), p_invitacion);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'cancelar', v_huella, '{}'::jsonb);
end
$function$
;

-- El núcleo de cancelar una invitación pendiente del negocio abierto (RF-TAL-16): su enlace ya no sirve, y su correo y el de su alta permitida se vacían. No manda ningún correo. Devuelve si la canceló: una que ya no está pendiente no cambia. No revisa quién lo pide. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.cancelar_invitacion_de(p_invitacion uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  update identidad.invitacion set situacion = 'cancelada', correo = null
    where tenant_id = nucleo.tenant_actual() and id = p_invitacion and situacion = 'pendiente' and estado = 'activo';
  if not found then
    return false;
  end if;
  perform identidad.olvidar_correo_de_invitacion(p_invitacion, 'cancelada');
  return true;
end
$function$
;

-- Cancela todas las invitaciones al equipo que esperan, en todo sistema, y lo anota como del flujo revisado: se vacían el correo y el nombre, su enlace deja de servir y el correo por mandar no sale (RF-TAL-16, RF-TAL-52). Devuelve cuántas. Es para restaurar una copia: la ejecuta solo el rol de ese flujo, coddvisor_olvidos.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION identidad.cancelar_invitaciones_al_equipo()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuantas integer;
begin
  with canceladas as (
    update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null
      where situacion = 'pendiente' returning id, sistema
  )
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, invitacion_id)
    select nucleo.uuid_nuevo(), c.sistema, 'flujo', 'invitacion_cancelada', c.id from canceladas c;
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$function$
;

-- Cancela, sin correo, todas las invitaciones pendientes de todos los negocios (RF-TAL-16), con el mismo núcleo que identidad.cancelar_invitacion, y devuelve cuántas. Una copia restaurada devuelve pendiente la que se aceptó o se canceló después de tomarla, y con su enlace volvería a entrar quien ya no trabaja ahí: el dueño vuelve a invitar. Pasa por todos los negocios, con cada uno firmado y sin cuenta, y vuelve al contexto de quien llamó. La ejecuta solo el rol del flujo de restaurar. Repetirla no cambia nada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION identidad.cancelar_invitaciones_pendientes()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_negocio uuid;
  v_invitacion uuid;
  v_cuantas integer := 0;
begin
  -- Una invitación solo se ve con su negocio firmado: se miran todos. Los
  -- negocios salen de control.membresia_de_cuenta, que no tiene seguridad por
  -- fila: todo negocio nace con la membresía de quien lo abre.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in select distinct m.negocio_id from control.membresia_de_cuenta m order by m.negocio_id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    -- Sin el candado de los integrantes: serían tantos como negocios, duran hasta
    -- confirmar y no caben. Basta la fila trabada: quien acepta o vacía la suya
    -- la traba también y vuelve a mirar cómo está.
    for v_invitacion in
      select i.id from identidad.invitacion i
       where i.tenant_id = v_negocio and i.situacion = 'pendiente' and i.estado = 'activo'
       order by i.id
         for update
    loop
      if identidad.cancelar_invitacion_de(v_invitacion) then
        v_cuantas := v_cuantas + 1;
      end if;
    end loop;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cuantas;
end
$function$
;

-- Si esa persona ya no puede sumar gente en ese sistema, cancela las invitaciones pendientes que mandó ella por última vez, y lo anota a nombre de quien la movió (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.cancelar_lo_que_mando(p_actor uuid, p_cuenta uuid, p_sistema text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Si todavía puede sumar gente (solo le cambiaron el rol), lo que mandó sigue valiendo.
  if exists (select 1 from control.equipo_coddvisor e
               join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = 'sumar_al_equipo' and p.estado = 'activo'
               cross join (select pg_catalog.clock_timestamp() as ahora) h
              where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
                and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
                and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)) then
    return;
  end if;
  -- No espera a nadie: a quien está aceptando una de ellas la frena la propia puerta de aceptar.
  with suyas as (
    select i.id from control.invitacion_al_equipo i
     where i.sistema = p_sistema and i.situacion = 'pendiente'
       and p_cuenta = (select c.actor_id from control.cambio_del_equipo c
                        where c.invitacion_id = i.id and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
                        order by c.creado_en desc, c.id desc limit 1)
     order by i.id for update of i skip locked
  ), canceladas as (
    update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null
     where id in (select s.id from suyas s) returning id
  )
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    select nucleo.uuid_nuevo(), p_sistema, 'panel', 'invitacion_cancelada', p_actor, c.id from canceladas c;
end
$function$
;

-- El núcleo de cerrar un lugar del equipo de Coddvisor (RF-TAL-16): deja de valer al empezar ese día, en UTC, unas horas antes que la fecha exacta. Si empezó ese mismo día o después, se desactiva. Devuelve si lo cerró: uno que ya no vale, o que termina antes, no cambia. Uno que no existe, CV043. Actúa como el sistema, sin cuenta, y vuelve al contexto de quien llamó. No revisa quién lo pide. La aplicación no lo ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.cerrar_lugar_del_equipo_de(p_lugar uuid, p_dia date)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_desde timestamptz;
  v_hasta timestamptz;
  v_estado text;
  v_cierre timestamptz := p_dia::timestamp at time zone 'UTC';
  v_cambiadas integer;
begin
  if p_lugar is null or p_dia is null then
    raise exception 'Cerrar un lugar del equipo pide su id y el día' using errcode = '22004';
  end if;
  select e.vigente_desde, e.vigente_hasta, e.estado into v_desde, v_hasta, v_estado
    from control.equipo_coddvisor e where e.id = p_lugar for update;
  if not found then
    raise exception 'El lugar del equipo no existe' using errcode = 'CV043';
  end if;
  -- Ya no da acceso, o deja de darlo antes: no se alarga ni se reabre.
  if v_estado <> 'activo' or v_hasta <= v_cierre then
    return false;
  end if;
  -- Como el sistema: el piso del equipo cambia sin una cuenta abierta.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  if v_cierre > v_desde then
    update control.equipo_coddvisor set vigente_hasta = v_cierre where id = p_lugar;
  else
    -- Empezó ese mismo día o después: no puede terminar antes de empezar
    -- (equipo_coddvisor_vigencia), así que se desactiva.
    update control.equipo_coddvisor set estado = 'inactivo' where id = p_lugar;
  end if;
  get diagnostics v_cambiadas = row_count;
  if v_cambiadas <> 1 then
    raise exception 'Cerrar el lugar cambió % filas', v_cambiadas using errcode = 'CV043';
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return true;
end
$function$
;

-- Cierra todas las sesiones vigentes de todas las cuentas, en todos los sistemas (RF-TAL-16), y devuelve cuántas. Una vencida no sirve y queda como está, para no alargar el plazo de un perfil sin uso (RF-TAL-20). Una copia restaurada devuelve abiertas las que se cerraron después de tomarla, y nada dice cuáles: cada persona vuelve a entrar. La ejecuta solo el rol del flujo de restaurar, con Talento cerrado. Repetirla no cambia nada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION identidad.cerrar_todas_las_sesiones()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuantas integer;
begin
  -- Sin el candado de las sesiones de cada cuenta: serían tantos como cuentas.
  -- Anotar un uso no vuelve a abrir una sesión cerrada, y Talento está cerrado.
  -- Una que ya venció no sirve y no se toca: su última hora dice cuándo entró
  -- la persona por última vez (identidad.ultima_entrada_antes_de), y cambiarla
  -- hoy alargaría el plazo de quien ya no usa Talento (RF-TAL-20).
  update control.sesion set estado = 'eliminado'
   where estado <> 'eliminado' and vence_en > pg_catalog.now();
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$function$
;

-- Cuenta un código equivocado de la persona del equipo abierta. Al llegar al tope de su fila del equipo, bloquea la app de códigos por sus minutos de bloqueo y cierra la sesión que los mandó (RF-NEG-15). Devuelve si quedó bloqueada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.codigo_equivocado(p_sesion uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  return identidad.mi_codigo_equivocado(p_sesion);
end
$function$
;

-- Frena un cambio de control.codigo_de_entrada que lo haga volver a servir, recuperar intentos, vencer más tarde o ser de otro correo (CV002), y todo cambio de uno ya vaciado (CV004) (RF-TAL-55).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.codigo_solo_avanza()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if old.vaciado_en is not null then
    raise exception 'Un código ya vaciado no cambia' using errcode = 'CV004';
  end if;
  if (new.id, new.op_id, new.para, new.pedido_en, new.vence_en)
       is distinct from (old.id, old.op_id, old.para, old.pedido_en, old.vence_en)
     -- Una huella solo se vacía.
     or (new.huella_del_correo is not null and new.huella_del_correo is distinct from old.huella_del_correo)
     or (new.huella_de_la_conexion is not null and new.huella_de_la_conexion is distinct from old.huella_de_la_conexion)
     or (new.resumen_del_codigo is not null and new.resumen_del_codigo is distinct from old.resumen_del_codigo)
     or new.intentos_fallidos < old.intentos_fallidos
     or (old.acertado_en is not null and new.vaciado_en is null
         and (new.acertado_en, new.acertado_vence_en) is distinct from (old.acertado_en, old.acertado_vence_en))
     or (old.entrada_op_id is not null and new.entrada_op_id is distinct from old.entrada_op_id)
     or (old.envio = 'salio' and new.envio <> 'salio')
     or (new.situacion <> old.situacion
         and not (old.situacion = 'pendiente'
                  or (old.situacion = 'acertado' and new.situacion <> 'pendiente'))) then
    raise exception 'Un código solo avanza: no vuelve a servir, no recupera intentos y no cambia de correo' using errcode = 'CV002';
  end if;
  return new;
end
$function$
;

-- Compara el resumen de lo que escribió la persona con el de ese código, y responde (RF-TAL-55): acertado, con cuántos segundos quedan para resolverlo (identidad.resolver_codigo, en la misma transacción o al decir el nombre); no_coincide, con cuántos intentos quedan; agotado, con identidad.intentos_del_codigo fallidos, y desde ahí ni el correcto lo abre; vencido; usado; reemplazado; o no_vale, si no existe, se vació o se pidió para otra cosa. Repetir una operación que no coincidió no gasta otro intento ni vuelve a mirar el código. Repetir la que lo usó, con el código correcto y a tiempo, vuelve a decir acertado. Quien la llama tiene que confirmar la transacción aunque no coincida, para que el intento cuente. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.comprobar_codigo(p_id uuid, p_op_id uuid, p_para text, p_resumen_del_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_codigo control.codigo_de_entrada;
  v_intentos integer := identidad.regla_de('identidad.intentos_del_codigo');
begin
  if p_id is null or p_op_id is null or p_para is null or p_resumen_del_codigo is null then
    raise exception 'Comprobar un código pide su id, la operación, para qué es y el resumen' using errcode = '22004';
  end if;
  select * into v_codigo from control.codigo_de_entrada c where c.id = p_id for update;
  -- Uno que no existe, que se vació o que se pidió para otra cosa responde lo mismo.
  if not found or v_codigo.vaciado_en is not null or v_codigo.para <> p_para then
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  if v_codigo.situacion in ('reemplazado', 'agotado') then
    return pg_catalog.jsonb_build_object('resultado', v_codigo.situacion);
  end if;
  if v_codigo.situacion = 'usado' then
    -- La misma operación, repetida porque su respuesta se perdió.
    if v_codigo.entrada_op_id = p_op_id and v_codigo.resumen_del_codigo = p_resumen_del_codigo
       and v_ahora < v_codigo.acertado_vence_en then
      return pg_catalog.jsonb_build_object('resultado', 'acertado',
        'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'usado');
  end if;
  if v_ahora >= (case v_codigo.situacion when 'acertado' then v_codigo.acertado_vence_en else v_codigo.vence_en end) then
    return pg_catalog.jsonb_build_object('resultado', 'vencido');
  end if;
  -- El tope de hoy, aunque haya bajado con el código en camino.
  if v_codigo.intentos_fallidos >= v_intentos then
    update control.codigo_de_entrada set situacion = 'agotado' where id = p_id;
    return pg_catalog.jsonb_build_object('resultado', 'agotado');
  end if;
  -- El mismo intento equivocado, repetido: responde lo mismo sin gastar otro y sin
  -- mirar el código, para que nadie pruebe varios con una sola operación.
  if v_codigo.ultimo_error_op_id = p_op_id then
    return pg_catalog.jsonb_build_object('resultado', 'no_coincide',
      'quedan', v_intentos - v_codigo.intentos_fallidos);
  end if;
  if v_codigo.resumen_del_codigo = p_resumen_del_codigo then
    if v_codigo.situacion = 'pendiente' then
      update control.codigo_de_entrada set situacion = 'acertado', acertado_en = v_ahora,
          acertado_vence_en = v_ahora + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_para_decir_el_nombre'))
        where id = p_id
        returning * into v_codigo;
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'acertado',
      'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
  end if;
  update control.codigo_de_entrada set intentos_fallidos = intentos_fallidos + 1, ultimo_error_op_id = p_op_id,
      situacion = case when intentos_fallidos + 1 >= v_intentos then 'agotado' else situacion end
    where id = p_id
    returning * into v_codigo;
  if v_codigo.situacion = 'agotado' then
    return pg_catalog.jsonb_build_object('resultado', 'agotado');
  end if;
  return pg_catalog.jsonb_build_object('resultado', 'no_coincide', 'quedan', v_intentos - v_codigo.intentos_fallidos);
end
$function$
;

-- Anota que la cuenta abierta comprobó que la app es la suya, con un código que el servidor ya revisó. Dice con qué app se revisó: si ya es otra, CV365. Gasta el código (CV053 si ya se usó) y no da el segundo paso.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.comprobar_mi_app(p_app uuid, p_paso bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  -- El código se revisó con la clave de una app: si en medio cambió, no dice nada de la otra.
  if v_app.app_id is not null and v_app.app_id is distinct from p_app then
    raise exception 'La app de códigos cambió mientras tanto' using errcode = 'CV365';
  end if;
  update control.segundo_paso s set ultimo_paso = p_paso, intentos_fallidos = 0
   where s.id = v_app.app_id and s.confirmada_en is not null and s.ultimo_paso < p_paso;
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos que comprobar' using errcode = 'CV053';
  end if;
end
$function$
;

-- El nombre y el correo de una cuenta activa, para que el equipo de Coddvisor le responda lo que escribió (RF-TAL-47); vacíos si la cuenta no existe o se olvidó. Pide una persona del equipo abierta con la parte «mensajes», que se abre con el código de la app (CV052). No anota: la llama solo la puerta que lee el mensaje, que sí anota la lectura. La aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.contacto_para_responder(p_cuenta uuid, OUT nombre text, OUT correo text)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.equipo_actual() is null or not identidad.equipo_puede('mensajes') then
    raise exception 'Solo el equipo de Coddvisor, con el código de su app y el rol que revisa, ve a quién responde' using errcode = 'CV052';
  end if;
  select c.nombre, c.correo into nombre, correo
    from control.cuenta c where c.id = p_cuenta and c.estado = 'activo';
end
$function$
;

-- Cuántos códigos para entrar se pidieron en las últimas p_horas, cuántos salieron, cuántos se acertaron y cuántos vencieron sin acertar (RF-TAL-55). Solo cuentas: nunca de quién. Los de una persona olvidada no se cuentan. La llama la vigía, con el rol de los trabajos; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION identidad.contar_codigos(p_horas integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_dias integer := identidad.regla_de('identidad.dias_para_vaciar_un_codigo');
begin
  -- Pasado su plazo la fila está vacía y ya no dice si se acertó.
  if p_horas is null or p_horas < 1 or p_horas > v_dias * 24 then
    raise exception 'Las horas van de 1 a las que dura un código sin vaciar' using errcode = '22023';
  end if;
  return (
    select pg_catalog.jsonb_build_object(
      'pedidos', count(*),
      'salieron', count(*) filter (where c.envio = 'salio'),
      'acertados', count(*) filter (where c.situacion in ('acertado', 'usado')),
      'vencidos', count(*) filter (where c.situacion = 'pendiente' and c.vence_en <= v_ahora))
      from control.codigo_de_entrada c
     where c.vaciado_en is null and c.pedido_en > v_ahora - pg_catalog.make_interval(hours => p_horas));
end
$function$
;

-- Suma una entrada al sistema, en el día de hoy (UTC), con su resultado. No recibe ni guarda de quién. La llama la entrada del sistema con el rol de Better Auth.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.contar_entrada(p_sistema text, p_resultado text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into control.entrada_por_dia (sistema_codigo, fecha_utc, resultado, veces)
      values (p_sistema, (pg_catalog.now() at time zone 'UTC')::date, p_resultado, 1)
      on conflict (sistema_codigo, fecha_utc, resultado) do update set veces = control.entrada_por_dia.veces + 1
  $function$
;

-- Copia cada membresía, al nacer y al cambiar, en control.membresia_de_cuenta, en la misma transacción y con el candado de la persona (empleo.persona|<cuenta>) que toman postular y olvidar. Con el candado tomado, rechaza (CV073) una membresía que nace o pasa a una cuenta olvidada o eliminada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.copiar_membresia()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid;
begin
  -- El mismo candado de la persona que postular y olvidar: una membresía que
  -- nace o cambia no se cruza con ellos a medias. Si cambia la cuenta, se traban
  -- las dos, siempre en el mismo orden.
  for v_cuenta in
    select distinct x from pg_catalog.unnest(
      case when tg_op = 'UPDATE' then array[old.cuenta_id, new.cuenta_id] else array[new.cuenta_id] end) x
    order by x
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
  end loop;
  -- Con el candado tomado, la cuenta se vuelve a leer: si olvidar pasó antes,
  -- la membresía no nace (ni pasa) para una cuenta olvidada o eliminada.
  if (tg_op = 'INSERT' or old.cuenta_id is distinct from new.cuenta_id)
     and not exists (select 1 from control.cuenta c where c.id = new.cuenta_id and c.estado <> 'eliminado') then
    raise exception 'La cuenta fue olvidada o eliminada: no recibe una membresía' using errcode = 'CV073';
  end if;
  insert into control.membresia_de_cuenta (negocio_id, membresia_id, cuenta_id, situacion_de_la_membresia, estado_de_la_membresia)
    values (new.tenant_id, new.id, new.cuenta_id, new.situacion, new.estado)
    on conflict (negocio_id, membresia_id) do update
      set cuenta_id = excluded.cuenta_id, situacion_de_la_membresia = excluded.situacion_de_la_membresia,
          estado_de_la_membresia = excluded.estado_de_la_membresia;
  return null;
end
$function$
;

-- Corrige con qué nombre se muestra a una persona del equipo, por su lugar en el sistema abierto y sobre el nombre que se vio (vacío si se veía el de su cuenta). Lo hace quien ve quiénes son del equipo (CV052), también con el suyo y con el piso, sin código (RF-TAL-52). El anterior queda. Si no está en el equipo, CV470; si el nombre ya cambió, CV466; si su cuenta ya no está activa, CV100; uno que no sirve, 22023. Repetir con el mismo op_id da lo mismo. Devuelve el id del nombre que se muestra; si ya era ese, no cambia nada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.corregir_nombre_del_equipo(p_op_id uuid, p_lugar uuid, p_nombre_visto uuid, p_nombre text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_nombre text;
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'corregir_nombre', nucleo.equipo_sistema_actual(), 'lugar', p_lugar, 'visto', p_nombre_visto));
  v_hecha jsonb;
  v_cuenta uuid;
  v_de_su_cuenta text;
  v_vigente record;
  v_ahora timestamptz;
  v_id uuid;
  v_puesto record;
begin
  perform identidad.revisar_quienes();
  v_nombre := identidad.nombre_del_equipo_en_limpio(p_nombre);
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'corregir_nombre', v_huella);
  if v_hecha is not null then
    v_id := (v_hecha ->> 'nombre')::uuid;
    -- La huella no lleva el nombre: se compara con el que quedó, mientras no se haya vaciado.
    if exists (select 1 from control.nombre_del_equipo n where n.id = v_id and n.nombre <> v_nombre) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_id;
  end if;
  select e.cuenta_id into v_cuenta from control.equipo_coddvisor e
    where e.id = p_lugar and e.sistema = v_sistema and e.estado = 'activo';
  if not found then
    raise exception 'Esa persona no está en el equipo de este sistema' using errcode = 'CV470';
  end if;
  perform identidad.trabar_a_quien_se_mueve(v_actor, v_cuenta);
  perform identidad.revisar_quienes();
  -- A una persona olvidada no se le vuelve a poner un nombre.
  select c.nombre into v_de_su_cuenta from control.cuenta c where c.id = v_cuenta and c.estado = 'activo';
  if not found then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  select n.id, n.nombre into v_vigente from control.nombre_del_equipo n
    where n.cuenta_id = v_cuenta and n.vigente_hasta is null;
  if v_vigente.id is distinct from p_nombre_visto then
    raise exception 'El nombre cambió desde que se vio' using errcode = 'CV466';
  end if;
  if coalesce(v_vigente.nombre, v_de_su_cuenta) = v_nombre then
    -- También se anota: ese op_id ya no sirve para otra cosa.
    perform identidad.anotar_operacion_del_equipo(p_op_id, 'corregir_nombre', v_huella,
      pg_catalog.jsonb_build_object('nombre', v_vigente.id));
    return v_vigente.id;
  end if;
  v_ahora := pg_catalog.clock_timestamp();
  -- La primera vez se mostraba el de su cuenta: queda anotado, desde que entró al equipo.
  if v_vigente.id is null and v_de_su_cuenta ~ '[^[:space:]]'
     and not exists (select 1 from control.nombre_del_equipo n where n.cuenta_id = v_cuenta) then
    insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde)
      select nucleo.uuid_nuevo(), v_cuenta, v_de_su_cuenta, min(e.vigente_desde)
        from control.equipo_coddvisor e where e.cuenta_id = v_cuenta;
  end if;
  v_puesto := identidad.poner_nombre_del_equipo(v_cuenta, v_nombre, v_ahora);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, nombre_antes_id, nombre_despues_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'nombre_corregido', v_actor, v_cuenta, v_puesto.antes, v_puesto.despues);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'corregir_nombre', v_huella,
    pg_catalog.jsonb_build_object('nombre', v_puesto.despues));
  return v_puesto.despues;
end
$function$
;

-- Un correo en minúsculas y sin los espacios, tabuladores ni saltos de línea de los lados: así se compara en los códigos para entrar. Solo baja las letras de la A a la Z: otra que se le parece (el signo de kelvin, U+212A) no pasa por una k y no lleva a la cuenta de otra persona.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.correo_en_limpio(p_correo text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.lower(pg_catalog.regexp_replace(p_correo, '^\s+|\s+$', '', 'g') collate "C") $function$
;

-- Una vuelta del trabajo que cuida la lista del equipo (RF-TAL-52, RNF-PRI-06), hasta p_lote filas (de 1 a 1000) en cada fase: vence y vacía las invitaciones que pasaron su plazo y, pasados los años de identidad.anos_de_retencion_del_equipo, vacía los nombres que ya no se muestran y el último de quien salió del equipo, las personas del historial, quién invitó y quién aceptó, y quién hizo cada operación guardada. Las filas siguen. Lo trabado queda para la próxima vuelta. Devuelve cuántas cambió: cero, cuando ya no queda nada. La llama solo el trabajo de cada hora; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION identidad.cuidar_el_equipo(p_lote integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_hasta timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_fase integer;
  v_total integer := 0;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
    where id in (select i.id from control.invitacion_al_equipo i
                  where i.situacion = 'pendiente' and i.vence_en <= pg_catalog.now()
                  order by i.vence_en, i.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.nombre_del_equipo set nombre = null
    where id in (select n.id from control.nombre_del_equipo n
                  where n.nombre is not null and n.vigente_hasta < v_hasta
                  order by n.vigente_hasta, n.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  -- El último nombre de quien ya no es del equipo: desde entonces se la nombra como en su cuenta.
  update control.nombre_del_equipo set nombre = null
    where id in (select n.id from control.nombre_del_equipo n
                  where n.nombre is not null and n.vigente_hasta is null
                    and not exists (select 1 from control.equipo_coddvisor e
                                     where e.cuenta_id = n.cuenta_id and e.estado = 'activo'
                                       and (e.vigente_hasta is null or e.vigente_hasta >= v_hasta))
                  order by n.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.cambio_del_equipo set actor_id = null, cuenta_id = null, nombre_antes_id = null, nombre_despues_id = null
    where id in (select c.id from control.cambio_del_equipo c
                  where (c.actor_id is not null or c.cuenta_id is not null) and c.creado_en < v_hasta
                  order by c.creado_en, c.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.invitacion_al_equipo set invitada_por = null, aceptada_por = null
    where id in (select i.id from control.invitacion_al_equipo i
                  where i.cerrada_en < v_hasta and (i.invitada_por is not null or i.aceptada_por is not null)
                  order by i.cerrada_en, i.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  v_total := v_total + v_fase;
  update control.operacion_del_equipo set cuenta_id = null
    where id in (select o.id from control.operacion_del_equipo o
                  where o.cuenta_id is not null and o.creado_en < v_hasta
                  order by o.creado_en, o.id limit p_lote for update skip locked);
  get diagnostics v_fase = row_count;
  return v_total + v_fase;
end
$function$
;

-- Frena lo que una app de códigos no puede hacer (23514): cambiar de cuenta o de clave, mover el día de su primer código o la fecha desde la que vale, acortar su aviso, o volver después de quitada.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.cuidar_la_app()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if old.quitada_en is not null then
    raise exception 'Una app de códigos quitada no cambia ni vuelve' using errcode = '23514';
  end if;
  if new.id <> old.id or new.cuenta_id is distinct from old.cuenta_id then
    raise exception 'Una app de códigos no cambia de cuenta' using errcode = '23514';
  end if;
  if old.confirmada_en is not null and new.confirmada_en is distinct from old.confirmada_en then
    raise exception 'El día del primer código de una app no cambia' using errcode = '23514';
  end if;
  if old.vale_desde is not null and new.vale_desde is distinct from old.vale_desde then
    raise exception 'La fecha desde la que vale una app no se mueve' using errcode = '23514';
  end if;
  if new.secreto_cifrado is not null and new.secreto_cifrado is distinct from old.secreto_cifrado then
    raise exception 'La clave de una app no se cambia: sería otro celular sin su espera' using errcode = '23514';
  end if;
  if old.aviso_hasta is not null and (new.aviso_hasta is null or new.aviso_hasta < old.aviso_hasta) then
    raise exception 'El aviso de una app no se acorta' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Frena lo que una prueba de quién es no puede hacer (23514): alargarse, pasar a otra sesión o a otra cuenta, o volver a servir después de usada.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.cuidar_la_prueba()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if old.gastada_en is not null then
    raise exception 'Una prueba de quién es que ya se usó no cambia' using errcode = '23514';
  end if;
  if (new.id, new.cuenta_id, new.sesion_id, new.sesion_de_antes_id, new.motivo, new.vence_en)
     is distinct from (old.id, old.cuenta_id, old.sesion_id, old.sesion_de_antes_id, old.motivo, old.vence_en) then
    raise exception 'De una prueba de quién es solo cambia que se usó' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Anota que la cuenta abierta dio un código válido en su sesión (el servidor lo revisó) y abre el segundo paso por las horas de su ajuste. El primero confirma la app: anota su día y, si la cuenta da accesos, empieza la espera (RF-NEG-15); si la app se preparó con una prueba de quién es, se da desde esa sesión y antes de que venza (CV363). Un paso igual o anterior al último usado es CV053. La sesión tiene que ser de la cuenta y del sistema de la llave con que abrió el portero (CV052): la llave de un sistema no da el segundo paso en una sesión del otro.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.dar_mi_segundo_paso(p_sesion uuid, p_paso bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  -- Una app sin confirmar que nació de una prueba se descarta con ella.
  if v_app.confirmada_en is null
     and exists (select 1 from control.prueba_de_quien_es p where p.app_id = v_app.app_id
                   and (p.sesion_id is distinct from p_sesion or p.vence_en <= pg_catalog.clock_timestamp())) then
    raise exception 'Esa app no llegó a dar su primer código a tiempo' using errcode = 'CV363';
  end if;
  update control.segundo_paso s
     set situacion = 'activo', ultimo_paso = p_paso, intentos_fallidos = 0, bloqueado_hasta = null,
         confirmada_en = coalesce(s.confirmada_en, pg_catalog.now()),
         aviso_hasta = case when s.confirmada_en is null
                            then pg_catalog.now()
                                 + pg_catalog.make_interval(hours => identidad.regla_de('identidad.horas_de_espera_de_la_app'))
                                 + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'))
                            else s.aviso_hasta end
    where s.id = v_app.app_id and s.ultimo_paso < p_paso
      and (s.bloqueado_hasta is null or s.bloqueado_hasta <= pg_catalog.clock_timestamp());
  if not found then
    raise exception 'Ese código ya se usó, o no hay app de códigos anotada' using errcode = 'CV053';
  end if;
  perform identidad.empezar_la_espera(v_cuenta);
  if not exists (select 1 from control.sesion s where s.id = p_sesion and s.cuenta_id = v_cuenta and s.estado = 'activo'
                   and s.sistema_codigo = nucleo.sistema_firmado()) then
    raise exception 'La sesión no es de la cuenta en el sistema de la llave' using errcode = 'CV052';
  end if;
  insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (nucleo.uuid_nuevo(), v_cuenta, p_sesion,
            pg_catalog.now() + pg_catalog.make_interval(hours => (identidad.ajuste_del_segundo_paso(v_cuenta)).horas));
end
$function$
;

-- Anota que la persona del equipo dio un código válido en su sesión (el servidor lo revisó): confirma la app si estaba pendiente y abre el segundo paso por las horas de su fila del equipo. Un paso igual o anterior al último usado es CV053.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.dar_segundo_paso(p_sesion uuid, p_paso bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  perform identidad.dar_mi_segundo_paso(p_sesion, p_paso);
end
$function$
;

-- Quien administra el equipo de Coddvisor en el sistema destino de un pedido, con su segundo paso, lo acepta eligiendo el rol (solo uno que se ofrezca por pedido en este sistema y rija hoy, con sus partes: CV110; y mientras la cuenta siga activa, CV100, y no tenga ya acceso en este sistema, CV103) o lo rechaza. Aceptar pide una app de códigos que ya dé accesos (RF-NEG-15: ninguna que sirva, CV360; una que espera, CV361) y que la de quien pidió siga siendo la suya (CV108); rechazar, no. Aceptar deja el pedido esperando a la persona; rechazar inicia la espera de 24 horas. Para quien administra otro sistema el pedido no existe (CV107); uno ya decidido es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.decidir_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_rol text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_hacia text;
begin
  if v_actor is null or v_sistema is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, decide pedidos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Decidir un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'pedido', p_pedido, 'acepta', p_acepta, 'rol', p_rol, 'sistema', v_sistema));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'decidir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de este sistema: para quien administra otro, no existe.
  select p.cuenta_id into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema;
  if not found then
    raise exception 'El pedido no existe para este sistema' using errcode = 'CV107';
  end if;
  -- Mismo candado de la pareja que pedir_acceso, y después la fila.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_pedido.cuenta_id::text || '|' || v_sistema, 0));
  select p.cuenta_id, p.situacion, p.vence_en, p.pedido_por, p.creado_en into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.sistema_destino = v_sistema for update;
  if v_pedido.situacion <> 'pendiente_destino' then
    raise exception 'El pedido ya no espera la decisión de este sistema' using errcode = 'CV108';
  end if;
  if v_pedido.vence_en <= pg_catalog.now() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if p_acepta then
    -- Lo que pedir_acceso miró de la persona, se mira otra vez: pudo cambiar desde que se pidió.
    if not exists (select 1 from control.cuenta c where c.id = v_pedido.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    if identidad.es_del_equipo_en(v_pedido.cuenta_id, v_sistema) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- Un pedido hecho con una app que después se quitó no da acceso: se pide otra vez.
    if not identidad.dio_con_una_app_que_sirve(v_pedido.pedido_por, v_pedido.creado_en) then
      raise exception 'La app de códigos con que se pidió ya no es de quien pidió' using errcode = 'CV108';
    end if;
    -- El rol lo elige el destino, entre los que se ofrecen por pedido en este sistema y rigen hoy.
    -- El candado de aviso del rol va primero: el catálogo no lo cambia a mitad de la decisión.
    if p_rol is not null then
      perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || p_rol, 0));
    end if;
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = p_rol;
    if p_rol is null or not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_sistema or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    perform identidad.exigir_app_que_vale(v_actor);
    v_hacia := 'pendiente_persona';
    update control.pedido_de_acceso set situacion = v_hacia, rol_dado = p_rol, decidio_por = v_actor, decidio_en = pg_catalog.now()
      where id = p_pedido;
  else
    v_hacia := 'rechazado_destino';
    update control.pedido_de_acceso set situacion = v_hacia, decidio_por = v_actor, decidio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'decision_destino', v_actor, v_pedido.cuenta_id, v_sistema, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'decidir', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$function$
;

-- La persona abierta deja de trabajar en ese negocio, activa o suspendida (RF-TAL-60, RF-TAL-18): queda de baja, sin sus roles, y se cancelan las invitaciones que mandó. Va sobre la versión que vio (CV057): un pedido atrasado no saca a quien volvió. Repetido con su op_id, o si ya está de baja, responde lo mismo. La dueña principal no puede (CV483). De un negocio donde nunca estuvo, CV090, igual que si no existe. Si la persona está ocupada en otra operación, 55P03, sin esperarla. Devuelve la versión en que quedó. No pide permiso ni segundo paso: solo quita lo suyo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.dejar_negocio(p_op_id uuid, p_negocio uuid, p_version integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_huella text;
  v_hecha jsonb;
  v_membresia identidad.membresia;
  v_version integer;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Dejar un negocio se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  if p_op_id is null or p_negocio is null or p_version is null then
    raise exception 'Dejar un negocio pide su op_id, el negocio y la versión que vio' using errcode = '22004';
  end if;
  -- Donde nunca estuvo responde lo mismo que un negocio que no existe, y sin
  -- trabar nada de él.
  if (v_sistema is not null and not nucleo.negocio_con_el_sistema(p_negocio, v_sistema))
     or not exists (select 1 from control.membresia_de_cuenta m
                     where m.cuenta_id = v_cuenta and m.negocio_id = p_negocio) then
    raise exception 'La cuenta no es de ese negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  -- El de la persona, después del de los integrantes, como al suspender o dar de
  -- baja, para no trabarse con la dueña que le da la baja a la vez. Sin esperar:
  -- si está ocupada, 55P03, «intente de nuevo», y el negocio no espera por ella.
  if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0)) then
    raise exception 'La persona está ocupada en otra operación' using errcode = '55P03';
  end if;
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', v_cuenta, 'version', p_version));
  v_hecha := identidad.operacion_hecha(p_op_id, 'dejar_negocio', v_huella);
  if v_hecha is not null then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return (v_hecha ->> 'version')::integer;
  end if;
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.cuenta_id = v_cuenta and m.estado = 'activo' for update;
  if not found then
    raise exception 'La cuenta no es de ese negocio' using errcode = 'CV090';
  end if;
  -- Ya no está: es lo que pidió. No hay nada que hacer ni que anotar.
  if v_membresia.situacion = 'de_baja' then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return v_membresia.version;
  end if;
  -- El negocio no se queda sin su dueño principal (RF-NEG-04).
  if v_membresia.es_principal then
    raise exception 'La dueña principal no deja su negocio' using errcode = 'CV483';
  end if;
  -- Lo que vio ya cambió: volver usa la misma fila, y un pedido atrasado no
  -- saca a quien volvió.
  if v_membresia.version <> p_version then
    raise exception 'El integrante cambió desde que se abrió' using errcode = 'CV057';
  end if;
  -- Sin este negocio abierto: así el núcleo revisa en el momento que quede su
  -- dueño y que las sesiones se acorten, y no al confirmar, cuando no lo vería.
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  if identidad.quitar_acceso_de(p_negocio, v_membresia.id, 'de_baja') <> 'quitado' then
    raise exception 'No se pudo dejar el negocio' using errcode = 'CV057';
  end if;
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select m.version into v_version from identidad.membresia m where m.tenant_id = p_negocio and m.id = v_membresia.id;
  perform identidad.anotar_operacion(p_op_id, 'dejar_negocio', v_huella, pg_catalog.jsonb_build_object('version', v_version));
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_version;
end
$function$
;

-- Le devuelve a una persona su acceso al equipo en el sistema abierto, con el rol que tenía y sin otra invitación, sobre su último lugar (RF-TAL-52). Pide lo mismo que cambiar un rol. Si no está, CV470; si era del piso, CV472; si ya cambió o no es el último, CV466; si su cuenta ya no está activa, CV100; si el rol ya no rige, CV465. Repetir con el mismo op_id da lo mismo. Devuelve su lugar nuevo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.devolver_al_equipo(p_op_id uuid, p_paso bigint, p_lugar uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('devolver', nucleo.equipo_sistema_actual(), 'lugar', p_lugar));
  v_hecha jsonb;
  v_lugar record;
  v_nuevo uuid;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'devolver', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'lugar')::uuid;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  perform identidad.revisar_quien_suma();
  -- A quien se sacó del piso lo devuelve el mismo flujo que lo sacó.
  if v_lugar.origen = 'piso' then
    raise exception 'El piso del equipo solo cambia por el flujo revisado' using errcode = 'CV472';
  end if;
  -- Antes que su lugar: con la cuenta suspendida, el lugar puede seguir abierto.
  if not exists (select 1 from control.cuenta c where c.id = v_lugar.cuenta_id and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
  end if;
  -- Tiene que ser su último lugar, y estar cerrado.
  if v_lugar.vigente_hasta is null or v_lugar.vigente_hasta > pg_catalog.clock_timestamp()
     or exists (select 1 from control.equipo_coddvisor e
                where e.cuenta_id = v_lugar.cuenta_id and e.sistema = v_sistema and e.estado = 'activo'
                  and e.vigente_desde > v_lugar.vigente_desde) then
    raise exception 'Ese lugar cambió desde que se vio' using errcode = 'CV466';
  end if;
  -- Vuelve con el rol que tenía, aunque ya no se ofrezca al invitar; pero tiene que regir.
  if not identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    raise exception 'El rol que tenía ya no rige en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_codigo_del_equipo(p_paso);
  v_nuevo := nucleo.uuid_nuevo();
  -- El insert va aquí y no en una ayuda: así el verificador ve que esta puerta da un acceso y gasta un código.
  insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id,
      horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
    select v_nuevo, e.cuenta_id, e.rol_del_equipo, pg_catalog.clock_timestamp(), e.sistema, 'panel', e.id,
           e.horas_del_segundo_paso, e.intentos_del_segundo_paso, e.minutos_de_bloqueo
      from control.equipo_coddvisor e where e.id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_despues)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'acceso_devuelto', v_actor, v_lugar.cuenta_id, v_lugar.rol);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'devolver', v_huella, pg_catalog.jsonb_build_object('lugar', v_nuevo));
  return v_nuevo;
end
$function$
;

-- Si la app de códigos con que esa cuenta invitó, pidió o aceptó en ese momento sigue siendo la suya. Lo que se dio con una app que después se quitó ya no da acceso. Toma compartido el candado de esa app.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.dio_con_una_app_que_sirve(p_cuenta uuid, p_en timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_cuenta is null or p_en is null then
    return false;
  end if;
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || p_cuenta::text, 0));
  -- La que valía en ese momento y sigue viva. Si se quitó y hay otra, la otra vale desde después.
  return (select a.situacion = 'vale' and a.vale_desde <= p_en from identidad.app_de(p_cuenta) a);
end
$function$
;

-- Si la cuenta ya puede dar accesos y su app confirmada no tiene fecha, se la pone: ahora más las horas de espera, y el aviso vuelve a salir. Una sola vez. Se llama con el candado de la app tomado.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.empezar_la_espera(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_espera interval := pg_catalog.make_interval(hours => identidad.regla_de('identidad.horas_de_espera_de_la_app'));
  v_aviso interval := pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'));
begin
  if not exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo'
                   and s.confirmada_en is not null and s.vale_desde is null)
     or not identidad.puede_dar_accesos(p_cuenta) then
    return;
  end if;
  update control.segundo_paso s
     set vale_desde = pg_catalog.now() + v_espera,
         aviso_hasta = greatest(s.aviso_hasta, pg_catalog.now() + v_espera + v_aviso)
   where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.confirmada_en is not null and s.vale_desde is null;
end
$function$
;

-- La cuenta con configuracion.modulos en todo el negocio (hoy, solo el dueño; CV044) enciende o apaga un módulo, sobre la versión que vio (CV057). Un módulo que no existe o que el plan no trae es CV140; uno que no se puede apagar, CV141. Sin una membresía vigente, CV090. Apagarlo no borra nada. Devuelve la versión nueva, o la misma si ya estaba así. El mismo op_id devuelve lo mismo; con otros datos, CV051.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.encender_modulo(p_op_id uuid, p_modulo text, p_encendido boolean, p_version integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_huella text;
  v_hecha jsonb;
  v_version integer;
begin
  perform identidad.revisar_contexto();
  -- Antes de mirar el permiso: si hay que esperar a otro dueño, el permiso se
  -- revisa después de la espera.
  perform configuracion.trabar_modulos();
  v_huella := identidad.huella(pg_catalog.jsonb_build_object(
    'modulo', p_modulo, 'encendido', p_encendido, 'version', p_version));
  v_hecha := identidad.operacion_hecha(p_op_id, 'encender_modulo', v_huella);
  perform identidad.exigir_permiso('configuracion.modulos', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'version')::integer;
  end if;
  v_version := configuracion.anotar_modulo(p_modulo, p_encendido, p_version);
  perform identidad.anotar_operacion(p_op_id, 'encender_modulo', v_huella,
    pg_catalog.jsonb_build_object('version', v_version));
  return v_version;
end
$function$
;

-- La parte secreta del enlace de una invitación al equipo: una firma, con el secreto de la base, de la invitación y su número de envío. No se guarda: el mismo envío da siempre el mismo, y enviarla otra vez, otro (RF-TAL-52). La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.enlace_al_equipo(p_invitacion uuid, p_envio integer)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select nucleo.firma_del_contexto('identidad.invitacion_al_equipo|' || p_invitacion::text || '|' || p_envio::text) $function$
;

-- Si la cuenta entra hoy al sistema: entra (trabaja en un negocio que lo tiene), sin_negocio (trabajó en uno que lo tiene o tuvo, y su membresía ya no está activa) o sin_acceso (ninguno de sus negocios lo tiene hoy). Solo dice eso, sin datos de nadie. La pregunta Better Auth antes de crear la sesión del sistema.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.entrada_al_sistema(p_cuenta uuid, p_sistema text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case
      when identidad.trabaja_con_el_sistema(p_cuenta, p_sistema) then 'entra'
      -- Trabajó en un negocio que tiene o tuvo el sistema, y su membresía ya no
      -- está activa: ya no trabaja ahí. Si sigue activa y es el negocio el que
      -- perdió el sistema, no tiene acceso.
      when exists (select 1 from control.membresia_de_cuenta m
                     join control.sistema_del_negocio n
                       on n.negocio_id = m.negocio_id and n.sistema_codigo = p_sistema and n.estado = 'activo'
                      and n.vigente_desde <= pg_catalog.now()
                    where m.cuenta_id = p_cuenta and m.estado = 'activo'
                      and not (m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo')) then 'sin_negocio'
      else 'sin_acceso'
    end
  $function$
;

-- Envía otra vez una invitación al equipo que espera, sobre el envío que se vio: sale un enlace nuevo, el anterior deja de servir y el plazo empieza otra vez (RF-TAL-52). Pide lo mismo que invitar y cuenta para el tope (CV052, CV088, CV053, CV464, CV465). Si no existe, CV460; si ya cambió, CV466; si ya no espera, CV467. Repetir con el mismo op_id da lo mismo. Devuelve lo mismo que identidad.invitar_al_equipo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.enviar_otra_vez_al_equipo(p_op_id uuid, p_paso bigint, p_invitacion uuid, p_envio integer)
 RETURNS TABLE(id uuid, numero_de_envio integer, vence_en timestamp with time zone, enlace text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object(
    'enviar_otra_vez', nucleo.equipo_sistema_actual(), 'invitacion', p_invitacion, 'envio', p_envio));
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_envio integer;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'enviar_otra_vez', v_huella);
  if v_hecha is not null then
    -- Igual que al repetir el de invitar: si ya se cerró, se dice cómo quedó.
    select i.* into v_invitacion from control.invitacion_al_equipo i where i.id = p_invitacion;
    if v_invitacion.situacion <> 'pendiente' then
      raise exception 'Esa invitación ya se cerró' using errcode = 'CV467', detail = v_invitacion.situacion;
    end if;
    v_envio := (v_hecha ->> 'envio')::integer;
    return query select p_invitacion, v_envio, (v_hecha ->> 'venceEn')::timestamptz,
      (select identidad.enlace_al_equipo(i.id, i.numero_de_envio) from control.invitacion_al_equipo i
        where i.id = p_invitacion and i.situacion = 'pendiente' and i.numero_de_envio = v_envio
          and i.vence_en > pg_catalog.clock_timestamp());
    return;
  end if;
  v_invitacion := identidad.invitacion_que_espera(v_sistema, p_invitacion, p_envio);
  if not identidad.rol_del_equipo_vigente(v_invitacion.rol_del_equipo, v_sistema, true) then
    raise exception 'Ese rol ya no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  -- Su lugar, compartido hasta confirmar: quien se lo quita espera, ve lo que mandó y lo cancela.
  perform 1 from control.equipo_coddvisor e
    where e.cuenta_id = v_actor and e.sistema = v_sistema and e.estado = 'activo'
      and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) for share;
  perform identidad.revisar_quien_suma();

  v_envio := v_invitacion.numero_de_envio + 1;
  v_enlace := identidad.enlace_al_equipo(p_invitacion, v_envio);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  update control.invitacion_al_equipo
     set numero_de_envio = v_envio, vence_en = v_vence,
         huella_del_enlace = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex')
   where id = p_invitacion;
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', p_invitacion, v_envio);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_reenviada', v_actor, p_invitacion);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'enviar_otra_vez', v_huella,
    pg_catalog.jsonb_build_object('envio', v_envio, 'venceEn', v_vence));
  return query select p_invitacion, v_envio, v_vence, v_enlace;
end
$function$
;

-- Si la persona del equipo abierta por el portero puede usar hoy esa parte del panel (cifras, cola, mensajes, quienes o accesos): su rol, en el sistema en que se abrió y a la hora del reloj, la tiene, y el portero la abrió en esta transacción, con el código de su app o con su entrada. Sin persona, sin sistema o sin partes abiertas, falso: falla cerrado.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.equipo_puede(p_parte text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce((
      select true
      from control.equipo_coddvisor e
      join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
      join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where e.cuenta_id = nucleo.equipo_actual()
        and e.sistema = nucleo.equipo_sistema_actual()
        and nucleo.partes_abiertas_del_equipo() && array['*', p_parte]
        and e.estado = 'activo'
        and e.vigente_desde <= h.ahora
        and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
        and r.estado = 'activo'
        and r.vigente_desde <= h.ahora
        and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and p.estado = 'activo'
        and p.parte = p_parte
        and p.vigente_desde <= h.ahora
        and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)
      limit 1
    ), false)
$function$
;

-- Si el correo es de Gmail: los reparte Google, así que Google responde siempre por ellos (RF-TAL-55). No varía por negocio ni por país. La usan soltar_google y el servidor, al volver de Google.
-- dueño: migrador; la ejecutan: coddvisor_autenticacion, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.es_correo_de_gmail(p_correo text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.right(pg_catalog.lower(p_correo), 10) = '@gmail.com'
$function$
;

-- Si la cuenta es hoy del equipo de Coddvisor (control.equipo_coddvisor vigente).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION identidad.es_del_equipo(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = p_cuenta and e.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.now()
                     and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta))
  $function$
;

-- Si la cuenta tiene hoy su acceso del equipo de Coddvisor en ese sistema, que tiene que estar en el catálogo y activo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION identidad.es_del_equipo_en(p_cuenta uuid, p_sistema text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1
                   from control.equipo_coddvisor e
                   join control.sistema_del_equipo s on s.codigo = e.sistema
                   where e.cuenta_id = p_cuenta and e.sistema = p_sistema
                     and e.estado = 'activo' and s.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.now()
                     and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta))
  $function$
;

-- Si la cuenta es la dueña principal de algún negocio donde trabaja (RF-TAL-60). Quien recibió el rol de dueño por una invitación no lo es. p_salvo deja fuera una membresía. Abre cada negocio suyo para mirarlo y deja el contexto como estaba; no dice cuál es.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.es_duena_de_alguno(p_cuenta uuid, p_salvo uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_una record;
  v_es boolean := false;
begin
  -- Quién es la principal no está en la copia de control, y la membresía de un
  -- negocio no se ve sin abrirlo: se abre cada uno de los suyos, como hace
  -- identidad.abrir_negocio para contar su tope, y se vuelve a donde se estaba.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_una in
    select m.negocio_id, m.membresia_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.estado_de_la_membresia = 'activo'
       and m.situacion_de_la_membresia in ('activa', 'suspendida')
       and (p_salvo is null or m.membresia_id <> p_salvo)
     order by m.negocio_id
  loop
    -- Con la llave de un sistema no se abre un negocio que no lo tiene (CV148).
    continue when v_sistema is not null and not nucleo.negocio_con_el_sistema(v_una.negocio_id, v_sistema);
    perform nucleo.firmar_contexto(v_una.negocio_id, p_cuenta);
    v_es := exists (select 1 from identidad.membresia m
                     where m.tenant_id = v_una.negocio_id and m.id = v_una.membresia_id and m.es_principal);
    exit when v_es;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_es;
end
$function$
;

-- Si la cuenta trabaja hoy en algún negocio, activa o suspendida (RF-TAL-20, RF-TAL-60). La llama empleo.trabajo_anonimizar_vencidos para no olvidar su perfil.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.es_integrante(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select identidad.trabaja_en_un_negocio(p_cuenta)
$function$
;

-- Si la cuenta abierta es la dueña principal, con su membresía vigente en este momento, del negocio abierto.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.es_la_duena_principal()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from identidad.membresia m
                  where m.id = identidad.membresia_vigente() and m.es_principal)
$function$
;

-- Si la membresía es la del dueño principal activo del negocio abierto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.es_principal(p_membresia uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_membresia
                     and m.es_principal and m.situacion = 'activa' and m.estado = 'activo')
  $function$
;

-- Frena a quien va a dar un acceso con una app de códigos que todavía no sirve: ninguna, CV360; una que espera, o que empezó a valer a mitad de la operación, CV361, con el día desde el que vale en el detalle. Toma compartido el candado de la app hasta el fin de la transacción: quitarla espera, y al revés.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.exigir_app_que_vale(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_app record;
begin
  -- Compartido: dos accesos a la vez no se esperan. Quitar la app lo toma
  -- entero, así que ningún acceso nace mientras se quita.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || p_cuenta::text, 0));
  select * into v_app from identidad.app_de(p_cuenta);
  -- También con la hora en que empezó la operación, que es la que queda escrita
  -- en lo que se da: si la espera termina a la mitad, todavía no se da. Si no,
  -- nacería una invitación de antes de que la app valiera, que nadie puede aceptar.
  if v_app.situacion = 'espera' or v_app.vale_desde > pg_catalog.now() then
    raise exception 'La app de códigos todavía no da accesos' using errcode = 'CV361',
      detail = coalesce(pg_catalog.to_char(v_app.vale_desde at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  elsif v_app.situacion <> 'vale' then
    raise exception 'La cuenta no tiene una app de códigos que sirva' using errcode = 'CV360';
  end if;
end
$function$
;

-- Gasta un código nuevo de la app de la persona del equipo abierta por el portero: el paso de 30 segundos que el servidor sacó del código. Sin él, CV088; usado o más viejo que el último, CV053; con la app bloqueada, CV056; sin una app que sirva, CV360, y con una que espera, CV361. Es el único lugar que lo revisa: la llama toda puerta que da un acceso en el equipo (RF-TAL-52, RF-NEG-15). Va al final, después de los demás candados.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.exigir_codigo_del_equipo(p_paso bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null then
    raise exception 'El código es de una persona del equipo, abierta por el portero' using errcode = 'CV052';
  end if;
  if p_paso is null then
    raise exception 'Falta el código de la app' using errcode = 'CV088';
  end if;
  -- Entero, y no compartido: dos accesos con el mismo código van en fila, y el segundo lo ve usado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  perform identidad.exigir_app_que_vale(v_cuenta);
  if (identidad.app_de(v_cuenta)).bloqueada then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  update control.segundo_paso s set ultimo_paso = p_paso, intentos_fallidos = 0
    where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.ultimo_paso < p_paso;
  if not found then
    raise exception 'Ese código ya se usó' using errcode = 'CV053';
  end if;
end
$function$
;

-- Nada si ese lugar del equipo, por su origen y hasta cuándo vale, sigue abierto y no es del piso; del piso, CV472; ya cerrado, CV466 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.exigir_lugar_abierto(p_origen text, p_hasta timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_origen = 'piso' then
    raise exception 'El piso del equipo solo cambia por el flujo revisado' using errcode = 'CV472';
  end if;
  if p_hasta <= pg_catalog.clock_timestamp() then
    raise exception 'Ese lugar cambió desde que se vio' using errcode = 'CV466';
  end if;
end
$function$
;

-- La pregunta del permiso, para las puertas de identidad y de los módulos que la usan; la aplicación no la ejecuta. Sin membresía vigente, CV090; sin el permiso (o sin él en todo el negocio, si se pide), CV044; con el permiso solo en otro local, CV043; para lo que da acceso con un permiso grave, con una app de códigos que todavía espera, CV361, sin el segundo paso de la sesión, CV088, y sin una app que sirva, CV360. Devuelve la membresía de quien actúa.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION identidad.exigir_permiso(p_permiso text, p_local uuid, p_en_todo boolean, p_sesion uuid, p_da_acceso boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_membresia uuid := identidad.membresia_vigente();
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  -- Primero la membresía: suspendida o de baja, el negocio ya no es suyo.
  if v_membresia is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not identidad.tiene_permiso(p_permiso, null) or (p_en_todo and not identidad.tiene_permiso_en_todo(p_permiso)) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  if p_local is not null and not identidad.tiene_permiso(p_permiso, p_local) then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if p_da_acceso and exists (select 1 from identidad.permiso p where p.codigo = p_permiso and p.es_grave and p.estado = 'activo') then
    -- Con una app que espera, pedirle un código no sirve: se le dice desde cuándo.
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    if (identidad.app_de(v_cuenta)).situacion <> 'espera' and not identidad.segundo_paso_vigente(p_sesion) then
      raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
    end if;
    perform identidad.exigir_app_que_vale(v_cuenta);
  end if;
  return v_membresia;
end
$function$
;

-- Frena con CV464, y con el instante desde el que se puede en el detalle, si en las últimas 24 horas ese sistema mandó identidad.invitaciones_al_equipo_por_dia invitaciones, contando las que se enviaron otra vez (RF-TAL-52). Las cuenta en el historial.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.exigir_tope_de_invitaciones(p_sistema text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_libre timestamptz;
begin
  -- Contar y después anotar va en fila: dos a la vez no se pasan del tope.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.tope_de_invitaciones|' || p_sistema, 0));
  -- La que llena el tope: cuando esa deja de contar, se libera un lugar.
  select c.creado_en + interval '24 hours' into v_libre from control.cambio_del_equipo c
    where c.sistema = p_sistema and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
      and c.creado_en > pg_catalog.clock_timestamp() - interval '24 hours'
    order by c.creado_en desc
    offset identidad.regla_de('identidad.invitaciones_al_equipo_por_dia') - 1 limit 1;
  if found then
    raise exception 'Este sistema ya mandó las invitaciones al equipo de hoy' using errcode = 'CV464',
      -- El segundo siguiente: a la hora que se dice, ya se puede.
      detail = pg_catalog.to_char((v_libre + interval '1 second') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;
end
$function$
;

-- De cuántas filas es una página: las que se piden o, si no se dice, las de esa regla; de 1 a 100 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.filas_de_la_lista(p_limite integer, p_regla text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select least(greatest(coalesce(p_limite, identidad.regla_de(p_regla)), 1), 100) $function$
;

-- Si hay en la bandeja un correo de ese sistema que ya se puede mandar: los mismos que toma identidad.tomar_correo_al_equipo. La pregunta el reloj de la base a cada minuto, con quien migra: así no despierta a nadie sin motivo (RF-TAL-52). Nadie más la ejecuta.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.hay_correos_por_mandar(p_sistema text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (
    select 1 from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
     where e.situacion = 'pendiente' and e.motivo = 'invitacion_al_equipo'
       and e.proximo_intento_en <= pg_catalog.clock_timestamp()
       and i.sistema = p_sistema and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp())
$function$
;

-- El historial de cambios del equipo en el sistema abierto, lo más nuevo primero (RF-TAL-52, RF-TAL-25): qué pasó, cuándo, por dónde, quién y a quién con el nombre con que se muestran, el rol y el nombre de antes y de después, y la invitación si fue de una. De una invitación dice a quién era mientras espera o si se aceptó; vencida o cerrada sin aceptar, no. Lo del flujo revisado, lo que la base hizo sola y lo más viejo que los años de retención no dicen quién. Por cursor, de identidad.filas_del_historial_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.historial_del_equipo(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_del_historial_del_equipo');
  v_sistema text := nucleo.equipo_sistema_actual();
  v_retencion timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_en timestamptz;
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select c.creado_en, c.id into v_en, v_despues from control.cambio_del_equipo c where c.id = p_cursor::uuid and c.sistema = v_sistema;
    end if;
    if v_despues is null then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
  end if;
  with pagina as (
    select c.* from control.cambio_del_equipo c
     where c.sistema = v_sistema and (v_despues is null or (c.creado_en, c.id) < (v_en, v_despues))
     order by c.creado_en desc, c.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by creado_en desc, id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', t.id, 'tipo', t.tipo, 'origen', t.origen, 'cuando', t.creado_en,
           'quien', case when n.lo_nombra then nullif(identidad.nombre_que_se_muestra(t.actor_id), '') end,
           -- A quién: la persona del cambio, o a quien se invitó, si espera o si aceptó.
           'aQuien', case when n.lo_nombra then coalesce(nullif(identidad.nombre_que_se_muestra(coalesce(t.cuenta_id, i.aceptada_por)), ''),
             case when not n.vencida then i.nombre end) end,
           'rolAntes', t.rol_antes, 'rolDespues', t.rol_despues,
           'nombreAntes', case when n.lo_nombra then a.nombre end, 'nombreDespues', case when n.lo_nombra then d.nombre end,
           'invitacion', case when i.id is not null
             then pg_catalog.jsonb_build_object('id', i.id, 'rol', i.rol_del_equipo, 'situacion', case when n.vencida then 'vencida' else i.situacion end) end)
           order by t.creado_en desc, t.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.creado_en, x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t
    left join control.invitacion_al_equipo i on i.id = t.invitacion_id
    cross join lateral (select t.creado_en >= v_retencion as lo_nombra,
                               coalesce(i.situacion = 'pendiente' and i.vence_en <= pg_catalog.clock_timestamp(), false) as vencida) n
    left join control.nombre_del_equipo a on a.id = t.nombre_antes_id
    left join control.nombre_del_equipo d on d.id = t.nombre_despues_id;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$function$
;

-- La huella de lo pedido en una operación, firmada con el secreto de la base: con una lista de correos y sin el secreto no se confirma a quién se invitó.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.huella(p_pedido jsonb)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select nucleo.firma_del_contexto('identidad.huella|' || p_pedido::text) $function$
;

-- La huella de un correo en los códigos para entrar, firmada con el secreto de la base: sin él, una lista de correos no la confirma (BD-17). Las mayúsculas y los espacios de los lados no la cambian. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.huella_del_correo(p_correo text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select nucleo.firma_del_contexto('identidad.codigo_de_entrada|' || identidad.correo_en_limpio(p_correo))
$function$
;

-- Los integrantes del negocio abierto, de a una página por cursor (de 1 a 50): su nombre y correo, su situación, si es el principal o quien pide, su versión y sus roles con su clave de texto y su local. Solo para quien invita o administra (CV044).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.integrantes(p_despues_de timestamp with time zone, p_despues_id uuid, p_limite integer)
 RETURNS TABLE(id uuid, cuenta_id uuid, nombre text, correo text, situacion text, principal boolean, es_usted boolean, version integer, roles jsonb, creado_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_actor uuid;
begin
  perform identidad.revisar_contexto();
  v_actor := identidad.membresia_vigente();
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not (identidad.tiene_permiso('identidad.administrar', null) or identidad.tiene_permiso('identidad.invitar', null)) then
    raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
  end if;
  if p_limite is null or p_limite < 1 or p_limite > 50 then
    raise exception 'Se leen de 1 a 50 integrantes por vez' using errcode = '22023';
  end if;
  return query
    select m.id, m.cuenta_id, c.nombre, c.correo, m.situacion, m.es_principal, m.id = v_actor, m.version,
           coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
                       'codigo', a.rol_codigo, 'clave', r.clave_de_texto, 'localId', a.establecimiento_id)
                       order by r.orden, a.establecimiento_id)
                     from identidad.asignacion a join identidad.rol r on r.codigo = a.rol_codigo
                     where a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'), '[]'::jsonb),
           m.creado_en
    from identidad.membresia m
    join control.cuenta c on c.id = m.cuenta_id
    where m.tenant_id = v_tenant and m.estado = 'activo'
      and (p_despues_de is null or (m.creado_en, m.id) > (p_despues_de, p_despues_id))
    order by m.creado_en, m.id
    limit p_limite;
end
$function$
;

-- Al confirmar, una invitación al equipo que se aceptó dio su lugar a quien la aceptó (23514; RF-TAL-52).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.invitacion_aceptada_con_su_lugar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from control.equipo_coddvisor e
                 where e.invitacion_id = new.id and e.cuenta_id = new.aceptada_por) then
    raise exception 'Una invitación al equipo se acepta dando su lugar a quien la aceptó' using errcode = '23514';
  end if;
  return null;
end
$function$
;

-- Si una invitación al equipo todavía da acceso: su rol se sigue ofreciendo, y quien la mandó por última vez todavía puede sumar gente en ese sistema y conserva la app de códigos con que la mandó (RF-TAL-52, RF-NEG-15). No mira si venció ni si se cerró.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.invitacion_al_equipo_da_acceso(p_invitacion uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_invitacion record;
  v_envio record;
begin
  select i.sistema, i.rol_del_equipo into v_invitacion from control.invitacion_al_equipo i where i.id = p_invitacion;
  if not found or not identidad.rol_del_equipo_vigente(v_invitacion.rol_del_equipo, v_invitacion.sistema, true) then
    return false;
  end if;
  -- Quién la mandó por última vez, y cuándo.
  select c.actor_id, c.creado_en into v_envio from control.cambio_del_equipo c
    where c.invitacion_id = p_invitacion and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
    order by c.creado_en desc, c.id desc limit 1;
  -- Primero su app, que espera su candado, y después su lugar: así se ve lo que cambió en esa espera.
  if not identidad.dio_con_una_app_que_sirve(v_envio.actor_id, v_envio.creado_en) then
    return false;
  end if;
  return exists (
       select 1 from control.equipo_coddvisor e
         join control.cuenta q on q.id = e.cuenta_id and q.estado = 'activo' and q.situacion = 'activa'
         join control.rol_del_equipo r on r.codigo = e.rol_del_equipo and r.estado = 'activo'
         join control.parte_del_rol_del_equipo p on p.rol_codigo = e.rol_del_equipo and p.parte = 'sumar_al_equipo' and p.estado = 'activo'
         cross join (select pg_catalog.clock_timestamp() as ahora) h
         where e.cuenta_id = v_envio.actor_id and e.sistema = v_invitacion.sistema and e.estado = 'activo'
           and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
           and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
           and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta));
end
$function$
;

-- La invitación al equipo de ese sistema, trabada, si todavía espera y sigue en el envío que se vio. Si no existe, CV460; si ya no espera, CV467, con cómo quedó; si se envió otra vez, CV466 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.invitacion_que_espera(p_sistema text, p_invitacion uuid, p_envio integer)
 RETURNS control.invitacion_al_equipo
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_invitacion control.invitacion_al_equipo;
begin
  -- Antes que la fila, el candado de ese correo: es el orden de quien recibe un lugar.
  perform identidad.trabar_invitaciones_de(i.correo) from control.invitacion_al_equipo i where i.id = p_invitacion;
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.sistema = p_sistema for update;
  if not found then
    raise exception 'La invitación no existe en este sistema' using errcode = 'CV460';
  end if;
  -- La hora del reloj: pudo vencer mientras se esperaba la fila.
  if v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'La invitación ya no espera respuesta' using errcode = 'CV467',
      detail = case when v_invitacion.situacion = 'pendiente' then 'vencida' else v_invitacion.situacion end;
  end if;
  if v_invitacion.numero_de_envio is distinct from p_envio then
    raise exception 'La invitación cambió desde que se vio' using errcode = 'CV466';
  end if;
  return v_invitacion;
end
$function$
;

-- Las invitaciones al equipo que esperan respuesta en el sistema abierto, la más nueva primero (RF-TAL-52): a quién, con qué rol, quién la mandó por última vez y cuándo, hasta cuándo vale, qué envío es y cómo va su correo (pendiente, enviado o fallido) y cuántas veces se intentó: pendiente con uno o más es que no salió y se intenta otra vez. No trae el enlace. Una cerrada o vencida no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.invitaciones_al_equipo(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_de_las_listas_del_equipo');
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  with pagina as (
    select i.id, i.nombre, i.correo, i.rol_del_equipo, i.numero_de_envio, i.vence_en
      from control.invitacion_al_equipo i
     where i.sistema = nucleo.equipo_sistema_actual() and i.situacion = 'pendiente'
       and i.vence_en > pg_catalog.clock_timestamp()
       and (v_despues is null or i.id < v_despues)
     order by i.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', t.id, 'nombre', t.nombre, 'correo', t.correo, 'rol', t.rol_del_equipo,
           'invita', identidad.nombre_que_se_muestra(c.actor_id), 'enviadaEn', c.creado_en,
           'venceEn', t.vence_en, 'envio', t.numero_de_envio, 'correoSituacion', b.situacion, 'correoIntentos', b.intentos)
           order by t.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t
    -- Quién la mandó por última vez, y cuándo.
    left join lateral (select x.actor_id, x.creado_en from control.cambio_del_equipo x
                        where x.invitacion_id = t.id and x.tipo in ('invitacion_enviada', 'invitacion_reenviada')
                        order by x.creado_en desc, x.id desc limit 1) c on true
    left join control.envio_de_correo b on b.invitacion_id = t.id and b.numero_de_envio = t.numero_de_envio;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$function$
;

-- Las invitaciones pendientes y vigentes del negocio abierto, con su correo, su rol y su local. Solo para quien invita o administra (CV044). Pocas: las limita el tope de integrantes.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.invitaciones_pendientes()
 RETURNS TABLE(id uuid, correo text, rol_codigo text, rol_clave text, establecimiento_id uuid, vence_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  perform identidad.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  if not (identidad.tiene_permiso('identidad.administrar', null) or identidad.tiene_permiso('identidad.invitar', null)) then
    raise exception 'La cuenta no tiene el permiso identidad.invitar' using errcode = 'CV044';
  end if;
  -- Son pocas: las limita el tope de integrantes del plan.
  return query
    select i.id, i.correo, i.rol_codigo, r.clave_de_texto, i.establecimiento_id, i.vence_en
    from identidad.invitacion i join identidad.rol r on r.codigo = i.rol_codigo
    where i.tenant_id = nucleo.tenant_actual() and i.situacion = 'pendiente' and i.estado = 'activo'
      and i.vence_en > pg_catalog.now()
    order by i.creado_en, i.id;
end
$function$
;

-- La cuenta con identidad.invitar en el negocio abierto, con su segundo paso en esta sesión (CV088), invita un correo con un rol que puede dar (CV087, CV089) y su local si lo pide (22023). Frena a quien ya es integrante o ya está invitado (CV091) y el tope de integrantes del plan (CV084). Anota el alta permitida del correo hasta que venza. Devuelve el token del enlace, que la base deriva del op_id con su secreto (identidad.token_de_invitacion) y guarda solo resumido. El mismo op_id, a la vez o después (aunque ya se haya aceptado o cancelado), devuelve lo mismo, con el mismo enlace; con otros datos, CV051 mientras la invitación está pendiente. Ya vaciada (aceptada, cancelada o vencida), su huella no lleva el correo: el mismo op_id con otro correo y el mismo rol y local devuelve la invitación original y no invita a nadie (el precio de no guardar el correo).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.invitar(p_op_id uuid, p_sesion uuid, p_correo text, p_rol text, p_local uuid)
 RETURNS TABLE(id uuid, vence_en timestamp with time zone, token text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_correo text := pg_catalog.lower(pg_catalog.btrim(p_correo));
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_id uuid;
  v_vence timestamptz;
  v_token text;
begin
  perform identidad.revisar_contexto();
  if v_correo is null or v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or pg_catalog.length(v_correo) > 254 then
    raise exception 'El correo no es válido' using errcode = '22023';
  end if;
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('correo', v_correo, 'rol', p_rol, 'local', p_local));
  -- Si la invitación ya se vació, su huella ya no lleva el correo: vale la del rol y el local.
  v_hecha := identidad.operacion_hecha(p_op_id, 'invitar', v_huella,
    identidad.huella(pg_catalog.jsonb_build_object('rol', p_rol, 'local', p_local)));
  v_actor := identidad.exigir_permiso('identidad.invitar', p_local, p_local is null, p_sesion, true);
  -- El token sale del op_id y del secreto de la base: el mismo op_id da el mismo enlace.
  v_token := identidad.token_de_invitacion(v_tenant, p_op_id);
  if v_hecha is not null then
    -- Repetida (a la vez o después, aunque ya se haya aceptado): lo mismo que respondió.
    return query select (v_hecha ->> 'id')::uuid, (v_hecha ->> 'venceEn')::timestamptz, v_token;
    return;
  end if;
  perform identidad.revisar_rol_que_doy(v_actor, p_rol, p_local);
  perform identidad.vencer_invitaciones();
  if exists (select 1 from identidad.membresia m join control.cuenta c on c.id = m.cuenta_id
             where m.tenant_id = v_tenant and c.correo = v_correo and m.estado = 'activo'
               and m.situacion in ('activa', 'suspendida'))
     or exists (select 1 from identidad.invitacion i
                where i.tenant_id = v_tenant and i.correo = v_correo and i.situacion = 'pendiente' and i.estado = 'activo') then
    raise exception 'Esa persona ya es integrante o ya tiene una invitación' using errcode = 'CV091';
  end if;
  perform identidad.revisar_tope(1);

  v_id := nucleo.uuid_nuevo();
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion'));
  insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, establecimiento_id, vence_en, invito_membresia_id)
    values (v_tenant, v_id, v_correo, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_token, 'UTF8')), 'hex'),
            p_rol, p_local, v_vence, v_actor);
  -- Si la persona no tiene cuenta, entra con Google por esta alta, que vence con la invitación.
  insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta, invitacion_id, negocio_id)
    values (nucleo.uuid_nuevo(), v_correo, pg_catalog.now(), v_vence, v_id, v_tenant);
  perform identidad.anotar_operacion(p_op_id, 'invitar', v_huella,
    pg_catalog.jsonb_build_object('id', v_id, 'venceEn', v_vence));
  return query select v_id, v_vence, v_token;
end
$function$
;

-- Invita a un correo al equipo de Coddvisor, con un nombre y un rol, en el sistema abierto (RF-TAL-52). Pide la parte sumar_al_equipo (CV052) y un código nuevo de la app de quien invita (CV088, CV053, CV056, CV360, CV361). Si ya es del equipo, CV461; si ya tiene una pendiente, CV462; si estuvo y se le quitó el acceso, CV463, y si era del piso, CV472; con el tope del día cumplido, CV464; un rol que no se ofrece, CV465. Repetir con el mismo op_id da lo mismo, sin otro código; con otros datos, CV051, y si esa invitación ya se cerró, CV467 con cómo quedó. Devuelve la invitación, su número de envío, hasta cuándo vale y la parte secreta de su enlace, que va vacía en un pedido repetido si ese envío ya no es el vigente. Mientras vale, deja nacer la cuenta de ese correo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.invitar_al_equipo(p_op_id uuid, p_paso bigint, p_correo text, p_nombre text, p_rol text)
 RETURNS TABLE(id uuid, numero_de_envio integer, vence_en timestamp with time zone, enlace text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_correo text := identidad.correo_en_limpio(p_correo);
  v_nombre text;
  v_huella text;
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_lugar record;
  v_id uuid;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  -- Lo mismo que pide la tabla: si lo rechazara ella, el error llevaría la fila entera al registro.
  -- Solo letras sin tilde, como los correos de Google, y sin caracteres que no se ven.
  -- Una sola dirección, como la escribe un campo de correo: «<ana@x.com>» o «ana@x.com,» nunca abrirían la invitación.
  if v_correo is null or pg_catalog.length(v_correo) > 254
     or v_correo !~ '^[a-z0-9!#$%&''*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&''*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])$' then
    raise exception 'El correo no es válido' using errcode = '22023';
  end if;
  v_nombre := identidad.nombre_del_equipo_en_limpio(p_nombre);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('invitar_al_equipo', v_sistema, 'rol', p_rol));
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'invitar', v_huella);
  if v_hecha is not null then
    select i.* into v_invitacion from control.invitacion_al_equipo i where i.id = (v_hecha ->> 'id')::uuid;
    -- Ya cerrada no guarda el correo, y no se sabe si es el mismo pedido: se dice cómo quedó, no que se invitó.
    if v_invitacion.situacion <> 'pendiente' then
      raise exception 'Esa invitación ya se cerró' using errcode = 'CV467', detail = v_invitacion.situacion;
    end if;
    if (v_invitacion.correo, v_invitacion.nombre) is distinct from (v_correo, v_nombre) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return query select v_invitacion.id, 1, (v_hecha ->> 'venceEn')::timestamptz,
      case when v_invitacion.numero_de_envio = 1
                and v_invitacion.vence_en > pg_catalog.clock_timestamp()
           then identidad.enlace_al_equipo(v_invitacion.id, 1) end;
    return;
  end if;

  perform identidad.trabar_invitaciones_de(v_correo);
  -- Vence al escribir: una que ya pasó su plazo no frena a la nueva.
  update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
    where sistema = v_sistema and correo = v_correo and situacion = 'pendiente' and vence_en <= pg_catalog.clock_timestamp();
  -- Su último lugar en este sistema, si tuvo alguno.
  select e.id, e.origen, e.rol_del_equipo as rol, (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) as abierto,
         e.vigente_hasta < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) as salio_hace_mucho into v_lugar
    from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
    where c.correo = v_correo and c.estado <> 'eliminado' and e.sistema = v_sistema and e.estado = 'activo'
    order by e.vigente_desde desc limit 1;
  if v_lugar.abierto then
    raise exception 'Esa persona ya es del equipo' using errcode = 'CV461', detail = v_lugar.id::text;
  elsif v_lugar.origen = 'piso' then
    raise exception 'Esa persona era del piso del equipo: solo vuelve por el flujo revisado' using errcode = 'CV472', detail = v_lugar.id::text;
  elsif v_lugar.id is not null and not v_lugar.salio_hace_mucho and identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    -- Si el rol que tenía ya no rige, no hay qué devolverle: se la invita con otro. Y a quien salió hace más
    -- que los años de retención la lista ya no la nombra: tampoco se dice aquí, y se la invita como a cualquiera.
    raise exception 'Esa persona estuvo en el equipo: se le devuelve el acceso' using errcode = 'CV463', detail = v_lugar.id::text;
  end if;
  select i.id into v_id from control.invitacion_al_equipo i
    where i.sistema = v_sistema and i.correo = v_correo and i.situacion = 'pendiente';
  if found then
    raise exception 'Ese correo ya tiene una invitación pendiente' using errcode = 'CV462', detail = v_id::text;
  end if;
  if not identidad.rol_del_equipo_vigente(p_rol, v_sistema, true) then
    raise exception 'Ese rol no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  -- Su lugar, compartido hasta confirmar: quien se lo quita espera, ve lo que mandó y lo cancela.
  perform 1 from control.equipo_coddvisor e
    where e.cuenta_id = v_actor and e.sistema = v_sistema and e.estado = 'activo'
      and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) for share;
  -- Con el último candado: mientras esperaba, a quien invita pudieron quitarle el acceso.
  perform identidad.revisar_quien_suma();

  v_id := nucleo.uuid_nuevo();
  v_enlace := identidad.enlace_al_equipo(v_id, 1);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
    values (v_id, v_sistema, v_correo, v_nombre, p_rol,
            pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex'), v_vence, v_actor);
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', v_id, 1);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_enviada', v_actor, v_id);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'invitar', v_huella,
    pg_catalog.jsonb_build_object('id', v_id, 'venceEn', v_vence));
  return query select v_id, 1, v_vence, v_enlace;
end
$function$
;

-- Si la app de códigos con que esa persona invitó en ese momento sigue siendo la suya (identidad.dio_con_una_app_que_sirve). Una invitación mandada con una app que después se quitó no da acceso.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.invito_con_una_app_que_sirve(p_membresia uuid, p_invito_en timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  return identidad.dio_con_una_app_que_sirve(
    (select m.cuenta_id from identidad.membresia m where m.tenant_id = nucleo.tenant_actual() and m.id = p_membresia),
    p_invito_en);
end
$function$
;

-- Una vuelta de la limpieza de los códigos para entrar (RF-TAL-55, RNF-PRI-06): vacía hasta p_lote (de 1 a 1000) pedidos hace identidad.dias_para_vaciar_un_codigo o más, y la huella de la conexión de hasta otros tantos pedidos hace un día o más, los más viejos primero. Lo trabado queda para la próxima vuelta. Devuelve cuántos cambió: cero, cuando ya no queda nada. La llama solo el trabajo de cada día; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION identidad.limpiar_codigos(p_lote integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_dias integer := identidad.regla_de('identidad.dias_para_vaciar_un_codigo');
  v_codigos integer;
  v_conexiones integer;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  -- Lo que alguien tiene trabado queda para la próxima vuelta: el trabajo no espera.
  update control.codigo_de_entrada
     set huella_del_correo = null, huella_de_la_conexion = null, resumen_del_codigo = null, sesion_id = null,
         acertado_en = null, acertado_vence_en = null,
         vaciado_en = v_ahora, estado = 'eliminado'
   where id in (select c.id from control.codigo_de_entrada c
                 where c.vaciado_en is null and c.pedido_en <= v_ahora - pg_catalog.make_interval(days => v_dias)
                 order by c.pedido_en, c.id limit p_lote for update skip locked);
  get diagnostics v_codigos = row_count;
  update control.codigo_de_entrada set huella_de_la_conexion = null
   where id in (select c.id from control.codigo_de_entrada c
                 where c.huella_de_la_conexion is not null and c.pedido_en <= v_ahora - interval '1 day'
                 order by c.pedido_en, c.id limit p_lote for update skip locked);
  get diagnostics v_conexiones = row_count;
  return v_codigos + v_conexiones;
end
$function$
;

-- Al anotar un correo en la bandeja, exige que sea el envío vigente de una invitación al equipo que todavía espera; al volver a activar un alta permitida, que no sea la de una invitación al equipo ya cerrada (23514; RF-TAL-52, RF-TAL-01).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.lo_cerrado_no_revive()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_table_name = 'envio_de_correo' then
    if not exists (select 1 from control.invitacion_al_equipo i
                   where i.id = new.invitacion_id and i.situacion = 'pendiente' and i.numero_de_envio = new.numero_de_envio) then
      raise exception 'Solo se manda el envío vigente de una invitación que espera' using errcode = '23514';
    end if;
  elsif exists (select 1 from control.invitacion_al_equipo i where i.id = new.id and i.situacion <> 'pendiente') then
    raise exception 'El alta de una invitación al equipo que ya se cerró no vuelve a valer' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Con cada invitación al equipo nace el alta que deja crear la cuenta de ese correo, con el mismo id; se alarga con ella y, al cerrarse, queda inactiva y sin el correo. Al cerrarse o enviarse otra vez, el correo que esperaba en la bandeja ya no sale. No nace una para quien ya es del equipo (23514) ni se alarga sin enviarla otra vez (CV002). Sella el alta como el sistema: no dice quién (RF-TAL-52, RF-TAL-01).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.lo_que_cuelga_de_la_invitacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
begin
  -- El alta se sella como el sistema, y al final vuelve la cuenta que estaba abierta.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  if tg_op = 'INSERT' then
    if exists (select 1 from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
               where c.correo = new.correo and c.estado <> 'eliminado' and e.sistema = new.sistema and e.estado = 'activo'
                 and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) then
      raise exception 'A quien ya es del equipo no se la invita' using errcode = '23514';
    end if;
    insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta)
      values (new.id, new.correo, pg_catalog.now(), new.vence_en);
  elsif new.situacion <> 'pendiente' and old.situacion = 'pendiente' then
    update control.alta_permitida set correo = new.situacion || ':' || id::text, estado = 'inactivo' where id = new.id;
  elsif new.vence_en <> old.vence_en then
    if new.vence_en > old.vence_en and new.numero_de_envio = old.numero_de_envio then
      raise exception 'Una invitación al equipo solo se alarga enviándola otra vez' using errcode = 'CV002';
    end if;
    -- Un alta no termina antes de empezar.
    update control.alta_permitida
       set vigente_hasta = greatest(new.vence_en, vigente_desde + interval '1 microsecond') where id = new.id;
  end if;
  if tg_op = 'UPDATE' then
    update control.envio_de_correo e set situacion = 'sin_efecto'
      where e.invitacion_id = new.id and e.situacion = 'pendiente'
        and (new.situacion <> 'pendiente' or e.numero_de_envio < new.numero_de_envio);
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$function$
;

-- Los locales del negocio abierto donde la cuenta abierta tiene hoy el permiso. Ninguno si no lo tiene. Con ella las listas muestran solo lo de sus locales.
-- dueño: migrador; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.locales_con_permiso(p_permiso text)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select l.id from nucleo.establecimiento l
    where l.tenant_id = nucleo.tenant_actual() and l.estado = 'activo'
      and identidad.tiene_permiso(p_permiso, l.id)
  $function$
;

-- El lugar de una persona del equipo en ese sistema, con todos sus candados tomados. Si no está, CV470; si es de quien lo mueve, CV471 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.lugar_que_se_mueve(p_actor uuid, p_sistema text, p_lugar uuid, OUT cuenta_id uuid, OUT rol text, OUT origen text, OUT vigente_desde timestamp with time zone, OUT vigente_hasta timestamp with time zone)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid;
begin
  select e.cuenta_id into v_cuenta from control.equipo_coddvisor e
    where e.id = p_lugar and e.sistema = p_sistema and e.estado = 'activo';
  if not found then
    raise exception 'Esa persona no está en el equipo de este sistema' using errcode = 'CV470';
  end if;
  if v_cuenta = p_actor then
    raise exception 'Nadie cambia su propio lugar en el equipo' using errcode = 'CV471';
  end if;
  perform identidad.trabar_a_quien_se_mueve(p_actor, v_cuenta);
  -- El de las invitaciones a su correo va antes que el del rol.
  perform identidad.trabar_invitaciones_de((select c.correo from control.cuenta c where c.id = v_cuenta));
  -- Con los candados se lee otra vez: pudo cambiar mientras se esperaban.
  select e.cuenta_id, e.rol_del_equipo, e.origen, e.vigente_desde, e.vigente_hasta
    into cuenta_id, rol, origen, vigente_desde, vigente_hasta
    from control.equipo_coddvisor e where e.id = p_lugar for update;
end
$function$
;

-- La membresía activa, en este momento, de la cuenta abierta en el negocio abierto. Vacía si ya no está vigente: la puerta responde como a un negocio ajeno.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app, coddvisor_puertas_empleo, coddvisor_puertas_tesoreria
CREATE OR REPLACE FUNCTION identidad.membresia_vigente()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select m.id from identidad.membresia m
    join nucleo.tenant t on t.id = m.tenant_id and t.estado = 'activo'
    where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
      and m.situacion = 'activa' and m.estado = 'activo'
  $function$
;

-- La app de códigos de la cuenta abierta, para la pantalla: su situación, cuándo se preparó, desde cuándo da accesos, hasta cuándo se avisa, si está bloqueada, y si reemplazó a otra, desde cuándo y hasta cuándo fue. La primera vez que la cuenta puede dar accesos, empieza su espera. Nunca su clave.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mi_app(OUT app_id uuid, OUT situacion text, OUT preparada_en timestamp with time zone, OUT vale_desde timestamp with time zone, OUT aviso_hasta timestamp with time zone, OUT bloqueada boolean, OUT otra_desde timestamp with time zone, OUT otra_hasta timestamp with time zone)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  select * into v_app from identidad.app_de(v_cuenta);
  -- Solo cuando falta una fecha: leer la pantalla no escribe cada vez.
  if v_app.confirmada_en is not null and (v_app.vale_desde is null or v_app.aviso_hasta is null) then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    perform identidad.empezar_la_espera(v_cuenta);
    -- Una app de antes: su aviso empieza hoy, que es la primera vez que entra.
    update control.segundo_paso s
       set aviso_hasta = pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_del_aviso_de_la_app'))
     where s.cuenta_id = v_cuenta and s.estado = 'activo' and s.confirmada_en is not null and s.aviso_hasta is null;
    select * into v_app from identidad.app_de(v_cuenta);
  end if;
  app_id := v_app.app_id;
  situacion := v_app.situacion;
  preparada_en := v_app.confirmada_en;
  vale_desde := v_app.vale_desde;
  aviso_hasta := v_app.aviso_hasta;
  bloqueada := v_app.bloqueada;
  if v_app.confirmada_en is not null then
    select s.confirmada_en, s.quitada_en into otra_desde, otra_hasta from control.segundo_paso s
     where s.cuenta_id = v_cuenta and s.quitada_en is not null and s.confirmada_en is not null
     order by s.quitada_en desc limit 1;
  end if;
end
$function$
;

-- Cuenta un código equivocado de la cuenta abierta. Al llegar al tope de su ajuste, bloquea la app de códigos por sus minutos y cierra la sesión que los mandó, si es del sistema de la llave (RF-NEG-15); ninguna otra. Una ya bloqueada no cuenta el código ni cierra la sesión. Devuelve si quedó bloqueada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mi_codigo_equivocado(p_sesion uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_ajuste record;
  v_bloqueada boolean;
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  -- En fila con dar un código, comprobar la app y quitarla. Ya bloqueada, este
  -- código no cuenta ni cierra nada: la sesión que la bloqueó ya se cerró.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  if (identidad.app_de(v_cuenta)).bloqueada then
    return true;
  end if;
  v_ajuste := identidad.ajuste_del_segundo_paso(v_cuenta);
  update control.segundo_paso s
     set intentos_fallidos = case when s.intentos_fallidos + 1 >= v_ajuste.intentos then 0 else s.intentos_fallidos + 1 end,
         bloqueado_hasta = case when s.intentos_fallidos + 1 >= v_ajuste.intentos
                                then pg_catalog.now() + pg_catalog.make_interval(mins => v_ajuste.minutos)
                                else s.bloqueado_hasta end
   where s.cuenta_id = v_cuenta and s.estado = 'activo'
  returning coalesce(s.bloqueado_hasta > pg_catalog.now(), false) into v_bloqueada;
  if v_bloqueada then
    update control.sesion set estado = 'eliminado'
     where id = p_sesion and cuenta_id = v_cuenta and estado = 'activo' and sistema_codigo = nucleo.sistema_firmado();
  end if;
  return coalesce(v_bloqueada, false);
end
$function$
;

-- La app de códigos de la cuenta abierta: su situación, su secreto cifrado, su último paso usado y si está bloqueada por códigos equivocados.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mi_segundo_paso(OUT situacion text, OUT secreto_cifrado text, OUT ultimo_paso bigint, OUT bloqueada boolean)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'El segundo paso pide una cuenta abierta' using errcode = 'CV052';
  end if;
  select s.situacion, s.secreto_cifrado, s.ultimo_paso, coalesce(s.bloqueado_hasta > pg_catalog.now(), false)
    into situacion, secreto_cifrado, ultimo_paso, bloqueada
    from control.segundo_paso s where s.cuenta_id = v_cuenta and s.estado = 'activo';
  if not found then
    situacion := 'sin_anotar';
    bloqueada := false;
  end if;
end
$function$
;

-- Los negocios donde trabaja la persona abierta, también donde está suspendida: el nombre, si es la dueña principal, las claves de sus roles y la versión que identidad.dejar_negocio pide (RF-TAL-60). Solo dice lo suyo. A diferencia de identidad.negocios_de_la_cuenta, que es para entrar, esta es para salir.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mis_lugares()
 RETURNS TABLE(negocio_id uuid, nombre text, situacion text, es_principal boolean, version integer, roles text[])
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_negocio uuid;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Dónde trabaja se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_cuenta and m.estado = 'activo' and m.estado_de_la_membresia = 'activo'
       and m.situacion_de_la_membresia in ('activa', 'suspendida')
     order by m.negocio_id
  loop
    -- Con la llave de un sistema no se abre un negocio que no lo tiene (CV148).
    continue when v_sistema is not null and not nucleo.negocio_con_el_sistema(v_negocio, v_sistema);
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    return query
      select t.id, t.nombre, m.situacion, m.es_principal, m.version,
             coalesce((select pg_catalog.array_agg(r.clave_de_texto order by r.orden)
                         from identidad.rol r
                        where exists (select 1 from identidad.asignacion a
                                       where a.tenant_id = m.tenant_id and a.membresia_id = m.id
                                         and a.rol_codigo = r.codigo and a.estado = 'activo')),
                      '{}'::text[])
        from identidad.membresia m
        join nucleo.tenant t on t.id = m.tenant_id and t.estado = 'activo'
       where m.tenant_id = v_negocio and m.cuenta_id = v_cuenta and m.estado = 'activo'
         and m.situacion in ('activa', 'suspendida');
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$function$
;

-- Las partes del equipo de Coddvisor que la cuenta abierta tiene hoy en el sistema de la llave con que abrió el portero. Solo sirve para saber qué ofrecer: no abre nada ni reemplaza el segundo paso. Sin persona o sin sistema abiertos, lista vacía.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mis_partes_del_equipo()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce(pg_catalog.array_agg(distinct p.parte order by p.parte), '{}'::text[])
    from control.equipo_coddvisor e
    join control.sistema_del_equipo s on s.codigo = e.sistema
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo
    where e.cuenta_id = nucleo.cuenta_actual()
      and e.sistema = nucleo.sistema_firmado()
      and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now()
      and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
      and s.estado = 'activo'
      and r.estado = 'activo'
      and r.vigente_desde <= pg_catalog.now()
      and (r.vigente_hasta is null or pg_catalog.now() < r.vigente_hasta)
      and p.estado = 'activo'
      and p.vigente_desde <= pg_catalog.now()
      and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
  $function$
;

-- Qué partes del panel del equipo puede abrir la cuenta abierta entrando otra vez con Google, sin el código de la app: las de su rol que hoy están en control.entrada_sin_codigo, en el sistema de la llave. Dice qué ofrecer y no abre nada: no mira si la sesión de ahora es reciente. Sin persona, sin rol o con la regla cerrada, lista vacía.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mis_partes_sin_codigo()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(pg_catalog.array_agg(r.parte order by r.parte), '{}'::text[])
    from control.entrada_sin_codigo r
   where r.sistema_codigo = nucleo.sistema_firmado() and r.estado = 'activo'
     and r.vigente_desde <= pg_catalog.now() and (r.vigente_hasta is null or pg_catalog.now() < r.vigente_hasta)
     and r.parte = any (identidad.mis_partes_del_equipo())
$function$
;

-- Los permisos que tiene hoy la cuenta abierta en el negocio abierto: en todo el negocio (locales vacío) o en sus locales. Para que la pantalla esconda lo que no puede; quien decide sigue siendo cada puerta. Sin membresía vigente, CV090.
-- dueño: migrador; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.mis_permisos()
 RETURNS TABLE(permiso text, locales uuid[])
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if identidad.membresia_vigente() is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select pr.permiso_codigo,
           case when pg_catalog.bool_or(not pr.es_solo_de_su_local or a.establecimiento_id is null) then null
                else pg_catalog.array_agg(distinct a.establecimiento_id order by a.establecimiento_id) end
    from identidad.membresia m
    join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
    join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
    where m.id = identidad.membresia_vigente() and m.tenant_id = nucleo.tenant_actual()
    group by pr.permiso_codigo
    order by pr.permiso_codigo;
end
$function$
;

-- Los negocios donde la persona abierta trabaja hoy y que tienen el sistema de la llave del portero: su nombre, sus roles y cuándo los usó por última vez en ese sistema (para poner primero el último). Recorre cada uno con su seguridad por fila y deja el contexto como estaba. Sin persona abierta, o con un negocio abierto, CV090.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.negocios_de_la_cuenta()
 RETURNS TABLE(negocio_id uuid, nombre text, roles text[], usado_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  -- El sistema de la llave con que abrió el portero: nunca lo dice el pedido.
  v_sistema text := nucleo.sistema_firmado();
  v_contexto record;
  v_negocio uuid;
begin
  if v_cuenta is null or v_sistema is null or nucleo.tenant_actual() is not null then
    raise exception 'La lista de negocios se pide con la persona abierta por el portero, sin negocio' using errcode = 'CV090';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_cuenta and m.estado = 'activo'
       and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema)
     order by m.negocio_id
  loop
    -- Pudo perder el sistema después de leer la lista (la lista se lee por
    -- tandas y cada vuelta puede esperar): se pregunta de nuevo, y se salta.
    continue when not nucleo.negocio_con_el_sistema(v_negocio, v_sistema);
    -- Se firma ese negocio solo para leer su nombre y los roles de la persona.
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    return query
      select t.id, t.nombre,
             coalesce((select pg_catalog.array_agg(a.rol_codigo order by a.rol_codigo)
                         from identidad.asignacion a
                        where a.tenant_id = t.id and a.membresia_id = mb.id and a.estado = 'activo'),
                      '{}'::text[]),
             (select pg_catalog.max(s.actualizado_en) from control.sesion s
               where s.cuenta_id = v_cuenta and s.sistema_codigo = v_sistema and s.negocio_activo_id = t.id)
        from nucleo.tenant t
        join identidad.membresia mb
          on mb.tenant_id = t.id and mb.cuenta_id = v_cuenta and mb.situacion = 'activa' and mb.estado = 'activo'
       where t.id = v_negocio and t.estado = 'activo';
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$function$
;

-- La persona dice que la app que está viendo no la preparó ella (no_fui_yo) o que cambió de celular (cambio_de_celular), mientras todavía no da accesos: la quita y cierra todas sus sesiones en este sistema, y en los demás, las que dieron un código con ella. No pide código, y funciona con la app bloqueada. Sobre una que ya vale, CV364; si ya no es la que vio, CV365. Repetirlo da lo mismo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.no_fui_yo(p_app uuid, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_app record;
begin
  if v_cuenta is null then
    raise exception 'La app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  if p_motivo is null or p_motivo not in ('no_fui_yo', 'cambio_de_celular') then
    raise exception 'Una app no se quita por «%»', p_motivo using errcode = '22023';
  end if;
  if p_app is null then
    raise exception 'Quitar una app pide cuál' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select * into v_app from identidad.app_de(v_cuenta);
  if v_app.app_id is distinct from p_app then
    -- El mismo toque repetido: ya se quitó, y no hay otra encima.
    if v_app.app_id is null and exists (select 1 from control.segundo_paso s where s.id = p_app and s.cuenta_id = v_cuenta
                                          and s.quitada_como in ('no_fui_yo', 'cambio_de_celular')) then
      return;
    end if;
    raise exception 'La app de códigos cambió mientras tanto' using errcode = 'CV365';
  end if;
  if v_app.situacion = 'vale' then
    raise exception 'Esa app ya sirve: la quita el equipo de Coddvisor' using errcode = 'CV364';
  end if;
  perform identidad.quitar_la_app(p_app, p_motivo);
  -- Todas, también la de quien lo tocó: no se sabe cuál es la de la otra persona.
  update control.sesion set estado = 'eliminado'
   where cuenta_id = v_cuenta and estado = 'activo' and sistema_codigo = nucleo.sistema_firmado();
end
$function$
;

-- El nombre de una persona del equipo sin los espacios de los lados. Vacío, de más de 120 letras o con saltos de línea, 22023 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.nombre_del_equipo_en_limpio(p_nombre text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_nombre text := pg_catalog.btrim(p_nombre);
begin
  -- Sale en un correo y en una lista: una línea, sin caracteres de control ni que no se ven,
  -- y con algo más que espacios de cualquier clase.
  if v_nombre is null or v_nombre !~ '[^\s\u00a0\u2000-\u200a\u202f\u205f\u3000]' or pg_catalog.length(v_nombre) > 120 or v_nombre ~ '[[:cntrl:]\u0085\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]' then
    raise exception 'El nombre no es válido' using errcode = '22023';
  end if;
  return v_nombre;
end
$function$
;

-- El nombre con que el panel muestra a esa persona: el que le puso quien la invitó o el último que se corrigió; si no tiene, el de su cuenta. Vacío si se olvidó (RF-TAL-52, RF-TAL-16).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.nombre_que_se_muestra(p_cuenta uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- A quien se olvidó, que puede conservar su cuenta por un negocio, sus lugares le quedaron eliminados.
  select case when exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and e.estado = 'eliminado')
                   and not exists (select 1 from control.equipo_coddvisor e where e.cuenta_id = c.id and e.estado = 'activo')
              then ''
              else coalesce((select n.nombre from control.nombre_del_equipo n where n.cuenta_id = c.id and n.vigente_hasta is null), c.nombre) end
    from control.cuenta c where c.id = p_cuenta
$function$
;

-- El nombre con que se muestran las cuentas pedidas que son o fueron del equipo de Coddvisor en el sistema abierto (una fila en control.equipo_coddvisor de ese sistema, de cualquier vigencia); las demás no salen. Vacío si la cuenta se olvidó. Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.lo_anotado; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.nombres_del_equipo(p_cuentas uuid[])
 RETURNS TABLE(cuenta_id uuid, nombre text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select c.id, identidad.nombre_que_se_muestra(c.id)
    from control.cuenta c
    where identidad.revisar_quienes()
      and c.id = any (p_cuentas)
      and exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = c.id and e.sistema = nucleo.equipo_sistema_actual())
$function$
;

-- Los números de los códigos para entrar que el servidor usa y la persona lee (RF-TAL-55): cuántas cifras tiene, cuántos minutos vale y cuántas veces se puede escribir mal. Una regla que falta es CV041. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.numeros_del_codigo()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.jsonb_build_object(
    'cifras', identidad.regla_de('identidad.cifras_del_codigo'),
    'minutos', identidad.regla_de('identidad.minutos_del_codigo'),
    'intentos', identidad.regla_de('identidad.intentos_del_codigo'))
$function$
;

-- Los números que dice la pantalla del equipo de Coddvisor: cuántos días vale una invitación, cuántas salen por día, contando las que se envían otra vez, y cuántos años se guarda el nombre de quien salió y de quien hizo cada cambio (RF-TAL-52, RF-TAL-25). Solo para quien ve la parte «quienes» (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.numeros_del_equipo()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform identidad.revisar_quienes();
  return pg_catalog.jsonb_build_object(
    'diasDeLaInvitacion', identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'),
    'invitacionesPorDia', identidad.regla_de('identidad.invitaciones_al_equipo_por_dia'),
    'anosConNombre', identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
end
$function$
;

-- Vacía todos los códigos para entrar del correo de esa cuenta, sirvan o no todavía, y devuelve cuántos (RF-TAL-55, RF-TAL-16). Va antes de vaciar la cuenta: sin su correo ya no se encuentran. La llama solo empleo.olvidar_persona_de; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.olvidar_codigos_de(p_cuenta uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_correo text;
  v_cuantos integer;
begin
  select c.correo into v_correo from control.cuenta c where c.id = p_cuenta and c.estado <> 'eliminado';
  if v_correo is null then
    return 0;
  end if;
  v_correo := identidad.huella_del_correo(v_correo);
  perform identidad.trabar_codigos_de(v_correo);
  update control.codigo_de_entrada
     set huella_del_correo = null, huella_de_la_conexion = null, resumen_del_codigo = null, sesion_id = null,
         acertado_en = null, acertado_vence_en = null,
         vaciado_en = pg_catalog.now(), estado = 'eliminado'
   where huella_del_correo = v_correo;
  get diagnostics v_cuantos = row_count;
  return v_cuantos;
end
$function$
;

-- Lo que queda del correo de una invitación que dejó de estar pendiente (RF-TAL-20): su alta permitida pasa a <marcador>:<id> y queda inactiva, y la huella de la operación invitar pasa a la que no lleva el correo. La invitación misma la vacía quien llama. Con el negocio de la invitación abierto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.olvidar_correo_de_invitacion(p_invitacion uuid, p_marcador text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_marcador is null or p_marcador not in ('aceptada', 'cancelada', 'vencida') then
    raise exception 'El marcador % no existe', p_marcador using errcode = '22023';
  end if;
  -- El alta no admite un correo vacío: pasa a un marcador que no es el correo.
  update control.alta_permitida
     set correo = p_marcador || ':' || id::text,
         estado = case when estado = 'activo' then 'inactivo' else estado end
   where invitacion_id = p_invitacion and correo !~ '^(aceptada|cancelada|vencida):';
  -- La huella de invitar deja de llevar el correo: queda la del rol y el local.
  update identidad.operacion o
     set huella = identidad.huella(pg_catalog.jsonb_build_object('rol', i.rol_codigo, 'local', i.establecimiento_id))
    from identidad.invitacion i
   where i.tenant_id = nucleo.tenant_actual() and i.id = p_invitacion
     and o.tenant_id = i.tenant_id and o.tipo = 'invitar' and o.resultado ->> 'id' = p_invitacion::text;
end
$function$
;

-- Vacía el navegador de las sesiones de la cuenta, cierra las de la app, vence y vacía sus invitaciones pendientes en todo negocio (con su alta y la huella de invitar, identidad.olvidar_correo_de_invitacion) y la que esperaba para sumarla al equipo de Coddvisor, vacía los nombres con que se la mostró en ese equipo, deja eliminados sus lugares y, si nunca fue integrante de un negocio (activa, suspendida o de baja; una invitación sin aceptar no cuenta), olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor y el correo de su alta permitida por olvidado:<id>, y cierra sus demás sesiones. Con una membresía, conserva su nombre y su correo, que los libros del negocio nombran, y sus sesiones de la web siguen abiertas. Devuelve si la cuenta quedó olvidada. La llama solo empleo.olvidar_persona_de (olvidarme y el trabajo anonimizar_vencidos), con el candado de la persona; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.olvidar_cuenta(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_correo text;
  v_contexto record;
  v_alta record;
begin
  if p_cuenta is null then
    raise exception 'Olvidar pide la cuenta' using errcode = '22004';
  end if;
  -- Sus sesiones, en fila con entrar con la app y con lo que las acorta.
  perform identidad.trabar_sesiones_de(p_cuenta);
  -- Sus sesiones no guardan el navegador ni el aparato, sea o no integrante.
  -- La IP ya nunca se guarda en la sesión (sesion_sin_ip). Las de la app se
  -- cierran siempre, sea o no integrante: duran meses. En una sola pasada: con
  -- dos, «salir de todas» a la vez se trababa en círculo con esta (40P01) aunque
  -- las dos fueran en el mismo orden. Si la base las recorre en órdenes distintos
  -- todavía pasa, como antes: eso se cierra cuando «salir de todas» tome también
  -- el candado de las sesiones de la cuenta.
  update control.sesion
     set agente = null, estado = case when medio = 'app' then 'eliminado' else estado end
   where cuenta_id = p_cuenta
     and (agente is not null or (medio = 'app' and estado <> 'eliminado'));
  select c.correo into v_correo from control.cuenta c where c.id = p_cuenta and c.estado <> 'eliminado';
  -- Sus lugares en el equipo de Coddvisor, ya cerrados, no se muestran más (R44). Van antes que las
  -- invitaciones a su correo: es el orden en que los traba quien recibe un lugar.
  update control.equipo_coddvisor set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  -- Sus invitaciones pendientes no la nombran en ningún libro: se vencen y se
  -- vacían, en cada negocio (abierto solo para eso, sin cuenta). Se encuentran
  -- por sus altas, que son del plano de control. Con el candado de la persona
  -- tomado: aceptar lo prueba antes de trabar la invitación.
  if v_correo is not null then
    select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
    for v_alta in
      select a.invitacion_id, a.negocio_id from control.alta_permitida a
        where a.correo = pg_catalog.lower(v_correo) and a.invitacion_id is not null
        order by a.negocio_id, a.invitacion_id
    loop
      perform nucleo.firmar_contexto(v_alta.negocio_id, null);
      update identidad.invitacion set situacion = 'vencida', correo = null
        where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
          and situacion = 'pendiente' and estado = 'activo';
      perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    end loop;
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    -- Y la que esperaba para sumarla al equipo de Coddvisor (R44): se vence y se vacía, con su alta.
    perform identidad.trabar_invitaciones_de(v_correo);
    update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
      where correo = v_correo and situacion = 'pendiente';
  end if;
  -- Con qué nombre se mostró en el equipo, hoy y antes, sea o no integrante de un negocio:
  -- olvidar pide que ya no sea del equipo. El historial sigue, sin su nombre.
  update control.nombre_del_equipo set nombre = null where cuenta_id = p_cuenta and nombre is not null;
  -- Quien es o fue integrante de un negocio (activa, suspendida o de baja)
  -- sigue con su nombre y su correo: los libros del negocio lo nombran. Una
  -- invitación que no aceptó no la nombra en ningún libro. Se lee con el
  -- candado de la persona tomado: una membresía que nace a la vez espera, y al
  -- seguir ve la cuenta olvidada (CV073).
  if exists (select 1 from control.membresia_de_cuenta m
             where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then
    return false;
  end if;
  if v_correo is null then
    return true;
  end if;
  -- El alta permitida de su correo tampoco lo guarda: su correo no admite
  -- vacío, así que se cambia por un marcador que no es el correo, y el alta
  -- queda eliminada (volver a entrar pide un alta nueva).
  update control.alta_permitida set correo = 'olvidado:' || id::text, estado = 'eliminado' where correo = v_correo;
  update control.cuenta set nombre = '', correo = 'olvidado:' || id::text, imagen = null, estado = 'eliminado'
    where id = p_cuenta;
  update control.proveedor_cuenta set id_en_proveedor = 'olvidado:' || id::text, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update control.sesion set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  return true;
end
$function$
;

-- El núcleo de olvidar un local (RF-TAL-16): vacía su nombre, su dirección, su distrito y el código de su distrito, lo deja eliminado con su fecha de olvido y rehace la huella con que se sumó, sin esos datos. Devuelve si lo olvidó: uno ya olvidado no cambia. Uno que no es de ese negocio, CV043. Firma ese negocio con la cuenta de quien llamó, si hay una, y vuelve al contexto de antes. No revisa quién lo pide: eso lo hace identidad.olvidar_locales. La aplicación no lo ejecuta. Quien olvide varios en una sola transacción los traba todos antes, por id.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.olvidar_local_de(p_negocio uuid, p_local uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_zona text;
  v_olvidado boolean;
begin
  if p_negocio is null or p_local is null then
    raise exception 'Olvidar un local pide su negocio y su id' using errcode = '22004';
  end if;
  -- Con la cuenta de quien llamó, si hay una: el disparador de empleo mira
  -- quién lo pide. El sistema, que vuelve a olvidar, no tiene ninguna.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_contexto.cuenta);
  update nucleo.establecimiento
     set nombre = null, direccion = null, distrito = null, division_territorial = null,
         estado = 'eliminado', olvidado_en = pg_catalog.now()
   where tenant_id = p_negocio and id = p_local and olvidado_en is null
  returning zona_horaria into v_zona;
  v_olvidado := found;
  if v_olvidado then
    -- La huella de sumar el local deja de llevar lo suyo: queda la de su zona
    -- horaria, como la de invitar queda sin el correo. Repetir ese op_id con lo
    -- que se pidió ya no coincide (CV051): no dice si la dirección era esa ni
    -- devuelve un local que ya no está.
    update identidad.operacion
       set huella = identidad.huella(pg_catalog.jsonb_build_object('zona', v_zona))
     where tenant_id = p_negocio and tipo = 'agregar_local' and resultado ->> 'id' = p_local::text;
  elsif not exists (select 1 from nucleo.establecimiento l where l.tenant_id = p_negocio and l.id = p_local) then
    raise exception 'El local no existe para ese negocio' using errcode = 'CV043';
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidado;
end
$function$
;

-- La única persona del negocio abierto, con identidad.administrar en todo él (CV044), borra la dirección de sus locales (RF-TAL-16). Con otra persona activa o suspendida, CV195: una de baja no cuenta. Cancela las invitaciones pendientes, con su correo y el de su alta, y olvida cada local, también los desactivados (identidad.olvidar_local_de). La membresía, la cuenta y el negocio siguen. No se deshace. No da acceso: no pide el segundo paso. Devuelve cuántos locales olvidó; el mismo op_id devuelve lo mismo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.olvidar_locales(p_op_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_id uuid;
  v_olvidados integer := 0;
begin
  perform identidad.revisar_contexto();
  -- El candado de invitar, aceptar y cambiar a los integrantes: quien acepta su
  -- invitación a la vez espera, y ya no la encuentra, o entró antes y esto se
  -- rechaza.
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella('{}'::jsonb);
  v_hecha := identidad.operacion_hecha(p_op_id, 'olvidar_locales', v_huella);
  -- No da acceso: no pide el segundo paso (como sumar un local).
  v_actor := identidad.exigir_permiso('identidad.administrar', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'locales')::integer;
  end if;
  -- Quien está de baja ya no es del negocio y no cuenta.
  if exists (select 1 from identidad.membresia m
             where m.tenant_id = v_tenant and m.id <> v_actor
               and m.situacion in ('activa', 'suspendida') and m.estado = 'activo') then
    raise exception 'El negocio tiene otra persona: sus locales no se borran' using errcode = 'CV195';
  end if;
  -- Todos los locales de una vez, antes de vaciar el primero: quien guarda un
  -- aviso traba su local y después el aviso, y olvidar uno traba todos los
  -- avisos del negocio. De a uno, con dos locales se esperarían en círculo.
  perform 1 from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.olvidado_en is null order by l.id for no key update;
  -- También los desactivados y los eliminados: guardan la misma dirección.
  for v_id in
    select l.id from nucleo.establecimiento l
     where l.tenant_id = v_tenant and l.olvidado_en is null
     order by l.id
  loop
    if identidad.olvidar_local_de(v_tenant, v_id) then
      v_olvidados := v_olvidados + 1;
    end if;
  end loop;
  -- Las invitaciones, después de los locales: olvidar a una persona traba primero
  -- sus postulaciones y después sus invitaciones, y si va al revés se esperan en
  -- círculo con alguien que postuló y está invitado.
  for v_id in
    select i.id from identidad.invitacion i
     where i.tenant_id = v_tenant and i.situacion = 'pendiente' and i.estado = 'activo'
     order by i.id
     for update
  loop
    update identidad.invitacion set situacion = 'cancelada', correo = null where tenant_id = v_tenant and id = v_id;
    perform identidad.olvidar_correo_de_invitacion(v_id, 'cancelada');
  end loop;
  perform identidad.anotar_operacion(p_op_id, 'olvidar_locales', v_huella,
    pg_catalog.jsonb_build_object('locales', v_olvidados));
  return v_olvidados;
end
$function$
;

-- Lo que respondió esa operación de la persona del equipo abierta, si ya se hizo, o nada. Toma su candado: la misma dos veces a la vez va en fila. Con otros datos o de otro tipo, CV051; fuera de read committed, CV055 (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.operacion_del_equipo_hecha(p_op_id uuid, p_tipo text, p_huella text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.equipo_actual();
  v_hecha record;
begin
  if p_op_id is null then
    raise exception 'Una operación del equipo pide su op_id' using errcode = '22004';
  end if;
  -- Todas pasan por aquí. Fuera de read committed, quien esperó un candado no ve lo que cambió.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_cuenta::text || '|' || p_op_id::text, 0));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_cuenta and o.op_id = p_op_id;
  if not found then
    return null;
  end if;
  if v_hecha.tipo <> p_tipo or v_hecha.huella <> p_huella then
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  return v_hecha.resultado;
end
$function$
;

-- Lo que respondió la operación con ese op_id en el negocio abierto, o vacío si no se hizo. Traba el op_id hasta el final de la transacción. El mismo op_id con otros datos es CV051; vale también la huella sin datos personales que queda al vaciarlos (p_huella_vaciada).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.operacion_hecha(p_op_id uuid, p_tipo text, p_huella text, p_huella_vaciada text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tipo text;
  v_huella text;
  v_resultado jsonb;
begin
  if p_op_id is null then
    raise exception 'Una operación de identidad pide su op_id' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.operacion|' || nucleo.tenant_actual()::text || '|' || p_op_id::text, 0));
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from identidad.operacion o
    where o.tenant_id = nucleo.tenant_actual() and o.op_id = p_op_id and o.estado = 'activo';
  if not found then
    return null;
  end if;
  if v_tipo <> p_tipo or (v_huella <> p_huella and v_huella is distinct from p_huella_vaciada) then
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  return v_resultado;
end
$function$
;

-- Una operación nace con su cuenta, y frena todo cambio que no sea vaciarla pasados los años de identidad.anos_de_retencion_del_equipo (RF-NEG-12).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.operacion_solo_vacia_la_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  c_mueve constant text[] := array['cuenta_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'];
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Una operación dice de quién es' using errcode = '23502';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - c_mueve) = (pg_catalog.to_jsonb(old) - c_mueve)
     and new.cuenta_id is null and old.cuenta_id is not null
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Una operación solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de retención' using errcode = 'CV002';
end
$function$
;

-- Qué partes del panel del equipo abre esa sesión sin el código de la app: las de control.entrada_sin_codigo que rigen hoy en el sistema, si la sesión es de la cuenta, de ese sistema, sigue abierta y nació hace menos de las horas de la regla. Cuenta desde que nació (creado_en, que pone la base): usarla no la hace reciente. La llama solo el portero.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_nucleo
CREATE OR REPLACE FUNCTION identidad.partes_de_la_entrada(p_cuenta uuid, p_sesion uuid, p_sistema text)
 RETURNS text[]
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- La hora del reloj, la misma con que se pregunta la parte: una regla que ya
  -- se cerró no abre nada, aunque la transacción haya empezado antes.
  select coalesce(pg_catalog.array_agg(r.parte order by r.parte), '{}'::text[])
    from (select pg_catalog.clock_timestamp() as ahora) h
    join control.sesion s on s.id = p_sesion and s.cuenta_id = p_cuenta and s.sistema_codigo = p_sistema
      and s.estado = 'activo' and s.vence_en > h.ahora
    join control.entrada_sin_codigo r on r.sistema_codigo = p_sistema and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and h.ahora < s.creado_en + pg_catalog.make_interval(hours => r.horas)
$function$
;

-- Quien administra el equipo de Coddvisor en el sistema en que se abrió pide que una persona del equipo, con su acceso allí, entre también al sistema destino. El origen sale del contexto firmado, no de un parámetro. Sin cadenas (CV102), solo cuentas que existen (CV100) con su acceso en el origen (CV101), no a quien ya tiene acceso (CV103) ni con un pedido abierto (CV104); un rechazo espera sus horas (CV105); hay un tope por día y sistema (CV106); quien pide tiene una app de códigos que ya da accesos (RF-NEG-15: ninguna que sirva, CV360; una que espera, CV361); un pedido vencido se marca y se pide de inmediato. Repetir con el mismo op_id da el mismo pedido; con otros datos, CV051. Devuelve el pedido.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.pedir_acceso(p_op_id uuid, p_cuenta uuid, p_destino text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_origen text := nucleo.equipo_sistema_actual();
  v_huella text;
  v_hecha record;
  v_acceso record;
  v_pedido uuid;
  v_ultimo_rechazo timestamptz;
  v_espera integer;
  v_tope integer;
  v_pedidos integer;
begin
  if v_actor is null or v_origen is null or not identidad.equipo_puede('accesos') then
    raise exception 'Solo quien administra el equipo de Coddvisor en este sistema, con su segundo paso, pide accesos' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_cuenta is null or p_destino is null then
    raise exception 'Pedir un acceso pide su op_id, la cuenta y el sistema' using errcode = '22004';
  end if;
  -- El mismo número de operación de la misma persona: o es el mismo pedido, o es un error.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_actor::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('cuenta', p_cuenta, 'destino', p_destino, 'origen', v_origen));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_actor and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'pedir' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return (v_hecha.resultado ->> 'pedido')::uuid;
  end if;

  if p_destino = v_origen or not exists (select 1 from control.sistema_del_equipo s where s.codigo = p_destino and s.estado = 'activo') then
    raise exception 'El sistema % no es otro sistema de Coddvisor', p_destino using errcode = '22023';
  end if;
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
    raise exception 'Solo se pide para cuentas que ya existen: a quien no tiene cuenta se lo invita con el enlace' using errcode = 'CV100';
  end if;
  select e.rol_del_equipo, e.origen into v_acceso from control.equipo_coddvisor e
    where e.cuenta_id = p_cuenta and e.sistema = v_origen and e.estado = 'activo'
      and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta);
  if not found then
    raise exception 'La persona no tiene su acceso en el sistema desde donde se pide' using errcode = 'CV101';
  end if;
  -- Sin cadenas, en el primer lugar: un acceso que vino de un pedido no sirve para pedir otro.
  if identidad.vino_de_un_pedido(p_cuenta, v_origen) or identidad.vino_de_un_pedido(v_actor, v_origen) then
    raise exception 'Un acceso que se consiguió por un pedido no sirve para pedir otro' using errcode = 'CV102';
  end if;

  -- Los candados, siempre en este orden: la pareja persona y destino, y luego el sistema de origen.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || p_cuenta::text || '|' || p_destino, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.tope|' || v_origen, 0));

  if identidad.es_del_equipo_en(p_cuenta, p_destino) then
    raise exception 'La persona ya tiene acceso en ese sistema' using errcode = 'CV103';
  end if;
  -- Vence al escribir: los pendientes de esta pareja que ya pasaron su fecha se marcan vencidos.
  -- Cada pedido que se marca vencido queda anotado (RF-NEG-12: cada pedido y cada decisión).
  with vencidos as (
    update control.pedido_de_acceso p set situacion = 'vencido'
      where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
        and p.situacion in ('pendiente_destino', 'pendiente_persona') and p.vence_en <= pg_catalog.now()
        and not exists (select 1 from control.equipo_coddvisor e where e.pedido_id = p.id)
      returning p.id
  )
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    select nucleo.uuid_nuevo(), 'vencio', v_actor, p_cuenta, p_destino, v.id from vencidos v;
  if exists (select 1 from control.pedido_de_acceso p
             where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino
               and p.situacion in ('pendiente_destino', 'pendiente_persona')) then
    raise exception 'Ya hay un pedido abierto para esta persona en ese sistema' using errcode = 'CV104';
  end if;
  select max(p.rechazado_en) into v_ultimo_rechazo from control.pedido_de_acceso p
    where p.cuenta_id = p_cuenta and p.sistema_destino = p_destino and p.rechazado_en is not null;
  v_espera := identidad.regla_de('identidad.horas_de_espera_tras_rechazo');
  if v_ultimo_rechazo is not null and v_ultimo_rechazo > pg_catalog.now() - pg_catalog.make_interval(hours => v_espera) then
    raise exception 'El pedido anterior se rechazó hace menos de % horas', v_espera using errcode = 'CV105';
  end if;
  v_tope := identidad.regla_de('identidad.pedidos_por_dia_y_sistema');
  select pg_catalog.count(*)::integer into v_pedidos from control.pedido_de_acceso p
    where p.sistema_origen = v_origen and p.creado_en > pg_catalog.now() - pg_catalog.make_interval(hours => 24);
  if v_pedidos >= v_tope then
    raise exception 'Este sistema ya envió el máximo de pedidos de hoy' using errcode = 'CV106';
  end if;

  perform identidad.exigir_app_que_vale(v_actor);
  v_pedido := nucleo.uuid_nuevo();
  insert into control.pedido_de_acceso (id, cuenta_id, sistema_origen, sistema_destino, pedido_por, rol_de_origen, vence_en)
    values (v_pedido, p_cuenta, v_origen, p_destino, v_actor, v_acceso.rol_del_equipo,
            pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_vencimiento_del_pedido')));
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'pedido', v_actor, p_cuenta, p_destino, v_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_actor, p_op_id, 'pedir', v_huella, pg_catalog.jsonb_build_object('pedido', v_pedido));
  return v_pedido;
end
$function$
;

-- Anota un código para entrar con ese correo y anula el anterior del mismo navegador (RF-TAL-55). El id, la huella de la conexión y el resumen los trae el servidor; la huella del correo la calcula la base. Devuelve resultado «pedido» con su id, cuándo vence y en cuántos segundos se puede pedir otro; «espera», si el anterior de este navegador para el mismo correo es de hace menos de identidad.segundos_entre_codigos, u otra pestaña lo reemplazó hace menos; o «tope», si el correo o la conexión llegaron al suyo (por hora o por día), con cuántos segundos faltan. Lo rechazado no escribe nada. Uno que no salió no gasta el tope del correo ni hace esperar, y sí gasta el de la conexión. Repetir el op_id devuelve el mismo código, con «repetido» y su situación; con otro correo, CV051. Nunca mira si el correo tiene cuenta, alta o invitación. La conexión o el resumen que no llegan resumidos, 22023, sin repetirlos. Fuera de read committed, CV055. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.pedir_codigo(p_op_id uuid, p_id uuid, p_para text, p_correo text, p_huella_de_la_conexion text, p_resumen_del_codigo text, p_anterior uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_correo text;
  v_hecho control.codigo_de_entrada;
  v_anterior control.codigo_de_entrada;
  v_espera interval := pg_catalog.make_interval(secs => identidad.regla_de('identidad.segundos_entre_codigos'));
  v_libera timestamptz;
begin
  if p_op_id is null or p_id is null or p_para is null or coalesce(identidad.correo_en_limpio(p_correo), '') = ''
     or p_huella_de_la_conexion is null or p_resumen_del_codigo is null then
    raise exception 'Pedir un código pide su operación, su id, para qué es, el correo, la conexión y el resumen' using errcode = '22004';
  end if;
  -- La forma se mira aquí y no en la tabla: el error de una regla repite la fila
  -- entera, con la dirección o el código si llegaran sin resumir.
  if p_para not in ('entrar') or p_huella_de_la_conexion !~ '^[0-9a-f]{64}$' or p_resumen_del_codigo !~ '^[0-9a-f]{64}$' then
    raise exception 'Pedir un código pide un fin conocido, y la conexión y el código ya resumidos' using errcode = '22023';
  end if;
  -- Contar y después anotar solo es seguro leyendo lo último confirmado.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Pedir un código va en read committed' using errcode = 'CV055';
  end if;
  v_correo := identidad.huella_del_correo(p_correo);
  perform identidad.trabar_codigos_de(p_op_id::text);
  perform identidad.trabar_codigos_de(v_correo);
  perform identidad.trabar_codigos_de(p_huella_de_la_conexion);

  -- Dos toques, o un reintento: el mismo código.
  select * into v_hecho from control.codigo_de_entrada c where c.op_id = p_op_id;
  if found then
    if v_hecho.huella_del_correo is distinct from v_correo or v_hecho.para <> p_para then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return pg_catalog.jsonb_build_object('resultado', 'pedido', 'id', v_hecho.id, 'repetido', true,
      'situacion', v_hecho.situacion, 'envio', v_hecho.envio, 'venceEn', v_hecho.vence_en,
      'segundos', identidad.segundos_hasta(v_hecho.pedido_en + v_espera));
  end if;

  -- El anterior de este mismo navegador. La espera corre solo si fue para este
  -- correo y pudo salir: quien corrigió su correo no espera por el que escribió
  -- mal. Uno ya reemplazado es de otra pestaña que acaba de pedir: si pidió para
  -- este correo, en ese mismo instante, la espera corre desde ahí y sale uno solo.
  if p_anterior is not null then
    select * into v_anterior from control.codigo_de_entrada c
      where c.id = p_anterior and c.para = p_para and c.vaciado_en is null for update;
    if found then
      v_libera := v_espera + case
        when v_anterior.situacion = 'reemplazado' then
          (select max(c.pedido_en) from control.codigo_de_entrada c
            where c.huella_del_correo = v_correo and c.pedido_en = v_anterior.actualizado_en and c.envio <> 'no_salio')
        when v_anterior.huella_del_correo = v_correo and v_anterior.envio <> 'no_salio' then v_anterior.pedido_en end;
      if v_ahora < v_libera then
        return pg_catalog.jsonb_build_object('resultado', 'espera', 'segundos', identidad.segundos_hasta(v_libera));
      end if;
    end if;
  end if;

  -- Los cuatro topes. Cada uno busca el código que lo llena: cuando ese deja de
  -- contar, se libera un lugar. Manda el que más tarda.
  select max(t.libera) into v_libera from (
    (select c.pedido_en + interval '1 hour' as libera from control.codigo_de_entrada c
      where c.huella_del_correo = v_correo and c.envio <> 'no_salio' and c.pedido_en > v_ahora - interval '1 hour'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_correo_por_hora') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 day' from control.codigo_de_entrada c
      where c.huella_del_correo = v_correo and c.envio <> 'no_salio' and c.pedido_en > v_ahora - interval '1 day'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_correo_al_dia') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 hour' from control.codigo_de_entrada c
      where c.huella_de_la_conexion = p_huella_de_la_conexion and c.pedido_en > v_ahora - interval '1 hour'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_conexion_por_hora') - 1 limit 1)
    union all
    (select c.pedido_en + interval '1 day' from control.codigo_de_entrada c
      where c.huella_de_la_conexion = p_huella_de_la_conexion and c.pedido_en > v_ahora - interval '1 day'
      order by c.pedido_en desc offset identidad.regla_de('identidad.codigos_por_conexion_al_dia') - 1 limit 1)
  ) t;
  if v_libera is not null then
    return pg_catalog.jsonb_build_object('resultado', 'tope', 'segundos', identidad.segundos_hasta(v_libera));
  end if;

  if v_anterior.id is not null and v_anterior.situacion in ('pendiente', 'acertado') then
    update control.codigo_de_entrada set situacion = 'reemplazado' where id = v_anterior.id;
  end if;
  insert into control.codigo_de_entrada (id, op_id, para, huella_del_correo, huella_de_la_conexion, resumen_del_codigo, pedido_en, vence_en)
    values (p_id, p_op_id, p_para, v_correo, p_huella_de_la_conexion, p_resumen_del_codigo, v_ahora,
            v_ahora + pg_catalog.make_interval(mins => identidad.regla_de('identidad.minutos_del_codigo')))
    returning * into v_hecho;
  return pg_catalog.jsonb_build_object('resultado', 'pedido', 'id', v_hecho.id, 'repetido', false,
    'situacion', v_hecho.situacion, 'envio', v_hecho.envio, 'venceEn', v_hecho.vence_en,
    'segundos', identidad.segundos_hasta(v_hecho.pedido_en + v_espera));
end
$function$
;

-- Las personas que son o fueron del equipo de Coddvisor en el sistema abierto, cada una una vez, con su último lugar: primero quienes tienen acceso (RF-TAL-52, RF-TAL-25). De cada una, con qué nombre se muestra, su correo, su rol, si tiene acceso, desde y hasta cuándo, desde cuándo está en el equipo y quién la invitó, si es o era del piso, si su cuenta está activa, si es quien mira y su última vez. Una cuenta suspendida no tiene acceso, aunque su lugar siga abierto. Quien se olvidó, o salió hace más que los años de retención, no sale. Por cursor, de identidad.filas_de_las_listas_del_equipo si no se dice y hasta 100; un cursor ajeno, 22023. Solo para quien ve la parte «quienes» (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.personas_del_equipo(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_limite integer := identidad.filas_de_la_lista(p_limite, 'identidad.filas_de_las_listas_del_equipo');
  v_retencion timestamptz := pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo'));
  v_abierto boolean;
  v_despues uuid;
  v_filas jsonb;
  v_ultimo text;
  v_hay_mas boolean;
begin
  perform identidad.revisar_quienes();
  if p_cursor is not null then
    if p_cursor !~ '^[01]\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_abierto := pg_catalog.left(p_cursor, 1) = '1';
    v_despues := pg_catalog.substr(p_cursor, 3)::uuid;
  end if;
  with ultimos as (
    -- El último lugar de cada persona en este sistema: ninguno suyo empezó después.
    select e.id, e.cuenta_id, e.rol_del_equipo, e.origen, e.vigente_desde, e.vigente_hasta, c.correo, c.situacion = 'activa' as cuenta_activa,
           (c.situacion = 'activa' and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) as abierto
      from control.equipo_coddvisor e
      join control.cuenta c on c.id = e.cuenta_id and c.estado = 'activo'
     where e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
       and (e.vigente_hasta is null or e.vigente_hasta >= v_retencion)
       and not exists (select 1 from control.equipo_coddvisor s
                        where s.cuenta_id = e.cuenta_id and s.sistema = e.sistema and s.estado = 'activo'
                          and s.vigente_desde > e.vigente_desde)
  ), pagina as (
    select u.* from ultimos u
     where v_despues is null or (u.abierto, u.id) < (v_abierto, v_despues)
     order by u.abierto desc, u.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by abierto desc, id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'lugarId', t.id, 'cuentaId', t.cuenta_id,
           'nombreId', (select n.id from control.nombre_del_equipo n where n.cuenta_id = t.cuenta_id and n.vigente_hasta is null),
           'nombre', identidad.nombre_que_se_muestra(t.cuenta_id), 'correo', t.correo, 'rol', t.rol_del_equipo,
           'tieneAcceso', t.abierto, 'desde', t.vigente_desde, 'hasta', t.vigente_hasta,
           'esDelPiso', t.abierto and t.origen = 'piso', 'eraDelPiso', not t.abierto and t.origen = 'piso',
           'cuentaActiva', t.cuenta_activa,
           -- Desde su primer lugar aquí, no desde el último cambio de rol; y quién la invitó, mientras se nombra a alguien.
           'enElEquipoDesde', (select min(p.vigente_desde) from control.equipo_coddvisor p
                                where p.cuenta_id = t.cuenta_id and p.sistema = nucleo.equipo_sistema_actual() and p.estado = 'activo'),
           'invito', (select nullif(identidad.nombre_que_se_muestra(x.actor_id), '')
                        from control.equipo_coddvisor p join control.cambio_del_equipo x on x.invitacion_id = p.invitacion_id
                       where p.cuenta_id = t.cuenta_id and p.sistema = nucleo.equipo_sistema_actual() and p.estado = 'activo'
                         and x.tipo in ('invitacion_enviada', 'invitacion_reenviada') and x.creado_en >= v_retencion
                       order by p.vigente_desde desc, x.creado_en desc, x.id desc limit 1),
           'esUnoMismo', t.cuenta_id = nucleo.equipo_actual(),
           'ultimaVez', identidad.ultima_vez_en_el_equipo(t.cuenta_id, nucleo.equipo_sistema_actual()))
           order by t.abierto desc, t.id desc), '[]'::jsonb),
         (select x.abierto::integer::text || '|' || x.id::text from estas x order by x.abierto, x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas t;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', case when v_hay_mas then v_ultimo end);
end
$function$
;

-- Cuándo vence la sesión de la persona abierta y cuántos minutos sin uso aguanta hoy, sin contarlo como uso: la pestaña lo pregunta para enterarse si alguien acortó el tiempo (decisión 3). Una de Talento no dice minutos. Una sesión ajena, o sin persona abierta, CV090.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.plazo_de_sesion(p_sesion uuid, OUT vence_en timestamp with time zone, OUT minutos_sin_uso integer)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_sesion record;
begin
  if v_cuenta is null then
    raise exception 'El plazo se pide con la persona abierta por el portero' using errcode = 'CV090';
  end if;
  select s.cuenta_id, s.sistema_codigo, s.vence_en into v_sesion from control.sesion s where s.id = p_sesion;
  if not found or v_sesion.cuenta_id <> v_cuenta then
    raise exception 'Esa no es una sesión de la persona abierta' using errcode = 'CV090';
  end if;
  vence_en := v_sesion.vence_en;
  if exists (select 1 from control.sistema_del_equipo q
              where q.codigo = v_sesion.sistema_codigo and q.requiere_acceso and q.estado = 'activo')
     and v_sesion.sistema_codigo is not distinct from nucleo.sistema_firmado() then
    select t.minutos_sin_uso into minutos_sin_uso from identidad.tiempos_de_sesion(v_cuenta, v_sesion.sistema_codigo) t;
  end if;
end
$function$
;

-- Deja una app nueva pendiente de su primer código y quita la que no llegó a darlo. Una confirmada no se cambia (CV053); bloqueada, tampoco (CV056). Se llama con el candado de la app tomado.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.poner_app_pendiente(p_cuenta uuid, p_secreto_cifrado text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_id uuid := nucleo.uuid_nuevo();
begin
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo'
               and s.bloqueado_hasta > pg_catalog.now()) then
    raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
  end if;
  if exists (select 1 from control.segundo_paso s where s.cuenta_id = p_cuenta and s.estado = 'activo' and s.situacion = 'activo') then
    raise exception 'La cuenta ya tiene su app de códigos' using errcode = 'CV053';
  end if;
  update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = pg_catalog.now(), quitada_como = 'sin_primer_codigo'
    where cuenta_id = p_cuenta and estado = 'activo' and situacion = 'pendiente';
  insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (v_id, p_cuenta, p_secreto_cifrado);
  return v_id;
end
$function$
;

-- Desde ese momento, la persona del equipo se muestra con ese nombre: cierra el anterior, si tenía, y anota el nuevo. Devuelve los dos por su id; si ya era ese, solo el de ahora (RF-TAL-52). La llama quien ya tiene el candado del lugar de esa persona.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.poner_nombre_del_equipo(p_cuenta uuid, p_nombre text, p_en timestamp with time zone, OUT antes uuid, OUT despues uuid)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_vigente record;
begin
  select n.id, n.nombre into v_vigente from control.nombre_del_equipo n
    where n.cuenta_id = p_cuenta and n.vigente_hasta is null for update;
  if found and v_vigente.nombre = p_nombre then
    despues := v_vigente.id;
    return;
  end if;
  antes := v_vigente.id;
  update control.nombre_del_equipo set vigente_hasta = p_en where id = antes;
  despues := nucleo.uuid_nuevo();
  insert into control.nombre_del_equipo (id, cuenta_id, nombre, vigente_desde) values (despues, p_cuenta, p_nombre, p_en);
end
$function$
;

-- Prepara la app de códigos de la cuenta abierta con la prueba de quién es de esa sesión (CV363 si falta, venció, ya se usó o es de otra sesión), y la gasta. Una confirmada no se cambia (CV053); bloqueada, tampoco (CV056). Devuelve el id de la app, que falta confirmar con su primer código desde la misma sesión y antes de que venza la prueba.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.preparar_mi_app(p_sesion uuid, p_secreto_cifrado text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_prueba uuid;
  v_app uuid;
begin
  if v_cuenta is null then
    raise exception 'Preparar la app de códigos pide una cuenta abierta' using errcode = 'CV052';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
  select p.id into v_prueba from control.prueba_de_quien_es p
    join control.sesion s on s.id = p.sesion_id and s.estado = 'activo' and s.sistema_codigo = nucleo.sistema_firmado()
   where p.sesion_id = p_sesion and p.cuenta_id = v_cuenta and p.motivo = 'preparar_app'
     and p.gastada_en is null and p.vence_en > pg_catalog.clock_timestamp()
   for update of p;
  if v_prueba is null then
    raise exception 'Antes de preparar la app hay que probar otra vez quién es' using errcode = 'CV363';
  end if;
  v_app := identidad.poner_app_pendiente(v_cuenta, p_secreto_cifrado);
  update control.prueba_de_quien_es set gastada_en = pg_catalog.clock_timestamp(), app_id = v_app where id = v_prueba;
  return v_app;
end
$function$
;

-- Si la membresía sigue activa y hoy puede dar ese rol en ese local: tiene identidad.invitar en el local (sin local, en todo el negocio), algún rol suyo lo da (identidad.rol_que_se_da) y, si lo maneja solo el principal, lo es. Con ella aceptar revisa que quien invitó todavía pueda dar el acceso.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.puede_dar(p_actor uuid, p_rol text, p_local uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   where m.tenant_id = nucleo.tenant_actual() and m.id = p_actor
                     and m.situacion = 'activa' and m.estado = 'activo')
       -- Todavía invita donde va el acceso: en ese local o, sin local, en todo
       -- el negocio (como identidad.exigir_permiso al invitar).
       and exists (select 1 from identidad.asignacion a
                   join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo
                     and pr.permiso_codigo = 'identidad.invitar' and pr.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo'
                     and (not pr.es_solo_de_su_local or a.establecimiento_id is null
                          or (p_local is not null and a.establecimiento_id = p_local)))
       and exists (select 1 from identidad.asignacion a
                   join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                   where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo')
       and (identidad.es_principal(p_actor)
            or not exists (select 1 from identidad.rol r where r.codigo = p_rol and r.es_solo_del_principal))
  $function$
;

-- Si la cuenta puede dar accesos hoy: su rol en algún negocio lleva un permiso grave, o administra los accesos del equipo de Coddvisor o suma gente a él. Abre cada negocio solo para mirar y deja abierto el que estaba; con la llave del sistema, solo mira los que lo tienen. La usan las puertas de la app de códigos: la espera corre solo para quien da accesos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.puede_dar_accesos(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_membresia record;
  v_puede boolean := false;
begin
  -- El equipo de Coddvisor, en cualquiera de sus sistemas.
  if exists (select 1 from control.equipo_coddvisor e
             join control.rol_del_equipo r on r.codigo = e.rol_del_equipo and r.estado = 'activo'
             join control.parte_del_rol_del_equipo p on p.rol_codigo = r.codigo and p.parte in ('accesos', 'sumar_al_equipo') and p.estado = 'activo'
               and p.vigente_desde <= pg_catalog.now() and (p.vigente_hasta is null or pg_catalog.now() < p.vigente_hasta)
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and e.vigente_desde <= pg_catalog.now() and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    return true;
  end if;
  -- Un negocio donde su rol lleva un permiso grave. Se abre cada uno solo para
  -- mirar, y al final queda abierto lo que estaba. Con la llave del sistema, uno
  -- que no lo tiene no se abre (CV148): se salta, y se mira al entrar a Talento.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_membresia in
    select m.negocio_id, m.membresia_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and (v_sistema is null or nucleo.negocio_con_el_sistema(m.negocio_id, v_sistema))
     order by m.negocio_id
  loop
    perform nucleo.firmar_contexto(v_membresia.negocio_id, null);
    v_puede := exists (
      select 1 from identidad.asignacion a
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.estado = 'activo'
      join identidad.permiso p on p.codigo = pr.permiso_codigo and p.es_grave and p.estado = 'activo'
      where a.tenant_id = v_membresia.negocio_id and a.membresia_id = v_membresia.membresia_id and a.estado = 'activo');
    exit when v_puede;
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_puede;
end
$function$
;

-- Si la cuenta abierta por el portero tiene hoy ese permiso en todo el negocio abierto, no solo en un local. Sin membresía vigente, no. La usa Talento para decir quién lee una cifra que es de todo el negocio (RF-TAL-65, RF-TAL-18). La aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.puede_en_todo_el_negocio(p_permiso text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select identidad.tiene_permiso_en_todo(p_permiso) $function$
;

-- Si ese correo, en minúsculas, puede crear hoy su cuenta: tiene un alta permitida vigente (RF-TAL-01). La usan el disparador del alta y las puertas de identidad. Ni la aplicación ni Better Auth la ejecutan: diría quién está invitado.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.puede_nacer(p_correo text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from control.alta_permitida a
                 where a.correo = p_correo and a.estado = 'activo'
                   and a.vigente_desde <= pg_catalog.now()
                   and (a.vigente_hasta is null or pg_catalog.now() < a.vigente_hasta))
$function$
;

-- Si el negocio sigue con su dueño principal: la membresía principal activa, con su asignación activa del rol dueno en todo el negocio. La usan la revisión del final de la transacción y las puertas que quitan o ceden.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.quedan_duenos(p_tenant uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from identidad.membresia m
                   join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id
                   where m.tenant_id = p_tenant and m.es_principal and m.situacion = 'activa' and m.estado = 'activo'
                     and a.rol_codigo = 'dueno' and a.establecimiento_id is null and a.estado = 'activo')
  $function$
;

-- El núcleo de quitarle el acceso a un integrante (RF-TAL-16, RF-TAL-18): queda suspendida, de_baja (sin sus roles) o sin_rol. Suspender y dar de baja cancelan, sin correo, las invitaciones pendientes que mandó. Devuelve quitado; sin_cambio, si ya tenía ese acceso o menos; o principal, si es el dueño principal del negocio, a quien no toca. Toma el candado de los integrantes, abre el negocio con la cuenta de quien llamó y vuelve a su contexto. Uno que no existe, CV090. No revisa quién lo pide: eso lo hace identidad.cambiar_situacion. La aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.quitar_acceso_de(p_negocio uuid, p_membresia uuid, p_hacia text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_membresia identidad.membresia;
  v_roles integer;
  v_resultado text := 'quitado';
  v_cambiadas integer;
  v_invitacion uuid;
begin
  if p_negocio is null or p_membresia is null or p_hacia is null then
    raise exception 'Quitar el acceso pide el negocio, el integrante y cómo queda' using errcode = '22004';
  end if;
  if p_hacia not in ('suspendida', 'de_baja', 'sin_rol') then
    raise exception 'Quitar el acceso no deja a nadie en %', p_hacia using errcode = '22023';
  end if;
  -- El negocio se abre con la cuenta de quien llamó, si la hay: los sellos dicen
  -- quién lo hizo. Al restaurar una copia no la hay, y quedan como el sistema.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_contexto.cuenta);
  perform identidad.trabar_integrantes(p_negocio);
  select * into v_membresia from identidad.membresia m
    where m.tenant_id = p_negocio and m.id = p_membresia for update;
  if not found then
    raise exception 'El integrante no existe en ese negocio' using errcode = 'CV090';
  end if;
  select pg_catalog.count(*) into v_roles from identidad.asignacion a
    where a.tenant_id = p_negocio and a.membresia_id = p_membresia and a.estado = 'activo';
  -- Solo quita: a quien ya tiene ese acceso o menos, no lo cambia.
  if v_membresia.estado <> 'activo'
     or (p_hacia = 'sin_rol' and v_roles = 0)
     or (p_hacia = 'suspendida' and v_membresia.situacion in ('suspendida', 'de_baja'))
     or (p_hacia = 'de_baja' and v_membresia.situacion = 'de_baja') then
    v_resultado := 'sin_cambio';
  -- El negocio no se queda sin su dueño principal (CV034, RF-NEG-04).
  elsif v_membresia.es_principal then
    v_resultado := 'principal';
  else
    -- Dar de baja también archiva sus roles: si vuelve, vuelve sin ellos.
    if p_hacia in ('sin_rol', 'de_baja') then
      update identidad.asignacion set estado = 'eliminado'
        where tenant_id = p_negocio and membresia_id = p_membresia and estado = 'activo';
      get diagnostics v_cambiadas = row_count;
      if v_cambiadas <> v_roles then
        raise exception 'Quitar los roles cambió % de %', v_cambiadas, v_roles using errcode = 'CV057';
      end if;
    end if;
    if p_hacia in ('suspendida', 'de_baja') then
      update identidad.membresia set situacion = p_hacia where tenant_id = p_negocio and id = p_membresia;
      get diagnostics v_cambiadas = row_count;
      if v_cambiadas <> 1 then
        raise exception 'Quitar el acceso cambió % filas', v_cambiadas using errcode = 'CV057';
      end if;
      -- Ya no da acceso a nadie: sus invitaciones pendientes se cancelan.
      for v_invitacion in
        select i.id from identidad.invitacion i
        where i.tenant_id = p_negocio and i.invito_membresia_id = p_membresia
          and i.situacion = 'pendiente' and i.estado = 'activo'
        order by i.id
        for update
      loop
        perform identidad.cancelar_invitacion_de(v_invitacion);
      end loop;
    end if;
    -- Que el negocio no quede sin dueño y que sus sesiones se acorten se revisa
    -- al confirmar, con el negocio que esté abierto entonces. Quien llamó sin
    -- abrir este no lo vería: se revisa aquí. A la puerta no le cambia nada.
    if v_contexto.tenant is distinct from p_negocio then
      set constraints identidad.sin_principal, identidad.acortar_sesiones immediate;
      set constraints identidad.sin_principal, identidad.acortar_sesiones deferred;
    end if;
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_resultado;
end
$function$
;

-- Le quita a una persona su acceso al equipo en el sistema abierto, sobre el lugar que se vio: vale desde su pedido siguiente, también con el panel abierto (RF-TAL-52). Se cancelan las invitaciones que mandó y se cierra el pedido de acceso que la esperaba. Su cuenta no cambia y nada se borra. Lo hace quien ve quiénes son del equipo (CV052), sin código. Si no está, CV470; uno mismo, CV471; del piso, CV472; ya cambió, CV466. Repetir con el mismo op_id no cambia nada.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.quitar_del_equipo(p_op_id uuid, p_lugar uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_huella text := identidad.huella(pg_catalog.jsonb_build_object('quitar', nucleo.equipo_sistema_actual(), 'lugar', p_lugar));
  v_lugar record;
begin
  perform identidad.revisar_quienes();
  if identidad.operacion_del_equipo_hecha(p_op_id, 'quitar', v_huella) is not null then
    return;
  end if;
  v_lugar := identidad.lugar_que_se_mueve(v_actor, v_sistema, p_lugar);
  perform identidad.revisar_quienes();
  perform identidad.exigir_lugar_abierto(v_lugar.origen, v_lugar.vigente_hasta);
  update control.equipo_coddvisor set vigente_hasta = pg_catalog.clock_timestamp() where id = p_lugar;
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, cuenta_id, rol_antes)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'acceso_quitado', v_actor, v_lugar.cuenta_id, v_lugar.rol);
  perform identidad.cancelar_lo_que_mando(v_actor, v_lugar.cuenta_id, v_sistema);
  -- Un pedido que este sistema ya aceptó y la esperaba la dejaría volver sola: se cierra.
  update control.pedido_de_acceso set situacion = 'cerrado'
    where cuenta_id = v_lugar.cuenta_id and sistema_destino = v_sistema and situacion = 'pendiente_persona';
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'quitar', v_huella, '{}'::jsonb);
end
$function$
;

-- Quita una app viva: pierde su clave y dice por dónde se quitó. Cierra, en cualquier sistema, las sesiones que tienen vigente un código dado con ella; las demás son de quien la llama. Se llama con el candado de la app tomado.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.quitar_la_app(p_app uuid, p_por text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_app record;
begin
  select s.cuenta_id, s.confirmada_en into v_app from control.segundo_paso s where s.id = p_app and s.estado = 'activo';
  if not found then
    return;
  end if;
  -- Las sesiones de esa cuenta, en fila con todo lo que las cierra o las acorta.
  perform identidad.trabar_sesiones_de(v_app.cuenta_id);
  update control.segundo_paso
     set estado = 'eliminado', secreto_cifrado = null, bloqueado_hasta = null, quitada_en = pg_catalog.clock_timestamp(), quitada_como = p_por
   where id = p_app;
  -- La app es la misma en todos los sistemas: lo que abrió un código suyo no sigue abierto en ninguno.
  update control.sesion s set estado = 'eliminado'
   where s.cuenta_id = v_app.cuenta_id and s.estado = 'activo'
     and exists (select 1 from control.segundo_paso_dado d
                 where d.sesion_id = s.id and d.cuenta_id = s.cuenta_id and d.estado = 'activo'
                   and d.creado_en >= v_app.confirmada_en and d.vence_en > pg_catalog.now());
end
$function$
;

-- Al recibir una persona un lugar en el equipo, la invitación que se lo dio queda aceptada; si llegó por otro camino (el flujo revisado, un pedido o porque se le devolvió), la que tenía pendiente su correo en ese sistema queda cancelada, y se anota sin decir a quién (RF-TAL-52).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.recibir_un_lugar_cierra_la_invitacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_correo text;
  v_invitacion uuid;
begin
  select c.correo into v_correo from control.cuenta c where c.id = new.cuenta_id;
  -- Quien invita a ese correo a la vez termina antes, y se ve; o espera, y ve este lugar.
  perform identidad.trabar_invitaciones_de(v_correo);
  if new.invitacion_id is not null then
    -- La que dio este lugar queda aceptada: no hay un lugar con su invitación todavía pendiente.
    update control.invitacion_al_equipo
       set situacion = 'aceptada', aceptada_por = new.cuenta_id, correo = null, nombre = null
     where id = new.invitacion_id;
    return null;
  end if;
  -- Llegó por otro camino: la que tenía pendiente queda sin efecto. Hay una como mucho.
  update control.invitacion_al_equipo i set situacion = 'cancelada', correo = null, nombre = null
    where i.sistema = new.sistema and i.correo = v_correo and i.situacion = 'pendiente'
    returning i.id into v_invitacion;
  if found then
    -- Nadie la canceló: ni quien la mandó ni la persona, que es quien está abierta al aceptar un pedido.
    insert into control.cambio_del_equipo (id, sistema, origen, tipo, invitacion_id)
      values (nucleo.uuid_nuevo(), new.sistema, 'base', 'invitacion_sin_efecto', v_invitacion);
  end if;
  return null;
end
$function$
;

-- El valor de una regla de identidad. Una regla que falta es CV041, nunca un número escondido.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.regla_de(p_clave text)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor integer;
begin
  select r.valor into v_valor from identidad.regla r where r.clave = p_clave and r.estado = 'activo';
  if v_valor is null then
    raise exception 'Falta la regla %', p_clave using errcode = 'CV041';
  end if;
  return v_valor;
end
$function$
;

-- Dice qué toca con un código ya acertado (RF-TAL-55), que tiene que ser de ese correo: entra, con su cuenta; suspendida; sin_invitacion, si no hay cuenta ni alta vigente (se sabe antes de pedir el nombre); falta_nombre, con cuántos segundos quedan para decirlo, y no se gasta; o nace, si ya lo dijo: el servidor crea la cuenta en esta misma transacción. También vencido, usado o no_vale. Repetir la operación que lo usó cierra la sesión que había abierto, si sigue viva, y vuelve a decir entra; si ya se cerró, usado. Después de entra o nace, el servidor anota la sesión con identidad.anotar_sesion_del_codigo. La llama Better Auth; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.resolver_codigo(p_id uuid, p_op_id uuid, p_correo text, p_dijo_su_nombre boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_codigo control.codigo_de_entrada;
  v_correo text := identidad.correo_en_limpio(p_correo);
  v_cuenta uuid;
  v_puede_entrar boolean;
  v_repite boolean;
  v_resultado text;
begin
  if p_id is null or p_op_id is null or coalesce(v_correo, '') = '' or p_dijo_su_nombre is null then
    raise exception 'Resolver un código pide su id, la operación, el correo y si ya dijo su nombre' using errcode = '22004';
  end if;
  select * into v_codigo from control.codigo_de_entrada c where c.id = p_id for update;
  if not found or v_codigo.vaciado_en is not null or v_codigo.para <> 'entrar'
     or v_codigo.huella_del_correo <> identidad.huella_del_correo(v_correo) then
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  v_repite := v_codigo.situacion = 'usado' and v_codigo.entrada_op_id = p_op_id;
  if v_codigo.situacion = 'usado' and not v_repite then
    return pg_catalog.jsonb_build_object('resultado', 'usado');
  end if;
  if not v_repite and v_codigo.situacion <> 'acertado' then
    -- Nadie lo acertó, o ya no sirve.
    return pg_catalog.jsonb_build_object('resultado', 'no_vale');
  end if;
  if pg_catalog.now() >= v_codigo.acertado_vence_en then
    return pg_catalog.jsonb_build_object('resultado', 'vencido');
  end if;

  select c.id, c.estado = 'activo' and c.situacion = 'activa' into v_cuenta, v_puede_entrar
    from control.cuenta c where c.correo = v_correo and c.estado <> 'eliminado'
    -- Quien suspende la cuenta espera a que nazca la sesión, y así también la cierra.
    for share;
  v_resultado := case
    when v_cuenta is not null and v_puede_entrar then 'entra'
    when v_cuenta is not null then 'suspendida'
    when not identidad.puede_nacer(v_correo) then 'sin_invitacion'
    when p_dijo_su_nombre then 'nace'
    else 'falta_nombre' end;
  if v_resultado = 'falta_nombre' and not v_repite then
    return pg_catalog.jsonb_build_object('resultado', v_resultado,
      'segundos', identidad.segundos_hasta(v_codigo.acertado_vence_en));
  end if;

  if v_repite then
    if v_codigo.sesion_id is null then
      -- La primera vez terminó en un no. Si ahora sería un sí, pide otro código.
      return pg_catalog.jsonb_build_object('resultado',
        case when v_resultado in ('suspendida', 'sin_invitacion') then v_resultado else 'usado' end);
    end if;
    -- Si esa sesión ya se cerró, la respuesta sí llegó: quien salió no vuelve a
    -- entrar repitiendo la operación.
    update control.sesion set estado = 'eliminado' where id = v_codigo.sesion_id and estado = 'activo';
    if not found then
      return pg_catalog.jsonb_build_object('resultado', 'usado');
    end if;
    update control.codigo_de_entrada set sesion_id = null where id = p_id;
    -- La cuenta de esa sesión ya existe: si no está, se olvidó.
    if v_cuenta is null then
      return pg_catalog.jsonb_build_object('resultado', 'usado');
    end if;
  else
    update control.codigo_de_entrada set situacion = 'usado', entrada_op_id = p_op_id where id = p_id;
  end if;
  return case when v_resultado = 'entra'
    then pg_catalog.jsonb_build_object('resultado', 'entra', 'cuentaId', v_cuenta)
    else pg_catalog.jsonb_build_object('resultado', v_resultado) end;
end
$function$
;

-- La persona del equipo a quien se le pidió el acceso, con su cuenta abierta y sin negocio, acepta o rechaza el pedido que el destino ya aceptó. Aceptar pide su app de códigos con su primer código dado (sin ninguna, CV111; sin confirmar, CV112) y el código de esta sesión (CV088); el secreto que llega ya no se usa (RF-NEG-15). Se vuelve a mirar que siga con su acceso en el origen (CV101), que no haya entrado ya al destino (CV103), que el rol elegido siga rigiendo (CV110) y que quien pidió y quien aceptó sigan con la app con que lo hicieron (CV108); crea su acceso por pedido con ese rol y anota la respuesta. Para otra persona el pedido no existe (CV107); uno que no espera su respuesta es CV108 y uno vencido, CV109. Repetir con el mismo op_id da lo mismo; con otros datos, CV051. Devuelve la situación nueva del pedido.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.responder_pedido(p_op_id uuid, p_pedido uuid, p_acepta boolean, p_sesion uuid, p_secreto_cifrado text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_huella text;
  v_hecha record;
  v_pedido record;
  v_rol record;
  v_app record;
  v_acceso uuid;
  v_hacia text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Solo la persona del pedido, con su cuenta abierta y sin negocio, responde a un pedido de acceso' using errcode = 'CV052';
  end if;
  if p_op_id is null or p_pedido is null or p_acepta is null then
    raise exception 'Responder a un pedido pide su op_id, el pedido y si se acepta' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.operacion|' || v_cuenta::text || '|' || p_op_id::text, 0));
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('pedido', p_pedido, 'acepta', p_acepta, 'responde', true));
  select o.tipo, o.huella, o.resultado into v_hecha
    from control.operacion_del_equipo o where o.cuenta_id = v_cuenta and o.op_id = p_op_id;
  if found then
    if v_hecha.tipo <> 'responder' or v_hecha.huella <> v_huella then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return v_hecha.resultado ->> 'situacion';
  end if;

  -- El pedido tiene que ser de esta persona: para otra, no existe.
  select p.sistema_destino, p.rol_dado into v_pedido from control.pedido_de_acceso p
    where p.id = p_pedido and p.cuenta_id = v_cuenta;
  if not found then
    raise exception 'El pedido no existe para esta persona' using errcode = 'CV107';
  end if;
  -- Los candados, siempre en este orden: el de olvidarla, el de su lugar en el equipo y luego la pareja persona-destino.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || v_cuenta::text));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.acceso|' || v_cuenta::text || '|' || v_pedido.sistema_destino, 0));
  -- Después, el de las invitaciones a su correo (R44): si acepta y tenía una, queda sin efecto al
  -- recibir el lugar, y quien la envía otra vez o invita a ese correo lo toma antes que el de su app.
  perform identidad.trabar_invitaciones_de((select c.correo from control.cuenta c where c.id = v_cuenta));
  -- Luego el candado de aviso del rol dado, antes que la fila del pedido: el disparador del catálogo toma el
  -- exclusivo del rol y después actualiza esos pedidos, así que el orden es el mismo y no se interbloquean.
  if v_pedido.rol_dado is not null then
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || v_pedido.rol_dado, 0));
  end if;
  select p.sistema_origen, p.sistema_destino, p.situacion, p.vence_en, p.rol_dado, p.pedido_por, p.creado_en, p.decidio_por, p.decidio_en
    into v_pedido
    from control.pedido_de_acceso p where p.id = p_pedido and p.cuenta_id = v_cuenta for update;
  if v_pedido.situacion <> 'pendiente_persona' then
    raise exception 'El pedido ya no espera su respuesta' using errcode = 'CV108';
  end if;
  -- Con la hora del reloj y no la del inicio de la transacción: la respuesta pudo esperar un candado.
  if v_pedido.vence_en <= pg_catalog.clock_timestamp() then
    raise exception 'El pedido venció: hay que pedirlo de nuevo' using errcode = 'CV109';
  end if;

  if not p_acepta then
    v_hacia := 'rechazado_persona';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), rechazado_en = pg_catalog.now()
      where id = p_pedido;
  else
    -- Lo que pudo cambiar desde que se pidió y se decidió.
    if not exists (select 1 from control.cuenta c where c.id = v_cuenta and c.estado = 'activo' and c.situacion = 'activa') then
      raise exception 'La cuenta de la persona ya no está activa' using errcode = 'CV100';
    end if;
    -- Su acceso en el origen, a la hora del reloj: pudo terminar mientras la respuesta esperaba un candado.
    if not exists (select 1 from control.equipo_coddvisor e
                   join control.sistema_del_equipo s on s.codigo = e.sistema
                   where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_origen
                     and e.estado = 'activo' and s.estado = 'activo'
                     and e.vigente_desde <= pg_catalog.clock_timestamp()
                     and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)) then
      raise exception 'La persona ya no tiene su acceso en el sistema desde donde se pidió' using errcode = 'CV101';
    end if;
    -- Con la hora del reloj: pudo aceptar una invitación mientras esta respuesta esperaba.
    if exists (select 1 from control.equipo_coddvisor e
               where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_destino and e.estado = 'activo'
                 and (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp())) then
      raise exception 'La persona ya tiene acceso en este sistema' using errcode = 'CV103';
    end if;
    -- Quien pidió y quien aceptó en el destino siguen con la app con que lo hicieron.
    if not identidad.dio_con_una_app_que_sirve(v_pedido.pedido_por, v_pedido.creado_en)
       or not identidad.dio_con_una_app_que_sirve(v_pedido.decidio_por, v_pedido.decidio_en) then
      raise exception 'La app de códigos con que se pidió o se aceptó este acceso ya no es de esa persona' using errcode = 'CV108';
    end if;
    -- Su app de códigos ya dio su primer código, y el de esta sesión sigue vigente.
    -- No tiene que haber pasado la espera: entra cuando otra persona la confirme.
    perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('segundo_paso|' || v_cuenta::text, 0));
    select * into v_app from identidad.app_de(v_cuenta);
    if v_app.app_id is null then
      raise exception 'Para aceptar, prepare primero su app de códigos' using errcode = 'CV111';
    elsif v_app.confirmada_en is null then
      raise exception 'Confirme primero su app de códigos con un código' using errcode = 'CV112';
    elsif v_app.bloqueada then
      raise exception 'La app de códigos está bloqueada un rato' using errcode = 'CV056';
    elsif not identidad.segundo_paso_vigente(p_sesion) then
      raise exception 'Falta el segundo paso de esta sesión' using errcode = 'CV088';
    end if;
    -- El rol que eligió el destino tiene que regir todavía (su candado de aviso ya se tomó arriba).
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.vigente_desde, r.vigente_hasta,
           exists (select 1 from control.parte_del_rol_del_equipo t
                   where t.rol_codigo = r.codigo and t.estado = 'activo'
                     and t.vigente_desde <= pg_catalog.clock_timestamp()
                     and (t.vigente_hasta is null or pg_catalog.clock_timestamp() < t.vigente_hasta)) as con_partes
      into v_rol from control.rol_del_equipo r where r.codigo = v_pedido.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> v_pedido.sistema_destino or not v_rol.es_ofrecible_por_pedido
       or v_rol.vigente_desde > pg_catalog.clock_timestamp()
       or (v_rol.vigente_hasta is not null and pg_catalog.clock_timestamp() >= v_rol.vigente_hasta)
       or not v_rol.con_partes then
      raise exception 'Ese rol ya no se da por pedido en este sistema' using errcode = 'CV110';
    end if;
    v_acceso := nucleo.uuid_nuevo();
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, pedido_id)
      values (v_acceso, v_cuenta, v_pedido.rol_dado,
              -- Desde el comienzo de esta operación, salvo que su lugar anterior haya terminado mientras esperaba.
              greatest(pg_catalog.now(), (select max(e.vigente_hasta) from control.equipo_coddvisor e
                where e.cuenta_id = v_cuenta and e.sistema = v_pedido.sistema_destino and e.estado = 'activo')),
              v_pedido.sistema_destino, 'pedido', p_pedido);
    v_hacia := 'aceptado';
    update control.pedido_de_acceso set situacion = v_hacia, persona_respondio_en = pg_catalog.now(), acceso_id = v_acceso
      where id = p_pedido;
  end if;
  insert into control.anotacion_del_equipo (id, tipo, actor_id, cuenta_id, sistema, pedido_id)
    values (nucleo.uuid_nuevo(), 'respuesta_persona', v_cuenta, v_cuenta, v_pedido.sistema_destino, p_pedido);
  insert into control.operacion_del_equipo (id, cuenta_id, op_id, tipo, huella, resultado)
    values (nucleo.uuid_nuevo(), v_cuenta, p_op_id, 'responder', v_huella, pg_catalog.jsonb_build_object('situacion', v_hacia));
  return v_hacia;
end
$function$
;

-- Frena (CV039) una cuenta que nace sin un alta permitida vigente para su correo (RF-TAL-01).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.revisar_alta_de_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not identidad.puede_nacer(new.correo) then
    raise exception 'El correo no tiene un alta permitida vigente' using errcode = 'CV039';
  end if;
  return new;
end
$function$
;

-- Frena (CV090) una puerta de identidad sin una cuenta y un negocio abiertos por el portero, y (CV055) fuera de read committed, donde sus candados no protegen.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.revisar_contexto()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.tenant_actual() is null or nucleo.cuenta_actual() is null then
    raise exception 'Identidad pide una cuenta y un negocio abiertos por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Identidad corre en read committed' using errcode = 'CV055';
  end if;
end
$function$
;

-- Al final de la transacción, frena un negocio activo sin dueño principal (CV034). Revisa un negocio a la vez: quien llega segundo espera.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.revisar_principal()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid;
begin
  if tg_table_name = 'tenant' then
    v_tenant := new.id;
  else
    v_tenant := new.tenant_id;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('principal|' || v_tenant::text, 0));
  if exists (select 1 from nucleo.tenant t where t.id = v_tenant and t.estado = 'activo')
     and not identidad.quedan_duenos(v_tenant) then
    raise exception 'El negocio % queda sin dueño principal', v_tenant using errcode = 'CV034';
  end if;
  return null;
end
$function$
;

-- Nada si la persona del equipo abierta por el portero tiene hoy, en su sistema, un rol con la parte sumar_al_equipo; si no, CV052. Mientras ningún rol la tenga, nadie invita, cambia un rol ni devuelve un acceso (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.revisar_quien_suma()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is null
     or not identidad.equipo_puede('sumar_al_equipo') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que suma gente, da un acceso en este sistema' using errcode = 'CV052';
  end if;
end
$function$
;

-- Verdadero si la persona del equipo abierta por el portero tiene, en el sistema en que se abrió, un rol que ve la parte «quienes»; si no, falla con CV052. La usan identidad.nombres_del_equipo e identidad.vigentes_del_equipo; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.revisar_quienes()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is null
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra, ve quién es del equipo' using errcode = 'CV052';
  end if;
  return true;
end
$function$
;

-- Que el rol exista y lleve local solo si es de un local (22023), que el local sea del negocio (CV043), que algún rol de quien actúa lo dé según identidad.rol_que_se_da (CV087) y, si lo maneja solo el principal, que quien actúa lo sea (CV089).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.revisar_rol_que_doy(p_actor uuid, p_rol text, p_local uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_rol identidad.rol;
begin
  select * into v_rol from identidad.rol r where r.codigo = p_rol and r.estado = 'activo';
  if not found then
    raise exception 'El rol % no existe', p_rol using errcode = '22023';
  end if;
  -- Un rol de un local pide su local; uno de todo el negocio no lleva local.
  if (v_rol.alcance = 'local') <> (p_local is not null) then
    raise exception 'El rol % % lleva local', p_rol, case when v_rol.alcance = 'local' then 'sí' else 'no' end
      using errcode = '22023';
  end if;
  if p_local is not null and not exists (select 1 from nucleo.establecimiento l
                                         where l.tenant_id = nucleo.tenant_actual() and l.id = p_local and l.estado = 'activo') then
    raise exception 'Ese local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from identidad.asignacion a
                 join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = p_rol and q.estado = 'activo'
                 where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = p_actor and a.estado = 'activo') then
    raise exception 'Quien actúa no da el rol %', p_rol using errcode = 'CV087';
  end if;
  if v_rol.es_solo_del_principal and not identidad.es_principal(p_actor) then
    raise exception 'Solo el dueño principal da el rol %', p_rol using errcode = 'CV089';
  end if;
end
$function$
;

-- Frena (CV142) una sesión de un sistema que pide acceso, para quien no trabaja en un negocio que lo tiene; y (CV143) una que cambia de sistema, de cuenta, de medio o cómo nació, una que nació con un código y vuelve a abrirse, una de la app que sale de eliminado o se alarga ya vencida, y una del sistema que vuelve a abrirse o se alarga sin un uso nuevo. La del sistema nace con su primer uso y su vencimiento (decisión 2), con el candado de las sesiones de la cuenta; la de Talento nace sin último uso, como siempre y también para quien no tiene negocio. La de la app, al nacer y al renovarse, no vence después de hoy más los días de identidad.dias_de_sesion_de_la_app: si pide más, la corta; sin esa regla, CV041, salvo que se acorte; sin fecha, 23502. La de la app de Talento nace en fila con olvidar a la persona, con el candado de las sesiones de la cuenta, y no nace si la cuenta ya no está activa (CV058).
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.revisar_sesion_del_sistema()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  -- Un sistema que no pide acceso (Talento) abre sesión a toda cuenta, también
  -- a quien no trabaja en ningún negocio, como siempre. Uno que no está en el
  -- catálogo o está inactivo lo pide: falla cerrado.
  v_pide boolean := coalesce((select s.requiere_acceso from control.sistema_del_equipo s
                               where s.codigo = new.sistema_codigo and s.estado = 'activo'), true);
begin
  if tg_op = 'UPDATE' then
    if new.sistema_codigo is distinct from old.sistema_codigo or new.cuenta_id is distinct from old.cuenta_id then
      raise exception 'Una sesión no cambia de sistema ni de cuenta' using errcode = 'CV143';
    end if;
    if new.medio is distinct from old.medio then
      raise exception 'Una sesión no cambia de medio' using errcode = 'CV143';
    end if;
    if new.entro_con is distinct from old.entro_con then
      raise exception 'Una sesión no cambia cómo nació' using errcode = 'CV143';
    end if;
    -- La que nació con un código, tampoco: de cada código queda una sola viva.
    if old.entro_con = 'codigo' and old.estado <> 'activo' and new.estado = 'activo' then
      raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
    end if;
    if old.medio = 'app' then
      -- Cerrada, no sale de ahí: olvidar a una persona la cierra para siempre.
      if old.estado = 'eliminado' and new.estado <> 'eliminado' then
        raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
      end if;
      -- Vencida, pasó sus días sin uso: se entra otra vez. Con la hora de este
      -- momento, no la del comienzo de la transacción: pudo esperar un candado.
      if old.vence_en <= pg_catalog.clock_timestamp() and new.vence_en > old.vence_en then
        raise exception 'Una sesión vencida no se alarga' using errcode = 'CV143';
      end if;
    end if;
  end if;
  -- La de la app, al nacer y cada vez que cambia su fecha. Cerrarla o anotarle
  -- el negocio no lee la regla. Una fecha vacía se rechaza aquí: least no la
  -- cuenta, y recibiría el plazo entero, o el de su rol en un sistema que pide
  -- acceso.
  if new.medio = 'app' and (tg_op = 'INSERT' or new.vence_en is distinct from old.vence_en) then
    if new.vence_en is null then
      raise exception 'Una sesión de la app dice cuándo vence' using errcode = '23502';
    end if;
    -- Sin la regla no nace ni se alarga (CV041), pero sí se acorta: suspender o
    -- dar de baja a una integrante lo hace en su misma transacción, y no puede
    -- fallar por esto.
    if tg_op = 'INSERT' or new.vence_en > old.vence_en
       or exists (select 1 from identidad.regla r
                   where r.clave = 'identidad.dias_de_sesion_de_la_app' and r.estado = 'activo') then
      new.vence_en := least(new.vence_en,
        pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_sesion_de_la_app')));
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if v_pide then
      -- Cerrada, no vuelve a abrirse; y no se alarga sin un uso nuevo, que solo
      -- anotan las puertas de identidad.
      if old.estado <> 'activo' and new.estado = 'activo' then
        raise exception 'Una sesión cerrada no vuelve a abrirse' using errcode = 'CV143';
      end if;
      if new.vence_en > old.vence_en and new.ultimo_uso_en is not distinct from old.ultimo_uso_en then
        raise exception 'Una sesión del sistema no se alarga sin un uso nuevo' using errcode = 'CV143';
      end if;
    end if;
    return new;
  end if;
  if not v_pide then
    -- Entrar con la app va en fila con olvidar: o la sesión ya se confirmó y
    -- olvidar la cierra, o entrar espera y una cuenta olvidada ya no la abre.
    -- Aquí, y no al comienzo: donde se pide acceso, el candado de los negocios
    -- va antes que el de la cuenta.
    if new.medio = 'app' then
      perform identidad.trabar_sesiones_de(new.cuenta_id);
      if not exists (select 1 from control.cuenta c where c.id = new.cuenta_id and c.estado = 'activo') then
        raise exception 'La cuenta ya no está activa' using errcode = 'CV058';
      end if;
    end if;
    new.ultimo_uso_en := null;
    return new;
  end if;
  -- Entrar va en fila con acortar los tiempos y con anotar un uso.
  perform identidad.trabar_gente_y_sesiones_de(new.cuenta_id);
  if not identidad.trabaja_con_el_sistema(new.cuenta_id, new.sistema_codigo) then
    raise exception 'Esa cuenta no trabaja en ningún negocio con el sistema %', new.sistema_codigo using errcode = 'CV142';
  end if;
  new.ultimo_uso_en := pg_catalog.now();
  new.vence_en := least(new.vence_en,
    identidad.vencimiento_de_sesion(new.cuenta_id, new.sistema_codigo, pg_catalog.now(), pg_catalog.now()));
  return new;
end
$function$
;

-- Frena (CV144) un tiempo sin uso mayor que el de fábrica de su rol, que es el máximo, o de un rol sin tiempos en el catálogo.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.revisar_sin_uso_del_negocio()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from identidad.sesion_de_rol r
                  where r.rol_codigo = new.rol_codigo and r.estado = 'activo'
                    and new.minutos_sin_uso <= r.minutos_sin_uso) then
    raise exception 'El tiempo sin uso del rol % es mayor que su máximo', new.rol_codigo using errcode = 'CV144';
  end if;
  return new;
end
$function$
;

-- Que quien actúa pueda tocar esa membresía: nunca la propia (CV092) ni la del principal (CV089); la de otro dueño, solo el principal (CV089); y con identidad.administrar en el lugar de cada rol que tiene (CV044 en todo el negocio, CV043 en otro local).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.revisar_sobre(p_actor uuid, p_membresia identidad.membresia)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_asignacion record;
begin
  if p_membresia.id = p_actor then
    raise exception 'Nadie cambia su propia membresía por esta puerta' using errcode = 'CV092';
  end if;
  -- El principal se cede, no se suspende ni se le quita el rol (RF-NEG-04).
  if p_membresia.es_principal then
    raise exception 'Al dueño principal no se le toca por esta puerta' using errcode = 'CV089';
  end if;
  for v_asignacion in
    select a.establecimiento_id, r.es_solo_del_principal from identidad.asignacion a
    join identidad.rol r on r.codigo = a.rol_codigo
    where a.tenant_id = p_membresia.tenant_id and a.membresia_id = p_membresia.id and a.estado = 'activo'
  loop
    if v_asignacion.es_solo_del_principal and not identidad.es_principal(p_actor) then
      raise exception 'Solo el dueño principal toca a otro dueño' using errcode = 'CV089';
    end if;
    if v_asignacion.establecimiento_id is null then
      if not identidad.tiene_permiso_en_todo('identidad.administrar') then
        raise exception 'La cuenta no tiene el permiso identidad.administrar' using errcode = 'CV044';
      end if;
    elsif not identidad.tiene_permiso('identidad.administrar', v_asignacion.establecimiento_id) then
      raise exception 'Ese integrante no existe para esta cuenta' using errcode = 'CV043';
    end if;
  end loop;
end
$function$
;

-- Frena (CV084, con el tope en el detalle) si las membresías activas más las invitaciones pendientes del negocio abierto, con las que suman, pasan de identidad.integrantes_por_negocio de su plan. Se llama con el candado de los integrantes tomado, y mira el reloj (clock_timestamp), no la hora en que empezó la transacción.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.revisar_tope(p_suman integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_tope integer := configuracion.derecho_del_negocio('identidad.integrantes_por_negocio');
  v_hay integer;
begin
  select (select count(*) from identidad.membresia m
          where m.tenant_id = v_tenant and m.situacion = 'activa' and m.estado = 'activo')
       + (select count(*) from identidad.invitacion i
          where i.tenant_id = v_tenant and i.situacion = 'pendiente' and i.estado = 'activo'
            and i.vence_en > pg_catalog.clock_timestamp())
    into v_hay;
  if v_hay + p_suman > v_tope then
    raise exception 'El negocio llegó al tope de integrantes de su plan' using errcode = 'CV084', detail = v_tope::text;
  end if;
end
$function$
;

-- Si ese rol del equipo rige hoy en ese sistema y ve alguna parte del panel; si es para invitar o para cambiar el de alguien, que además se ofrezca (RF-TAL-52). Toma compartido el candado del rol: el catálogo espera.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.rol_del_equipo_vigente(p_rol text, p_sistema text, p_al_invitar boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_rol is null then
    return false;
  end if;
  -- El candado de aviso del rol, compartido: el catálogo no lo cambia a mitad de la operación.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || p_rol, 0));
  return exists (
    select 1 from control.rol_del_equipo r
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where r.codigo = p_rol and r.sistema = p_sistema and r.estado = 'activo'
        and (r.es_ofrecible_al_invitar or not p_al_invitar)
        and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and exists (select 1 from control.parte_del_rol_del_equipo p
                    where p.rol_codigo = r.codigo and p.estado = 'activo'
                      and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)));
end
$function$
;

-- Los roles que la cuenta abierta puede dar hoy en el negocio abierto, con su clave de texto y si llevan local. Para la pantalla; quien decide sigue siendo cada puerta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.roles_que_doy()
 RETURNS TABLE(codigo text, clave text, alcance text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_actor uuid := identidad.membresia_vigente();
begin
  if v_actor is null then
    raise exception 'Sin una membresía vigente en el negocio' using errcode = 'CV090';
  end if;
  return query
    select r.codigo, r.clave_de_texto, r.alcance
    from identidad.rol r
    where r.estado = 'activo'
      and (not r.es_solo_del_principal or identidad.es_principal(v_actor))
      and exists (select 1 from identidad.asignacion a
                  join identidad.rol_que_se_da q on q.rol_codigo = a.rol_codigo and q.rol_dado = r.codigo
                    and q.estado = 'activo'
                  where a.tenant_id = nucleo.tenant_actual() and a.membresia_id = v_actor and a.estado = 'activo')
    order by r.orden, r.codigo;
end
$function$
;

-- Los roles que hoy se pueden dar al invitar o al cambiar el de una persona en el sistema abierto, en su orden, con la clave de su nombre en el catálogo de textos (RF-TAL-52). Solo para quien ve la parte «quienes» (CV052). Quien decide al darlo es la puerta que lo da.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.roles_que_se_dan_al_invitar()
 RETURNS TABLE(codigo text, clave text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_ahora timestamptz := pg_catalog.clock_timestamp();
begin
  perform identidad.revisar_quienes();
  return query select r.codigo, r.clave_de_texto from control.rol_del_equipo r
    where r.sistema = nucleo.equipo_sistema_actual() and r.estado = 'activo' and r.es_ofrecible_al_invitar
      and r.vigente_desde <= v_ahora and (r.vigente_hasta is null or v_ahora < r.vigente_hasta)
      -- Un rol sin ninguna parte vigente no abre nada: tampoco se ofrece.
      and exists (select 1 from control.parte_del_rol_del_equipo p
                  where p.rol_codigo = r.codigo and p.estado = 'activo'
                    and p.vigente_desde <= v_ahora and (p.vigente_hasta is null or v_ahora < p.vigente_hasta))
    order by r.orden, r.codigo;
end
$function$
;

-- La app de códigos de la persona del equipo abierta: su situación, su secreto cifrado, su último paso usado y si está bloqueada por códigos equivocados. Solo para el equipo (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.segundo_paso_de_la_cuenta(OUT situacion text, OUT secreto_cifrado text, OUT ultimo_paso bigint, OUT bloqueada boolean)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null or not identidad.es_del_equipo(v_cuenta) then
    raise exception 'La cuenta no es del equipo de Coddvisor' using errcode = 'CV052';
  end if;
  select * into situacion, secreto_cifrado, ultimo_paso, bloqueada from identidad.mi_segundo_paso();
end
$function$
;

-- Si la cuenta abierta dio su segundo paso en esa sesión suya y sigue vigente.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.segundo_paso_vigente(p_sesion uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select p_sesion is not null and exists (
      select 1 from control.segundo_paso_dado d
      join control.sesion s on s.id = d.sesion_id and s.cuenta_id = d.cuenta_id and s.estado = 'activo'
        and s.vence_en > pg_catalog.now()
      where d.cuenta_id = nucleo.cuenta_actual() and d.sesion_id = p_sesion and d.estado = 'activo'
        and d.vence_en > pg_catalog.now())
  $function$
;

-- Cuántos segundos faltan para ese momento, hacia arriba, o cero si ya pasó: lo que la pantalla dice que hay que esperar.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.segundos_hasta(p_cuando timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select greatest(0, pg_catalog.ceil(extract(epoch from p_cuando - pg_catalog.now())))::integer
$function$
;

-- Los sellos de control.entrada_por_dia (BD-09), sin la hora ni quién: el instante de una entrada no se guarda.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.sellar_entrada()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.actualizado_por := null;
  return new;
end
$function$
;

-- Los sellos de las tablas de la app de códigos (BD-09), sin quién: la persona está en su columna, la única que habrá que vaciar pasados los años de identidad.anos_de_la_app_quitada. Vaciarla llega con la solicitud 7 de «Estrenar el segundo paso» (T62); hoy no se puede.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.sellar_la_app()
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
  new.creado_por := null;
  new.actualizado_por := null;
  return new;
end
$function$
;

-- Le da al negocio abierto el tiempo sin uso de fábrica de cada rol del catálogo, y dice si se lo dio. La llama el servidor del sistema al entrar a un negocio, en la misma transacción. Se puede repetir: si el negocio ya tiene algún tiempo anotado, no hace nada. No pide permiso: solo escribe lo de fábrica. Sin un negocio abierto, CV090.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.sembrar_tiempos_de_sesion()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los tiempos de la sesión se siembran con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  -- Se llama cada vez que alguien entra al negocio: si ya los tiene, no espera
  -- a quien los esté cambiando ni lo hace esperar.
  if exists (select 1 from identidad.sesion_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  v_tenant := identidad.trabar_tiempos_de_sesion();
  if exists (select 1 from identidad.sesion_del_negocio n where n.tenant_id = v_tenant) then
    return false;
  end if;
  insert into identidad.sesion_del_negocio (tenant_id, id, rol_codigo, minutos_sin_uso, vigente_desde)
    select v_tenant, nucleo.uuid_nuevo(), r.rol_codigo, r.minutos_sin_uso, pg_catalog.now()
      from identidad.sesion_de_rol r where r.estado = 'activo';
  return found;
end
$function$
;

-- Frena una sesión que nace con Google, o sin decir cómo, en una cuenta a la que ya se le soltó y no tiene otro (CV381) (RF-TAL-55). Una cuenta que nunca tuvo Google no se mira.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.sesion_de_un_google_que_sigue()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- En fila con soltarlo: o esta sesión ya se confirmó y soltarlo la cierra, o
  -- espera, y abajo se ve soltado.
  perform 1 from control.proveedor_cuenta p
    where p.cuenta_id = new.cuenta_id and p.proveedor = 'google' for share;
  if found and not exists (select 1 from control.proveedor_cuenta p
                            where p.cuenta_id = new.cuenta_id and p.proveedor = 'google' and p.estado <> 'eliminado') then
    raise exception 'Ese Google ya no es de la cuenta' using errcode = 'CV381';
  end if;
  return new;
end
$function$
;

-- Saca de la cuenta el Google que no asegura su correo y cierra las sesiones que nacieron con él; las de un código siguen (RF-TAL-55). Dice si soltó alguno. Con un correo de Gmail, o sin Google, no cambia nada. La fila queda eliminada y sin su identificador, no se borra, y ese Google se puede volver a sumar. La llama Better Auth al entrar con un código, en la misma transacción; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.soltar_google(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_cuenta is null then
    raise exception 'Soltar un Google pide la cuenta' using errcode = '22004';
  end if;
  update control.proveedor_cuenta p set estado = 'eliminado', id_en_proveedor = 'soltado:' || p.id::text
    from control.cuenta c
   where c.id = p_cuenta and not identidad.es_correo_de_gmail(c.correo)
     and p.cuenta_id = c.id and p.proveedor = 'google' and p.estado <> 'eliminado';
  if not found then
    return false;
  end if;
  -- Las toma por su id, como anotar_prueba: así no se traban una a la otra.
  perform 1 from control.sesion s where s.cuenta_id = p_cuenta and s.estado <> 'eliminado'
    order by s.id for no key update;
  -- La que no dijo cómo nació se cierra también: no se sabe de quién es.
  update control.sesion set estado = 'eliminado'
   where cuenta_id = p_cuenta and estado <> 'eliminado' and coalesce(entro_con, 'google') = 'google';
  return true;
end
$function$
;

-- Anota el identificador de Google en la cuenta activa que no tiene ninguno, y dice si quedó con él (RF-TAL-01, RF-TAL-55). Repetirlo con el mismo responde lo mismo. Falso, sin cambiar nada: si la cuenta ya tiene otro Google, si ese Google es de otra cuenta, o si la cuenta no existe, está suspendida u olvidada. La llama Better Auth, solo cuando Google asegura de quién es el correo; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_autenticacion
CREATE OR REPLACE FUNCTION identidad.sumar_google(p_cuenta uuid, p_id_en_proveedor text, p_alcance text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_de uuid;
  v_vivo boolean;
begin
  if p_cuenta is null or pg_catalog.btrim(coalesce(p_id_en_proveedor, '')) = '' then
    raise exception 'Sumar un Google pide la cuenta y su identificador' using errcode = '22004';
  end if;
  -- En fila con otro Google que llega a la misma cuenta, y con olvidarla.
  perform 1 from control.cuenta c
    where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa'
    for no key update;
  if not found then
    return false;
  end if;
  select p.cuenta_id, p.estado = 'activo' into v_de, v_vivo from control.proveedor_cuenta p
    where p.proveedor = 'google' and p.id_en_proveedor = p_id_en_proveedor;
  if found then
    return v_de = p_cuenta and v_vivo;
  end if;
  if exists (select 1 from control.proveedor_cuenta p
             where p.cuenta_id = p_cuenta and p.proveedor = 'google' and p.estado <> 'eliminado') then
    return false;
  end if;
  insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor, alcance)
    values (nucleo.uuid_nuevo(), p_cuenta, 'google', p_id_en_proveedor, p_alcance);
  return true;
exception when unique_violation then
  -- Ese Google se anotó en otra cuenta mientras tanto.
  return false;
end
$function$
;

-- Cuántos minutos sin uso y cuántos en total aguanta hoy la sesión de la cuenta en ese sistema: los más cortos entre los de sus roles en todos sus negocios con el sistema, con lo que eligió cada negocio o, si no eligió, lo de fábrica. Un rol sin tiempos, o quien no trabaja en ninguno, usa los más cortos del catálogo. Recorre cada negocio con su seguridad por fila y deja el contexto como estaba.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.tiempos_de_sesion(p_cuenta uuid, p_sistema text, OUT minutos_sin_uso integer, OUT minutos_de_tope integer)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_corto_sin_uso integer;
  v_corto_tope integer;
  v_contexto record;
  v_negocio uuid;
  v_ahora timestamptz := pg_catalog.clock_timestamp();
  v_sin_uso integer;
  v_tope integer;
begin
  -- Los más cortos del catálogo: los de un rol sin tiempos, y los de quien no
  -- trabaja en ningún negocio con el sistema.
  select pg_catalog.min(r.minutos_sin_uso), pg_catalog.min(r.minutos_de_tope)
    into v_corto_sin_uso, v_corto_tope
    from identidad.sesion_de_rol r where r.estado = 'activo';
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = p_cuenta and m.estado = 'activo'
       and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
       and nucleo.negocio_con_el_sistema(m.negocio_id, p_sistema)
     order by m.negocio_id
  loop
    -- Se firma ese negocio solo para leer sus roles y sus tiempos, con su
    -- seguridad por fila; al terminar vuelve el contexto de antes.
    perform nucleo.firmar_contexto(v_negocio, null);
    -- Lo que eligió el negocio nunca pasa el máximo de hoy del rol: si una
    -- migración lo baja, rige también para lo que se eligió o se sembró antes.
    select pg_catalog.min(least(coalesce(n.minutos_sin_uso, r.minutos_sin_uso, v_corto_sin_uso),
                                coalesce(r.minutos_sin_uso, v_corto_sin_uso))),
           pg_catalog.min(coalesce(r.minutos_de_tope, v_corto_tope))
      into v_sin_uso, v_tope
      from identidad.membresia mb
      join nucleo.tenant t on t.id = mb.tenant_id and t.estado = 'activo'
      left join identidad.asignacion a
        on a.tenant_id = mb.tenant_id and a.membresia_id = mb.id and a.estado = 'activo'
      left join identidad.sesion_de_rol r on r.rol_codigo = a.rol_codigo and r.estado = 'activo'
      left join identidad.sesion_del_negocio n
        on n.tenant_id = mb.tenant_id and n.rol_codigo = a.rol_codigo and n.estado = 'activo'
       and n.vigente_desde <= v_ahora and (n.vigente_hasta is null or v_ahora < n.vigente_hasta)
     where mb.tenant_id = v_negocio and mb.cuenta_id = p_cuenta
       and mb.situacion = 'activa' and mb.estado = 'activo';
    minutos_sin_uso := least(minutos_sin_uso, v_sin_uso);
    minutos_de_tope := least(minutos_de_tope, v_tope);
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  minutos_sin_uso := coalesce(minutos_sin_uso, v_corto_sin_uso);
  minutos_de_tope := coalesce(minutos_de_tope, v_corto_tope);
end
$function$
;

-- Si ese negocio invitó al correo de esa cuenta y la invitación sigue vigente (RF-TAL-60). Falso igual si el negocio no existe. Deja el contexto como estaba.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.tiene_invitacion(p_cuenta uuid, p_negocio uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_sistema text := nucleo.sistema_firmado();
  v_tiene boolean;
begin
  if v_sistema is not null and not nucleo.negocio_con_el_sistema(p_negocio, v_sistema) then
    return false;
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_tiene := exists (select 1 from identidad.invitacion i
                       join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
                       join control.cuenta c on c.id = p_cuenta and c.estado = 'activo' and c.correo = i.correo
                      where i.tenant_id = p_negocio and i.estado = 'activo' and i.situacion = 'pendiente'
                        and i.vence_en > pg_catalog.now());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_tiene;
end
$function$
;

-- Si la cuenta abierta por el portero tiene hoy el permiso en el negocio abierto. Con un local, el permiso que vale solo en su local (el encargado) cuenta solo en ese local. Sin local, cuenta el permiso en cualquier local.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.tiene_permiso(p_permiso text, p_establecimiento uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (p_establecimiento is null or not pr.es_solo_de_su_local or a.establecimiento_id is null
             or a.establecimiento_id = p_establecimiento))
  $function$
;

-- Si la cuenta abierta tiene hoy el permiso en todo el negocio, no solo en un local.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.tiene_permiso_en_todo(p_permiso text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (not pr.es_solo_de_su_local or a.establecimiento_id is null))
  $function$
;

-- El token del enlace de la invitación con ese op_id en ese negocio, derivado con el secreto de la base: repetir invitar con el mismo op_id da el mismo enlace sin guardarlo en claro. Sin el secreto no se adivina.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.token_de_invitacion(p_tenant uuid, p_op_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select nucleo.firma_del_contexto('identidad.invitacion|' || p_tenant::text || '|' || p_op_id::text) $function$
;

-- El trabajo toma el correo de ese sistema que espera hace más, y lo esconde p_segundos (de 1 a 3600) para que otro no lo mande a la vez (RF-TAL-52). Da su id, que es la llave para no mandarlo dos veces, qué intento es, si uno anterior quizá ya salió, a quién va y con qué nombre, la clave de texto de su rol, quién invita, hasta cuándo vale, la zona horaria del país (vacía si no la tiene) y la parte secreta del enlace. Solo el envío vigente de una invitación que espera y todavía da acceso; si hoy no lo da, espera una hora. Uno que quizá salió hace más de p_recuerda segundos queda fallido: quien lo manda ya olvidó su llave, y repetirlo podría mandar dos. Nada, si no hay ninguno. La ejecuta solo el trabajo; la aplicación no.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION identidad.tomar_correo_al_equipo(p_sistema text, p_segundos integer, p_recuerda integer, p_pais text)
 RETURNS TABLE(id uuid, intento integer, quiza_salio boolean, invitacion_id uuid, correo text, nombre text, clave_del_rol text, invita text, vence_en timestamp with time zone, zona text, enlace text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_aplazados uuid[] := '{}';
  v_zona text;
  v_por_mandar record;
  v_tomado record;
  v_ahora timestamptz;
begin
  if p_sistema is null or p_segundos is null or p_segundos < 1 or p_segundos > 3600
     or p_recuerda is null or p_recuerda < p_segundos then
    raise exception 'Tomar un correo pide de qué sistema, de 1 a 3600 segundos mientras sale, y cuánto recuerda su llave quien lo manda' using errcode = '22023';
  end if;
  -- Sin la zona del país no se puede escribir la carta: va vacía, y quien la arma lo dice.
  begin
    v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor;
  exception when sqlstate 'CV040' then
    v_zona := null;
  end;
  loop
    select e.id as envio, e.pudo_salir_en, i.id, i.numero_de_envio, i.correo, i.nombre, i.rol_del_equipo, i.vence_en into v_por_mandar
      from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
      where e.situacion = 'pendiente' and e.motivo = 'invitacion_al_equipo'
        and e.proximo_intento_en <= pg_catalog.clock_timestamp()
        and i.sistema = p_sistema and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp()
        and e.id <> all (v_aplazados)
      order by e.proximo_intento_en, e.id
      limit 1;
    exit when not found;
    if v_por_mandar.pudo_salir_en < pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => p_recuerda) then
      update control.envio_de_correo e set situacion = 'fallido' where e.id = v_por_mandar.envio and e.situacion = 'pendiente';
      continue;
    end if;
    -- Espera el candado de la app de quien la mandó: todavía no se trabó ningún correo.
    if not identidad.invitacion_al_equipo_da_acceso(v_por_mandar.id) then
      v_aplazados := v_aplazados || v_por_mandar.envio;
      continue;
    end if;
    -- Se mira otra vez al tomarlo: otro pudo llevárselo, o cerrarse la invitación, mientras tanto.
    v_ahora := pg_catalog.clock_timestamp();
    update control.envio_de_correo e
       set intentos = e.intentos + 1,
           proximo_intento_en = v_ahora + pg_catalog.make_interval(secs => p_segundos),
           pudo_salir_en = coalesce(e.pudo_salir_en, v_ahora)
      where e.id = v_por_mandar.envio and e.situacion = 'pendiente' and e.proximo_intento_en <= v_ahora
      returning e.id, e.intentos into v_tomado;
    if not found then
      continue;
    end if;
    return query select v_tomado.id, v_tomado.intentos, v_por_mandar.pudo_salir_en is not null,
      v_por_mandar.id, v_por_mandar.correo, v_por_mandar.nombre,
      (select r.clave_de_texto from control.rol_del_equipo r where r.codigo = v_por_mandar.rol_del_equipo),
      identidad.nombre_que_se_muestra((select c.actor_id from control.cambio_del_equipo c
        where c.invitacion_id = v_por_mandar.id and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
        order by c.creado_en desc, c.id desc limit 1)),
      v_por_mandar.vence_en, v_zona,
      identidad.enlace_al_equipo(v_por_mandar.id, v_por_mandar.numero_de_envio);
    exit;
  end loop;
  -- Al final, cuando ya no se espera nada más, y siempre en el mismo orden.
  if pg_catalog.cardinality(v_aplazados) > 0 then
    update control.envio_de_correo e set proximo_intento_en = pg_catalog.clock_timestamp() + interval '1 hour'
      where e.id in (select x.id from control.envio_de_correo x
                      where x.id = any (v_aplazados) and x.situacion = 'pendiente' order by x.id for update);
  end if;
end
$function$
;

-- Si la cuenta, activa, tiene hoy una membresía activa en algún negocio que tiene ese sistema. Para un sistema que no pide acceso basta con una membresía activa. No mira si el negocio está activo: lo mira el portero al abrirlo.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.trabaja_con_el_sistema(p_cuenta uuid, p_sistema text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    -- Lee el índice de membresías del plano de control: así no abre cada
    -- negocio de la persona. Por eso no mira si el negocio está activo (la
    -- seguridad por fila de nucleo.tenant lo esconde sin abrirlo): eso lo mira
    -- el portero, que no abre un negocio inactivo.
    select exists (select 1 from control.cuenta c
                    where c.id = p_cuenta and c.estado = 'activo' and c.situacion = 'activa')
       and exists (select 1 from control.membresia_de_cuenta m
                    where m.cuenta_id = p_cuenta and m.estado = 'activo'
                      and m.situacion_de_la_membresia = 'activa' and m.estado_de_la_membresia = 'activo'
                      and nucleo.negocio_con_el_sistema(m.negocio_id, p_sistema))
  $function$
;

-- Si la cuenta trabaja hoy en algún negocio, activa o suspendida (RF-TAL-60). De baja, no. p_salvo deja fuera una membresía: la que está naciendo. No abre ningún negocio ni dice cuál es.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.trabaja_en_un_negocio(p_cuenta uuid, p_salvo uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from control.membresia_de_cuenta m
                  where m.cuenta_id = p_cuenta and m.estado_de_la_membresia = 'activo'
                    and m.situacion_de_la_membresia in ('activa', 'suspendida')
                    and (p_salvo is null or m.membresia_id <> p_salvo))
$function$
;

-- Los candados de mover a una persona del equipo: el de la persona, y el del lugar de ella y de quien la mueve, siempre en el mismo orden. Después se vuelve a mirar si quien la mueve todavía puede (RF-TAL-52).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_a_quien_se_mueve(p_actor uuid, p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Primero a la persona, el candado que toma olvidarla; después su lugar y el de quien la mueve,
  -- siempre en el mismo orden: dos que se quitan una a la otra van en fila, y la segunda ya no puede.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || p_cuenta::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(k.clave)
    from (select distinct pg_catalog.hashtext('control.equipo_coddvisor|' || c::text) as clave
            from pg_catalog.unnest(array[p_actor, p_cuenta]) c order by 1) k;
end
$function$
;

-- El candado de los códigos de una huella, de un correo o de una conexión, o de una operación de pedir: pedir otro, contar su tope y olvidar van en fila. En orden: la operación, el correo y la conexión.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_codigos_de(p_huella text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.codigo|' || p_huella, 0)) $function$
;

-- El candado de la gente de un negocio, que se toma antes que el de cada cuenta. Lo que acorta a todo el negocio lo toma sin compartir antes de leer su gente; quien se suma o cambia de rol lo toma compartido. Así ninguno de los dos calcula sin ver el cambio del otro (revisión de base de «Entrar con Google», hallazgo 5).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_gente_del_negocio(p_negocio uuid, p_compartido boolean)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case when p_compartido
      then pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.tiempos|' || p_negocio::text, 0))
      else pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.tiempos|' || p_negocio::text, 0))
    end
  $function$
;

-- Toma el candado de la gente de cada negocio de la cuenta y después el de sus sesiones, y vuelve a leer sus negocios: si se sumó a otro mientras esperaba, suelta todo y empieza de nuevo. Con esto, lo que acorta a cualquiera de sus negocios espera a quien entra o anota un uso, o es esperado.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_gente_y_sesiones_de(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocios uuid[];
begin
  loop
    begin
      v_negocios := array(select m.negocio_id from control.membresia_de_cuenta m where m.cuenta_id = p_cuenta);
      perform identidad.trabar_negocios_de(p_cuenta);
      perform identidad.trabar_sesiones_de(p_cuenta);
      -- Con la cuenta en la mano ya no se suma a otro (sumarse pide ese
      -- candado al confirmar). Si mientras esperaba se sumó a uno, falta su
      -- candado: se sale con error, que suelta todo lo de este bloque, y se
      -- empieza de nuevo. Pedirlo aquí invertiría el orden.
      if exists (select 1 from control.membresia_de_cuenta m
                  where m.cuenta_id = p_cuenta and m.negocio_id <> all (v_negocios)) then
        raise exception using errcode = 'P0001';
      end if;
      return;
    exception when raise_exception then
      null;
    end;
  end loop;
end
$function$
;

-- El primer candado de toda puerta que suma, quita o cambia integrantes de un negocio: invitar, aceptar, cancelar, cambiar el rol y la situación van en fila.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_integrantes(p_tenant uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.integrantes|' || p_tenant::text, 0)) $function$
;

-- El candado de las invitaciones al equipo de un correo, en cualquier sistema: invitar, aceptar, sumar por otro camino y olvidar van en fila. Va después del de la persona y el de su lugar, y antes que la fila de la invitación, el rol, el tope y la app de códigos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_invitaciones_de(p_correo text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.invitacion_al_equipo|' || p_correo, 0)) $function$
;

-- Toma, compartido y en orden, el candado de la gente de cada negocio que la cuenta tiene al llamarla. No ve el que se sume mientras espera: quien crea o alarga una sesión usa identidad.trabar_gente_y_sesiones_de, que vuelve a leerlos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_negocios_de(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid;
begin
  for v_negocio in
    select distinct m.negocio_id from control.membresia_de_cuenta m where m.cuenta_id = p_cuenta order by m.negocio_id
  loop
    perform identidad.trabar_gente_del_negocio(v_negocio, true);
  end loop;
end
$function$
;

-- El candado de las sesiones de una cuenta: entrar, anotar un uso y acortar sus tiempos van en fila (plan de «Entrar con Google», «Riesgos»). Varias cuentas se traban en orden.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_sesiones_de(p_cuenta uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.sesion|' || p_cuenta::text, 0))
  $function$
;

-- El primer candado de toda puerta que cambia los tiempos de la sesión de un negocio: van en fila. Devuelve el negocio abierto. Sin él, CV090; fuera de read committed, donde el candado no protege, CV055.
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.trabar_tiempos_de_sesion()
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Los tiempos de la sesión se cambian con un negocio abierto por el portero' using errcode = 'CV090';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Los tiempos de la sesión se cambian en read committed' using errcode = 'CV055';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.tiempos|' || v_tenant::text, 0));
  return v_tenant;
end
$function$
;

-- De las cuentas que recibe, las vivas que nacieron antes de la fecha, no entraron ni usaron una sesión desde entonces, y cuya membresía en un negocio no cambió desde entonces (RF-TAL-20, RF-TAL-60): quien acaba de dejar un trabajo recupera su perfil. Así empleo no lee control.sesion.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.ultima_entrada_antes_de(p_fecha timestamp with time zone, p_cuentas uuid[])
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select c.id from control.cuenta c
    where c.id = any(p_cuentas) and c.estado <> 'eliminado' and c.creado_en < p_fecha
      and not exists (select 1 from control.sesion s
                      where s.cuenta_id = c.id and greatest(s.creado_en, s.actualizado_en) >= p_fecha)
      and not exists (select 1 from control.membresia_de_cuenta m
                      where m.cuenta_id = c.id and m.actualizado_en >= p_fecha)
    order by c.id
$function$
;

-- La última vez de una persona del equipo: lo más reciente entre su último código, su última entrada y cuando aceptó su invitación, en ese sistema y mientras era del equipo, en cualquiera de sus lugares. Vacía si todavía no entró. No dice cuándo lo usó sin ser del equipo (RF-TAL-25).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.ultima_vez_en_el_equipo(p_cuenta uuid, p_sistema text)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- Una entrada, un código y aceptar su invitación valen igual: en ese sistema, y mientras tenía un lugar en su equipo.
  select max(x.cuando) from (
      select s.creado_en as cuando from control.sesion s where s.cuenta_id = p_cuenta and s.sistema_codigo = p_sistema
      union all
      select d.creado_en from control.segundo_paso_dado d
        join control.sesion s on s.id = d.sesion_id and s.sistema_codigo = p_sistema where d.cuenta_id = p_cuenta
      union all
      select a.vigente_desde from control.equipo_coddvisor a
        where a.cuenta_id = p_cuenta and a.sistema = p_sistema and a.invitacion_id is not null) x
    where exists (select 1 from control.equipo_coddvisor e
                   where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
                     and x.cuando >= e.vigente_desde and (e.vigente_hasta is null or x.cuando < e.vigente_hasta))
$function$
;

-- Hasta p_lote altas permitidas de invitaciones que vencieron y todavía guardan un correo, activas o no, las más viejas primero: pasa su invitación a vencida y le vacía el correo si seguía pendiente, cambia el correo del alta por vencida:<id> y la deja inactiva, y quita el correo de la huella de invitar (RF-TAL-20). Prueba el candado de los integrantes del negocio, la fila de la invitación y la del alta, en ese orden y sin esperar (el de olvidar_cuenta y las puertas: la invitación antes que el alta): lo que está ocupado queda para la próxima vuelta. Abre cada negocio sin cuenta y lo cierra. Devuelve cuántas vació. La llama solo empleo.trabajo_anonimizar_vencidos, sin contexto abierto; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.vaciar_invitaciones_vencidas(p_lote integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_alta record;
  v_hechas integer := 0;
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote va de 1 a 1000' using errcode = '22023';
  end if;
  -- Las altas de invitación que ya vencieron y todavía guardan un correo, las
  -- más viejas primero, activas o no: la de una invitación pendiente que nadie
  -- aceptó, la de una que vencer_invitaciones dio por vencida, o una que quedó
  -- inactiva con su invitación todavía pendiente.
  for v_alta in
    select a.id, a.invitacion_id, a.negocio_id from control.alta_permitida a
      where a.invitacion_id is not null and a.correo !~ '^(aceptada|cancelada|vencida):'
        and a.vigente_hasta <= pg_catalog.now()
      order by a.vigente_hasta, a.id
      limit p_lote
  loop
    -- Primero el candado de los integrantes del negocio, sin esperar (el de
    -- invitar, aceptar y cancelar); después la fila de la invitación y al
    -- final la del alta, las dos sin esperar: el mismo orden que olvidar_cuenta
    -- y las puertas, que toman la invitación y después el alta. Lo ocupado
    -- queda para la próxima vuelta; el trabajo nunca espera.
    continue when not pg_catalog.pg_try_advisory_xact_lock(
      pg_catalog.hashtextextended('identidad.integrantes|' || v_alta.negocio_id::text, 0));
    -- La invitación es del negocio: se abre solo ese, sin cuenta (sella el sistema).
    perform nucleo.firmar_contexto(v_alta.negocio_id, null);
    perform 1 from identidad.invitacion i
      where i.tenant_id = v_alta.negocio_id and i.id = v_alta.invitacion_id for update skip locked;
    if not found then
      -- Ocupada ahora; si la fila no existe, no hay nada que esperar.
      if exists (select 1 from identidad.invitacion i
                 where i.tenant_id = v_alta.negocio_id and i.id = v_alta.invitacion_id) then
        perform nucleo.firmar_contexto(null, null);
        continue;
      end if;
    end if;
    perform 1 from control.alta_permitida a where a.id = v_alta.id for update skip locked;
    if not found then
      perform nucleo.firmar_contexto(null, null);
      continue;
    end if;
    update identidad.invitacion set situacion = 'vencida', correo = null
      where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
        and situacion = 'pendiente' and estado = 'activo' and vence_en <= pg_catalog.now();
    -- El alta no vale desde que venció: pierde el correo y queda inactiva, y la
    -- huella de invitar deja de llevarlo.
    perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    perform nucleo.firmar_contexto(null, null);
    v_hechas := v_hechas + 1;
  end loop;
  return v_hechas;
end
$function$
;

-- Pasa a vencidas las invitaciones del negocio abierto cuyo plazo terminó, vacía su correo y el de su alta (identidad.olvidar_correo_de_invitacion).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.vencer_invitaciones()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_id uuid;
begin
  for v_id in
    update identidad.invitacion set situacion = 'vencida', correo = null
    where tenant_id = nucleo.tenant_actual() and situacion = 'pendiente' and estado = 'activo'
      and vence_en <= pg_catalog.clock_timestamp()
    returning id
  loop
    perform identidad.olvidar_correo_de_invitacion(v_id, 'vencida');
  end loop;
end
$function$
;

-- Cuándo vence la sesión de la cuenta en ese sistema, si nació y se usó por última vez en esos momentos, con sus tiempos de hoy (decisión 2). La llaman las puertas de identidad; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION identidad.vencimiento_de_sesion(p_cuenta uuid, p_sistema text, p_creada timestamp with time zone, p_ultimo_uso timestamp with time zone)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_t record;
begin
  select t.minutos_sin_uso, t.minutos_de_tope into v_t from identidad.tiempos_de_sesion(p_cuenta, p_sistema) t;
  return identidad.calcular_vencimiento(p_creada, p_ultimo_uso, v_t.minutos_sin_uso, v_t.minutos_de_tope);
end
$function$
;

-- La cuenta abierta (sin negocio) mira la invitación de su enlace: el nombre del negocio, el rol, el local y hasta cuándo vale. No existe, CV090; venció, se canceló, la usó otra cuenta o se quitó la app de códigos con que se mandó (RF-NEG-15), CV085; es para otro correo, CV086. No deja el negocio abierto.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.ver_invitacion(p_negocio uuid, p_token_resumen text)
 RETURNS TABLE(negocio text, rol_codigo text, rol_clave text, local text, vence_en timestamp with time zone, situacion text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion identidad.invitacion;
  v_negocio text;
  v_rol_clave text;
  v_local text;
  v_situacion text;
begin
  if v_cuenta is null or nucleo.tenant_actual() is not null then
    raise exception 'Ver una invitación pide una cuenta abierta, sin negocio' using errcode = 'CV090';
  end if;
  -- Se abre el negocio de la invitación solo para mirarla, y se cierra antes de entregar.
  perform nucleo.firmar_contexto(p_negocio, v_cuenta);
  select i.* into v_invitacion from identidad.invitacion i
    join nucleo.tenant t on t.id = i.tenant_id and t.estado = 'activo'
    where i.tenant_id = p_negocio and i.token_resumen = p_token_resumen and i.estado = 'activo';
  if not found then
    raise exception 'La invitación no existe' using errcode = 'CV090';
  end if;
  if v_invitacion.situacion = 'aceptada' and v_invitacion.aceptada_por = v_cuenta then
    v_situacion := 'aceptada';
  elsif v_invitacion.situacion <> 'pendiente' or v_invitacion.vence_en <= pg_catalog.now() then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  elsif v_invitacion.correo is distinct from (select c.correo from control.cuenta c where c.id = v_cuenta) then
    raise exception 'La invitación es para otro correo' using errcode = 'CV086';
  elsif not identidad.invito_con_una_app_que_sirve(v_invitacion.invito_membresia_id, v_invitacion.creado_en) then
    raise exception 'La invitación ya no vale' using errcode = 'CV085';
  else
    v_situacion := 'pendiente';
  end if;
  select t.nombre into v_negocio from nucleo.tenant t where t.id = p_negocio;
  select r.clave_de_texto into v_rol_clave from identidad.rol r where r.codigo = v_invitacion.rol_codigo;
  select l.nombre into v_local from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = v_invitacion.establecimiento_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return query select v_negocio, v_invitacion.rol_codigo, v_rol_clave, v_local, v_invitacion.vence_en, v_situacion;
end
$function$
;

-- Cómo está una invitación al equipo, por el resumen de la parte secreta de su enlace: pendiente, aceptada, vencida, cancelada, sin_efecto (quien la mandó ya no puede sumar, o el rol ya no se ofrece) o de_otro_correo. Sin sesión o con otra cuenta no dice nada más; a quien fue invitado, su rol, su nombre, quién lo invita y hasta cuándo vale (RF-TAL-52). Un enlace que no es el vigente no abre nada (CV460).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.ver_invitacion_al_equipo(p_invitacion uuid, p_resumen text)
 RETURNS TABLE(situacion text, es_suya boolean, rol text, nombre text, invita text, vence_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_invitacion control.invitacion_al_equipo;
  v_correo text;
  v_situacion text;
begin
  select i.* into v_invitacion from control.invitacion_al_equipo i
    where i.id = p_invitacion and i.huella_del_enlace = p_resumen;
  if not found then
    raise exception 'Ese enlace no abre ninguna invitación' using errcode = 'CV460';
  end if;
  select c.correo into v_correo from control.cuenta c where c.id = v_cuenta;
  v_situacion := v_invitacion.situacion;
  if v_situacion = 'pendiente' then
    if v_correo is distinct from v_invitacion.correo and v_cuenta is not null then
      v_situacion := 'de_otro_correo';
    elsif v_invitacion.vence_en <= pg_catalog.clock_timestamp() then
      v_situacion := 'vencida';
    elsif not identidad.invitacion_al_equipo_da_acceso(p_invitacion) then
      v_situacion := 'sin_efecto';
    end if;
  end if;
  -- Solo quien fue invitado lee algo más que cómo está.
  if v_correo = v_invitacion.correo or v_invitacion.aceptada_por = v_cuenta then
    return query select v_situacion, true, v_invitacion.rol_del_equipo, v_invitacion.nombre,
      identidad.nombre_que_se_muestra((select c.actor_id from control.cambio_del_equipo c
        where c.invitacion_id = p_invitacion and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
        order by c.creado_en desc, c.id desc limit 1)),
      v_invitacion.vence_en;
  else
    return query select v_situacion, false, null::text, null::text, null::text, null::timestamptz;
  end if;
end
$function$
;

-- Quién tiene, a la hora del reloj y en el sistema abierto, una fila vigente en el equipo con un rol que rige y ve al menos una parte: su cuenta, el nombre con que se muestra (vacío si se olvidó), su rol, desde cuándo y su última vez: lo más reciente entre su último código y su última entrada a ese sistema mientras era del equipo (vacía si todavía no entró). Pide una persona del equipo abierta cuyo rol ve la parte «quienes» (CV052). La llama solo empleo.quienes_ven_el_panel; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION identidad.vigentes_del_equipo()
 RETURNS TABLE(cuenta_id uuid, nombre text, rol_del_equipo text, vigente_desde timestamp with time zone, ultima_vez timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select e.cuenta_id, identidad.nombre_que_se_muestra(c.id), e.rol_del_equipo, e.vigente_desde,
           identidad.ultima_vez_en_el_equipo(e.cuenta_id, e.sistema)
    from control.equipo_coddvisor e
    join control.cuenta c on c.id = e.cuenta_id
    join control.rol_del_equipo r on r.codigo = e.rol_del_equipo
    cross join (select pg_catalog.clock_timestamp() as ahora) h
    where identidad.revisar_quienes()
      and e.sistema = nucleo.equipo_sistema_actual() and e.estado = 'activo'
      and e.vigente_desde <= h.ahora and (e.vigente_hasta is null or h.ahora < e.vigente_hasta)
      and r.estado = 'activo'
      and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
      and exists (select 1 from control.parte_del_rol_del_equipo p
                   where p.rol_codigo = r.codigo and p.estado = 'activo'
                     and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta))
$function$
;

-- Si el lugar que esa persona tiene hoy en ese sistema, o alguno de los que sigue, se lo dio un pedido de acceso: con ese no se pide otro (RF-NEG-12).
-- dueño: migrador; la ejecutan: coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION identidad.vino_de_un_pedido(p_cuenta uuid, p_sistema text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  with recursive cadena as (
    select e.origen, e.viene_de_id from control.equipo_coddvisor e
     where e.cuenta_id = p_cuenta and e.sistema = p_sistema and e.estado = 'activo'
       and e.vigente_desde <= pg_catalog.clock_timestamp()
       and (e.vigente_hasta is null or pg_catalog.clock_timestamp() < e.vigente_hasta)
    union all
    select a.origen, a.viene_de_id from cadena c join control.equipo_coddvisor a on a.id = c.viene_de_id
  )
  select exists (select 1 from cadena where origen = 'pedido')
$function$
;

-- Si la persona del equipo abierta ya hizo esa operación. El servidor lo pregunta antes de contar un código que no corresponde: repetir un pedido que ya se hizo no es equivocarse (RF-TAL-52, RF-NEG-15). Solo para quien hoy suma gente (CV052).
-- dueño: coddvisor_puertas_identidad; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION identidad.ya_hizo_en_el_equipo(p_op_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform identidad.revisar_quien_suma();
  return exists (select 1 from control.operacion_del_equipo o
                 where o.cuenta_id = nucleo.equipo_actual() and o.op_id = p_op_id);
end
$function$
;
