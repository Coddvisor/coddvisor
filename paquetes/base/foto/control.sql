-- La foto del esquema control: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema control: El plano de control: cuentas, sesiones y lo que no es de ningún negocio. La aplicación no lo lee; Better Auth lee y escribe solo sus tablas, con coddvisor_autenticacion.
-- permisos del esquema: coddvisor_autenticacion: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_nucleo: USAGE

-- tabla control.acceso_retirado (clase control; seguridad por fila: no): Cada vez que algo dejó de dar acceso a los datos de quienes postulan, o de dejar que un negocio les escriba o los cite en su local, solo por el resumen (SHA-256) del id de su fila, para volver a quitarlo después de restaurar una copia (RF-TAL-16). La misma fila puede estar varias veces: dos bajas son dos entradas. Solo se anexa.
create table control.acceso_retirado (
  id uuid not null,  -- UUIDv7: dice cuándo se anotó. La lista que vive fuera de la base lo lleva, y volver a olvidar lo reusa.
  tipo text not null,  -- Qué dejó de dar acceso: membresia (de un integrante), equipo (un lugar del equipo de Coddvisor), postulacion, entrevista, bloqueo, aviso (uno que el equipo retiró) o direccion (la de un local, que el equipo dejó de dar por verificada).
  resumen text not null (estadísticas 0),  -- [personal] SHA-256 en hexadecimal del id de la fila que se busca en la copia: la membresía, el lugar del equipo, la postulación, la entrevista, el aviso o el local; en un bloqueo, cada postulación de la persona a ese negocio. Es un dato personal seudónimo: quien lee esta lista y esas tablas, o tiene una copia, calcula la huella de cada fila y sabe a quién se le quitó el acceso, quién se retiró o quién bloqueó, y qué día. La de un aviso no lo esconde: su id es público, y quien tenga esta lista y lo haya visto publicado sabe que se retiró, aunque no por qué. La de un local lo esconde de quien no es de ese negocio ni del equipo, y es la misma que en control.olvido si después se olvida.
  como_quedo text not null,  -- Cómo quedó. De una membresía: suspendida, de_baja o sin_rol (se archivó un rol suyo). De un lugar del equipo: cerrado. De una postulación: retirada. De una entrevista: cancelada_por_persona, cancelada_por_negocio o cancelada_por_coddvisor. De un bloqueo: bloqueado. De un aviso: retirado, sin el motivo, que no sale de la base (decisión 26 de R21). De una dirección: revocada.
  fecha_de_retiro date not null,  -- El día, en UTC, en que el acceso deja de valer: el de hoy, o el del fin de un lugar del equipo, que puede ser futuro.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla acceso_retirado_como_quedo_de_su_tipo: CHECK (
CASE tipo
    WHEN 'membresia'::text THEN (como_quedo = ANY (ARRAY['suspendida'::text, 'de_baja'::text, 'sin_rol'::text]))
    WHEN 'equipo'::text THEN (como_quedo = 'cerrado'::text)
    WHEN 'postulacion'::text THEN (como_quedo = 'retirada'::text)
    WHEN 'entrevista'::text THEN (como_quedo = ANY (ARRAY['cancelada_por_persona'::text, 'cancelada_por_negocio'::text, 'cancelada_por_coddvisor'::text]))
    WHEN 'bloqueo'::text THEN (como_quedo = 'bloqueado'::text)
    WHEN 'aviso'::text THEN (como_quedo = 'retirado'::text)
    WHEN 'direccion'::text THEN (como_quedo = 'revocada'::text)
    ELSE false
END)
-- regla acceso_retirado_es_resumen: CHECK ((resumen ~ '^[0-9a-f]{64}$'::text))
-- regla acceso_retirado_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla acceso_retirado_pkey: PRIMARY KEY (id)
-- regla acceso_retirado_siempre_activo: CHECK ((estado = 'activo'::text))
CREATE UNIQUE INDEX acceso_retirado_pkey ON control.acceso_retirado USING btree (id);
CREATE INDEX acceso_retirado_resumen ON control.acceso_retirado USING btree (resumen);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON control.acceso_retirado FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON control.acceso_retirado FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT

-- tabla control.alta_de_negocio (clase control; seguridad por fila: no): Cada negocio abierto, con la operación (op_id) de la cuenta que lo abrió: repetirla devuelve el mismo negocio (RF-TAL-02). Solo guarda identificadores.
create table control.alta_de_negocio (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta que abrió el negocio.
  op_id uuid not null,  -- El número de la operación, que manda el cliente.
  negocio_id uuid not null,  -- El negocio que nació. No se llama tenant_id: esta tabla no es de un negocio, es del plano de control.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se abrió.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla alta_de_negocio_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla alta_de_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla alta_de_negocio_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla alta_de_negocio_pkey: PRIMARY KEY (id)
-- regla alta_de_negocio_unica: UNIQUE (cuenta_id, op_id)
CREATE UNIQUE INDEX alta_de_negocio_pkey ON control.alta_de_negocio USING btree (id);
CREATE UNIQUE INDEX alta_de_negocio_unica ON control.alta_de_negocio USING btree (cuenta_id, op_id);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.alta_de_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.alta_de_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT

-- tabla control.alta_permitida (clase control; seguridad por fila: no): Quién puede crear una cuenta, con vigencia. Sin un alta vigente a la fecha y con el correo verificado, no nace la cuenta (RF-TAL-01).
create table control.alta_permitida (
  id uuid not null,  -- UUIDv7.
  correo text not null (estadísticas 0),  -- [personal] El correo permitido, en minúsculas.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: sin fin.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Quién la anotó, si actuó una cuenta abierta por el portero. Vacío cuando la anota el equipo fuera del servidor. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez (al olvidar a la persona). Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Vacío al olvidar: olvidar sella como el sistema. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  invitacion_id uuid,  -- La invitación que dio esta alta, si la dio una. Sin clave foránea: la invitación es de un negocio y esta tabla no. Al aceptar, cancelar o vencer la invitación, o al olvidar a la persona, el alta se desactiva y su correo pasa a aceptada:<id>, cancelada:<id> o vencida:<id> (identidad.olvidar_correo_de_invitacion).
  negocio_id uuid  -- El negocio de la invitación que dio esta alta, si la dio una: con él, el trabajo que vacía las vencidas abre ese negocio. No se llama tenant_id: esta tabla es del plano de control.
);
-- regla alta_permitida_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla alta_permitida_correo_en_minusculas: CHECK ((correo = lower(correo)))
-- regla alta_permitida_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla alta_permitida_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla alta_permitida_invitacion_con_negocio: CHECK (((invitacion_id IS NULL) = (negocio_id IS NULL)))
-- regla alta_permitida_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla alta_permitida_pkey: PRIMARY KEY (id)
-- regla alta_permitida_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE INDEX alta_permitida_correo ON control.alta_permitida USING btree (correo) WHERE (estado <> 'eliminado'::text);
CREATE INDEX alta_permitida_invitacion ON control.alta_permitida USING btree (invitacion_id) WHERE (invitacion_id IS NOT NULL);
CREATE INDEX alta_permitida_invitacion_vencida ON control.alta_permitida USING btree (vigente_hasta, id) WHERE ((invitacion_id IS NOT NULL) AND (correo !~ '^(aceptada|cancelada|vencida):'::text));
CREATE INDEX alta_permitida_negocio ON control.alta_permitida USING btree (negocio_id) WHERE (negocio_id IS NOT NULL);
CREATE UNIQUE INDEX alta_permitida_pkey ON control.alta_permitida USING btree (id);
CREATE INDEX alta_permitida_por_correo ON control.alta_permitida USING btree (correo);
CREATE TRIGGER lo_cerrado_no_revive BEFORE UPDATE ON control.alta_permitida FOR EACH ROW WHEN (((new.estado = 'activo'::text) AND (old.estado <> 'activo'::text))) EXECUTE FUNCTION identidad.lo_cerrado_no_revive();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.alta_permitida FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.alta_permitida FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.alta_permitida FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_autenticacion: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla control.anotacion_del_equipo (clase control; seguridad por fila: no): Cada pedido, decisión, respuesta, vencimiento y suspensión de un acceso del equipo entre sistemas: quién, a quién, dónde y cuándo (RF-NEG-12). Solo se anexa y solo lleva identificadores; lo único que cambia es quién, que se vacía pasados los años de retención.
create table control.anotacion_del_equipo (
  id uuid not null,  -- UUIDv7.
  tipo text not null,  -- Qué pasó: pedido, decision_destino, respuesta_persona, vencio o suspension.
  actor_id uuid,  -- Quién lo hizo. Vacío pasados los años de identidad.anos_de_retencion_del_equipo: la anotación sigue, sin quién.
  cuenta_id uuid,  -- A quién se refiere: la persona del equipo cuyo acceso cambió. Vacía pasados los años de identidad.anos_de_retencion_del_equipo.
  sistema text not null,  -- En qué sistema.
  pedido_id uuid,  -- El pedido, cuando hubo uno. Vacío en una suspensión.
  creado_en timestamp with time zone not null default now(),  -- Cuándo pasó.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla anotacion_del_equipo_actor_fkey: FOREIGN KEY (actor_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla anotacion_del_equipo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla anotacion_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla anotacion_del_equipo_pedido_fkey: FOREIGN KEY (pedido_id) REFERENCES control.pedido_de_acceso(id) ON DELETE RESTRICT
-- regla anotacion_del_equipo_pkey: PRIMARY KEY (id)
-- regla anotacion_del_equipo_sistema_fkey: FOREIGN KEY (sistema) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla anotacion_del_equipo_tipo_valido: CHECK ((tipo = ANY (ARRAY['pedido'::text, 'decision_destino'::text, 'respuesta_persona'::text, 'vencio'::text, 'suspension'::text])))
CREATE INDEX anotacion_del_equipo_actor ON control.anotacion_del_equipo USING btree (actor_id);
CREATE INDEX anotacion_del_equipo_cuenta ON control.anotacion_del_equipo USING btree (cuenta_id);
CREATE INDEX anotacion_del_equipo_pedido ON control.anotacion_del_equipo USING btree (pedido_id) WHERE (pedido_id IS NOT NULL);
CREATE UNIQUE INDEX anotacion_del_equipo_pkey ON control.anotacion_del_equipo USING btree (id);
CREATE INDEX anotacion_del_equipo_sistema ON control.anotacion_del_equipo USING btree (sistema);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.anotacion_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.anotacion_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_persona BEFORE INSERT OR UPDATE ON control.anotacion_del_equipo FOR EACH ROW EXECUTE FUNCTION identidad.anotacion_solo_vacia_la_persona();
-- permisos de coddvisor_puertas_identidad: INSERT

-- tabla control.aviso_publicado_de (clase control; seguridad por fila: no): De qué negocio es cada aviso público. La escribe la primera vez que se expone y no cambia. Solo la leen las puertas de empleo.
create table control.aviso_publicado_de (
  aviso_publicado_id uuid not null,  -- El id del aviso público, que es el del aviso.
  negocio_id uuid not null,  -- El negocio dueño del aviso. No se llama tenant_id: esta tabla es del plano de control.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se expuso por primera vez.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla aviso_publicado_de_aviso_fkey: FOREIGN KEY (negocio_id, aviso_publicado_id) REFERENCES empleo.aviso(tenant_id, id) ON DELETE RESTRICT
-- regla aviso_publicado_de_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla aviso_publicado_de_pkey: PRIMARY KEY (aviso_publicado_id)
-- regla aviso_publicado_de_y_su_negocio: UNIQUE (aviso_publicado_id, negocio_id)
CREATE INDEX aviso_publicado_de_negocio ON control.aviso_publicado_de USING btree (negocio_id, aviso_publicado_id);
CREATE UNIQUE INDEX aviso_publicado_de_pkey ON control.aviso_publicado_de USING btree (aviso_publicado_id);
CREATE UNIQUE INDEX aviso_publicado_de_y_su_negocio ON control.aviso_publicado_de USING btree (aviso_publicado_id, negocio_id);
CREATE TRIGGER inmutable BEFORE UPDATE ON control.aviso_publicado_de FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.aviso_publicado_de FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.aviso_publicado_de FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla control.cambio_de_ficha (clase control; seguridad por fila: no): El nombre o la frase nuevos de un negocio que el equipo ya aprobó, mientras esperan a que el equipo los lea (RF-TAL-54), y cómo terminó cada uno. Uno solo pendiente por negocio: guardar otro cambia ese mismo. Lo leen el negocio y el equipo que revisa la cola, cada uno por su puerta; ninguna otra pantalla muestra lo que espera.
create table control.cambio_de_ficha (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio.
  pais_codigo text not null,  -- El país del negocio, en ISO 3166-1 de dos letras: dice qué plazo le toca.
  nombre text (estadísticas 0),  -- [personal] El nombre propuesto, tal cual. Vacío si no cambia el nombre, o al vaciar el cambio.
  frase text (estadísticas 0),  -- [personal] La frase propuesta, tal cual. Vacía si no cambia la frase, o al vaciar el cambio.
  situacion text not null default 'pendiente'::text,  -- pendiente: espera al equipo. aprobado: se ve en sus avisos. no_aprobado: sigue lo anterior, con su motivo. cancelado: el negocio lo canceló, o volvió a lo que ya se veía. Su ciclo de vida, aparte de estado.
  motivo_codigo text,  -- Por qué no se aprobó, de empleo.motivo_de_la_ficha. Sin clave foránea: una tabla de control no apunta al catálogo de un módulo (BD-03); lo revisa la puerta.
  resuelto_en timestamp with time zone,  -- Cuándo terminó. Quién del equipo lo resolvió está en control.lectura_del_equipo. De aquí corre su plazo (talento.dias_de_cambios_de_la_ficha).
  vaciado_en timestamp with time zone,  -- Cuándo se vació su texto. Vacío mientras lo guarda.
  creado_en timestamp with time zone not null,  -- Cuándo entró a la cola. Lo pone la base.
  creado_por uuid,  -- La cuenta del negocio que lo pidió. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- La cuenta del negocio que lo cambió por última vez. Vacío si lo resolvió el equipo. Lo pone la base.
  version integer not null,  -- Sube en cada cambio: el equipo aprueba la que leyó. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla cambio_de_ficha_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cambio_de_ficha_frase_valida: CHECK (((btrim(frase) <> ''::text) AND (char_length(frase) <= 10000)))
-- regla cambio_de_ficha_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla cambio_de_ficha_no_aprobado_con_motivo: CHECK (((situacion = 'no_aprobado'::text) = (motivo_codigo IS NOT NULL)))
-- regla cambio_de_ficha_nombre_valido: CHECK (((btrim(nombre) <> ''::text) AND (char_length(nombre) <= 10000)))
-- regla cambio_de_ficha_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla cambio_de_ficha_pkey: PRIMARY KEY (id)
-- regla cambio_de_ficha_resuelto_con_fecha: CHECK (((situacion = 'pendiente'::text) = (resuelto_en IS NULL)))
-- regla cambio_de_ficha_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'aprobado'::text, 'no_aprobado'::text, 'cancelado'::text])))
-- regla cambio_de_ficha_vacio_entero: CHECK (
CASE
    WHEN (vaciado_en IS NULL) THEN (((nombre IS NOT NULL) OR (frase IS NOT NULL)) AND (situacion <> 'cancelado'::text))
    ELSE ((nombre IS NULL) AND (frase IS NULL) AND (situacion <> 'pendiente'::text))
END)
CREATE INDEX cambio_de_ficha_del_negocio ON control.cambio_de_ficha USING btree (negocio_id, creado_en);
CREATE INDEX cambio_de_ficha_en_espera ON control.cambio_de_ficha USING btree (creado_en, id) WHERE (situacion = 'pendiente'::text);
CREATE UNIQUE INDEX cambio_de_ficha_pkey ON control.cambio_de_ficha USING btree (id);
CREATE INDEX cambio_de_ficha_por_vaciar ON control.cambio_de_ficha USING btree (resuelto_en) WHERE ((vaciado_en IS NULL) AND (situacion <> 'pendiente'::text));
CREATE UNIQUE INDEX cambio_de_ficha_uno_pendiente ON control.cambio_de_ficha USING btree (negocio_id) WHERE (situacion = 'pendiente'::text);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.cambio_de_ficha FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.cambio_de_ficha FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.cambio_de_ficha FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_avanza BEFORE UPDATE ON control.cambio_de_ficha FOR EACH ROW EXECUTE FUNCTION empleo.cambio_de_ficha_solo_avanza();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.cambio_del_equipo (clase control; seguridad por fila: no): El historial de cambios del equipo de Coddvisor (RF-TAL-52, RF-TAL-25): quién, a quién, qué y cuándo. Solo se anexa y solo lleva identificadores; lo único que cambia son las personas, que se vacían pasados los años de retención.
create table control.cambio_del_equipo (
  id uuid not null,  -- UUIDv7.
  sistema text not null,  -- En qué sistema.
  origen text not null,  -- Por dónde se hizo: panel (una persona que administra, o quien aceptó su invitación), flujo (el flujo revisado de un administrador del repositorio) o base (lo que la base hace sola, como dejar sin efecto la invitación de quien entró por otro camino). Los dos últimos no dicen una cuenta.
  tipo text not null,  -- Qué pasó, como rol_cambiado. No es una lista cerrada: cada puerta que anota trae los suyos.
  actor_id uuid,  -- Quién lo hizo. Vacío en lo del flujo revisado y pasados los años de identidad.anos_de_retencion_del_equipo.
  cuenta_id uuid,  -- A quién se refiere. Vacío si el cambio no es de una persona, si todavía no tiene cuenta o pasados los años de identidad.anos_de_retencion_del_equipo.
  invitacion_id uuid,  -- La invitación, cuando el cambio es de una.
  rol_antes text,  -- El rol que tenía. Vacío si no tenía o si el cambio no es de rol.
  rol_despues text,  -- El rol con que quedó. Vacío si se quedó sin ninguno o si el cambio no es de rol.
  nombre_antes_id uuid,  -- El nombre anterior, por su id: el nombre no se escribe aquí. Se vacía con las personas: el id lleva a la cuenta.
  nombre_despues_id uuid,  -- El nombre nuevo, por su id. Se vacía con las personas.
  creado_en timestamp with time zone not null default now(),  -- Cuándo pasó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quién está en actor_id. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo se vaciaron las personas, o cuándo pasó. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío. Lo pone la base.
  version integer not null default 1,  -- Sube al vaciar las personas. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla cambio_del_equipo_actor_fkey: FOREIGN KEY (actor_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla cambio_del_equipo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla cambio_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cambio_del_equipo_invitacion_fkey: FOREIGN KEY (invitacion_id) REFERENCES control.invitacion_al_equipo(id) ON DELETE RESTRICT
-- regla cambio_del_equipo_nombre_antes_fkey: FOREIGN KEY (nombre_antes_id) REFERENCES control.nombre_del_equipo(id) ON DELETE RESTRICT
-- regla cambio_del_equipo_nombre_despues_fkey: FOREIGN KEY (nombre_despues_id) REFERENCES control.nombre_del_equipo(id) ON DELETE RESTRICT
-- regla cambio_del_equipo_origen_valido: CHECK ((origen = ANY (ARRAY['panel'::text, 'flujo'::text, 'base'::text])))
-- regla cambio_del_equipo_pkey: PRIMARY KEY (id)
-- regla cambio_del_equipo_rol_antes_fkey: FOREIGN KEY (rol_antes) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla cambio_del_equipo_rol_despues_fkey: FOREIGN KEY (rol_despues) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla cambio_del_equipo_siempre_activo: CHECK ((estado = 'activo'::text))
-- regla cambio_del_equipo_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla cambio_del_equipo_sistema_fkey: FOREIGN KEY (sistema) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla cambio_del_equipo_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
CREATE INDEX cambio_del_equipo_actor ON control.cambio_del_equipo USING btree (actor_id, creado_en) WHERE (actor_id IS NOT NULL);
CREATE INDEX cambio_del_equipo_cuenta ON control.cambio_del_equipo USING btree (cuenta_id, creado_en) WHERE (cuenta_id IS NOT NULL);
CREATE INDEX cambio_del_equipo_invitacion ON control.cambio_del_equipo USING btree (invitacion_id) WHERE (invitacion_id IS NOT NULL);
CREATE INDEX cambio_del_equipo_nombre_antes ON control.cambio_del_equipo USING btree (nombre_antes_id) WHERE (nombre_antes_id IS NOT NULL);
CREATE INDEX cambio_del_equipo_nombre_despues ON control.cambio_del_equipo USING btree (nombre_despues_id) WHERE (nombre_despues_id IS NOT NULL);
CREATE UNIQUE INDEX cambio_del_equipo_pkey ON control.cambio_del_equipo USING btree (id);
CREATE INDEX cambio_del_equipo_por_vaciar ON control.cambio_del_equipo USING btree (creado_en, id) WHERE ((actor_id IS NOT NULL) OR (cuenta_id IS NOT NULL));
CREATE INDEX cambio_del_equipo_reciente ON control.cambio_del_equipo USING btree (sistema, creado_en, id);
CREATE INDEX cambio_del_equipo_rol_antes ON control.cambio_del_equipo USING btree (rol_antes) WHERE (rol_antes IS NOT NULL);
CREATE INDEX cambio_del_equipo_rol_despues ON control.cambio_del_equipo USING btree (rol_despues) WHERE (rol_despues IS NOT NULL);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.cambio_del_equipo FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.cambio_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.cambio_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_persona BEFORE INSERT OR UPDATE ON control.cambio_del_equipo FOR EACH ROW EXECUTE FUNCTION control.cambio_solo_vacia_la_persona();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre actor_id: UPDATE
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: UPDATE
-- permisos de coddvisor_puertas_identidad sobre nombre_antes_id: UPDATE
-- permisos de coddvisor_puertas_identidad sobre nombre_despues_id: UPDATE

-- tabla control.cancelacion_del_negocio (clase control; seguridad por fila: no): Cada entrevista ya aceptada que un negocio canceló (RF-TAL-14, decisión 2 del 7-dic-2026): de aquí sale la cuenta que lleva al negocio a la cola del equipo. Solo se anexa. Sin datos de la persona.
create table control.cancelacion_del_negocio (
  entrevista_id uuid not null,  -- La entrevista cancelada.
  negocio_id uuid not null,  -- El negocio que la canceló. No se llama tenant_id: esta tabla es del plano de control.
  cancelada_en timestamp with time zone not null,  -- Cuándo la canceló.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla cancelacion_del_negocio_entrevista_fkey: FOREIGN KEY (entrevista_id) REFERENCES empleo.entrevista(id) ON DELETE RESTRICT
-- regla cancelacion_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cancelacion_del_negocio_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla cancelacion_del_negocio_pkey: PRIMARY KEY (entrevista_id)
CREATE UNIQUE INDEX cancelacion_del_negocio_pkey ON control.cancelacion_del_negocio USING btree (entrevista_id);
CREATE INDEX cancelacion_del_negocio_ventana ON control.cancelacion_del_negocio USING btree (negocio_id, cancelada_en);
CREATE TRIGGER inmutable BEFORE UPDATE ON control.cancelacion_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.cancelacion_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.cancelacion_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla control.codigo_de_entrada (clase control; seguridad por fila: no): Cada código pedido para entrar a Talento con el correo (RF-TAL-55): sus huellas, cómo va y sus fechas. De aquí salen también los topes. Nunca guarda el correo, el código, el nombre ni la dirección de internet. La escriben y la leen solo las puertas de identidad.
create table control.codigo_de_entrada (
  id uuid not null,  -- UUIDv7 que crea el servidor: de él sale el código, con una llave que la base no tiene.
  op_id uuid not null,  -- El número de la operación de pedirlo, que manda la pantalla: repetirlo devuelve el mismo código.
  para text not null default 'entrar'::text,  -- Para qué se pidió: entrar. Un código pedido para una cosa no sirve para otra.
  huella_del_correo text (estadísticas 0),  -- [personal] La huella del correo, firmada con el secreto de la base (identidad.huella_del_correo). Con ella se cuentan sus topes y se encuentran sus códigos al olvidar a la persona. Vacía al vaciar la fila.
  huella_de_la_conexion text (estadísticas 0),  -- [personal] La huella de la dirección de internet desde donde se pidió, firmada con el secreto del servidor: las direcciones se pueden probar todas. Con ella se cuenta el tope por conexión. Se vacía en la primera limpieza desde que cumple un día.
  resumen_del_codigo text (estadísticas 0),  -- [sensible] El resumen del código, firmado con el secreto del servidor y atado a este id: sin ese secreto, probar todos los números no lo descubre. Vacío al vaciar la fila.
  situacion text not null default 'pendiente'::text,  -- pendiente: espera que lo escriban. acertado: lo escribieron bien y falta que la persona diga su nombre. usado: ya se resolvió, con una sesión o con un no. reemplazado: el mismo navegador pidió otro. agotado: se escribió mal demasiadas veces. Vencido no es una situación: lo dicen las fechas. Su ciclo de vida, aparte de estado.
  envio text not null default 'sin_saber'::text,  -- Si el correo salió: sin_saber (todavía no se dijo, o el proveedor no respondió), salio o no_salio. Uno que no salió no gasta el tope del correo, y sí el de la conexión.
  intentos_fallidos smallint not null default 0,  -- Cuántas veces se escribió mal.
  pedido_en timestamp with time zone not null,  -- Cuándo se pidió. De aquí corren los topes, la espera para pedir otro y los plazos para vaciar.
  vence_en timestamp with time zone not null,  -- Hasta cuándo se puede escribir, sin incluirlo.
  acertado_en timestamp with time zone,  -- Cuándo se escribió bien. Vacío si nunca, y al vaciar la fila: es la misma hora en que nació su sesión, y con ella se encontraría a la persona.
  acertado_vence_en timestamp with time zone,  -- Hasta cuándo sirve haberlo acertado, sin incluirlo: para decir el nombre o para repetir la misma operación. Vacío con acertado_en.
  ultimo_error_op_id uuid,  -- La operación del último intento que no coincidió: repetirla responde lo mismo, sin mirar el código y sin gastar otro intento.
  entrada_op_id uuid,  -- La operación que lo usó: solo ella, repetida, puede cerrar la sesión que abrió y abrir otra.
  sesion_id uuid,  -- La sesión que abrió. Vacía si no abrió ninguna o al vaciar la fila.
  vaciado_en timestamp with time zone,  -- Cuándo se vaciaron sus huellas, su resumen, su sesión y cuándo se acertó. Vacío mientras los guarda. Al olvidar es la misma hora de control.olvido, que solo se lee con acceso directo a la base.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quien pide un código todavía no es nadie. Lo exige una regla.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío, como creado_por.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla codigo_de_entrada_acertado_con_fecha: CHECK (((situacion <> ALL (ARRAY['acertado'::text, 'usado'::text])) OR (acertado_en IS NOT NULL) OR (vaciado_en IS NOT NULL)))
-- regla codigo_de_entrada_acertado_entero: CHECK (((acertado_en IS NULL) = (acertado_vence_en IS NULL)))
-- regla codigo_de_entrada_codigo_es_resumen: CHECK ((resumen_del_codigo ~ '^[0-9a-f]{64}$'::text))
-- regla codigo_de_entrada_conexion_es_huella: CHECK ((huella_de_la_conexion ~ '^[0-9a-f]{64}$'::text))
-- regla codigo_de_entrada_correo_es_huella: CHECK ((huella_del_correo ~ '^[0-9a-f]{64}$'::text))
-- regla codigo_de_entrada_envio_valido: CHECK ((envio = ANY (ARRAY['sin_saber'::text, 'salio'::text, 'no_salio'::text])))
-- regla codigo_de_entrada_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla codigo_de_entrada_intentos_validos: CHECK ((intentos_fallidos >= 0))
-- regla codigo_de_entrada_op_id_unico: UNIQUE (op_id)
-- regla codigo_de_entrada_para_valido: CHECK ((para = 'entrar'::text))
-- regla codigo_de_entrada_pkey: PRIMARY KEY (id)
-- regla codigo_de_entrada_sellos_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla codigo_de_entrada_sesion_de_uno_usado: CHECK (((sesion_id IS NULL) OR (situacion = 'usado'::text)))
-- regla codigo_de_entrada_sesion_fkey: FOREIGN KEY (sesion_id) REFERENCES control.sesion(id) ON DELETE RESTRICT
-- regla codigo_de_entrada_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'acertado'::text, 'usado'::text, 'reemplazado'::text, 'agotado'::text])))
-- regla codigo_de_entrada_usado_con_su_operacion: CHECK (((situacion = 'usado'::text) = (entrada_op_id IS NOT NULL)))
-- regla codigo_de_entrada_vacio_entero: CHECK (
CASE
    WHEN (vaciado_en IS NULL) THEN ((huella_del_correo IS NOT NULL) AND (resumen_del_codigo IS NOT NULL))
    ELSE ((huella_del_correo IS NULL) AND (huella_de_la_conexion IS NULL) AND (resumen_del_codigo IS NULL) AND (sesion_id IS NULL) AND (acertado_en IS NULL))
END)
-- regla codigo_de_entrada_vacio_es_eliminado: CHECK (((estado = 'eliminado'::text) = (vaciado_en IS NOT NULL)))
-- regla codigo_de_entrada_vence_despues: CHECK ((vence_en > pedido_en))
CREATE INDEX codigo_de_entrada_conexion_por_vaciar ON control.codigo_de_entrada USING btree (pedido_en, id) WHERE (huella_de_la_conexion IS NOT NULL);
CREATE INDEX codigo_de_entrada_de_la_conexion ON control.codigo_de_entrada USING btree (huella_de_la_conexion, pedido_en) WHERE (huella_de_la_conexion IS NOT NULL);
CREATE UNIQUE INDEX codigo_de_entrada_de_la_sesion ON control.codigo_de_entrada USING btree (sesion_id) WHERE (sesion_id IS NOT NULL);
CREATE INDEX codigo_de_entrada_del_correo ON control.codigo_de_entrada USING btree (huella_del_correo, pedido_en) WHERE (huella_del_correo IS NOT NULL);
CREATE UNIQUE INDEX codigo_de_entrada_op_id_unico ON control.codigo_de_entrada USING btree (op_id);
CREATE UNIQUE INDEX codigo_de_entrada_pkey ON control.codigo_de_entrada USING btree (id);
CREATE INDEX codigo_de_entrada_por_vaciar ON control.codigo_de_entrada USING btree (pedido_en, id) WHERE (vaciado_en IS NULL);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.codigo_de_entrada FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.codigo_de_entrada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.codigo_de_entrada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_avanza BEFORE UPDATE ON control.codigo_de_entrada FOR EACH ROW EXECUTE FUNCTION identidad.codigo_solo_avanza();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla control.correccion_del_identificador (clase control; seguridad por fila: no): Cada corrección del identificador tributario de un negocio: quién, cuándo, cuál era y cuál quedó (RF-TAL-02). Lo consultado antes de la última ya no vale. Solo se anexa.
create table control.correccion_del_identificador (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio. No se llama tenant_id: esta tabla es del plano de control.
  op_id uuid not null,  -- La operación que la pidió: repetirla se compara con lo que pidió, no con el identificador de hoy.
  corregido_por uuid not null,  -- La cuenta que lo corrigió.
  corregido_en timestamp with time zone not null default now(),  -- Cuándo se corrigió, con el candado de las publicaciones del negocio tomado.
  identificador_anterior text not null (estadísticas 0),  -- [personal] El que tenía. El de una persona natural lleva su documento de identidad.
  identificador_nuevo text not null (estadísticas 0),  -- [personal] El que quedó. El de una persona natural lleva su documento de identidad.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla correccion_del_identificador_cuenta_fkey: FOREIGN KEY (corregido_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla correccion_del_identificador_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla correccion_del_identificador_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla correccion_del_identificador_pkey: PRIMARY KEY (id)
CREATE INDEX correccion_del_identificador_cuenta ON control.correccion_del_identificador USING btree (corregido_por);
CREATE UNIQUE INDEX correccion_del_identificador_pkey ON control.correccion_del_identificador USING btree (id);
CREATE INDEX correccion_del_identificador_ultima ON control.correccion_del_identificador USING btree (negocio_id, corregido_en DESC);
CREATE TRIGGER inmutable BEFORE UPDATE ON control.correccion_del_identificador FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.correccion_del_identificador FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.correccion_del_identificador FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT
-- permisos de coddvisor_puertas_empleo sobre corregido_en: SELECT
-- permisos de coddvisor_puertas_empleo sobre estado: SELECT
-- permisos de coddvisor_puertas_empleo sobre identificador_nuevo: SELECT
-- permisos de coddvisor_puertas_empleo sobre negocio_id: SELECT
-- permisos de coddvisor_puertas_empleo sobre op_id: SELECT

-- tabla control.cuenta (clase control; seguridad por fila: no): La persona: una sola cuenta para todo Coddvisor. No guarda su identificador en el proveedor ni sus tokens. Es parte del núcleo: toda tabla puede apuntarle.
create table control.cuenta (
  id uuid not null,  -- UUIDv7 que crea el servidor.
  nombre text not null (estadísticas 0),  -- [personal] El nombre que da el proveedor.
  correo text not null (estadísticas 0),  -- [personal] El correo que da el proveedor, en minúsculas. No identifica a la persona: la identifica control.proveedor_cuenta.
  tiene_correo_verificado boolean not null,  -- Si el proveedor dice que el correo está verificado. Sin eso no nace la cuenta: lo exige la base.
  imagen text (estadísticas 0),  -- [personal] La dirección de la foto que da el proveedor.
  situacion text not null default 'activa'::text,  -- activa: puede entrar. suspendida: el portero no le abre nada. Su ciclo de vida, aparte de estado.
  creado_en timestamp with time zone not null default now(),  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Quién la creó, si actuó una cuenta abierta por el portero. Vacío cuando escribe Better Auth. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.
  version integer not null default 1  -- Sube en cada cambio. La pone la base.
);
-- regla cuenta_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla cuenta_correo_en_minusculas: CHECK ((correo = lower(correo)))
-- regla cuenta_correo_verificado: CHECK (tiene_correo_verificado)
-- regla cuenta_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla cuenta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla cuenta_pkey: PRIMARY KEY (id)
-- regla cuenta_situacion_valida: CHECK ((situacion = ANY (ARRAY['activa'::text, 'suspendida'::text])))
CREATE UNIQUE INDEX cuenta_correo_vivo ON control.cuenta USING btree (correo) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX cuenta_pkey ON control.cuenta USING btree (id);
CREATE TRIGGER alta_vigente BEFORE INSERT ON control.cuenta FOR EACH ROW EXECUTE FUNCTION identidad.revisar_alta_de_cuenta();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.cuenta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_autenticacion: INSERT, SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad: SELECT, UPDATE
-- permisos de coddvisor_puertas_empleo sobre estado: SELECT
-- permisos de coddvisor_puertas_empleo sobre id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre estado: SELECT
-- permisos de coddvisor_puertas_nucleo sobre id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre situacion: SELECT

-- tabla control.direccion_verificada (clase control; seguridad por fila: no): Cada marca del equipo de Coddvisor sobre la dirección de un local (RF-TAL-14, decisión del 12-dic-2026), y la que se vuelve a quitar al restaurar una copia (R21): sin una vigente, la primera entrevista no es en el local. Solo se anexa y manda la última. Nunca de una persona natural. Cambian solo dos cosas: quién la marcó, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25), y la huella de la dirección, que se vacía una vez, cuando el local se olvida (R21, RF-TAL-16).
create table control.direccion_verificada (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio del local. No se llama tenant_id: esta tabla es del plano de control.
  establecimiento_id uuid not null,  -- El local cuya dirección se verificó o se revocó.
  huella_de_la_direccion text (estadísticas 0),  -- [personal] La huella de la dirección, el distrito y la división territorial del local al marcar, sin mayúsculas ni espacios de más, firmada con el secreto de la base (empleo.huella_de_la_direccion): sin el secreto, una lista de direcciones no la confirma. Sale de un dato personal (la dirección puede ser la de una casa), por eso es [personal] y sin resúmenes (BD-17). Si la dirección cambia, la huella ya no coincide y la marca deja de valer. Vacía solo si el local se olvidó.
  esta_verificada boolean not null,  -- Verdadero si el equipo la verificó; falso si la revocó, o si se volvió a quitar al restaurar una copia.
  fuente text not null,  -- De dónde sale la marca: equipo (la puso el equipo de Coddvisor) o al_restaurar (se volvió a quitar después de restaurar una copia, porque el equipo ya la había quitado; nunca verifica ni dice quién). Otra fuente llega con su lista.
  verificada_por uuid,  -- La cuenta del equipo que marcó. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado: la marca sigue, sin quién (R13, RF-TAL-25). Vacía desde que nace con la fuente al_restaurar: quién la quitó se perdió con la copia.
  verificada_en timestamp with time zone not null,  -- Cuándo se marcó (la hora del reloj): manda la más reciente.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anexó la fila. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quién marcó está en verificada_por, que se vacía pasados los años de la política. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez (cuando se vació quién la marcó o la huella). Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: lo que cambia (quién la marcó, y la huella de un local olvidado) lo vacía el sistema. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  olvidado_en timestamp with time zone  -- Cuándo se vació la huella, porque el local se olvidó (RF-TAL-16). Con esta fecha la marca está eliminada; sin ella, la huella no falta. No se quita.
);
-- regla direccion_verificada_al_restaurar_solo_quita: CHECK (((fuente <> 'al_restaurar'::text) OR ((NOT esta_verificada) AND (verificada_por IS NULL))))
-- regla direccion_verificada_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla direccion_verificada_fuente_valida: CHECK ((fuente = ANY (ARRAY['equipo'::text, 'al_restaurar'::text])))
-- regla direccion_verificada_huella_valida: CHECK ((huella_de_la_direccion ~ '^[0-9a-f]{64}$'::text))
-- regla direccion_verificada_local_fkey: FOREIGN KEY (negocio_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla direccion_verificada_olvido: CHECK ((((olvidado_en IS NULL) = (huella_de_la_direccion IS NOT NULL)) AND ((olvidado_en IS NULL) OR (estado = 'eliminado'::text))))
-- regla direccion_verificada_pkey: PRIMARY KEY (id)
-- regla direccion_verificada_verificada_por_fkey: FOREIGN KEY (verificada_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
CREATE INDEX direccion_verificada_con_quien ON control.direccion_verificada USING btree (verificada_en) WHERE (verificada_por IS NOT NULL);
CREATE UNIQUE INDEX direccion_verificada_pkey ON control.direccion_verificada USING btree (id);
CREATE INDEX direccion_verificada_ultima ON control.direccion_verificada USING btree (negocio_id, establecimiento_id, verificada_en DESC);
CREATE INDEX direccion_verificada_verificada_por ON control.direccion_verificada USING btree (verificada_por);
CREATE TRIGGER acceso_retirado AFTER INSERT ON control.direccion_verificada FOR EACH ROW WHEN ((NOT new.esta_verificada)) EXECUTE FUNCTION empleo.anotar_direccion_revocada();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.direccion_verificada FOR EACH ROW EXECUTE FUNCTION empleo.sellar_lo_anotado();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.direccion_verificada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.direccion_verificada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_quien BEFORE INSERT OR UPDATE ON control.direccion_verificada FOR EACH ROW EXECUTE FUNCTION empleo.direccion_solo_vacia_quien();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre estado: UPDATE
-- permisos de coddvisor_puertas_empleo sobre huella_de_la_direccion: UPDATE
-- permisos de coddvisor_puertas_empleo sobre olvidado_en: UPDATE
-- permisos de coddvisor_puertas_empleo sobre verificada_por: UPDATE

-- tabla control.entrada_por_dia (clase control; seguridad por fila: no): Cuántas entradas a cada sistema terminaron en cada resultado, por día (RF-NEG-01, «Cuántos entran» del plan de «Entrar con Google»). Solo suma: no tiene dónde guardar de quién, ni la hora de una entrada. La escribe identidad.contar_entrada; la aplicación no la lee. Sus sellos de quién quedan siempre vacíos: una regla lo exige.
create table control.entrada_por_dia (
  sistema_codigo text not null,  -- El sistema al que se entró, del catálogo control.sistema_del_equipo.
  fecha_utc date not null,  -- El día, en UTC.
  resultado text not null,  -- Cómo terminó la entrada: entro, sin_acceso (ese Google no tiene acceso), sin_negocio (ya no trabaja en ningún negocio con el sistema), cancelo (canceló en Google) o google_fallo (Google no respondió bien).
  veces integer not null,  -- Cuántas entradas terminaron así ese día.
  creado_en timestamp with time zone not null,  -- El día en que se contó la primera, sin la hora. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- El día en que se contó la última, sin la hora. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: se cuenta sin cuenta, y una regla lo exige. Lo pone la base.
  version integer not null,  -- Sube en cada entrada contada. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla entrada_por_dia_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla entrada_por_dia_pkey: PRIMARY KEY (sistema_codigo, fecha_utc, resultado)
-- regla entrada_por_dia_resultado_valido: CHECK ((resultado = ANY (ARRAY['entro'::text, 'sin_acceso'::text, 'sin_negocio'::text, 'cancelo'::text, 'google_fallo'::text])))
-- regla entrada_por_dia_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla entrada_por_dia_sistema_fkey: FOREIGN KEY (sistema_codigo) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla entrada_por_dia_veces_validas: CHECK ((veces >= 1))
CREATE UNIQUE INDEX entrada_por_dia_pkey ON control.entrada_por_dia USING btree (sistema_codigo, fecha_utc, resultado);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.entrada_por_dia FOR EACH ROW EXECUTE FUNCTION identidad.sellar_entrada();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.entrada_por_dia FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.entrada_por_dia FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre veces: UPDATE

-- tabla control.entrada_sin_codigo (clase control; seguridad por fila: no): Qué partes del panel del equipo de Coddvisor se abren entrando con Google, sin el código de la app, por cuántas horas y desde cuándo hasta cuándo (RF-TAL-06). Una parte que no está aquí pide el código. Cada fila la pone y la cierra una migración que aprueba un administrador del repositorio; la aplicación no la lee ni la escribe. Talento no se abre al público con una fila sin cerrar (RF-TAL-33).
create table control.entrada_sin_codigo (
  sistema_codigo text not null,  -- El sistema del panel. Solo Talento.
  parte text not null,  -- La parte del panel que se abre: cola, cifras o negocios. Las que dan accesos, dicen quién entra o muestran los datos de una persona no caben.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo rige, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  horas smallint not null,  -- Cuántas horas vale una entrada, desde que nació la sesión. Usarla no las alarga. De 1 a 24.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Vacío: la anota una migración, sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Vacío: la cambia una migración, sin cuenta. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla entrada_sin_codigo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla entrada_sin_codigo_horas_validas: CHECK (((horas >= 1) AND (horas <= 24)))
-- regla entrada_sin_codigo_pkey: PRIMARY KEY (sistema_codigo, parte, vigente_desde)
-- regla entrada_sin_codigo_sin_cruces: EXCLUDE USING gist (sistema_codigo WITH =, parte WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&) WHERE ((estado = 'activo'::text))
-- regla entrada_sin_codigo_sistema_fkey: FOREIGN KEY (sistema_codigo) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla entrada_sin_codigo_solo_revisar: CHECK ((parte = ANY (ARRAY['cola'::text, 'cifras'::text, 'negocios'::text])))
-- regla entrada_sin_codigo_solo_talento: CHECK ((sistema_codigo = 'talento'::text))
-- regla entrada_sin_codigo_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX entrada_sin_codigo_pkey ON control.entrada_sin_codigo USING btree (sistema_codigo, parte, vigente_desde);
CREATE INDEX entrada_sin_codigo_sin_cruces ON control.entrada_sin_codigo USING gist (sistema_codigo, parte, tstzrange(vigente_desde, vigente_hasta, '[)'::text)) WHERE (estado = 'activo'::text);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.entrada_sin_codigo FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.entrada_sin_codigo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.entrada_sin_codigo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre horas: SELECT
-- permisos de coddvisor_puertas_identidad sobre parte: SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema_codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT

-- tabla control.envio_de_correo (clase control; seguridad por fila: no): La bandeja de los correos por mandar (RF-TAL-52): de qué invitación, qué envío y cómo va. No guarda el correo ni el enlace: se leen de la invitación al mandarlo, y si ya se cerró no sale.
create table control.envio_de_correo (
  id uuid not null,  -- UUIDv7. Es también la llave que evita mandarlo dos veces.
  motivo text not null,  -- Qué correo es, como invitacion_al_equipo. No es una lista cerrada: otra función suma el suyo.
  invitacion_id uuid not null,  -- La invitación que se manda.
  numero_de_envio integer not null,  -- Qué envío de esa invitación es. Uno viejo no sale: su enlace ya no sirve.
  situacion text not null default 'pendiente'::text,  -- pendiente, enviado, fallido (no se reintenta más) o sin_efecto (la invitación se cerró o se envió otra vez).
  intentos integer not null default 0,  -- Cuántas veces se intentó.
  proximo_intento_en timestamp with time zone not null default now(),  -- Desde cuándo se puede intentar.
  enviado_en timestamp with time zone,  -- Cuándo lo aceptó el servicio de correo.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quién está en el historial. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  pudo_salir_en timestamp with time zone  -- Desde cuándo pudo haber salido sin que se sepa: el primer intento que no dijo cómo le fue. Vacío si se sabe que todavía no salió.
);
-- regla envio_de_correo_enviado_con_su_hora: CHECK (((situacion = 'enviado'::text) = (enviado_en IS NOT NULL)))
-- regla envio_de_correo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla envio_de_correo_intentos_validos: CHECK ((intentos >= 0))
-- regla envio_de_correo_invitacion_fkey: FOREIGN KEY (invitacion_id) REFERENCES control.invitacion_al_equipo(id) ON DELETE RESTRICT
-- regla envio_de_correo_motivo_valido: CHECK ((motivo ~ '^[a-z][a-z_]*$'::text))
-- regla envio_de_correo_numero_valido: CHECK ((numero_de_envio >= 1))
-- regla envio_de_correo_pkey: PRIMARY KEY (id)
-- regla envio_de_correo_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla envio_de_correo_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'enviado'::text, 'fallido'::text, 'sin_efecto'::text])))
-- regla envio_de_correo_uno_por_envio: UNIQUE (invitacion_id, numero_de_envio)
CREATE UNIQUE INDEX envio_de_correo_pkey ON control.envio_de_correo USING btree (id);
CREATE INDEX envio_de_correo_por_mandar ON control.envio_de_correo USING btree (proximo_intento_en, id) WHERE (situacion = 'pendiente'::text);
CREATE UNIQUE INDEX envio_de_correo_uno_por_envio ON control.envio_de_correo USING btree (invitacion_id, numero_de_envio);
CREATE TRIGGER sale_una_vez BEFORE UPDATE ON control.envio_de_correo FOR EACH ROW EXECUTE FUNCTION control.envio_de_correo_sale_una_vez();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.envio_de_correo FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.envio_de_correo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.envio_de_correo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_el_vigente BEFORE INSERT ON control.envio_de_correo FOR EACH ROW EXECUTE FUNCTION identidad.lo_cerrado_no_revive();
-- permisos de coddvisor_puertas_identidad: INSERT
-- permisos de coddvisor_puertas_identidad sobre enviado_en: UPDATE
-- permisos de coddvisor_puertas_identidad sobre id: SELECT
-- permisos de coddvisor_puertas_identidad sobre intentos: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre invitacion_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre motivo: SELECT
-- permisos de coddvisor_puertas_identidad sobre numero_de_envio: SELECT
-- permisos de coddvisor_puertas_identidad sobre proximo_intento_en: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre pudo_salir_en: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre situacion: SELECT, UPDATE

-- tabla control.equipo_coddvisor (clase control; seguridad por fila: no): Las personas del equipo de Coddvisor y el sistema donde tienen su rol (decisión D4). El piso (la fundadora y un administrador del repositorio), lo que da un pedido de acceso entre sistemas y lo que se da desde el panel (RF-TAL-52). No son de ningún negocio. Entran con el código de su app; qué partes del panel se abren sin él lo dice identidad.partes_de_la_entrada. Se llama así para no confundirla con un integrante de un negocio.
create table control.equipo_coddvisor (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta de la persona del equipo.
  rol_del_equipo text not null,  -- Qué hace en el equipo: un rol de control.rol_del_equipo (solo_cifras, revisor o administrador), que dice qué parte del panel ve.
  requiere_segundo_paso boolean not null default true,  -- Siempre verdadero: a nadie del equipo se le quita el código entero. Las partes del panel que se abren solo con la entrada, y por cuánto, van aparte (identidad.partes_de_la_entrada).
  vigente_desde timestamp with time zone not null,  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: sin fin.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  horas_del_segundo_paso smallint not null default 12,  -- Cuántas horas vale el segundo paso dado en una sesión. Después, pide el código otra vez.
  intentos_del_segundo_paso smallint not null default 5,  -- Cuántos códigos equivocados seguidos se aceptan antes de bloquear la app de códigos un rato.
  minutos_de_bloqueo smallint not null default 15,  -- Por cuántos minutos se bloquea la app de códigos al llegar al tope de códigos equivocados.
  sistema text not null,  -- El sistema donde tiene este rol. Las filas de antes de esta migración son de Talento. Sin valor por omisión: cada alta lo dice.
  origen text not null,  -- De dónde viene el acceso: piso (la fundadora y un administrador del repositorio, que solo cambian por migración o por el flujo revisado), pedido (un pedido de acceso entre sistemas aceptado por las dos partes) o panel (una invitación, o un cambio hecho por quien administra). No cambia nunca. Sin valor por omisión: cada alta lo dice.
  pedido_id uuid,  -- El pedido de acceso que dio esta fila. Vacío en el piso, y solo en el piso. Un pedido da un solo acceso.
  invitacion_id uuid,  -- La invitación que dio este lugar. Solo con el origen panel, y vacía si viene de un lugar anterior. Una invitación da un solo lugar.
  viene_de_id uuid,  -- El lugar anterior de la misma persona, al que este sigue: se le cambió el rol o se le devolvió el acceso. Solo con el origen panel, y vacío si viene de una invitación. A un lugar lo sigue uno solo.
  creado_por uuid,  -- Siempre vacío: quién dio el lugar está en el historial, que se vacía a los 2 años. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: quién lo cambió está en el historial. Lo pone la base.
  version integer not null default 1  -- Sube en cada cambio. La pone la base.
);
-- regla equipo_coddvisor_con_segundo_paso: CHECK (requiere_segundo_paso)
-- regla equipo_coddvisor_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla equipo_coddvisor_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla equipo_coddvisor_horas_validas: CHECK (((horas_del_segundo_paso >= 1) AND (horas_del_segundo_paso <= 24)))
-- regla equipo_coddvisor_intentos_validos: CHECK (((intentos_del_segundo_paso >= 3) AND (intentos_del_segundo_paso <= 10)))
-- regla equipo_coddvisor_minutos_de_bloqueo_validos: CHECK (((minutos_de_bloqueo >= 1) AND (minutos_de_bloqueo <= 1440)))
-- regla equipo_coddvisor_origen_valido: CHECK ((origen = ANY (ARRAY['piso'::text, 'pedido'::text, 'panel'::text])))
-- regla equipo_coddvisor_panel_dice_de_donde_viene: CHECK ((num_nonnulls(invitacion_id, viene_de_id) =
CASE
    WHEN (origen = 'panel'::text) THEN 1
    ELSE 0
END))
-- regla equipo_coddvisor_pedido_fkey: FOREIGN KEY (pedido_id) REFERENCES control.pedido_de_acceso(id) ON DELETE RESTRICT
-- regla equipo_coddvisor_pedido_solo_del_pedido: CHECK (((origen = 'pedido'::text) = (pedido_id IS NOT NULL)))
-- regla equipo_coddvisor_pkey: PRIMARY KEY (id)
-- regla equipo_coddvisor_rol_fkey: FOREIGN KEY (rol_del_equipo) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla equipo_coddvisor_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla equipo_coddvisor_sistema_fkey: FOREIGN KEY (sistema) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla equipo_coddvisor_viene_de_fkey: FOREIGN KEY (viene_de_id) REFERENCES control.equipo_coddvisor(id) ON DELETE RESTRICT
-- regla equipo_coddvisor_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE INDEX equipo_coddvisor_cuenta ON control.equipo_coddvisor USING btree (cuenta_id);
CREATE UNIQUE INDEX equipo_coddvisor_lo_sigue_uno ON control.equipo_coddvisor USING btree (viene_de_id) WHERE (viene_de_id IS NOT NULL);
CREATE UNIQUE INDEX equipo_coddvisor_pkey ON control.equipo_coddvisor USING btree (id);
CREATE INDEX equipo_coddvisor_rol ON control.equipo_coddvisor USING btree (rol_del_equipo);
CREATE INDEX equipo_coddvisor_sistema ON control.equipo_coddvisor USING btree (sistema);
CREATE UNIQUE INDEX equipo_coddvisor_un_acceso_abierto ON control.equipo_coddvisor USING btree (cuenta_id, sistema) WHERE ((estado = 'activo'::text) AND (vigente_hasta IS NULL));
CREATE UNIQUE INDEX equipo_coddvisor_un_acceso_por_invitacion ON control.equipo_coddvisor USING btree (invitacion_id) WHERE (invitacion_id IS NOT NULL);
CREATE UNIQUE INDEX equipo_coddvisor_un_acceso_por_pedido ON control.equipo_coddvisor USING btree (pedido_id) WHERE (pedido_id IS NOT NULL);
CREATE TRIGGER acceso_retirado AFTER UPDATE OF vigente_hasta, estado ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.anotar_lugar_cerrado();
CREATE TRIGGER cierra_la_invitacion AFTER INSERT ON control.equipo_coddvisor FOR EACH ROW WHEN ((new.estado = 'activo'::text)) EXECUTE FUNCTION identidad.recibir_un_lugar_cierra_la_invitacion();
CREATE TRIGGER equipo_con_rol_activo BEFORE INSERT OR UPDATE OF rol_del_equipo, sistema, origen, estado ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.equipo_con_rol_activo();
CREATE TRIGGER equipo_de_pedido_coherente BEFORE INSERT OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.equipo_de_pedido_coherente();
CREATE TRIGGER equipo_del_panel_coherente BEFORE INSERT OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.equipo_del_panel_coherente();
CREATE TRIGGER proteger_el_piso BEFORE INSERT OR DELETE OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.proteger_el_piso();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.equipo_coddvisor FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER un_rol_vigente_del_equipo BEFORE INSERT OR UPDATE OF cuenta_id, sistema, vigente_desde, vigente_hasta, estado ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.un_rol_vigente_del_equipo();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_empleo sobre creado_en: SELECT
-- permisos de coddvisor_puertas_empleo sobre cuenta_id: SELECT
-- permisos de coddvisor_puertas_empleo sobre estado: SELECT
-- permisos de coddvisor_puertas_empleo sobre horas_del_segundo_paso: SELECT
-- permisos de coddvisor_puertas_empleo sobre id: SELECT
-- permisos de coddvisor_puertas_empleo sobre intentos_del_segundo_paso: SELECT
-- permisos de coddvisor_puertas_empleo sobre minutos_de_bloqueo: SELECT
-- permisos de coddvisor_puertas_empleo sobre requiere_segundo_paso: SELECT
-- permisos de coddvisor_puertas_empleo sobre rol_del_equipo: SELECT
-- permisos de coddvisor_puertas_empleo sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_empleo sobre vigente_hasta: SELECT
-- permisos de coddvisor_puertas_identidad sobre creado_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre horas_del_segundo_paso: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre intentos_del_segundo_paso: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre invitacion_id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre minutos_de_bloqueo: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre origen: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre pedido_id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre requiere_segundo_paso: SELECT
-- permisos de coddvisor_puertas_identidad sobre rol_del_equipo: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre viene_de_id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT, UPDATE

-- tabla control.intento_de_revisar_ruc (clase control; seguridad por fila: no): Cuándo el trabajo revisar_ruc planeó por última vez consultar el RUC de cada negocio (RF-TAL-04), haya respondido o no la consulta. Ordena la vuelta siguiente: el negocio que no se pudo consultar va después de los que esperan, y no los tapa. Una fila por negocio, que se actualiza. Sin datos de una persona.
create table control.intento_de_revisar_ruc (
  negocio_id uuid not null,  -- El negocio. No se llama tenant_id: esta tabla es del plano de control.
  intentado_en timestamp with time zone not null,  -- Cuándo se planeó la última consulta.
  creado_en timestamp with time zone not null,  -- Cuándo se planeó la primera. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la escribe el trabajo, sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: la escribe el trabajo, sin cuenta. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla intento_de_revisar_ruc_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla intento_de_revisar_ruc_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla intento_de_revisar_ruc_pkey: PRIMARY KEY (negocio_id)
CREATE UNIQUE INDEX intento_de_revisar_ruc_pkey ON control.intento_de_revisar_ruc USING btree (negocio_id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.intento_de_revisar_ruc FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.intento_de_revisar_ruc FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.intento_de_revisar_ruc FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.invitacion_al_equipo (clase control; seguridad por fila: no): Cada invitación al equipo de Coddvisor (RF-TAL-52): a quién, con qué rol y cómo terminó. El correo y el nombre se vacían al cerrarse; después dice que hubo una, no a quién.
create table control.invitacion_al_equipo (
  id uuid not null,  -- UUIDv7.
  sistema text not null,  -- El sistema al que se invita.
  correo text (estadísticas 0),  -- [personal] El correo invitado, en minúsculas. Vacío desde que se acepta, vence o se cancela.
  nombre text (estadísticas 0),  -- [personal] El nombre que escribió quien invitó. Vacío desde que se acepta, vence o se cancela.
  rol_del_equipo text not null,  -- El rol que tendrá si acepta.
  huella_del_enlace text not null,  -- Un resumen sha256 del enlace vigente. El enlace no se guarda: se calcula. Al enviarla otra vez cambia, y el anterior deja de servir.
  numero_de_envio integer not null default 1,  -- Cuántas veces se envió. Sirve de versión: quien mira un envío viejo lee que ya cambió.
  vence_en timestamp with time zone not null,  -- Hasta cuándo vale, sin incluirlo.
  situacion text not null default 'pendiente'::text,  -- pendiente, aceptada, vencida o cancelada. Sale de pendiente una sola vez.
  cerrada_en timestamp with time zone,  -- Cuándo dejó de esperar. Vacío mientras espera. Lo pone la base.
  invitada_por uuid,  -- Quién invitó. Se vacía pasados los años de identidad.anos_de_retencion_del_equipo.
  aceptada_por uuid,  -- Quién la aceptó. Se vacía pasados los años de identidad.anos_de_retencion_del_equipo.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se invitó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quién está en invitada_por y en el historial. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: quién está en el historial. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla aceptada_con_su_lugar: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla invitacion_al_equipo_aceptada_por_fkey: FOREIGN KEY (aceptada_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla invitacion_al_equipo_cerrada_con_su_hora: CHECK (((situacion = 'pendiente'::text) = (cerrada_en IS NULL)))
-- regla invitacion_al_equipo_correo_en_minusculas: CHECK (((correo = lower(correo)) AND (correo ~ '^[^[:space:]@]+@[^[:space:]@]+$'::text)))
-- regla invitacion_al_equipo_envio_valido: CHECK ((numero_de_envio >= 1))
-- regla invitacion_al_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla invitacion_al_equipo_huella_es_resumen: CHECK ((huella_del_enlace ~ '^[0-9a-f]{64}$'::text))
-- regla invitacion_al_equipo_invitada_por_fkey: FOREIGN KEY (invitada_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla invitacion_al_equipo_la_acepta_quien_entra: CHECK (((aceptada_por IS NULL) OR (situacion = 'aceptada'::text)))
-- regla invitacion_al_equipo_nombre_escrito: CHECK ((nombre ~ '[^[:space:]]'::text))
-- regla invitacion_al_equipo_persona_solo_mientras_espera: CHECK ((num_nonnulls(correo, nombre) =
CASE
    WHEN (situacion = 'pendiente'::text) THEN 2
    ELSE 0
END))
-- regla invitacion_al_equipo_pkey: PRIMARY KEY (id)
-- regla invitacion_al_equipo_rol_fkey: FOREIGN KEY (rol_del_equipo) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla invitacion_al_equipo_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla invitacion_al_equipo_sistema_fkey: FOREIGN KEY (sistema) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla invitacion_al_equipo_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'aceptada'::text, 'vencida'::text, 'cancelada'::text])))
CREATE INDEX invitacion_al_equipo_aceptada_por ON control.invitacion_al_equipo USING btree (aceptada_por) WHERE (aceptada_por IS NOT NULL);
CREATE INDEX invitacion_al_equipo_invitada_por ON control.invitacion_al_equipo USING btree (invitada_por, creado_en);
CREATE UNIQUE INDEX invitacion_al_equipo_pkey ON control.invitacion_al_equipo USING btree (id);
CREATE INDEX invitacion_al_equipo_por_vaciar ON control.invitacion_al_equipo USING btree (cerrada_en, id) WHERE ((cerrada_en IS NOT NULL) AND ((invitada_por IS NOT NULL) OR (aceptada_por IS NOT NULL)));
CREATE INDEX invitacion_al_equipo_por_vencer ON control.invitacion_al_equipo USING btree (vence_en, id) WHERE (situacion = 'pendiente'::text);
CREATE INDEX invitacion_al_equipo_rol ON control.invitacion_al_equipo USING btree (rol_del_equipo);
CREATE UNIQUE INDEX invitacion_al_equipo_una_pendiente ON control.invitacion_al_equipo USING btree (sistema, correo) WHERE (situacion = 'pendiente'::text);
CREATE CONSTRAINT TRIGGER aceptada_con_su_lugar AFTER UPDATE ON control.invitacion_al_equipo DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (((new.situacion = 'aceptada'::text) AND (old.situacion <> 'aceptada'::text))) EXECUTE FUNCTION identidad.invitacion_aceptada_con_su_lugar();
CREATE TRIGGER lo_que_cuelga AFTER INSERT OR UPDATE ON control.invitacion_al_equipo FOR EACH ROW EXECUTE FUNCTION identidad.lo_que_cuelga_de_la_invitacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.invitacion_al_equipo FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sigue_su_ciclo BEFORE INSERT OR UPDATE ON control.invitacion_al_equipo FOR EACH ROW EXECUTE FUNCTION control.invitacion_al_equipo_sigue_su_ciclo();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.invitacion_al_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.invitacion_al_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre aceptada_por: UPDATE
-- permisos de coddvisor_puertas_identidad sobre correo: UPDATE
-- permisos de coddvisor_puertas_identidad sobre huella_del_enlace: UPDATE
-- permisos de coddvisor_puertas_identidad sobre invitada_por: UPDATE
-- permisos de coddvisor_puertas_identidad sobre nombre: UPDATE
-- permisos de coddvisor_puertas_identidad sobre numero_de_envio: UPDATE
-- permisos de coddvisor_puertas_identidad sobre situacion: UPDATE
-- permisos de coddvisor_puertas_identidad sobre vence_en: UPDATE

-- tabla control.lectura_del_equipo (clase control; seguridad por fila: no): Cada lectura y cada decisión del equipo de Coddvisor: quién, cuándo y por qué puerta (RF-TAL-06, RF-TAL-25). Solo se anexa; la escribe la misma puerta que entrega, antes de entregar, o que decide. Lo único que cambia es su cuenta, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado.
create table control.lectura_del_equipo (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- Quién leyó o decidió. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado: la fila sigue, sin quién (R13).
  revision_id uuid,  -- El caso que leyó o decidió. Vacío cuando leyó la cola o la lista de negocios.
  puerta text not null,  -- Por qué puerta: cola (la lista), caso (un aviso con su negocio), negocios (la lista de negocios del panel), decision (resolvió el caso), mensaje (leyó un mensaje a Coddvisor), mensaje_respondido (lo marcó), ficha (leyó el nombre o la frase nuevos de un negocio) o ficha_resuelta (los resolvió).
  creado_en timestamp with time zone not null default now(),  -- Cuándo leyó o decidió. Lo pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Siempre vacío: quién leyó o decidió está en cuenta_id, que se vacía pasados los años de la política. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez (cuando se vació su cuenta). Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: lo único que cambia es la cuenta, y la vacía el sistema. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  mensaje_id uuid,  -- El mensaje a Coddvisor que leyó o marcó como respondido (RF-TAL-47). Vacío en lo demás.
  cambio_de_ficha_id uuid  -- El cambio de nombre o de frase de un negocio que leyó o resolvió (RF-TAL-54). Vacío en lo demás.
);
-- regla lectura_del_equipo_caso_con_revision: CHECK (((puerta = ANY (ARRAY['caso'::text, 'decision'::text])) = (revision_id IS NOT NULL)))
-- regla lectura_del_equipo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla lectura_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla lectura_del_equipo_ficha_con_id: CHECK (((puerta = ANY (ARRAY['ficha'::text, 'ficha_resuelta'::text])) = (cambio_de_ficha_id IS NOT NULL)))
-- regla lectura_del_equipo_ficha_fkey: FOREIGN KEY (cambio_de_ficha_id) REFERENCES control.cambio_de_ficha(id) ON DELETE RESTRICT
-- regla lectura_del_equipo_mensaje_con_id: CHECK (((puerta = ANY (ARRAY['mensaje'::text, 'mensaje_respondido'::text])) = (mensaje_id IS NOT NULL)))
-- regla lectura_del_equipo_mensaje_fkey: FOREIGN KEY (mensaje_id) REFERENCES control.mensaje_a_coddvisor(id) ON DELETE RESTRICT
-- regla lectura_del_equipo_pkey: PRIMARY KEY (id)
-- regla lectura_del_equipo_puerta_valida: CHECK ((puerta = ANY (ARRAY['cola'::text, 'caso'::text, 'negocios'::text, 'decision'::text, 'mensaje'::text, 'mensaje_respondido'::text, 'ficha'::text, 'ficha_resuelta'::text])))
-- regla lectura_del_equipo_revision_fkey: FOREIGN KEY (revision_id) REFERENCES control.revision_del_equipo(id) ON DELETE RESTRICT
CREATE INDEX lectura_del_equipo_con_quien ON control.lectura_del_equipo USING btree (creado_en) WHERE (cuenta_id IS NOT NULL);
CREATE INDEX lectura_del_equipo_cuenta ON control.lectura_del_equipo USING btree (cuenta_id, creado_en);
CREATE INDEX lectura_del_equipo_ficha ON control.lectura_del_equipo USING btree (cambio_de_ficha_id) WHERE (cambio_de_ficha_id IS NOT NULL);
CREATE UNIQUE INDEX lectura_del_equipo_ficha_resuelta_unica ON control.lectura_del_equipo USING btree (cambio_de_ficha_id) WHERE (puerta = 'ficha_resuelta'::text);
CREATE INDEX lectura_del_equipo_mensaje ON control.lectura_del_equipo USING btree (mensaje_id) WHERE (mensaje_id IS NOT NULL);
CREATE UNIQUE INDEX lectura_del_equipo_mensaje_respondido_unico ON control.lectura_del_equipo USING btree (mensaje_id) WHERE (puerta = 'mensaje_respondido'::text);
CREATE UNIQUE INDEX lectura_del_equipo_pkey ON control.lectura_del_equipo USING btree (id);
CREATE INDEX lectura_del_equipo_revision ON control.lectura_del_equipo USING btree (revision_id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.lectura_del_equipo FOR EACH ROW EXECUTE FUNCTION empleo.sellar_lo_anotado();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.lectura_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.lectura_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_cuenta BEFORE INSERT OR UPDATE ON control.lectura_del_equipo FOR EACH ROW EXECUTE FUNCTION empleo.lectura_solo_vacia_la_cuenta();
-- permisos de coddvisor_puertas_empleo: INSERT
-- permisos de coddvisor_puertas_empleo sobre cambio_de_ficha_id: SELECT
-- permisos de coddvisor_puertas_empleo sobre creado_en: SELECT
-- permisos de coddvisor_puertas_empleo sobre cuenta_id: SELECT, UPDATE
-- permisos de coddvisor_puertas_empleo sobre id: SELECT
-- permisos de coddvisor_puertas_empleo sobre mensaje_id: SELECT
-- permisos de coddvisor_puertas_empleo sobre puerta: SELECT
-- permisos de coddvisor_puertas_empleo sobre revision_id: SELECT

-- tabla control.llave_del_portero (clase control; seguridad por fila: no): El resumen (SHA-256) de la llave con que el servidor abre el portero. La llave vive en el entorno del servidor, nunca en el repositorio ni en la base.
create table control.llave_del_portero (
  id uuid not null,  -- UUIDv7.
  resumen text not null,  -- SHA-256 en hexadecimal de la llave.
  vigente_desde timestamp with time zone not null default now(),  -- Desde cuándo vale.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo vale, sin incluirlo. Vacío: sin fin. Dos vigentes a la vez permiten cambiar la llave sin cortar el servicio.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  sistema_codigo text not null default 'talento'::text  -- El sistema del servidor que tiene esta llave. Con la llave de un sistema que pide acceso, el portero abre solo los negocios que lo tienen. Las llaves de antes de esta columna, y la que se anota sin decir su sistema, son de Talento. La misma llave no se anota en dos sistemas.
);
-- regla llave_del_portero_es_resumen: CHECK ((resumen ~ '^[0-9a-f]{64}$'::text))
-- regla llave_del_portero_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla llave_del_portero_pkey: PRIMARY KEY (id)
-- regla llave_del_portero_sistema_fkey: FOREIGN KEY (sistema_codigo) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla llave_del_portero_un_sistema: EXCLUDE USING gist (resumen WITH =, sistema_codigo WITH <>) WHERE ((estado = 'activo'::text))
CREATE UNIQUE INDEX llave_del_portero_pkey ON control.llave_del_portero USING btree (id);
CREATE INDEX llave_del_portero_sistema ON control.llave_del_portero USING btree (sistema_codigo);
CREATE INDEX llave_del_portero_un_sistema ON control.llave_del_portero USING gist (resumen, sistema_codigo) WHERE (estado = 'activo'::text);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.llave_del_portero FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.llave_del_portero FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_nucleo: SELECT

-- tabla control.membresia_de_cuenta (clase control; seguridad por fila: no): El índice de en qué negocios tiene membresía cada cuenta, copia de identidad.membresia que escribe su disparador en la misma transacción. Existe porque identidad.membresia esconde, por la seguridad por fila, las membresías de otros negocios: así una puerta sabe si una cuenta es integrante sin abrir cada negocio.
create table control.membresia_de_cuenta (
  negocio_id uuid not null,  -- El negocio. No se llama tenant_id: esta tabla es del plano de control.
  membresia_id uuid not null,  -- La membresía (identidad.membresia). Sin clave foránea: identidad es otro módulo (05, regla 2); la escribe su disparador en la misma transacción.
  cuenta_id uuid not null,  -- La cuenta.
  situacion_de_la_membresia text not null,  -- Copia de identidad.membresia.situacion.
  estado_de_la_membresia text not null,  -- Copia de identidad.membresia.estado.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se copió por primera vez. Lo pone la base.
  creado_por uuid,  -- Quién creó la membresía, si actuó una cuenta abierta por el portero. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo se copió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién cambió la membresía por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla membresia_de_cuenta_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_de_cuenta_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_de_cuenta_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla membresia_de_cuenta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla membresia_de_cuenta_pkey: PRIMARY KEY (negocio_id, membresia_id)
CREATE INDEX membresia_de_cuenta_activa ON control.membresia_de_cuenta USING btree (cuenta_id) WHERE (situacion_de_la_membresia = 'activa'::text);
CREATE INDEX membresia_de_cuenta_cuenta ON control.membresia_de_cuenta USING btree (cuenta_id);
CREATE UNIQUE INDEX membresia_de_cuenta_pkey ON control.membresia_de_cuenta USING btree (negocio_id, membresia_id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.membresia_de_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.membresia_de_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.membresia_de_cuenta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: SELECT
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla control.mensaje_a_coddvisor (clase control; seguridad por fila: no): Lo que alguien con cuenta le escribió a Coddvisor desde «Mi cuenta» (RF-TAL-47). Lo lee solo el equipo con la parte «mensajes», por su puerta, que anota la lectura. El texto no cambia: solo se responde o se vacía, al olvidar a la persona o a su plazo. Ningún negocio sabe que alguien escribió.
create table control.mensaje_a_coddvisor (
  id uuid not null,  -- UUIDv7.
  op_id uuid not null,  -- El número de la operación, que manda quien escribe: repetirlo con lo mismo no guarda otro; con otros datos, CV051. Es único por cuenta. Queda al vaciar, para que un reintento tardío no reviva el texto: es un número al azar, sin nombre.
  cuenta_id uuid (estadísticas 0),  -- [personal] La cuenta de quien escribió. Vacía al vaciar el mensaje.
  pais_codigo text not null,  -- El país de Talento desde donde escribió, en ISO 3166-1 de dos letras: dice qué política y qué día le tocan.
  asunto_codigo text not null,  -- Sobre qué escribió, de empleo.asunto_de_mensaje. Sin clave foránea: una tabla de control no apunta al catálogo de un módulo (BD-03); lo revisa la puerta.
  texto text (estadísticas 0),  -- [personal] Lo que escribió, tal cual. Vacío al vaciar el mensaje.
  situacion text not null default 'pendiente'::text,  -- pendiente: espera al equipo. respondido: el equipo lo marcó. cerrado: se vació sin que nadie lo respondiera. Su ciclo de vida, aparte de estado.
  enviado_en timestamp with time zone not null,  -- Cuándo lo envió. De aquí corre el plazo del que nadie respondió.
  respondido_en timestamp with time zone,  -- Cuándo el equipo lo marcó como respondido. Quién lo marcó está en control.lectura_del_equipo.
  vaciado_en timestamp with time zone,  -- Cuándo se vaciaron la cuenta y el texto. Vacío mientras los guarda. Al olvidar es la misma hora de control.olvido, que solo se lee con acceso directo a la base.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la puerta lo escribe sin cuenta, para que quién escribió esté en un solo lugar. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: quién lo marcó está en control.lectura_del_equipo. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla mensaje_a_coddvisor_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla mensaje_a_coddvisor_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla mensaje_a_coddvisor_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla mensaje_a_coddvisor_pkey: PRIMARY KEY (id)
-- regla mensaje_a_coddvisor_respondido_con_fecha: CHECK (((situacion = 'respondido'::text) = (respondido_en IS NOT NULL)))
-- regla mensaje_a_coddvisor_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'respondido'::text, 'cerrado'::text])))
-- regla mensaje_a_coddvisor_texto_corto: CHECK ((char_length(texto) <= 10000))
-- regla mensaje_a_coddvisor_vacio_entero: CHECK (
CASE
    WHEN (vaciado_en IS NULL) THEN ((cuenta_id IS NOT NULL) AND (texto IS NOT NULL) AND (situacion <> 'cerrado'::text))
    ELSE ((cuenta_id IS NULL) AND (texto IS NULL) AND (situacion <> 'pendiente'::text))
END)
CREATE INDEX mensaje_a_coddvisor_de_la_cuenta ON control.mensaje_a_coddvisor USING btree (cuenta_id, enviado_en) WHERE (cuenta_id IS NOT NULL);
CREATE UNIQUE INDEX mensaje_a_coddvisor_op_id_unico ON control.mensaje_a_coddvisor USING btree (cuenta_id, op_id);
CREATE INDEX mensaje_a_coddvisor_op_id_vaciado ON control.mensaje_a_coddvisor USING btree (op_id) WHERE (vaciado_en IS NOT NULL);
CREATE INDEX mensaje_a_coddvisor_pendiente ON control.mensaje_a_coddvisor USING btree (enviado_en, id) WHERE (situacion = 'pendiente'::text);
CREATE UNIQUE INDEX mensaje_a_coddvisor_pkey ON control.mensaje_a_coddvisor USING btree (id);
CREATE INDEX mensaje_a_coddvisor_por_vaciar ON control.mensaje_a_coddvisor USING btree (respondido_en) WHERE ((situacion = 'respondido'::text) AND (vaciado_en IS NULL));
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.mensaje_a_coddvisor FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.mensaje_a_coddvisor FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.mensaje_a_coddvisor FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_responde_o_vacia BEFORE UPDATE ON control.mensaje_a_coddvisor FOR EACH ROW EXECUTE FUNCTION empleo.mensaje_solo_responde_o_vacia();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.migracion_aplicada (clase control; seguridad por fila: no): Las migraciones que el migrador aplicó a esta base, con su huella. Solo se anexa: el migrador la lee para saber qué es nuevo y se detiene si una huella no coincide o si la base trae una migración que el repositorio no conoce.
create table control.migracion_aplicada (
  nombre text not null,  -- El nombre del archivo de la migración (AAAAMMDDHHMMSS_descripcion.sql). Único: una migración se aplica una vez.
  huella bytea not null,  -- SHA-256 del archivo tal como se aplicó. Es la misma que guarda migraciones.candado.json.
  aplicada_en timestamp with time zone not null default clock_timestamp(),  -- Cuándo se aplicó. Por defecto lo pone la base al anotarla: el migrador no lo escribe.
  rol_que_aplico text not null default CURRENT_USER,  -- El rol de la base con que se aplicó (el que migra). Por defecto lo pone la base al anotarla: el migrador no lo escribe.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla migracion_aplicada_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla migracion_aplicada_huella_sha256: CHECK ((octet_length(huella) = 32))
-- regla migracion_aplicada_nombre_valido: CHECK ((nombre ~ '^[0-9]{14}_[a-z0-9]+(_[a-z0-9]+)*\.sql$'::text))
-- regla migracion_aplicada_pkey: PRIMARY KEY (nombre)
-- regla migracion_aplicada_siempre_activa: CHECK ((estado = 'activo'::text))
CREATE UNIQUE INDEX migracion_aplicada_pkey ON control.migracion_aplicada USING btree (nombre);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON control.migracion_aplicada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON control.migracion_aplicada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
-- permisos: solo su dueño

-- tabla control.nombre_del_equipo (clase control; seguridad por fila: no): Cada nombre con que se mostró a una persona del equipo de Coddvisor, con su vigencia (RF-TAL-52). El historial lo nombra por su id, así al olvidar a la persona se vacía aquí y el historial sigue.
create table control.nombre_del_equipo (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- De quién es el nombre.
  nombre text (estadísticas 0),  -- [personal] El nombre que se muestra. Se vacía al olvidar la cuenta y, pasados los años de identidad.anos_de_retencion_del_equipo, el que ya no se muestra y el de quien salió del equipo.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo se muestra.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluirlo. Vacío mientras es el de hoy.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: quién está en el historial. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: quién está en el historial. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla nombre_del_equipo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla nombre_del_equipo_escrito: CHECK ((nombre ~ '[^[:space:]]'::text))
-- regla nombre_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla nombre_del_equipo_pkey: PRIMARY KEY (id)
-- regla nombre_del_equipo_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla nombre_del_equipo_uno_a_la_vez: EXCLUDE USING gist (cuenta_id WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&)
-- regla nombre_del_equipo_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE INDEX nombre_del_equipo_cuenta ON control.nombre_del_equipo USING btree (cuenta_id, vigente_desde);
CREATE UNIQUE INDEX nombre_del_equipo_pkey ON control.nombre_del_equipo USING btree (id);
CREATE INDEX nombre_del_equipo_por_vaciar ON control.nombre_del_equipo USING btree (vigente_hasta, id) WHERE ((nombre IS NOT NULL) AND (vigente_hasta IS NOT NULL));
CREATE INDEX nombre_del_equipo_uno_a_la_vez ON control.nombre_del_equipo USING gist (cuenta_id, tstzrange(vigente_desde, vigente_hasta, '[)'::text));
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.nombre_del_equipo FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.nombre_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.nombre_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_se_cierra BEFORE UPDATE ON control.nombre_del_equipo FOR EACH ROW EXECUTE FUNCTION control.nombre_del_equipo_solo_se_cierra();
-- permisos de coddvisor_puertas_identidad: INSERT
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre id: SELECT
-- permisos de coddvisor_puertas_identidad sobre nombre: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT, UPDATE

-- tabla control.olvido (clase control; seguridad por fila: no): Cada cuenta o local olvidado, solo por el resumen (SHA-256) de su id, para volver a olvidarlo después de restaurar una copia (RF-TAL-16). Solo se anexa.
create table control.olvido (
  id uuid not null,  -- UUIDv7.
  resumen text not null (estadísticas 0),  -- [personal] SHA-256 en hexadecimal del id de la cuenta o del local que se olvidó. Es un dato personal seudónimo: una integrante olvidada conserva su cuenta con su nombre y su correo (identidad.olvidar_cuenta), y quien lee esta lista y control.cuenta, o tiene una copia, calcula la huella de cada cuenta y sabe quién pidió que la olviden y cuándo.
  olvidado_en timestamp with time zone not null default now(),  -- Cuándo se olvidó por primera vez.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  tipo text not null  -- Qué se olvidó: cuenta (una persona) o local (la dirección de un local de su negocio).
);
-- regla olvido_es_resumen: CHECK ((resumen ~ '^[0-9a-f]{64}$'::text))
-- regla olvido_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla olvido_pkey: PRIMARY KEY (id)
-- regla olvido_resumen_key: UNIQUE (resumen)
-- regla olvido_siempre_activo: CHECK ((estado = 'activo'::text))
-- regla olvido_tipo_valido: CHECK ((tipo = ANY (ARRAY['cuenta'::text, 'local'::text])))
CREATE UNIQUE INDEX olvido_pkey ON control.olvido USING btree (id);
CREATE UNIQUE INDEX olvido_resumen_key ON control.olvido USING btree (resumen);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON control.olvido FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON control.olvido FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla control.operacion_del_equipo (clase control; seguridad por fila: no): Cada operación ya hecha sobre los accesos del equipo de Coddvisor, por el número de operación (op_id) de la cuenta: repetirla devuelve lo mismo (RF-NEG-12, RF-TAL-52). Sin datos de personas.
create table control.operacion_del_equipo (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta que hizo la operación. Vacía pasados los años de identidad.anos_de_retencion_del_equipo.
  op_id uuid not null,  -- El número de la operación, que manda el cliente.
  tipo text not null,  -- Qué operación fue, como pedir, decidir o invitar. No es una lista cerrada: cada puerta trae la suya.
  huella text not null,  -- Un resumen sha256 de lo pedido. Con otros datos y el mismo número, la operación se rechaza.
  resultado jsonb not null,  -- Lo que respondió, solo con identificadores.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se hizo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Siempre vacío: quién la hizo está en cuenta_id, que se vacía a los 2 años. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: solo la cambia el trabajo que vacía su cuenta. Lo pone la base.
  version integer not null default 1  -- Sube en cada cambio. La pone la base.
);
-- regla operacion_del_equipo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla operacion_del_equipo_huella_es_resumen: CHECK ((huella ~ '^[0-9a-f]{64}$'::text))
-- regla operacion_del_equipo_pkey: PRIMARY KEY (id)
-- regla operacion_del_equipo_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla operacion_del_equipo_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
-- regla operacion_del_equipo_unica: UNIQUE (cuenta_id, op_id)
CREATE UNIQUE INDEX operacion_del_equipo_pkey ON control.operacion_del_equipo USING btree (id);
CREATE INDEX operacion_del_equipo_por_vaciar ON control.operacion_del_equipo USING btree (creado_en, id) WHERE (cuenta_id IS NOT NULL);
CREATE UNIQUE INDEX operacion_del_equipo_unica ON control.operacion_del_equipo USING btree (cuenta_id, op_id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.operacion_del_equipo FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.operacion_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.operacion_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_cuenta BEFORE INSERT OR UPDATE ON control.operacion_del_equipo FOR EACH ROW EXECUTE FUNCTION identidad.operacion_solo_vacia_la_cuenta();
-- permisos de coddvisor_puertas_identidad: INSERT
-- permisos de coddvisor_puertas_identidad sobre creado_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre huella: SELECT
-- permisos de coddvisor_puertas_identidad sobre id: SELECT
-- permisos de coddvisor_puertas_identidad sobre op_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre resultado: SELECT
-- permisos de coddvisor_puertas_identidad sobre tipo: SELECT

-- tabla control.padron_bloque (clase control; seguridad por fila: no): El padrón de identificadores tributarios de cada país, como un mapa: 2 bits por número, 32 768 números por fila. Solo se guardan los bloques que tienen algún número. Lo escribe la carga de cada día (nucleo.padron_subir) y lo lee nucleo.situacion_en_padron. La copia de cada noche (T44, por construir) no debe llevar sus datos.
create table control.padron_bloque (
  pais_codigo text not null,  -- El país del padrón, en ISO 3166-1 de dos letras.
  tramo text not null,  -- La parte fija delante del número, que el país define: dos cifras.
  bloque integer not null,  -- Cuál bloque del tramo: el número dividido entre 32 768. El más alto es 3051, por las ocho cifras.
  bits bytea not null (estadísticas 0),  -- [personal] La situación de cada número del bloque, en 2 bits: el número 0 en los bits bajos del primer byte. 0 es «no está»; el resto lo define el país. Es de personas: en los tramos de personas naturales, cada número es el de una.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró el bloque. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: lo escribe la carga, sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: lo escribe la carga, sin cuenta. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla padron_bloque_bits_completo: CHECK ((octet_length(bits) = 8192))
-- regla padron_bloque_bloque_valido: CHECK (((bloque >= 0) AND (bloque <= 3051)))
-- regla padron_bloque_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla padron_bloque_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla padron_bloque_pkey: PRIMARY KEY (pais_codigo, tramo, bloque)
-- regla padron_bloque_sin_quien: CHECK (((creado_por IS NULL) AND (actualizado_por IS NULL)))
-- regla padron_bloque_tramo_valido: CHECK ((tramo ~ '^[0-9]{2}$'::text))
CREATE UNIQUE INDEX padron_bloque_pkey ON control.padron_bloque USING btree (pais_codigo, tramo, bloque);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.padron_bloque FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.padron_bloque FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.padron_bloque FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_nucleo: INSERT, SELECT, UPDATE

-- tabla control.padron_carga (clase control; seguridad por fila: no): Cada carga del padrón que terminó, por país: de qué fecha era, hasta cuándo vale y cuántos números trajo. Solo se anexa; manda la última anotada, que es la que escribió los bloques. Una carga mala se retira cambiando su estado, en una migración: la consulta deja de responder hasta la carga siguiente. La copia de cada noche (T44, por construir) no debe llevar sus datos.
create table control.padron_carga (
  id uuid not null,  -- UUIDv7, que pone quien carga: anotar dos veces la misma carga no la repite.
  pais_codigo text not null,  -- El país del padrón, en ISO 3166-1 de dos letras.
  fecha_del_padron date not null,  -- El día del padrón, en la fecha del país, según quien lo publica.
  vigente_hasta date not null,  -- El último día en que la consulta responde con él: la fecha del padrón más los días del país (parámetro padron.dias_de_vigencia).
  huella text not null,  -- La huella SHA-256 del archivo cargado: el mismo archivo dos veces no se carga.
  filas integer not null,  -- Cuántos números trajo. La carga siguiente la usa para rechazar un archivo raro.
  sin_reconocer integer not null,  -- Cuántos venían con un estado que el paquete del país no conoce. Ninguno de ellos se da por bueno.
  publicado_en timestamp with time zone not null,  -- El momento en que se publicó el archivo, según quien lo publica: con dos del mismo día, el más viejo no entra.
  creado_en timestamp with time zone not null default clock_timestamp(),  -- Cuándo terminó la carga. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla padron_carga_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla padron_carga_filas_validas: CHECK ((filas > 0))
-- regla padron_carga_huella_valida: CHECK ((huella ~ '^[0-9a-f]{64}$'::text))
-- regla padron_carga_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla padron_carga_pkey: PRIMARY KEY (id)
-- regla padron_carga_sin_reconocer_valido: CHECK ((sin_reconocer >= 0))
-- regla padron_carga_vigencia_valida: CHECK ((vigente_hasta >= fecha_del_padron))
CREATE UNIQUE INDEX padron_carga_pkey ON control.padron_carga USING btree (id);
CREATE INDEX padron_carga_ultima ON control.padron_carga USING btree (pais_codigo, creado_en);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.padron_carga FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.padron_carga FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_cambia_estado BEFORE UPDATE ON control.padron_carga FOR EACH ROW EXECUTE FUNCTION nucleo.padron_carga_solo_cambia_estado();
-- permisos de coddvisor_puertas_nucleo: INSERT, SELECT

-- tabla control.parte_del_rol_del_equipo (clase control; seguridad por fila: no): Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola, mensajes, quienes, accesos o sumar_al_equipo. El código pregunta por la parte, nunca por el nombre del rol.
create table control.parte_del_rol_del_equipo (
  rol_codigo text not null,  -- El rol del equipo.
  parte text not null,  -- La parte del panel: cifras, cola, mensajes (abrir y marcar lo que alguien le escribió a Coddvisor), quienes, accesos o sumar_al_equipo (invitar, cambiar un rol y devolver el acceso; mientras ningún rol la tiene, nadie puede).
  vigente_desde timestamp with time zone not null,  -- Desde cuándo el rol ve esta parte, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla parte_del_rol_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla parte_del_rol_del_equipo_parte_valida: CHECK ((parte ~ '^[a-z][a-z_]*$'::text))
-- regla parte_del_rol_del_equipo_pkey: PRIMARY KEY (rol_codigo, parte, vigente_desde)
-- regla parte_del_rol_del_equipo_rol_fkey: FOREIGN KEY (rol_codigo) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla parte_del_rol_del_equipo_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX parte_del_rol_del_equipo_pkey ON control.parte_del_rol_del_equipo USING btree (rol_codigo, parte, vigente_desde);
CREATE TRIGGER parte_accesos_sin_cadenas BEFORE INSERT OR UPDATE ON control.parte_del_rol_del_equipo FOR EACH ROW EXECUTE FUNCTION control.parte_accesos_sin_cadenas();
CREATE TRIGGER parte_dentro_del_rol BEFORE INSERT OR UPDATE ON control.parte_del_rol_del_equipo FOR EACH ROW EXECUTE FUNCTION control.parte_dentro_del_rol();
CREATE TRIGGER parte_sin_cruces BEFORE INSERT OR UPDATE ON control.parte_del_rol_del_equipo FOR EACH ROW EXECUTE FUNCTION control.parte_sin_cruces();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.parte_del_rol_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.parte_del_rol_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre parte: SELECT
-- permisos de coddvisor_puertas_identidad sobre rol_codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT

-- tabla control.pedido_de_acceso (clase control; seguridad por fila: no): Un pedido para que una persona del equipo de Coddvisor entre también a otro sistema (RF-NEG-12). El origen lo pone el servidor, y el rol lo elige el destino: el rol de origen solo informa. Su ciclo de vida va en situacion. No es de ningún negocio.
create table control.pedido_de_acceso (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La persona del equipo a quien se le pide el acceso.
  sistema_origen text not null,  -- El sistema desde donde se pide, que pone el servidor y nadie escribe.
  sistema_destino text not null,  -- El sistema al que se pide entrar. Distinto del origen.
  pedido_por uuid not null,  -- Quién envió el pedido.
  rol_de_origen text,  -- El rol que la persona tiene hoy en el sistema de origen. Solo informa: no viaja.
  rol_dado text,  -- El rol que eligió el destino al aceptar, entre los que se ofrecen por pedido. Vacío mientras el destino no decide.
  situacion text not null default 'pendiente_destino'::text,  -- En qué va el pedido: pendiente_destino, pendiente_persona, aceptado, rechazado_destino, rechazado_persona, vencido o cerrado.
  vence_en timestamp with time zone not null,  -- Cuándo vence si nadie lo atiende. Lo fija la regla de vencimiento.
  decidio_por uuid,  -- Quién del destino lo aceptó o lo rechazó.
  decidio_en timestamp with time zone,  -- Cuándo decidió el destino.
  persona_respondio_en timestamp with time zone,  -- Cuándo respondió la persona.
  rechazado_en timestamp with time zone,  -- Cuándo se rechazó, por el destino o por la persona. Cuenta la espera para volver a pedir.
  acceso_id uuid,  -- La fila del equipo que dio este pedido, cuando se aceptó por las dos partes.
  creado_en timestamp with time zone not null,  -- Cuándo se pidió.
  creado_por uuid,  -- Quién lo creó, sellado por la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez.
  actualizado_por uuid,  -- Quién lo cambió por última vez, sellado por la base.
  version integer not null,  -- Sube con cada cambio.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla pedido_de_acceso_acceso_fkey: FOREIGN KEY (acceso_id) REFERENCES control.equipo_coddvisor(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_aceptado_con_rol_y_acceso: CHECK (((situacion <> 'aceptado'::text) OR ((rol_dado IS NOT NULL) AND (acceso_id IS NOT NULL))))
-- regla pedido_de_acceso_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_ciclo_aceptado: CHECK (((situacion <> 'aceptado'::text) OR ((decidio_por IS NOT NULL) AND (decidio_en IS NOT NULL) AND (persona_respondio_en IS NOT NULL) AND (rechazado_en IS NULL))))
-- regla pedido_de_acceso_ciclo_pendiente_destino: CHECK (((situacion <> 'pendiente_destino'::text) OR ((decidio_por IS NULL) AND (decidio_en IS NULL) AND (persona_respondio_en IS NULL) AND (rechazado_en IS NULL) AND (acceso_id IS NULL))))
-- regla pedido_de_acceso_ciclo_pendiente_persona: CHECK (((situacion <> 'pendiente_persona'::text) OR ((rol_dado IS NOT NULL) AND (decidio_por IS NOT NULL) AND (decidio_en IS NOT NULL) AND (persona_respondio_en IS NULL) AND (rechazado_en IS NULL) AND (acceso_id IS NULL))))
-- regla pedido_de_acceso_ciclo_rechazado_destino: CHECK (((situacion <> 'rechazado_destino'::text) OR ((rol_dado IS NULL) AND (decidio_por IS NOT NULL) AND (decidio_en IS NOT NULL) AND (rechazado_en IS NOT NULL) AND (persona_respondio_en IS NULL) AND (acceso_id IS NULL))))
-- regla pedido_de_acceso_ciclo_rechazado_persona: CHECK (((situacion <> 'rechazado_persona'::text) OR ((rol_dado IS NOT NULL) AND (decidio_por IS NOT NULL) AND (decidio_en IS NOT NULL) AND (persona_respondio_en IS NOT NULL) AND (rechazado_en IS NOT NULL) AND (acceso_id IS NULL))))
-- regla pedido_de_acceso_ciclo_vencido: CHECK (((situacion <> 'vencido'::text) OR (acceso_id IS NULL)))
-- regla pedido_de_acceso_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_decidio_fkey: FOREIGN KEY (decidio_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_destino_fkey: FOREIGN KEY (sistema_destino) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla pedido_de_acceso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla pedido_de_acceso_origen_distinto: CHECK ((sistema_origen <> sistema_destino))
-- regla pedido_de_acceso_origen_fkey: FOREIGN KEY (sistema_origen) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla pedido_de_acceso_pidio_fkey: FOREIGN KEY (pedido_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla pedido_de_acceso_pkey: PRIMARY KEY (id)
-- regla pedido_de_acceso_rol_dado_fkey: FOREIGN KEY (rol_dado) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla pedido_de_acceso_rol_de_origen_fkey: FOREIGN KEY (rol_de_origen) REFERENCES control.rol_del_equipo(codigo) ON DELETE RESTRICT
-- regla pedido_de_acceso_sin_rol_mientras_espera: CHECK (((situacion <> 'pendiente_destino'::text) OR (rol_dado IS NULL)))
-- regla pedido_de_acceso_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente_destino'::text, 'pendiente_persona'::text, 'aceptado'::text, 'rechazado_destino'::text, 'rechazado_persona'::text, 'vencido'::text, 'cerrado'::text])))
-- regla pedido_de_acceso_vence_despues_de_nacer: CHECK ((vence_en > creado_en))
CREATE INDEX pedido_de_acceso_decidio ON control.pedido_de_acceso USING btree (decidio_por) WHERE (decidio_por IS NOT NULL);
CREATE INDEX pedido_de_acceso_destino ON control.pedido_de_acceso USING btree (sistema_destino);
CREATE INDEX pedido_de_acceso_origen_creado ON control.pedido_de_acceso USING btree (sistema_origen, creado_en);
CREATE INDEX pedido_de_acceso_pidio ON control.pedido_de_acceso USING btree (pedido_por);
CREATE UNIQUE INDEX pedido_de_acceso_pkey ON control.pedido_de_acceso USING btree (id);
CREATE INDEX pedido_de_acceso_rol_dado ON control.pedido_de_acceso USING btree (rol_dado) WHERE (rol_dado IS NOT NULL);
CREATE INDEX pedido_de_acceso_rol_de_origen ON control.pedido_de_acceso USING btree (rol_de_origen) WHERE (rol_de_origen IS NOT NULL);
CREATE UNIQUE INDEX pedido_de_acceso_un_pedido_abierto ON control.pedido_de_acceso USING btree (cuenta_id, sistema_destino) WHERE (situacion = ANY (ARRAY['pendiente_destino'::text, 'pendiente_persona'::text]));
CREATE UNIQUE INDEX pedido_de_acceso_un_pedido_por_acceso ON control.pedido_de_acceso USING btree (acceso_id) WHERE (acceso_id IS NOT NULL);
CREATE TRIGGER ciclo BEFORE INSERT OR UPDATE ON control.pedido_de_acceso FOR EACH ROW EXECUTE FUNCTION control.pedido_de_acceso_ciclo();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.pedido_de_acceso FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.pedido_de_acceso FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.pedido_de_acceso FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre acceso_id: UPDATE
-- permisos de coddvisor_puertas_identidad sobre creado_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre decidio_en: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre decidio_por: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre pedido_por: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre persona_respondio_en: UPDATE
-- permisos de coddvisor_puertas_identidad sobre rechazado_en: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre rol_dado: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre rol_de_origen: INSERT
-- permisos de coddvisor_puertas_identidad sobre sistema_destino: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema_origen: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre situacion: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre vence_en: INSERT, SELECT

-- tabla control.postulacion_vista (clase control; seguridad por fila: no): Cada lectura de una postulación por un negocio: quién, cuándo, por qué puerta y si gastó una lectura del día (RF-TAL-10). La escribe la puerta antes de entregar. Se anexa, y lo único que se edita es vaciar la postulación al olvidar a la persona: la lectura sigue contada. Lleva sus sellos (BD-09).
create table control.postulacion_vista (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio que leyó. No se llama tenant_id: esta tabla es del plano de control.
  postulacion_id uuid,  -- La postulación leída. Vacía al olvidar a la persona.
  membresia_id uuid not null,  -- La membresía del integrante que leyó (identidad.membresia, del mismo negocio). Sin clave foránea: identidad es otro módulo (05, regla 2); la toma la puerta de la membresía activa de quien lee.
  leido_en timestamp with time zone not null,  -- Cuándo leyó.
  fecha_local date not null,  -- El día de la lectura en el huso horario del local del aviso: el de las lecturas del día.
  usa_cupo boolean not null,  -- Si gastó una lectura del día. Releer la misma postulación el mismo día no gasta otra.
  puerta text not null,  -- Por qué puerta leyó: leer_postulaciones (la copia), contacto (el celular, con la entrevista aceptada) o conversacion (los mensajes). Solo leer_postulaciones gasta lecturas.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Quién la anotó: la cuenta abierta por el portero. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez (al olvidar a la persona). Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez: la cuenta abierta por el portero. Vacío al olvidar a la persona: olvidar sella como el sistema. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla postulacion_vista_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla postulacion_vista_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla postulacion_vista_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla postulacion_vista_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla postulacion_vista_pkey: PRIMARY KEY (id)
-- regla postulacion_vista_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
-- regla postulacion_vista_puerta_valida: CHECK ((puerta = ANY (ARRAY['leer_postulaciones'::text, 'contacto'::text, 'conversacion'::text])))
-- regla postulacion_vista_sin_cupo_fuera_de_leer: CHECK (((puerta = 'leer_postulaciones'::text) OR (NOT usa_cupo)))
CREATE INDEX postulacion_vista_del_dia ON control.postulacion_vista USING btree (negocio_id, fecha_local) WHERE usa_cupo;
CREATE INDEX postulacion_vista_leida ON control.postulacion_vista USING btree (leido_en) WHERE (postulacion_id IS NOT NULL);
CREATE INDEX postulacion_vista_membresia ON control.postulacion_vista USING btree (negocio_id, membresia_id);
CREATE UNIQUE INDEX postulacion_vista_pkey ON control.postulacion_vista USING btree (id);
CREATE INDEX postulacion_vista_postulacion ON control.postulacion_vista USING btree (postulacion_id);
CREATE UNIQUE INDEX postulacion_vista_una_por_dia ON control.postulacion_vista USING btree (negocio_id, postulacion_id, fecha_local, puerta) WHERE (puerta = ANY (ARRAY['contacto'::text, 'conversacion'::text]));
CREATE UNIQUE INDEX postulacion_vista_una_que_gasta ON control.postulacion_vista USING btree (negocio_id, postulacion_id, fecha_local) WHERE usa_cupo;
CREATE TRIGGER inmutable BEFORE UPDATE ON control.postulacion_vista FOR EACH ROW WHEN (((new.postulacion_id IS NOT NULL) OR (((((((((new.id IS DISTINCT FROM old.id) OR (new.negocio_id IS DISTINCT FROM old.negocio_id)) OR (new.membresia_id IS DISTINCT FROM old.membresia_id)) OR (new.leido_en IS DISTINCT FROM old.leido_en)) OR (new.fecha_local IS DISTINCT FROM old.fecha_local)) OR (new.usa_cupo IS DISTINCT FROM old.usa_cupo)) OR (new.puerta IS DISTINCT FROM old.puerta)) OR (new.estado IS DISTINCT FROM old.estado)) OR (new.creado_en IS DISTINCT FROM old.creado_en)))) EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.postulacion_vista FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.postulacion_vista FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.postulacion_vista FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.proveedor_cuenta (clase control; seguridad por fila: no): La cuenta en cada proveedor. A la persona se la reconoce por (proveedor, id_en_proveedor), nunca por el correo. No tiene columnas para los tokens del proveedor, a propósito.
create table control.proveedor_cuenta (
  id uuid not null,  -- UUIDv7 que crea el servidor.
  cuenta_id uuid not null,  -- La cuenta de Coddvisor.
  proveedor text not null,  -- El proveedor: google.
  id_en_proveedor text not null (estadísticas 0),  -- [personal] El identificador de la persona en el proveedor (el sub de Google).
  alcance text,  -- Lo que se pidió al proveedor: openid, email y profile.
  creado_en timestamp with time zone not null default now(),  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Quién la creó, si actuó una cuenta abierta por el portero. Vacío cuando escribe Better Auth. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.
  version integer not null default 1  -- Sube en cada cambio. La pone la base.
);
-- regla proveedor_cuenta_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla proveedor_cuenta_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla proveedor_cuenta_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla proveedor_cuenta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla proveedor_cuenta_pkey: PRIMARY KEY (id)
-- regla proveedor_cuenta_unica: UNIQUE (proveedor, id_en_proveedor)
CREATE INDEX proveedor_cuenta_cuenta ON control.proveedor_cuenta USING btree (cuenta_id);
CREATE UNIQUE INDEX proveedor_cuenta_pkey ON control.proveedor_cuenta USING btree (id);
CREATE UNIQUE INDEX proveedor_cuenta_unica ON control.proveedor_cuenta USING btree (proveedor, id_en_proveedor);
CREATE UNIQUE INDEX proveedor_cuenta_uno_por_cuenta ON control.proveedor_cuenta USING btree (cuenta_id, proveedor) WHERE (estado <> 'eliminado'::text);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.proveedor_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.proveedor_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.proveedor_cuenta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_autenticacion: INSERT, SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla control.prueba_de_quien_es (clase control; seguridad por fila: no): Cada vez que una persona volvió a probar quién es para anotar su app de códigos o pedir ayuda con ella (RF-NEG-15): la sesión nueva que nació, la que se cerró, y si ya se usó. Vale unos minutos y una sola vez.
create table control.prueba_de_quien_es (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta que probó quién es.
  sesion_id uuid not null,  -- La sesión que nació al probarlo. Solo desde ella se usa la prueba: quien copió la de antes no la gasta.
  sesion_de_antes_id uuid not null,  -- La sesión que tenía, que se cerró en la misma operación.
  motivo text not null,  -- Para qué: preparar_app o pedir_ayuda. Una no sirve para lo otro.
  vence_en timestamp with time zone not null,  -- Hasta cuándo se puede usar, y hasta cuándo la app que se preparó con ella puede dar su primer código.
  gastada_en timestamp with time zone,  -- Cuándo se usó. Vacío si todavía no.
  app_id uuid,  -- La app que se preparó con ella.
  creado_en timestamp with time zone not null default now(),  -- Cuándo probó quién es. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la persona ya está en cuenta_id. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla prueba_de_quien_es_app_al_gastarla: CHECK (((app_id IS NULL) OR ((gastada_en IS NOT NULL) AND (motivo = 'preparar_app'::text))))
-- regla prueba_de_quien_es_app_fkey: FOREIGN KEY (app_id) REFERENCES control.segundo_paso(id) ON DELETE RESTRICT
-- regla prueba_de_quien_es_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla prueba_de_quien_es_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla prueba_de_quien_es_gastada_en_una_app: CHECK (((motivo <> 'preparar_app'::text) OR ((gastada_en IS NULL) = (app_id IS NULL))))
-- regla prueba_de_quien_es_motivo_valido: CHECK ((motivo = ANY (ARRAY['preparar_app'::text, 'pedir_ayuda'::text])))
-- regla prueba_de_quien_es_otra_sesion: CHECK ((sesion_id <> sesion_de_antes_id))
-- regla prueba_de_quien_es_pkey: PRIMARY KEY (id)
-- regla prueba_de_quien_es_sesion_de_antes_fkey: FOREIGN KEY (sesion_de_antes_id) REFERENCES control.sesion(id) ON DELETE RESTRICT
-- regla prueba_de_quien_es_sesion_fkey: FOREIGN KEY (sesion_id) REFERENCES control.sesion(id) ON DELETE RESTRICT
-- regla prueba_de_quien_es_una_por_sesion: UNIQUE (sesion_id)
CREATE INDEX prueba_de_quien_es_app ON control.prueba_de_quien_es USING btree (app_id);
CREATE INDEX prueba_de_quien_es_cuenta ON control.prueba_de_quien_es USING btree (cuenta_id);
CREATE UNIQUE INDEX prueba_de_quien_es_pkey ON control.prueba_de_quien_es USING btree (id);
CREATE INDEX prueba_de_quien_es_sesion_de_antes ON control.prueba_de_quien_es USING btree (sesion_de_antes_id);
CREATE UNIQUE INDEX prueba_de_quien_es_una_por_sesion ON control.prueba_de_quien_es USING btree (sesion_id);
CREATE TRIGGER cuidar_la_prueba BEFORE UPDATE ON control.prueba_de_quien_es FOR EACH ROW EXECUTE FUNCTION identidad.cuidar_la_prueba();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.prueba_de_quien_es FOR EACH ROW EXECUTE FUNCTION identidad.sellar_la_app();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.prueba_de_quien_es FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.prueba_de_quien_es FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre app_id: UPDATE
-- permisos de coddvisor_puertas_identidad sobre gastada_en: UPDATE

-- tabla control.reporte_contado_de_cuenta (clase control; seguridad por fila: no): Cada reporte con cuenta que llegó pasado el tope del aviso (RF-TAL-17): solo se contó en control.reportes_del_dia, y aquí queda su cuenta y su hora para que cuente en el tope de la cuenta (talento.reportes_por_cuenta_al_dia), y su op_id para no contarlo otra vez si se repite. Sin el aviso, sin el motivo y nunca la IP. Solo se anexa; lo único que cambia es la cuenta, que se vacía al olvidar a la persona o cuando ya pasó el día que cuenta.
create table control.reporte_contado_de_cuenta (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid (estadísticas 0),  -- [personal] La cuenta que reportó. Vacía si se olvidó a la persona o si ya pasó el día que cuenta para su tope. El equipo nunca la ve.
  reportado_en timestamp with time zone not null,  -- Cuándo reportó.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la puerta lo escribe sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió (solo al vaciar la cuenta). Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: se vacía como el sistema. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  op_id uuid  -- El número de la operación, que manda el cliente, para no contar otra vez el mismo pedido. No se vacía con la cuenta: repetido después de vaciarla (al olvidar a la persona, o a los dos días) es CV051 (RF-TAL-16). Vacío en lo anotado antes de 20270117140000.
);
-- regla reporte_contado_de_cuenta_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla reporte_contado_de_cuenta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla reporte_contado_de_cuenta_pkey: PRIMARY KEY (id)
CREATE INDEX reporte_contado_con_cuenta ON control.reporte_contado_de_cuenta USING btree (reportado_en) WHERE (cuenta_id IS NOT NULL);
CREATE UNIQUE INDEX reporte_contado_de_cuenta_pkey ON control.reporte_contado_de_cuenta USING btree (id);
CREATE INDEX reporte_contado_de_la_cuenta ON control.reporte_contado_de_cuenta USING btree (cuenta_id, reportado_en) WHERE (cuenta_id IS NOT NULL);
CREATE UNIQUE INDEX reporte_contado_de_un_pedido ON control.reporte_contado_de_cuenta USING btree (op_id) WHERE (op_id IS NOT NULL);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.reporte_contado_de_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.reporte_contado_de_cuenta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.reporte_contado_de_cuenta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_cuenta BEFORE UPDATE ON control.reporte_contado_de_cuenta FOR EACH ROW EXECUTE FUNCTION empleo.reporte_contado_solo_vacia_la_cuenta();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.reporte_de_aviso (clase control; seguridad por fila: no): Cada reporte de un aviso (RF-TAL-17): el motivo de la lista cerrada, de dónde vino y el caso de la cola al que se sumó. Nunca la IP ni un texto libre. Solo se anexa; lo único que cambia es la cuenta, que se vacía al olvidar a la persona. El equipo ve cuántos hubo por motivo, nunca quién reportó.
create table control.reporte_de_aviso (
  id uuid not null,  -- UUIDv7.
  op_id uuid not null,  -- El número de la operación, que manda quien reporta: repetirlo con lo mismo responde lo mismo y no suma otro reporte; con otros datos, CV051.
  aviso_publicado_id uuid not null,  -- El aviso público reportado.
  negocio_id uuid not null,  -- El negocio del aviso. No se llama tenant_id: esta tabla es del plano de control.
  revision_id uuid not null,  -- El caso de la cola del equipo al que se sumó.
  motivo_codigo text not null,  -- El motivo, de empleo.motivo_de_reporte.
  origen text not null,  -- De dónde vino: ficha (la ficha pública, con cuenta o sin ella) o postulacion (Mis postulaciones, decisión D5).
  numero_de_version integer not null,  -- La versión publicada del aviso que se reportó: si el aviso cambia de versión, un reporte después de desestimar abre un caso nuevo (D4).
  cuenta_id uuid (estadísticas 0),  -- [personal] La cuenta de quien reportó, si entró. Vacía si reportó sin entrar o si se olvidó a la persona. Cuenta el tope por cuenta (talento.reportes_por_cuenta_al_dia); el equipo nunca la ve.
  reportado_en timestamp with time zone not null,  -- Cuándo reportó.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la puerta lo escribe sin cuenta, para que nunca diga quién reportó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió (solo al vaciar la cuenta). Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: olvidar sella como el sistema. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla reporte_de_aviso_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla reporte_de_aviso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla reporte_de_aviso_origen_valido: CHECK ((origen = ANY (ARRAY['ficha'::text, 'postulacion'::text])))
-- regla reporte_de_aviso_pkey: PRIMARY KEY (id)
-- regla reporte_de_aviso_revision_fkey: FOREIGN KEY (revision_id) REFERENCES control.revision_del_equipo(id) ON DELETE RESTRICT
-- regla reporte_de_aviso_version_valida: CHECK ((numero_de_version >= 1))
CREATE INDEX reporte_de_aviso_de_la_cuenta ON control.reporte_de_aviso USING btree (cuenta_id, reportado_en) WHERE (cuenta_id IS NOT NULL);
CREATE INDEX reporte_de_aviso_del_aviso ON control.reporte_de_aviso USING btree (aviso_publicado_id, reportado_en);
CREATE INDEX reporte_de_aviso_del_caso ON control.reporte_de_aviso USING btree (revision_id, motivo_codigo);
CREATE INDEX reporte_de_aviso_del_caso_con_cuenta ON control.reporte_de_aviso USING btree (revision_id) WHERE (cuenta_id IS NOT NULL);
CREATE INDEX reporte_de_aviso_negocio ON control.reporte_de_aviso USING btree (negocio_id, aviso_publicado_id);
CREATE UNIQUE INDEX reporte_de_aviso_op_id_unico ON control.reporte_de_aviso USING btree (op_id);
CREATE UNIQUE INDEX reporte_de_aviso_pkey ON control.reporte_de_aviso USING btree (id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.reporte_de_aviso FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.reporte_de_aviso FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.reporte_de_aviso FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_vacia_la_cuenta BEFORE UPDATE ON control.reporte_de_aviso FOR EACH ROW EXECUTE FUNCTION empleo.reporte_solo_vacia_la_cuenta();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.reportes_del_dia (clase control; seguridad por fila: no): Los reportes de un aviso que llegaron pasado el tope del día (talento.reportes_por_aviso_al_dia, decisión D3): solo se cuentan por motivo, sin cuenta y sin fila propia, para que una avalancha no llene la base. Su motivo sigue subiendo la gravedad del caso. El equipo ve cuántos fueron. Si vino sin cuenta, su op_id no se guarda y repetirlo suma otra vez; con cuenta, queda en control.reporte_contado_de_cuenta y no suma otro (RF-TAL-17).
create table control.reportes_del_dia (
  revision_id uuid not null,  -- El caso al que se sumaron.
  fecha_local date not null,  -- El día, en la zona del local del aviso, en que llegaron. Antes de 20261228130000, el día UTC.
  aviso_publicado_id uuid not null,  -- El aviso reportado.
  motivo_codigo text not null,  -- El motivo, de empleo.motivo_de_reporte.
  de_mas integer not null,  -- Cuántos llegaron pasado el tope ese día.
  creado_en timestamp with time zone not null,  -- Cuándo llegó el primero de más. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: se escribe sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo llegó el último de más. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: se escribe sin cuenta. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla reportes_del_dia_de_mas_valido: CHECK ((de_mas >= 1))
-- regla reportes_del_dia_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla reportes_del_dia_pkey: PRIMARY KEY (revision_id, fecha_local, motivo_codigo)
-- regla reportes_del_dia_revision_fkey: FOREIGN KEY (revision_id) REFERENCES control.revision_del_equipo(id) ON DELETE RESTRICT
CREATE INDEX reportes_del_dia_aviso ON control.reportes_del_dia USING btree (aviso_publicado_id, fecha_local);
CREATE UNIQUE INDEX reportes_del_dia_pkey ON control.reportes_del_dia USING btree (revision_id, fecha_local, motivo_codigo);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.reportes_del_dia FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.reportes_del_dia FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.reportes_del_dia FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.respuesta_del_negocio (clase control; seguridad por fila: no): Cómo responde cada negocio a quienes postulan (RF-TAL-65): una fila por negocio, desde la primera vez que llega al mínimo de personas o que borra la dirección de sus locales. La cifra la pone solo el trabajo medir_respuestas, una vez al día, con fechas que Talento ya guarda; borrar la dirección la vacía. La leen el público y el negocio, cada uno por su puerta: la del público quita los números si el RUC no es de una empresa.
create table control.respuesta_del_negocio (
  negocio_id uuid not null,  -- El negocio.
  fecha_de_la_medida date not null,  -- De qué día es la cifra, en UTC: cuenta lo que cumplió sus días antes de que empezara. El trabajo no vuelve a escribir la de un día que ya midió.
  porcentaje smallint (estadísticas 0),  -- [personal] De cada cien postulaciones, cuántas recibieron su primera respuesta a tiempo, hacia abajo. Vacío si no llega al mínimo de personas. De un negocio con RUC de persona natural es un dato de su dueño, y no sale al público.
  dias smallint (estadísticas 0),  -- [personal] En cuántos días respondió, en promedio, desde 1. Vacío si no hay cifra o si nadie recibió respuesta. De un negocio con RUC de persona natural, no sale al público.
  es_rapida boolean not null default false (estadísticas 0),  -- [personal] Si gana «Responde rápido» (talento.respuesta_rapida_porcentaje y talento.respuesta_rapida_dias). Es lo único que el público lee de un negocio con RUC de persona natural.
  olvidado_en timestamp with time zone,  -- Cuándo se borró la dirección de sus locales (RF-TAL-16): lo que se postuló hasta entonces ya no cuenta. Vacío si no se borró.
  creado_en timestamp with time zone not null,  -- Cuándo se guardó por primera vez. Lo pone la base.
  creado_por uuid,  -- Vacío: la escriben el trabajo y borrar la dirección, los dos sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Vacío: la escriben el trabajo y borrar la dirección, los dos sin cuenta. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla respuesta_del_negocio_dias_validos: CHECK ((dias >= 1))
-- regla respuesta_del_negocio_entera: CHECK (
CASE
    WHEN (porcentaje IS NULL) THEN ((dias IS NULL) AND (NOT es_rapida))
    ELSE ((dias IS NOT NULL) OR ((porcentaje = 0) AND (NOT es_rapida)))
END)
-- regla respuesta_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla respuesta_del_negocio_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla respuesta_del_negocio_pkey: PRIMARY KEY (negocio_id)
-- regla respuesta_del_negocio_porcentaje_valido: CHECK (((porcentaje >= 0) AND (porcentaje <= 100)))
CREATE UNIQUE INDEX respuesta_del_negocio_pkey ON control.respuesta_del_negocio USING btree (negocio_id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.respuesta_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.respuesta_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.respuesta_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre dias: UPDATE
-- permisos de coddvisor_puertas_empleo sobre es_rapida: UPDATE
-- permisos de coddvisor_puertas_empleo sobre fecha_de_la_medida: UPDATE
-- permisos de coddvisor_puertas_empleo sobre olvidado_en: UPDATE
-- permisos de coddvisor_puertas_empleo sobre porcentaje: UPDATE

-- tabla control.revision_del_equipo (clase control; seguridad por fila: no): La cola del equipo de Coddvisor: el primer aviso de cada negocio espera aquí su lectura (RF-TAL-06, decisión D4), entra el negocio que cancela demasiadas entrevistas aceptadas (RF-TAL-14, decisión 2 del 7-dic-2026) y el aviso reportado (RF-TAL-17). Rechazar lleva un motivo de la lista cerrada. Un caso pendiente por negocio, aviso y motivo de entrada.
create table control.revision_del_equipo (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio del aviso.
  aviso_id uuid not null,  -- El aviso que espera (primer_aviso o aviso_retirado), el de la última entrevista cancelada (cancelaciones) o el reportado (reporte).
  motivo_de_entrada text not null,  -- Por qué entró a la cola: primer_aviso (espera su lectura), cancelaciones (el negocio canceló demasiadas entrevistas aceptadas; el aviso es el de la última) reporte (alguien reportó el aviso, RF-TAL-17; sus reportes están en control.reporte_de_aviso; el que se abre al volver a retirar un aviso después de restaurar una copia no tiene ninguno, R21) o aviso_retirado (el negocio vuelve a publicar un aviso que el equipo retiró por un reporte: espera su lectura como un primer aviso).
  situacion text not null default 'pendiente'::text,  -- pendiente, o cómo terminó, según su motivo de entrada: un primer aviso o un aviso retirado que vuelve, aprobada, rechazada (con su motivo) o cerrada_por_el_negocio (el negocio cerró el aviso mientras esperaba); un reporte, desestimada (el aviso sigue como estaba) o retirada_por_el_equipo (con su motivo); un caso de cancelaciones, revisada. Una regla ata cada palabra a su motivo de entrada. Su ciclo de vida, aparte de estado.
  motivo_codigo text,  -- El motivo del rechazo, de la lista cerrada. Vacío si no se rechazó.
  resuelto_por uuid,  -- La cuenta del equipo que la resolvió, o la de quien cerró el aviso en el negocio. Vacía mientras está por decidir. Un caso resuelto la tiene vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13): sigue diciendo qué y cuándo. Y también al restaurar una copia (R21): con el motivo retirado_al_restaurar, porque el aviso ya se había retirado y quién lo decidió se perdió con la copia, o si el aviso se cerró al volver a olvidar su local.
  resuelto_en timestamp with time zone,  -- Cuándo se resolvió.
  creado_en timestamp with time zone not null,  -- Cuándo entró a la cola. Lo pone la base.
  creado_por uuid,  -- Quién publicó el aviso. Vacío en un caso de reporte: nunca dice quién reportó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  gravedad smallint not null default 0,  -- La gravedad del motivo más grave de sus reportes (empleo.motivo_de_reporte.gravedad), que sube con cada reporte; cero en un caso sin reportes. La cola muestra primero el más grave (D1).
  numero_de_version_retirada integer  -- La versión de la cara pública del aviso cuando el equipo lo retiró, a la vista o ya cerrada (empleo.aviso_publicado.numero_de_version). El negocio ya no lee, responde ni escribe en las postulaciones a esa versión o a una anterior (RF-TAL-17). Llena si y solo si la situación es retirada_por_el_equipo.
);
-- regla revision_del_equipo_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla revision_del_equipo_al_restaurar_sin_quien: CHECK (((motivo_codigo IS DISTINCT FROM 'retirado_al_restaurar'::text) OR (resuelto_por IS NULL)))
-- regla revision_del_equipo_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla revision_del_equipo_entrada_valida: CHECK ((motivo_de_entrada = ANY (ARRAY['primer_aviso'::text, 'cancelaciones'::text, 'reporte'::text, 'aviso_retirado'::text])))
-- regla revision_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla revision_del_equipo_gravedad_valida: CHECK ((gravedad >= 0))
-- regla revision_del_equipo_palabra_de_su_entrada: CHECK (((situacion = 'pendiente'::text) OR ((motivo_de_entrada = ANY (ARRAY['primer_aviso'::text, 'aviso_retirado'::text])) AND (situacion = ANY (ARRAY['aprobada'::text, 'rechazada'::text, 'cerrada_por_el_negocio'::text]))) OR ((motivo_de_entrada = 'reporte'::text) AND (situacion = ANY (ARRAY['desestimada'::text, 'retirada_por_el_equipo'::text]))) OR ((motivo_de_entrada = 'cancelaciones'::text) AND (situacion = 'revisada'::text))))
-- regla revision_del_equipo_pkey: PRIMARY KEY (id)
-- regla revision_del_equipo_resolucion: CHECK ((((situacion = 'pendiente'::text) AND (resuelto_por IS NULL) AND (resuelto_en IS NULL) AND (motivo_codigo IS NULL)) OR ((situacion = ANY (ARRAY['aprobada'::text, 'desestimada'::text, 'revisada'::text, 'cerrada_por_el_negocio'::text])) AND (resuelto_en IS NOT NULL) AND (motivo_codigo IS NULL)) OR ((situacion = ANY (ARRAY['rechazada'::text, 'retirada_por_el_equipo'::text])) AND (resuelto_en IS NOT NULL) AND (motivo_codigo IS NOT NULL))))
-- regla revision_del_equipo_resuelto_por_fkey: FOREIGN KEY (resuelto_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla revision_del_equipo_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'aprobada'::text, 'rechazada'::text, 'cerrada_por_el_negocio'::text, 'desestimada'::text, 'retirada_por_el_equipo'::text, 'revisada'::text])))
-- regla revision_del_equipo_version_retirada: CHECK (((situacion = 'retirada_por_el_equipo'::text) = (numero_de_version_retirada IS NOT NULL)))
CREATE INDEX revision_del_equipo_aviso ON control.revision_del_equipo USING btree (negocio_id, aviso_id);
CREATE UNIQUE INDEX revision_del_equipo_cancelaciones_pendiente ON control.revision_del_equipo USING btree (negocio_id) WHERE ((motivo_de_entrada = 'cancelaciones'::text) AND (situacion = 'pendiente'::text) AND (estado = 'activo'::text));
CREATE INDEX revision_del_equipo_cancelaciones_resueltas ON control.revision_del_equipo USING btree (negocio_id, resuelto_en) WHERE ((motivo_de_entrada = 'cancelaciones'::text) AND (situacion <> 'pendiente'::text));
CREATE INDEX revision_del_equipo_cola_por_gravedad ON control.revision_del_equipo USING btree (gravedad DESC, creado_en, id) WHERE ((situacion = 'pendiente'::text) AND (estado = 'activo'::text));
CREATE INDEX revision_del_equipo_con_quien ON control.revision_del_equipo USING btree (resuelto_en) WHERE (resuelto_por IS NOT NULL);
CREATE UNIQUE INDEX revision_del_equipo_pkey ON control.revision_del_equipo USING btree (id);
CREATE UNIQUE INDEX revision_del_equipo_un_retiro_por_version ON control.revision_del_equipo USING btree (negocio_id, aviso_id, numero_de_version_retirada) WHERE (numero_de_version_retirada IS NOT NULL);
CREATE UNIQUE INDEX revision_del_equipo_una_pendiente_por_motivo ON control.revision_del_equipo USING btree (negocio_id, aviso_id, motivo_de_entrada) WHERE ((situacion = 'pendiente'::text) AND (estado = 'activo'::text));
CREATE TRIGGER acceso_retirado AFTER UPDATE OF situacion ON control.revision_del_equipo FOR EACH ROW WHEN (((new.situacion = 'retirada_por_el_equipo'::text) AND (old.situacion <> 'retirada_por_el_equipo'::text))) EXECUTE FUNCTION empleo.anotar_aviso_retirado();
CREATE TRIGGER acceso_retirado_al_nacer AFTER INSERT ON control.revision_del_equipo FOR EACH ROW WHEN ((new.situacion = 'retirada_por_el_equipo'::text)) EXECUTE FUNCTION empleo.anotar_aviso_retirado();
CREATE TRIGGER resolver_dice_quien BEFORE INSERT OR UPDATE ON control.revision_del_equipo FOR EACH ROW EXECUTE FUNCTION empleo.resolver_dice_quien();
CREATE TRIGGER retiro_sin_pendientes BEFORE UPDATE OF situacion, estado ON control.revision_del_equipo FOR EACH ROW WHEN ((new.motivo_de_entrada <> 'cancelaciones'::text)) EXECUTE FUNCTION empleo.retiro_sin_pendientes();
CREATE TRIGGER retiro_sin_pendientes_al_nacer BEFORE INSERT ON control.revision_del_equipo FOR EACH ROW WHEN ((new.motivo_de_entrada <> 'cancelaciones'::text)) EXECUTE FUNCTION empleo.retiro_sin_pendientes();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.revision_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.revision_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.revision_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla control.rol_del_equipo (clase control; seguridad por fila: no): Los roles del equipo de Coddvisor, con fecha. Un negocio no los ve ni los da: son del equipo y los cambia una migración que aprueba un administrador del repositorio.
create table control.rol_del_equipo (
  codigo text not null,  -- El código estable del rol: solo_cifras, revisor o administrador.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  orden smallint not null,  -- En qué orden se muestran.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo existe el rol, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  sistema text not null,  -- El sistema donde rige el rol. Los tres de hoy son de Talento.
  es_ofrecible_por_pedido boolean not null default false,  -- Si un pedido de acceso entre sistemas puede dar este rol. Administrador no: solo lo da el flujo revisado de un administrador del repositorio (sin cadenas).
  es_ofrecible_al_invitar boolean not null default false  -- Si quien administra puede dar este rol desde el panel, al invitar o al cambiar el de una persona (RF-TAL-52). Quien ya lo tenía lo conserva al devolverle el acceso.
);
-- regla rol_con_partes: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla rol_del_equipo_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla rol_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla rol_del_equipo_pkey: PRIMARY KEY (codigo)
-- regla rol_del_equipo_sistema_fkey: FOREIGN KEY (sistema) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla rol_del_equipo_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX rol_del_equipo_pkey ON control.rol_del_equipo USING btree (codigo);
CREATE INDEX rol_del_equipo_sistema ON control.rol_del_equipo USING btree (sistema);
CREATE TRIGGER espera_decisiones BEFORE UPDATE OF es_ofrecible_por_pedido, es_ofrecible_al_invitar, estado, sistema, vigente_desde, vigente_hasta ON control.rol_del_equipo FOR EACH ROW EXECUTE FUNCTION control.rol_del_equipo_espera_decisiones();
CREATE CONSTRAINT TRIGGER rol_con_partes AFTER INSERT ON control.rol_del_equipo DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION control.rol_con_partes();
CREATE TRIGGER rol_del_equipo_sin_cadenas BEFORE INSERT OR UPDATE OF es_ofrecible_por_pedido, sistema ON control.rol_del_equipo FOR EACH ROW EXECUTE FUNCTION control.rol_del_equipo_sin_cadenas();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.rol_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.rol_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre clave_de_texto: SELECT
-- permisos de coddvisor_puertas_identidad sobre codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre es_ofrecible_al_invitar: SELECT
-- permisos de coddvisor_puertas_identidad sobre es_ofrecible_por_pedido: SELECT
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre orden: SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT

-- tabla control.secreto_del_portero (clase control; seguridad por fila: no): El secreto con que la base firma el contexto de cada transacción. Lo crea la base al migrar, nunca sale de ella y nadie lo lee: solo las funciones del contexto.
create table control.secreto_del_portero (
  id uuid not null,  -- UUIDv7.
  valor text not null,  -- El secreto, al azar. Una sola fila activa.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se creó.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla secreto_del_portero_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla secreto_del_portero_pkey: PRIMARY KEY (id)
-- regla secreto_del_portero_valor_largo: CHECK ((length(valor) >= 64))
CREATE UNIQUE INDEX secreto_del_portero_pkey ON control.secreto_del_portero USING btree (id);
CREATE UNIQUE INDEX secreto_del_portero_uno ON control.secreto_del_portero USING btree ((true)) WHERE (estado = 'activo'::text);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.secreto_del_portero FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.secreto_del_portero FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_nucleo: SELECT

-- tabla control.segundo_paso (clase control; seguridad por fila: no): La app de códigos de cada cuenta que la anotó: obligatoria para el equipo de Coddvisor, y para lo que da acceso en un negocio (invitar, cambiar el rol, reactivar). Una recién anotada espera antes de dar accesos (RF-NEG-15). El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos. Una quitada pierde su secreto y no vuelve.
create table control.segundo_paso (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta de la app: del equipo de Coddvisor o de quien da accesos en un negocio.
  secreto_cifrado text (estadísticas 0),  -- [sensible] El secreto de la app de códigos, cifrado con la llave del servidor (AES-256-GCM). Nunca en claro. Vacío solo en una app quitada.
  situacion text not null default 'pendiente'::text,  -- pendiente (se anotó y falta confirmarlo con un código) o activo.
  ultimo_paso bigint not null default 0,  -- El último paso de 30 segundos que se usó: un código no sirve dos veces.
  intentos_fallidos smallint not null default 0,  -- Códigos equivocados seguidos desde el último bueno o el último bloqueo.
  bloqueado_hasta timestamp with time zone,  -- Hasta cuándo no se acepta ningún código, ni el bueno. Vacío si no está bloqueada.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: la dueña de la app ya está en cuenta_id. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: por dónde se quitó lo dice quitada_como. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  confirmada_en timestamp with time zone,  -- Cuándo dio su primer código correcto. Vacío mientras está pendiente. En una app anotada antes de que existiera la espera, cuándo se anotó.
  vale_desde timestamp with time zone,  -- Desde cuándo sirve para dar accesos. Se fija una sola vez, con las horas de espera de ese día. Vacío si la cuenta todavía no los da: se fija cuando pueda darlos.
  aviso_hasta timestamp with time zone,  -- Hasta cuándo se le avisa a la persona que se preparó esta app. Solo se alarga. Vacío en una app de antes: su aviso empieza la primera vez que la persona entra.
  quitada_en timestamp with time zone,  -- Cuándo se quitó. Vacío mientras está viva.
  quitada_como text  -- Por dónde se quitó: no_fui_yo o cambio_de_celular (la persona, durante la espera), no_fue_la_persona (otra persona del equipo dijo que no era suya), caso (el equipo resolvió su caso), administrador (el flujo del repositorio) o sin_primer_codigo (se descartó antes de confirmarse).
);
-- regla segundo_paso_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_confirmada_con_su_dia: CHECK (((situacion = 'activo'::text) = (confirmada_en IS NOT NULL)))
-- regla segundo_paso_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla segundo_paso_intentos_validos: CHECK ((intentos_fallidos >= 0))
-- regla segundo_paso_pkey: PRIMARY KEY (id)
-- regla segundo_paso_quitada_como_valida: CHECK ((quitada_como = ANY (ARRAY['no_fui_yo'::text, 'cambio_de_celular'::text, 'no_fue_la_persona'::text, 'caso'::text, 'administrador'::text, 'sin_primer_codigo'::text])))
-- regla segundo_paso_quitada_entera: CHECK ((((quitada_en IS NULL) = (estado = 'activo'::text)) AND ((quitada_en IS NULL) = (quitada_como IS NULL)) AND ((quitada_en IS NULL) = (secreto_cifrado IS NOT NULL))))
-- regla segundo_paso_secreto_presente: CHECK ((btrim(secreto_cifrado) <> ''::text))
-- regla segundo_paso_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'activo'::text])))
-- regla segundo_paso_ultimo_paso_valido: CHECK ((ultimo_paso >= 0))
-- regla segundo_paso_vale_despues_de_confirmada: CHECK (((vale_desde IS NULL) OR ((confirmada_en IS NOT NULL) AND (vale_desde >= confirmada_en))))
CREATE INDEX segundo_paso_de_la_cuenta ON control.segundo_paso USING btree (cuenta_id, quitada_en);
CREATE UNIQUE INDEX segundo_paso_pkey ON control.segundo_paso USING btree (id);
CREATE INDEX segundo_paso_quitada ON control.segundo_paso USING btree (quitada_en) WHERE (quitada_en IS NOT NULL);
CREATE UNIQUE INDEX segundo_paso_uno_por_cuenta ON control.segundo_paso USING btree (cuenta_id) WHERE (estado = 'activo'::text);
CREATE TRIGGER cuidar_la_app BEFORE UPDATE ON control.segundo_paso FOR EACH ROW EXECUTE FUNCTION identidad.cuidar_la_app();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.segundo_paso FOR EACH ROW EXECUTE FUNCTION identidad.sellar_la_app();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.segundo_paso FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.segundo_paso FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

-- tabla control.segundo_paso_dado (clase control; seguridad por fila: no): Cada vez que una cuenta dio su código en una sesión, y hasta cuándo vale. Solo se anexa.
create table control.segundo_paso_dado (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta.
  sesion_id uuid not null,  -- La sesión donde lo dio. En otra sesión no vale.
  vence_en timestamp with time zone not null,  -- Hasta cuándo vale.
  creado_en timestamp with time zone not null default now(),  -- Cuándo lo dio.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla segundo_paso_dado_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_dado_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla segundo_paso_dado_pkey: PRIMARY KEY (id)
-- regla segundo_paso_dado_sesion_fkey: FOREIGN KEY (sesion_id) REFERENCES control.sesion(id) ON DELETE RESTRICT
CREATE INDEX segundo_paso_dado_cuenta ON control.segundo_paso_dado USING btree (cuenta_id);
CREATE UNIQUE INDEX segundo_paso_dado_pkey ON control.segundo_paso_dado USING btree (id);
CREATE INDEX segundo_paso_dado_sesion ON control.segundo_paso_dado USING btree (sesion_id, vence_en);
CREATE TRIGGER inmutable BEFORE UPDATE ON control.segundo_paso_dado FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.segundo_paso_dado FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.segundo_paso_dado FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT
-- permisos de coddvisor_puertas_nucleo: SELECT

-- tabla control.sesion (clase control; seguridad por fila: no): Las sesiones. El token se guarda resumido (SHA-256): con la base en la mano no se abre una sesión. Cerrar una sesión es cambiar su estado.
create table control.sesion (
  id uuid not null,  -- UUIDv7 que crea el servidor.
  cuenta_id uuid not null,  -- La cuenta de la sesión.
  token_resumido text not null,  -- SHA-256 en hexadecimal del token de la cookie. Nunca el token en claro.
  vence_en timestamp with time zone not null,  -- Cuándo vence.
  negocio_activo_id uuid,  -- El negocio que la persona eligió. El portero revisa en cada pedido que su membresía siga vigente; esto solo dice cuál pidió.
  direccion_ip text,  -- Siempre vacía: la IP va en identidad.entrada_red, con plazo y fuera de esta tabla.
  agente text (estadísticas 0),  -- [personal] El navegador que abrió la sesión: liga un equipo a una persona.
  creado_en timestamp with time zone not null default now(),  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Quién la creó, si actuó una cuenta abierta por el portero. Vacío cuando escribe Better Auth. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.
  version integer not null default 1,  -- Sube en cada cambio. La pone la base.
  sistema_codigo text not null default 'talento'::text,  -- El sistema de la sesión: talento (la de antes de esta columna y la que no lo dice) o sistema. Cada aplicación ve solo las suyas, y ninguna cambia de sistema ni de cuenta (CV143). Una del sistema nace solo para quien trabaja en un negocio que lo tiene (CV142).
  ultimo_uso_en timestamp with time zone (estadísticas 0),  -- [personal] Cuándo la persona la usó por última vez, según lo que hizo y no lo que la pantalla actualizó sola. En una del sistema, nace con la sesión y lo cambian solo las puertas de identidad; Better Auth no puede. Vacío en Talento.
  medio text not null default 'web'::text,  -- Por dónde entró: web (el navegador; la de antes de esta columna y la que no lo dice) o app (la app del teléfono). Se dice al crearla y no cambia (CV143). La de la app no vence después de hoy más los días de identidad.dias_de_sesion_de_la_app, y cerrada no vuelve a abrirse: su estado es activo o eliminado, nunca inactivo.
  entro_con text  -- Cómo nació: google, codigo (un código al correo, en Talento) o contrasena (en el sistema de gestión). Las de antes de esta columna dicen google. Vacío: quien la creó no lo dijo, y no abre el panel del equipo. No cambia (CV143).
);
-- regla sesion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sesion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sesion_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sesion_de_la_app_sin_inactivo: CHECK (((medio <> 'app'::text) OR (estado <> 'inactivo'::text)))
-- regla sesion_entro_con_valido: CHECK ((entro_con = ANY (ARRAY['google'::text, 'codigo'::text, 'contrasena'::text])))
-- regla sesion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sesion_medio_valido: CHECK ((medio = ANY (ARRAY['web'::text, 'app'::text])))
-- regla sesion_negocio_activo_fkey: FOREIGN KEY (negocio_activo_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla sesion_pkey: PRIMARY KEY (id)
-- regla sesion_sin_ip: CHECK ((direccion_ip IS NULL))
-- regla sesion_sistema_fkey: FOREIGN KEY (sistema_codigo) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla sesion_token_es_resumen: CHECK ((token_resumido ~ '^[0-9a-f]{64}$'::text))
-- regla sesion_token_resumido_key: UNIQUE (token_resumido)
CREATE INDEX sesion_de_la_cuenta ON control.sesion USING btree (cuenta_id, actualizado_en);
CREATE UNIQUE INDEX sesion_pkey ON control.sesion USING btree (id);
CREATE UNIQUE INDEX sesion_token_resumido_key ON control.sesion USING btree (token_resumido);
CREATE INDEX sesion_vigente ON control.sesion USING btree (cuenta_id, vence_en) WHERE (estado <> 'eliminado'::text);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.sesion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sesion_del_sistema BEFORE INSERT OR UPDATE ON control.sesion FOR EACH ROW EXECUTE FUNCTION identidad.revisar_sesion_del_sistema();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.sesion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.sesion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_de_un_google_que_sigue BEFORE INSERT ON control.sesion FOR EACH ROW WHEN ((COALESCE(new.entro_con, 'google'::text) = 'google'::text)) EXECUTE FUNCTION identidad.sesion_de_un_google_que_sigue();
-- permisos de coddvisor_autenticacion: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad: UPDATE
-- permisos de coddvisor_autenticacion sobre actualizado_en: UPDATE
-- permisos de coddvisor_autenticacion sobre agente: UPDATE
-- permisos de coddvisor_autenticacion sobre direccion_ip: UPDATE
-- permisos de coddvisor_autenticacion sobre estado: UPDATE
-- permisos de coddvisor_autenticacion sobre negocio_activo_id: UPDATE
-- permisos de coddvisor_autenticacion sobre vence_en: UPDATE
-- permisos de coddvisor_puertas_identidad sobre actualizado_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre agente: SELECT
-- permisos de coddvisor_puertas_identidad sobre creado_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre cuenta_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre entro_con: SELECT
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre id: SELECT
-- permisos de coddvisor_puertas_identidad sobre medio: SELECT
-- permisos de coddvisor_puertas_identidad sobre negocio_activo_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema_codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre ultimo_uso_en: SELECT
-- permisos de coddvisor_puertas_identidad sobre vence_en: SELECT
-- permisos de coddvisor_puertas_nucleo sobre cuenta_id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre entro_con: SELECT
-- permisos de coddvisor_puertas_nucleo sobre estado: SELECT
-- permisos de coddvisor_puertas_nucleo sobre id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre vence_en: SELECT

-- tabla control.sistema_del_equipo (clase control; seguridad por fila: no): Los sistemas de Coddvisor donde una persona del equipo puede tener un rol: Talento y el sistema. Un sistema nuevo entra con una migración que aprueba un administrador del repositorio.
create table control.sistema_del_equipo (
  codigo text not null,  -- El código estable del sistema: talento o sistema.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  requiere_acceso boolean not null default true  -- Verdadero si en ese sistema entra solo quien trabaja en un negocio que lo tiene (control.sistema_del_negocio): el sistema, y todo sistema nuevo salvo que su migración diga lo contrario. Falso si basta con ser integrante del negocio: Talento.
);
-- regla sistema_del_equipo_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla sistema_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sistema_del_equipo_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX sistema_del_equipo_pkey ON control.sistema_del_equipo USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.sistema_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.sistema_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre requiere_acceso: SELECT
-- permisos de coddvisor_puertas_nucleo sobre codigo: SELECT
-- permisos de coddvisor_puertas_nucleo sobre estado: SELECT
-- permisos de coddvisor_puertas_nucleo sobre requiere_acceso: SELECT

-- tabla control.sistema_del_negocio (clase control; seguridad por fila: no): Qué negocio tiene qué sistema, desde cuándo y quién se lo dio (RF-NEG-01, decisión 1 del plan de «Entrar con Google»). El acceso es del negocio, no de la cuenta: sin una fila vigente, nadie entra a ese negocio en ese sistema. Dos períodos del mismo negocio y sistema no se cruzan. No es de ningún negocio porque lo da el equipo de Coddvisor; la aplicación no la lee: la leen el portero y las puertas de identidad.
create table control.sistema_del_negocio (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio. No se llama tenant_id: esta tabla es del plano de control.
  sistema_codigo text not null,  -- El sistema que tiene, del catálogo control.sistema_del_equipo.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo lo tiene.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluirlo. Vacío: sin fin.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Quién lo dio: la persona del equipo de Coddvisor que abrió el portero. Vacío cuando lo anota quien despliega, fuera del servidor. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez (al cerrar el período). Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla acortar_sesiones: TRIGGER DEFERRABLE INITIALLY DEFERRED
-- regla sistema_del_negocio_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sistema_del_negocio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla sistema_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla sistema_del_negocio_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla sistema_del_negocio_pkey: PRIMARY KEY (id)
-- regla sistema_del_negocio_sin_cruces: EXCLUDE USING gist (negocio_id WITH =, sistema_codigo WITH =, tstzrange(vigente_desde, vigente_hasta, '[)'::text) WITH &&) WHERE ((estado = 'activo'::text))
-- regla sistema_del_negocio_sistema_fkey: FOREIGN KEY (sistema_codigo) REFERENCES control.sistema_del_equipo(codigo) ON DELETE RESTRICT
-- regla sistema_del_negocio_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX sistema_del_negocio_pkey ON control.sistema_del_negocio USING btree (id);
CREATE INDEX sistema_del_negocio_sin_cruces ON control.sistema_del_negocio USING gist (negocio_id, sistema_codigo, tstzrange(vigente_desde, vigente_hasta, '[)'::text)) WHERE (estado = 'activo'::text);
CREATE INDEX sistema_del_negocio_sistema ON control.sistema_del_negocio USING btree (sistema_codigo);
CREATE CONSTRAINT TRIGGER acortar_sesiones AFTER INSERT OR UPDATE ON control.sistema_del_negocio DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION identidad.acortar_por_acceso();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.sistema_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.sistema_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.sistema_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_identidad sobre estado: SELECT
-- permisos de coddvisor_puertas_identidad sobre negocio_id: SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema_codigo: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_identidad sobre vigente_hasta: SELECT
-- permisos de coddvisor_puertas_nucleo sobre estado: SELECT
-- permisos de coddvisor_puertas_nucleo sobre negocio_id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre sistema_codigo: SELECT
-- permisos de coddvisor_puertas_nucleo sobre vigente_desde: SELECT
-- permisos de coddvisor_puertas_nucleo sobre vigente_hasta: SELECT

-- tabla control.verificacion (clase control; seguridad por fila: no): Las verificaciones de entrada con Google: una fila de un solo uso que vence a los 10 minutos. Usarla la deja eliminada.
create table control.verificacion (
  id uuid not null,  -- UUIDv7 que crea el servidor.
  identificador text not null,  -- El state de la entrada, resumido.
  valor text not null,  -- Lo que Better Auth guarda con el state, en claro: incluye el code_verifier de PKCE. Aceptado (identidad.md): sin el code del regreso de Google no sirve, se usa una vez y vence a los 10 minutos.
  vence_en timestamp with time zone not null,  -- Cuándo vence.
  creado_en timestamp with time zone not null default now(),  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null default now(),  -- Cuándo cambió por última vez. Lo pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  creado_por uuid,  -- Quién la creó, si actuó una cuenta abierta por el portero. Vacío cuando escribe Better Auth. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.
  version integer not null default 1  -- Sube en cada cambio. La pone la base.
);
-- regla verificacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla verificacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla verificacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla verificacion_pkey: PRIMARY KEY (id)
CREATE INDEX verificacion_identificador ON control.verificacion USING btree (identificador) WHERE (estado <> 'eliminado'::text);
CREATE UNIQUE INDEX verificacion_pkey ON control.verificacion USING btree (id);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.verificacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.verificacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.verificacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_autenticacion: INSERT, SELECT, UPDATE

-- tabla control.verificacion_negocio (clase control; seguridad por fila: no): Cada consulta del RUC de un negocio y lo que dijo. Sin DNI ni razón social: solo la situación y si es de una persona natural. La última manda. Solo se anexa.
create table control.verificacion_negocio (
  id uuid not null,  -- UUIDv7.
  negocio_id uuid not null,  -- El negocio. No se llama tenant_id: esta tabla es del plano de control.
  situacion text not null,  -- activo_y_habido, no_habido, de_baja o no_existe, según la consulta del paquete del país.
  es_persona_natural boolean not null,  -- Si el RUC es de una persona natural (RUC 10): lo público no muestra su nombre.
  fuente text not null,  -- De dónde salió la respuesta (la consulta del padrón, o la de prueba).
  consultado_en timestamp with time zone not null default now(),  -- Cuándo se hizo la consulta (lo dice el servidor, nunca en el futuro). Manda la más reciente, no la que llegó última.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  trabajo_id uuid  -- El trabajo de fondo que hizo la consulta (revisar_ruc), si la hizo uno: un trabajo que se reintenta no la anota dos veces. Vacío cuando la consulta la hizo el servidor al publicar.
);
-- regla verificacion_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla verificacion_negocio_fuente_presente: CHECK ((btrim(fuente) <> ''::text))
-- regla verificacion_negocio_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla verificacion_negocio_pkey: PRIMARY KEY (id)
-- regla verificacion_negocio_situacion_valida: CHECK ((situacion = ANY (ARRAY['activo_y_habido'::text, 'no_habido'::text, 'de_baja'::text, 'no_existe'::text])))
-- regla verificacion_negocio_trabajo_unico: UNIQUE (trabajo_id)
CREATE UNIQUE INDEX verificacion_negocio_pkey ON control.verificacion_negocio USING btree (id);
CREATE UNIQUE INDEX verificacion_negocio_trabajo_unico ON control.verificacion_negocio USING btree (trabajo_id);
CREATE INDEX verificacion_negocio_ultima ON control.verificacion_negocio USING btree (negocio_id, consultado_en DESC);
CREATE TRIGGER inmutable BEFORE UPDATE ON control.verificacion_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.verificacion_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.verificacion_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla control.version_del_caso (clase control; seguridad por fila: no): Qué versiones de su aviso tocaron los reportes de un caso (RF-TAL-17): la que estaba a la vista al reportar y, si reportó quien postuló, la que aceptó, cuando es otra. El texto está en empleo.aviso_version. Nunca dice quién reportó, cuántos ni a qué hora. Solo se anexa. La escribe empleo.anotar_reporte y la lee empleo.leer_caso; la aplicación no la lee.
create table control.version_del_caso (
  revision_id uuid not null,  -- El caso de la cola del equipo.
  numero_de_version integer not null,  -- El número de la versión del aviso (empleo.aviso_version.numero).
  papel text not null,  -- publicada: la que estaba a la vista, o la última que lo estuvo, cuando se reportó. aceptada: la que aceptó al postular quien reportó, si es otra.
  creado_en timestamp with time zone not null,  -- El día (UTC) en que se anotó, sin la hora: con ella se podría saber quién reportó. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: el caso no dice quién reportó, y una regla lo exige. Lo pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla version_del_caso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla version_del_caso_numero_valido: CHECK ((numero_de_version >= 1))
-- regla version_del_caso_papel_valido: CHECK ((papel = ANY (ARRAY['publicada'::text, 'aceptada'::text])))
-- regla version_del_caso_pkey: PRIMARY KEY (revision_id, numero_de_version, papel)
-- regla version_del_caso_revision_fkey: FOREIGN KEY (revision_id) REFERENCES control.revision_del_equipo(id) ON DELETE RESTRICT
-- regla version_del_caso_siempre_activa: CHECK ((estado = 'activo'::text))
-- regla version_del_caso_sin_hora: CHECK ((((creado_en AT TIME ZONE 'UTC'::text))::time without time zone = '00:00:00'::time without time zone))
-- regla version_del_caso_sin_quien: CHECK ((creado_por IS NULL))
CREATE UNIQUE INDEX version_del_caso_pkey ON control.version_del_caso USING btree (revision_id, numero_de_version, papel);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON control.version_del_caso FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON control.version_del_caso FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON control.version_del_caso FOR EACH ROW EXECUTE FUNCTION empleo.sellar_version_del_caso();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_empleo sobre numero_de_version: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre papel: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre revision_id: INSERT, SELECT

-- tabla control.visita_por_hora (clase control; seguridad por fila: no): Cuántas visitas tuvo Talento en cada hora del día del país, por tipo de página, origen y equipo (RF-TAL-24, R13). Solo suma: no guarda a quién, ni qué aviso, ni la hora exacta de una visita. La escribe empleo.anotar_visita y la lee empleo.cifras_de_talento.
create table control.visita_por_hora (
  pais_codigo text not null,  -- El país donde opera Talento, en ISO 3166-1 de dos letras. Su zona (pais.zona_horaria) dice el día y la hora.
  fecha_local date not null,  -- El día, en la zona del país.
  hora smallint not null,  -- La hora del día, de 0 a 23, en la zona del país.
  tipo_de_pagina_codigo text not null,  -- El tipo de página, de empleo.tipo_de_pagina. Nunca qué aviso.
  origen_codigo text not null,  -- De dónde llegó, de empleo.origen_de_visita.
  equipo text not null,  -- Desde qué equipo, de empleo.equipo_de_visita.
  entradas integer not null,  -- Cuántas visitas entraron en esa hora con esa combinación.
  creado_en timestamp with time zone not null,  -- La hora en que entró la primera, sin minutos: el instante de una visita no se guarda. Lo pone la base.
  creado_por uuid,  -- Siempre vacío: se escribe sin cuenta. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- La hora en que entró la última, sin minutos. Lo pone la base.
  actualizado_por uuid,  -- Siempre vacío: se escribe sin cuenta. Lo pone la base.
  version integer not null,  -- Sube en cada visita sumada. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla visita_por_hora_entradas_validas: CHECK ((entradas >= 1))
-- regla visita_por_hora_equipo_valido: CHECK ((equipo ~ '^[a-z][a-z_]*$'::text))
-- regla visita_por_hora_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla visita_por_hora_hora_valida: CHECK (((hora >= 0) AND (hora <= 23)))
-- regla visita_por_hora_origen_valido: CHECK ((origen_codigo ~ '^[a-z][a-z_]*$'::text))
-- regla visita_por_hora_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla visita_por_hora_pkey: PRIMARY KEY (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo)
-- regla visita_por_hora_tipo_valido: CHECK ((tipo_de_pagina_codigo ~ '^[a-z][a-z_]*$'::text))
CREATE UNIQUE INDEX visita_por_hora_pkey ON control.visita_por_hora USING btree (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.visita_por_hora FOR EACH ROW EXECUTE FUNCTION empleo.sellar_visita();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.visita_por_hora FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.visita_por_hora FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos: solo su dueño
-- permisos de coddvisor_puertas_empleo sobre entradas: INSERT, SELECT, UPDATE
-- permisos de coddvisor_puertas_empleo sobre equipo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre estado: SELECT
-- permisos de coddvisor_puertas_empleo sobre fecha_local: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre hora: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre origen_codigo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre pais_codigo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre tipo_de_pagina_codigo: INSERT, SELECT

-- Si a esa fila se le quitó alguna vez un acceso de ese tipo (RF-TAL-16): si control.acceso_retirado tiene una entrada con la huella de su id, anotada desde ese momento si se da uno. No dice que siga quitado: después pudo volver a tenerlo. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION control.acceso_ya_retirado(p_tipo text, p_fila uuid, p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from control.acceso_retirado a
                  where a.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_fila::text, 'UTF8')), 'hex')
                    and a.tipo = p_tipo
                    -- El id de una entrada es un UUIDv7: empieza con el milisegundo en que se anotó.
                    and (p_desde is null
                         or a.id >= pg_catalog.rpad(pg_catalog.lpad(pg_catalog.to_hex(
                              pg_catalog.floor(extract(epoch from p_desde) * 1000)::bigint), 12, '0'), 32, '0')::uuid))
$function$
;

-- Anota en control.acceso_retirado que una fila dejó de dar acceso (RF-TAL-16), por la huella de su id, cómo quedó y el día en UTC. Si la misma transacción ya anotó lo mismo, no lo anota otra vez. La llaman los disparadores de identidad, de control y de empleo, con el permiso de quien hizo el cambio. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo, coddvisor_puertas_identidad
CREATE OR REPLACE FUNCTION control.anotar_acceso_retirado(p_tipo text, p_fila uuid, p_como_quedo text, p_dia date)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_resumen text := pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_fila::text, 'UTF8')), 'hex');
begin
  -- now() es el comienzo de la transacción: una entrada igual con ese mismo
  -- creado_en la anotó ella. Así volver a olvidar, que anota antes de quitar el
  -- acceso, no deja dos; y dos bajas, en dos transacciones, sí dejan dos.
  if exists (select 1 from control.acceso_retirado a
              where a.resumen = v_resumen and a.tipo = p_tipo and a.como_quedo = p_como_quedo
                and a.creado_en = pg_catalog.now()) then
    return;
  end if;
  insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro)
    values (nucleo.uuid_nuevo(), p_tipo, v_resumen, p_como_quedo, p_dia);
end
$function$
;

-- El disparador de control.equipo_coddvisor que anota en control.acceso_retirado que un lugar del equipo de Coddvisor dejó de dar acceso (RF-TAL-16), con el día en UTC en que deja de valer: el de su vigente_hasta, que puede ser futuro, o el de hoy si sale de activo. Alargarlo, o tocar uno ya cerrado, no anota nada. Corre con el permiso de quien hizo el cambio: control no tiene rol de puertas.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.anotar_lugar_cerrado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Solo si daba acceso, o lo iba a dar, y deja de darlo o lo deja antes.
  if old.estado <> 'activo' or old.vigente_hasta <= pg_catalog.now() then
    return null;
  end if;
  if new.estado <> 'activo' then
    perform control.anotar_acceso_retirado('equipo', new.id, 'cerrado', (pg_catalog.now() at time zone 'UTC')::date);
  elsif new.vigente_hasta is not null and (old.vigente_hasta is null or new.vigente_hasta < old.vigente_hasta) then
    perform control.anotar_acceso_retirado('equipo', new.id, 'cerrado', (new.vigente_hasta at time zone 'UTC')::date);
  end if;
  return null;
end
$function$
;

-- Lo anotado en el historial del equipo dice quién lo hizo si fue en el panel, y solo entonces, y frena todo cambio que no sea vaciar a las personas y sus nombres pasados los años de retención (CV002; RF-TAL-52).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.cambio_solo_vacia_la_persona()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.origen = 'panel' and new.actor_id is null then
      raise exception 'Lo que se hace en el panel dice quién lo hizo' using errcode = '23502';
    end if;
    if new.origen <> 'panel' and new.actor_id is not null then
      raise exception 'El flujo revisado y la base corren sin una cuenta: no dicen que lo hizo una' using errcode = '23514';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - array['actor_id', 'cuenta_id', 'nombre_antes_id', 'nombre_despues_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
       = (pg_catalog.to_jsonb(old) - array['actor_id', 'cuenta_id', 'nombre_antes_id', 'nombre_despues_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
     and (new.actor_id is null or new.actor_id = old.actor_id)
     and (new.cuenta_id is null or new.cuenta_id = old.cuenta_id)
     and (new.nombre_antes_id is null or new.nombre_antes_id = old.nombre_antes_id)
     and (new.nombre_despues_id is null or new.nombre_despues_id = old.nombre_despues_id)
     and (new.actor_id, new.cuenta_id, new.nombre_antes_id, new.nombre_despues_id)
       is distinct from (old.actor_id, old.cuenta_id, old.nombre_antes_id, old.nombre_despues_id)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'El historial del equipo solo se anexa: lo único que cambia son las personas y sus nombres, que se vacían pasados los años de retención' using errcode = 'CV002';
end
$function$
;

-- Frena todo cambio de un correo de la bandeja que ya salió, falló o quedó sin efecto, y que uno pendiente cambie de invitación o de envío (CV002; RF-TAL-52): ninguno sale dos veces.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.envio_de_correo_sale_una_vez()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if old.situacion = 'pendiente'
     and (new.id, new.motivo, new.invitacion_id, new.numero_de_envio, new.estado)
       is not distinct from (old.id, old.motivo, old.invitacion_id, old.numero_de_envio, old.estado)
     and new.intentos >= old.intentos then
    return new;
  end if;
  raise exception 'Un correo de la bandeja sale de pendiente una sola vez y no cambia de invitación' using errcode = 'CV002';
end
$function$
;

-- Una persona del equipo activa tiene un rol activo del catálogo y de su sistema; un pedido solo da un rol que se ofrece por pedido, y el panel, uno que se ofrece al invitar o el que la persona ya tenía (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.equipo_con_rol_activo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_estado text;
  v_sistema text;
  v_por_pedido boolean;
  v_al_invitar boolean;
begin
  if new.estado <> 'activo' then
    return new;
  end if;
  if new.origen in ('pedido', 'panel') then
    -- El acceso por pedido y el del panel los escribe una puerta sin permiso de bloqueo sobre el catálogo: lee el
    -- rol sin candado de fila, y el candado de aviso por rol (compartido en la puerta, exclusivo en el catálogo)
    -- hace que el catálogo espere a esta transacción.
    select r.estado, r.sistema, r.es_ofrecible_por_pedido, r.es_ofrecible_al_invitar into v_estado, v_sistema, v_por_pedido, v_al_invitar
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo;
  else
    select r.estado, r.sistema into v_estado, v_sistema
      from control.rol_del_equipo r where r.codigo = new.rol_del_equipo for share;
  end if;
  if not found or v_estado <> 'activo' or v_sistema <> new.sistema then
    raise exception 'El rol % del equipo no está activo en el catálogo o no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
  end if;
  if new.origen = 'pedido' and not v_por_pedido then
    raise exception 'El rol % del equipo no se da por pedido de acceso', new.rol_del_equipo using errcode = '23514';
  end if;
  if new.origen = 'panel' and not v_al_invitar and not exists (
       select 1 from control.equipo_coddvisor e
       where e.id = new.viene_de_id and e.cuenta_id = new.cuenta_id and e.rol_del_equipo = new.rol_del_equipo) then
    raise exception 'El rol % del equipo no se da desde el panel', new.rol_del_equipo using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Un acceso por pedido solo entra mientras el pedido espera a la misma persona, en el sistema destino y con el rol dado; y no cambia de pedido, de persona ni de sistema (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.equipo_de_pedido_coherente()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_pedido record;
begin
  if tg_op = 'UPDATE' then
    if new.pedido_id is distinct from old.pedido_id or new.origen is distinct from old.origen
       or (old.pedido_id is not null and (new.cuenta_id is distinct from old.cuenta_id or new.sistema is distinct from old.sistema)) then
      raise exception 'Un acceso dado por pedido no cambia de pedido, de persona ni de sistema' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.origen = 'pedido' then
    select p.situacion, p.cuenta_id, p.sistema_destino, p.rol_dado into v_pedido
      from control.pedido_de_acceso p where p.id = new.pedido_id for share;
    if not found or v_pedido.situacion <> 'pendiente_persona' or v_pedido.cuenta_id <> new.cuenta_id
       or v_pedido.sistema_destino <> new.sistema or v_pedido.rol_dado is distinct from new.rol_del_equipo then
      raise exception 'El pedido no espera a esta persona en este sistema con este rol' using errcode = '23514';
    end if;
  end if;
  return new;
end
$function$
;

-- Un lugar dado desde el panel es de la persona, el sistema y el rol de su invitación, que todavía espera, o sigue al último lugar de la misma persona en ese sistema, ya terminado; y de dónde vino no cambia (23514, 23505). Con una cuenta abierta empieza en ese momento, y la invitación la acepta la propia persona (42501; RF-TAL-52).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.equipo_del_panel_coherente()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_anterior record;
begin
  if tg_op = 'UPDATE' then
    if (new.invitacion_id, new.viene_de_id) is distinct from (old.invitacion_id, old.viene_de_id)
       or (old.origen = 'panel' and (new.cuenta_id, new.sistema) is distinct from (old.cuenta_id, old.sistema)) then
      raise exception 'Un lugar dado desde el panel no cambia de invitación, de lugar anterior, de persona ni de sistema' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.origen <> 'panel' then
    return new;
  end if;
  -- Con una cuenta abierta empieza ahora, y una invitación la acepta la propia persona.
  if nucleo.cuenta_actual() is not null
     and (new.vigente_desde not between pg_catalog.now() and pg_catalog.clock_timestamp()
          or (new.invitacion_id is not null and new.cuenta_id <> nucleo.cuenta_actual())) then
    raise exception 'Un lugar dado desde el panel empieza en ese momento, y una invitación la acepta la persona invitada' using errcode = '42501';
  end if;
  if new.invitacion_id is not null then
    perform 1 from control.invitacion_al_equipo i
      join control.cuenta c on c.id = new.cuenta_id and c.correo = i.correo
      where i.id = new.invitacion_id and i.situacion = 'pendiente' and i.sistema = new.sistema
        and i.rol_del_equipo = new.rol_del_equipo and pg_catalog.clock_timestamp() < i.vence_en
      for share of i;
    if not found then
      raise exception 'La invitación no espera a esta persona en este sistema con este rol' using errcode = '23514';
    end if;
    return new;
  end if;
  -- El de una persona olvidada quedó eliminado: a ella no la sigue ninguno.
  select e.cuenta_id, e.sistema, e.vigente_desde, e.vigente_hasta into v_anterior
    from control.equipo_coddvisor e where e.id = new.viene_de_id and e.estado = 'activo' for share;
  if not found or v_anterior.cuenta_id <> new.cuenta_id or v_anterior.sistema <> new.sistema
     or v_anterior.vigente_hasta is null or v_anterior.vigente_hasta > new.vigente_desde then
    raise exception 'Un lugar del equipo sigue a otro de la misma persona y del mismo sistema, que ya terminó' using errcode = '23514';
  end if;
  -- Sigue al último, no a uno viejo.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = new.cuenta_id and e.sistema = new.sistema and e.estado = 'activo'
               and e.vigente_desde > v_anterior.vigente_desde) then
    raise exception 'Ese lugar del equipo ya no es el último de la persona' using errcode = '23505';
  end if;
  return new;
end
$function$
;

-- Una invitación al equipo nace con quien la hizo y un rol de su sistema, y se acepta antes de vencer, por alguien (23502, 23514). Frena todo cambio de una invitación al equipo que no sea enviarla otra vez o cerrarla mientras espera, o vaciar quién pasados los años de retención (CV002; RF-TAL-52).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.invitacion_al_equipo_sigue_su_ciclo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.invitada_por is null then
      raise exception 'Una invitación dice quién la hizo' using errcode = '23502';
    end if;
    if not exists (select 1 from control.rol_del_equipo r where r.codigo = new.rol_del_equipo and r.sistema = new.sistema) then
      raise exception 'El rol % no es del sistema %', new.rol_del_equipo, new.sistema using errcode = '23514';
    end if;
    return new;
  end if;
  -- Mientras espera: se envía otra vez (enlace, envío y plazo) o se cierra, vaciando a la persona.
  if old.situacion = 'pendiente' then
    if (new.id, new.sistema, new.rol_del_equipo, new.invitada_por, new.estado)
         is not distinct from (old.id, old.sistema, old.rol_del_equipo, old.invitada_por, old.estado)
       and (new.situacion <> 'pendiente' or (new.correo, new.nombre) is not distinct from (old.correo, old.nombre))
       -- Un enlace nuevo es un envío nuevo: quien mira el anterior lee que ya cambió.
       and new.numero_de_envio = old.numero_de_envio + (new.huella_del_enlace <> old.huella_del_enlace)::integer then
      if new.situacion = 'aceptada' and (new.aceptada_por is null or pg_catalog.clock_timestamp() >= old.vence_en) then
        raise exception 'Una invitación se acepta antes de vencer, y dice quién la aceptó' using errcode = '23514';
      end if;
      if new.situacion <> 'pendiente' then
        -- La hora la pone la base: desde ella se cuentan los años de retención.
        new.cerrada_en := pg_catalog.clock_timestamp();
      end if;
      return new;
    end if;
    raise exception 'Una invitación que espera solo se envía otra vez o se cierra' using errcode = 'CV002';
  end if;
  -- Cerrada: lo único que cambia es quién, que se vacía pasados los años de retención.
  if (pg_catalog.to_jsonb(new) - array['invitada_por', 'aceptada_por', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
       = (pg_catalog.to_jsonb(old) - array['invitada_por', 'aceptada_por', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'])
     and (new.invitada_por is null or new.invitada_por = old.invitada_por)
     and (new.aceptada_por is null or new.aceptada_por = old.aceptada_por)
     and old.cerrada_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Una invitación cerrada no vuelve a cambiar' using errcode = 'CV002';
end
$function$
;

-- Frena todo cambio de un nombre del equipo que no sea cerrarlo o vaciarlo (CV002; RF-TAL-52).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.nombre_del_equipo_solo_se_cierra()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (new.id, new.cuenta_id, new.vigente_desde, new.estado) is not distinct from (old.id, old.cuenta_id, old.vigente_desde, old.estado)
     and (new.nombre is null or new.nombre is not distinct from old.nombre)
     and (old.vigente_hasta is null or new.vigente_hasta is not distinct from old.vigente_hasta) then
    return new;
  end if;
  raise exception 'Un nombre del equipo no se corrige: se cierra y se anota otro' using errcode = 'CV002';
end
$function$
;

-- Las partes accesos y sumar_al_equipo no se dan a un rol que se ofrece por pedido (23514): sin cadenas.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.parte_accesos_sin_cadenas()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.parte in ('accesos', 'sumar_al_equipo') and new.estado = 'activo' and exists (
       select 1 from control.rol_del_equipo r where r.codigo = new.rol_codigo and r.es_ofrecible_por_pedido for share) then
    raise exception 'El rol % se ofrece por pedido: no puede llevar la parte %', new.rol_codigo, new.parte using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Una parte de un rol del equipo rige dentro de la vigencia del rol (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.parte_dentro_del_rol()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- Dos periodos activos de la misma parte del mismo rol del equipo no se cruzan (23P01).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.parte_sin_cruces()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
$function$
;

-- El ciclo del pedido de acceso: nace pendiente del destino, sigue un solo camino, lo decidido no cambia, el rol es de los que se ofrecen por pedido en el sistema destino, y un pedido aceptado nombra al acceso de la misma persona, sistema y rol (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.pedido_de_acceso_ciclo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_rol record;
  v_acceso record;
begin
  if tg_op = 'INSERT' then
    if new.situacion <> 'pendiente_destino' then
      raise exception 'Un pedido de acceso nace pendiente del destino' using errcode = '23514';
    end if;
  else
    if (new.cuenta_id, new.sistema_origen, new.sistema_destino, new.pedido_por, new.vence_en)
       is distinct from (old.cuenta_id, old.sistema_origen, old.sistema_destino, old.pedido_por, old.vence_en) then
      raise exception 'De un pedido de acceso no cambian quién, dónde ni cuándo vence' using errcode = '23514';
    end if;
    if (old.rol_dado is not null and new.rol_dado is distinct from old.rol_dado)
       or (old.decidio_por is not null and new.decidio_por is distinct from old.decidio_por)
       or (old.decidio_en is not null and new.decidio_en is distinct from old.decidio_en)
       or (old.persona_respondio_en is not null and new.persona_respondio_en is distinct from old.persona_respondio_en)
       or (old.rechazado_en is not null and new.rechazado_en is distinct from old.rechazado_en)
       or (old.acceso_id is not null and new.acceso_id is distinct from old.acceso_id) then
      raise exception 'Lo que ya se decidió en un pedido de acceso no cambia' using errcode = '23514';
    end if;
    if new.situacion <> old.situacion and not (
         (old.situacion = 'pendiente_destino' and new.situacion in ('pendiente_persona', 'rechazado_destino', 'vencido', 'cerrado'))
      or (old.situacion = 'pendiente_persona' and new.situacion in ('aceptado', 'rechazado_persona', 'vencido', 'cerrado'))
      or (old.situacion = 'aceptado' and new.situacion = 'cerrado')) then
      raise exception 'Un pedido de acceso no pasa de % a %', old.situacion, new.situacion using errcode = '23514';
    end if;
  end if;

  -- El rol que da el destino: de su sistema, activo y de los que se ofrecen por pedido.
  if new.rol_dado is not null and (tg_op = 'INSERT' or new.rol_dado is distinct from old.rol_dado) then
    select r.estado, r.sistema, r.es_ofrecible_por_pedido into v_rol
      from control.rol_del_equipo r where r.codigo = new.rol_dado;
    if not found or v_rol.estado <> 'activo' or v_rol.sistema <> new.sistema_destino or not v_rol.es_ofrecible_por_pedido then
      raise exception 'El rol % no se da por pedido en el sistema %', new.rol_dado, new.sistema_destino using errcode = '23514';
    end if;
  end if;
  -- El rol de origen solo informa, y es del sistema desde donde se pidió.
  if new.rol_de_origen is not null and (tg_op = 'INSERT' or new.rol_de_origen is distinct from old.rol_de_origen) then
    select r.sistema into v_rol from control.rol_del_equipo r where r.codigo = new.rol_de_origen;
    if not found or v_rol.sistema <> new.sistema_origen then
      raise exception 'El rol de origen % no es del sistema %', new.rol_de_origen, new.sistema_origen using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.situacion <> old.situacion then
    if new.situacion = 'aceptado' then
      -- El acceso que da el pedido existe y es de esta persona, de este sistema y de este rol.
      select e.cuenta_id, e.sistema, e.rol_del_equipo, e.origen, e.pedido_id into v_acceso
        from control.equipo_coddvisor e where e.id = new.acceso_id;
      if not found or v_acceso.origen <> 'pedido' or v_acceso.pedido_id is distinct from new.id
         or v_acceso.cuenta_id <> new.cuenta_id or v_acceso.sistema <> new.sistema_destino
         or v_acceso.rol_del_equipo is distinct from new.rol_dado then
        raise exception 'El acceso del pedido aceptado no es de esta persona, de este sistema y de este rol, o no nombra a este pedido' using errcode = '23514';
      end if;
    elsif old.situacion <> 'aceptado' and exists (select 1 from control.equipo_coddvisor e where e.pedido_id = new.id) then
      raise exception 'El pedido ya dio un acceso: no se puede cerrar sin aceptarlo' using errcode = '23514';
    end if;
  end if;
  return new;
end
$function$
;

-- Con una cuenta abierta nadie cambia el piso del equipo de Coddvisor ni su propio lugar, y un lugar ajeno solo se cierra, en ese momento (42501). El origen de una fila no cambia nunca (23514). Las migraciones y el flujo revisado corren sin cuenta abierta.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.proteger_el_piso()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if tg_op = 'UPDATE' and new.origen is distinct from old.origen then
    raise exception 'El origen de una fila del equipo no cambia' using errcode = '23514';
  end if;
  if v_cuenta is null then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if (tg_op = 'INSERT' and new.origen = 'piso') or (tg_op in ('UPDATE', 'DELETE') and old.origen = 'piso') then
    raise exception 'El piso del equipo solo cambia por migración o por el flujo revisado, no con una cuenta abierta' using errcode = '42501';
  end if;
  -- Aceptar una invitación o un pedido sí lo hace la propia persona: trae invitacion_id o pedido_id.
  if (tg_op in ('UPDATE', 'DELETE') and old.cuenta_id = v_cuenta)
     or (tg_op = 'INSERT' and new.viene_de_id is not null and new.cuenta_id = v_cuenta) then
    raise exception 'Nadie cambia su propio lugar en el equipo' using errcode = '42501';
  end if;
  -- Se cierra ahora: ni uno que ya terminó, ni con una fecha pasada, ni para más adelante.
  if tg_op = 'UPDATE' and (
       old.vigente_hasta <= pg_catalog.clock_timestamp()
       or new.vigente_hasta is null
       or new.vigente_hasta not between pg_catalog.now() and pg_catalog.clock_timestamp()
       or (pg_catalog.to_jsonb(new) - 'vigente_hasta') is distinct from (pg_catalog.to_jsonb(old) - 'vigente_hasta')) then
    raise exception 'Un lugar del equipo solo se cierra, y en ese momento: no se reabre, no se alarga ni cambia' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$function$
;

-- Un rol del equipo tiene al menos una parte al terminar la transacción (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.rol_con_partes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not exists (select 1 from control.parte_del_rol_del_equipo p where p.rol_codigo = new.codigo) then
    raise exception 'El rol % del equipo no tiene ninguna parte', new.codigo using errcode = '23514';
  end if;
  return null;
end
$function$
;

-- Antes de cambiar si un rol se ofrece por pedido, su estado, su sistema o su vigencia, toma el candado exclusivo de aviso de ese rol: espera a las decisiones de pedidos en curso, que toman el compartido (identidad.decidir_pedido). Si el rol deja de regir, cierra los pedidos que esperaban a la persona con ese rol.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.rol_del_equipo_espera_decisiones()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('identidad.equipo.rol|' || old.codigo, 0));
  -- Si el rol deja de regir, los pedidos que esperaban a la persona con ese rol se cierran: ya no se
  -- podrían cumplir, y quedarían sin salida hasta vencer (la persona aún puede rechazarlos).
  if not (new.es_ofrecible_por_pedido and new.estado = 'activo' and new.sistema = old.sistema
          and new.vigente_desde <= pg_catalog.now()
          and (new.vigente_hasta is null or pg_catalog.now() < new.vigente_hasta)) then
    update control.pedido_de_acceso set situacion = 'cerrado'
      where rol_dado = old.codigo and situacion = 'pendiente_persona';
  end if;
  return new;
end
$function$
;

-- Un rol del equipo que se ofrece por pedido no lleva las partes accesos ni sumar_al_equipo, y un rol con personas no cambia de sistema (23514).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.rol_del_equipo_sin_cadenas()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.es_ofrecible_por_pedido and exists (
       select 1 from control.parte_del_rol_del_equipo p
       where p.rol_codigo = new.codigo and p.parte in ('accesos', 'sumar_al_equipo') and p.estado = 'activo') then
    raise exception 'El rol % lleva una parte que da accesos: no se puede ofrecer por pedido', new.codigo using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.sistema is distinct from old.sistema and exists (
       select 1 from control.equipo_coddvisor e where e.rol_del_equipo = old.codigo) then
    raise exception 'El rol % lo tienen personas del equipo: no cambia de sistema', old.codigo using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Los sellos (BD-09) de una tabla del equipo de Coddvisor, sin decir quién: la persona vive solo en el historial, que se vacía pasados los años de retención.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.sellar_sin_quien()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- La hora del reloj, no la del comienzo: quien esperó un candado anota después de lo que esperó.
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.clock_timestamp();
    new.actualizado_en := new.creado_en;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.actualizado_en := pg_catalog.clock_timestamp();
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_por := null;
  return new;
end
$function$
;

-- Una persona del equipo tiene un solo rol vigente a la vez en cada sistema (23P01).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION control.un_rol_vigente_del_equipo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Un candado por persona, no por persona y sistema: dos transacciones que tocan los dos sistemas de la misma persona en orden contrario se interbloquearían.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('control.equipo_coddvisor|' || new.cuenta_id::text));
  if new.estado = 'activo' and exists (
       select 1 from control.equipo_coddvisor e
       where e.cuenta_id = new.cuenta_id and e.sistema = new.sistema and e.estado = 'activo' and e.id <> new.id
         and pg_catalog.tstzrange(e.vigente_desde, e.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'La persona del equipo ya tiene otro rol vigente en ese sistema y ese periodo' using errcode = '23P01';
  end if;
  return new;
end
$function$
;
