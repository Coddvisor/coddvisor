-- La foto del esquema control: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema control: El plano de control: cuentas, sesiones y lo que no es de ningún negocio. La aplicación no lo lee; Better Auth lee y escribe solo sus tablas, con coddvisor_autenticacion.
-- permisos del esquema: coddvisor_autenticacion: USAGE, coddvisor_puertas_identidad: USAGE, coddvisor_puertas_nucleo: USAGE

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
-- permisos de coddvisor_puertas_nucleo sobre estado: SELECT
-- permisos de coddvisor_puertas_nucleo sobre id: SELECT
-- permisos de coddvisor_puertas_nucleo sobre situacion: SELECT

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
CREATE TRIGGER equipo_con_rol_activo BEFORE INSERT OR UPDATE OF rol_del_equipo, sistema, origen, estado ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.equipo_con_rol_activo();
CREATE TRIGGER equipo_de_pedido_coherente BEFORE INSERT OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.equipo_de_pedido_coherente();
CREATE TRIGGER proteger_el_piso BEFORE INSERT OR DELETE OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.proteger_el_piso();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.sellar_sin_quien();
CREATE TRIGGER sin_borrar BEFORE DELETE ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON control.equipo_coddvisor FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER un_rol_vigente_del_equipo BEFORE INSERT OR UPDATE OF cuenta_id, sistema, vigente_desde, vigente_hasta, estado ON control.equipo_coddvisor FOR EACH ROW EXECUTE FUNCTION control.un_rol_vigente_del_equipo();
-- permisos: solo su dueño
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
-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE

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
-- permisos de coddvisor_puertas_identidad sobre decidio_en: UPDATE
-- permisos de coddvisor_puertas_identidad sobre decidio_por: UPDATE
-- permisos de coddvisor_puertas_identidad sobre id: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre pedido_por: INSERT
-- permisos de coddvisor_puertas_identidad sobre persona_respondio_en: UPDATE
-- permisos de coddvisor_puertas_identidad sobre rechazado_en: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre rol_dado: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre rol_de_origen: INSERT
-- permisos de coddvisor_puertas_identidad sobre sistema_destino: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre sistema_origen: INSERT, SELECT
-- permisos de coddvisor_puertas_identidad sobre situacion: SELECT, UPDATE
-- permisos de coddvisor_puertas_identidad sobre vence_en: INSERT, SELECT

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

-- tabla control.segundo_paso (clase control; seguridad por fila: no): La app de códigos de cada cuenta que la anotó: la pide el panel del equipo de Coddvisor, salvo las partes que se abren solo con la entrada, y lo que da acceso en un negocio (invitar, cambiar el rol, reactivar). El secreto lo cifra el servidor con su llave: con la base en la mano no se generan códigos.
create table control.segundo_paso (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid not null,  -- La cuenta de la persona del equipo.
  secreto_cifrado text not null (estadísticas 0),  -- [sensible] El secreto de la app de códigos, cifrado con la llave del servidor (AES-256-GCM). Nunca en claro.
  situacion text not null default 'pendiente'::text,  -- pendiente (se anotó y falta confirmarlo con un código) o activo.
  ultimo_paso bigint not null default 0,  -- El último paso de 30 segundos que se usó: un código no sirve dos veces.
  intentos_fallidos smallint not null default 0,  -- Códigos equivocados seguidos desde el último bueno o el último bloqueo.
  bloqueado_hasta timestamp with time zone,  -- Hasta cuándo no se acepta ningún código, ni el bueno. Vacío si no está bloqueada.
  creado_en timestamp with time zone not null,  -- Cuándo se anotó. Lo pone la base.
  creado_por uuid,  -- Quién lo anotó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla segundo_paso_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla segundo_paso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla segundo_paso_intentos_validos: CHECK ((intentos_fallidos >= 0))
-- regla segundo_paso_pkey: PRIMARY KEY (id)
-- regla segundo_paso_secreto_presente: CHECK ((btrim(secreto_cifrado) <> ''::text))
-- regla segundo_paso_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'activo'::text])))
-- regla segundo_paso_ultimo_paso_valido: CHECK ((ultimo_paso >= 0))
CREATE UNIQUE INDEX segundo_paso_pkey ON control.segundo_paso USING btree (id);
CREATE UNIQUE INDEX segundo_paso_uno_por_cuenta ON control.segundo_paso USING btree (cuenta_id) WHERE (estado = 'activo'::text);
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON control.segundo_paso FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_control();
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
