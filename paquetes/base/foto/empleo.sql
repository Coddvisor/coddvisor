-- La foto del esquema empleo: cómo queda después de todas las migraciones.
-- La escribe `pnpm foto`; no se ejecuta ni se edita (BD-15).

-- esquema empleo: El módulo empleo: los avisos de trabajo de Coddvisor Talento, sus postulaciones y la cola del equipo de Coddvisor. Usa nucleo, identidad y configuracion; nadie lo usa a él.
-- permisos del esquema: coddvisor_app: USAGE, coddvisor_libros: USAGE, coddvisor_olvidos: USAGE, coddvisor_padron: USAGE, coddvisor_puertas_empleo: USAGE, coddvisor_trabajos: USAGE

-- tabla empleo.asunto_de_mensaje (clase catalogo; seguridad por fila: no): La lista cerrada de asuntos para escribirle a Coddvisor (RF-TAL-47). Se cambia cambiando el requerimiento.
create table empleo.asunto_de_mensaje (
  codigo text not null,  -- El código estable del asunto.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo leen quien escribe y el equipo.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla asunto_de_mensaje_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla asunto_de_mensaje_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla asunto_de_mensaje_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX asunto_de_mensaje_pkey ON empleo.asunto_de_mensaje USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.asunto_de_mensaje FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.asunto_de_mensaje FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.aviso (clase custodia; seguridad por fila: forzada): El aviso de trabajo del negocio, en su local. Su cara pública es empleo.aviso_publicado, que escribe solo la puerta de publicar.
create table empleo.aviso (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7 que crea el servidor.
  establecimiento_id uuid not null,  -- El local donde se trabaja. De él salen el distrito público y la dirección, que solo se libera con la entrevista.
  oficio_codigo text not null,  -- El oficio, del catálogo.
  puesto text not null,  -- El nombre del puesto, como lo escribe el negocio.
  tareas text not null default ''::text,  -- Qué se hace en el puesto.
  requiere_experiencia boolean not null default false,  -- Si el aviso pide experiencia. Sin eso, «le faltó experiencia» no es un motivo válido (RF-TAL-12).
  situacion text not null default 'borrador'::text,  -- borrador, en_revision (espera al equipo de Coddvisor), publicado, pausado (el RUC dejó de estar activo y habido), rechazado (por el equipo) o cerrado. Su ciclo de vida, aparte de estado.
  motivo_del_equipo text,  -- El motivo con que el equipo lo rechazó, de la lista cerrada. Vacío si no lo rechazó.
  publicado_en timestamp with time zone,  -- Cuándo se publicó o renovó por última vez.
  vence_en timestamp with time zone,  -- Hasta cuándo se muestra en lo público. Lo vencido deja de mostrarse al leer, sin un trabajo que pueda fallar.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién lo creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla aviso_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_con_sus_fechas: CHECK (((situacion <> ALL (ARRAY['publicado'::text, 'pausado'::text])) OR ((publicado_en IS NOT NULL) AND (vence_en IS NOT NULL))))
-- regla aviso_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_establecimiento_fkey: FOREIGN KEY (tenant_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla aviso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla aviso_motivo_fkey: FOREIGN KEY (motivo_del_equipo) REFERENCES empleo.motivo_del_equipo(codigo) ON DELETE RESTRICT
-- regla aviso_oficio_fkey: FOREIGN KEY (oficio_codigo) REFERENCES empleo.oficio(codigo) ON DELETE RESTRICT
-- regla aviso_pkey: PRIMARY KEY (tenant_id, id)
-- regla aviso_puesto_presente: CHECK (((btrim(puesto) <> ''::text) AND (char_length(puesto) <= 120)))
-- regla aviso_rechazado_con_motivo: CHECK (((situacion <> 'rechazado'::text) OR (motivo_del_equipo IS NOT NULL)))
-- regla aviso_situacion_valida: CHECK ((situacion = ANY (ARRAY['borrador'::text, 'en_revision'::text, 'publicado'::text, 'pausado'::text, 'rechazado'::text, 'cerrado'::text])))
-- regla aviso_tareas_largo: CHECK ((char_length(tareas) <= 2000))
-- regla aviso_vigencia: CHECK (((vence_en IS NULL) OR ((publicado_en IS NOT NULL) AND (vence_en > publicado_en))))
CREATE INDEX aviso_establecimiento ON empleo.aviso USING btree (tenant_id, establecimiento_id);
CREATE INDEX aviso_oficio ON empleo.aviso USING btree (tenant_id, oficio_codigo);
CREATE UNIQUE INDEX aviso_pkey ON empleo.aviso USING btree (tenant_id, id);
CREATE INDEX aviso_situacion ON empleo.aviso USING btree (tenant_id, situacion) WHERE (estado = 'activo'::text);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON empleo.aviso FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.aviso FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.aviso FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.aviso FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.aviso_opcion (clase custodia; seguridad por fila: forzada): Cada opción de un aviso: su sueldo bruto, su unidad de pago, sus horas y sus días por semana y cuántas personas busca. En un borrador puede faltar algo; publicar lo exige todo (RF-TAL-03).
create table empleo.aviso_opcion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7 que crea el servidor.
  aviso_id uuid not null,  -- El aviso.
  orden smallint not null,  -- Su lugar en el aviso, desde 1.
  sueldo nucleo.importe,  -- [no personal] El sueldo bruto por unidad de pago que el negocio ofrece en esta opción. Es del puesto, no de una persona: el negocio lo fija antes de saber a quién contrata, y sale a la vista solo al publicar el aviso (un borrador, uno en revisión o uno rechazado no se muestra). Vacío en un borrador que no lo dice todavía. Lo que cobra una persona contratada no va aquí: es un dato sensible, sus ingresos, y va marcado así en su propia tabla.
  moneda_codigo text not null,  -- La moneda del sueldo: la del sueldo mínimo del país.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda.
  unidad_codigo text,  -- Cómo se paga, del catálogo. Vacío en un borrador.
  horas_por_semana smallint,  -- Cuántas horas por semana. Vacío en un borrador.
  personas smallint,  -- Cuántas personas busca con esta opción. Vacío en un borrador.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la creó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  dias_por_semana smallint  -- Cuántos días por semana se trabaja, de 1 a 7; las horas por semana caben en ellos. Vacío en un borrador.
);
-- regla aviso_opcion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_opcion_aviso_fkey: FOREIGN KEY (tenant_id, aviso_id) REFERENCES empleo.aviso(tenant_id, id) ON DELETE RESTRICT
-- regla aviso_opcion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_opcion_dias_validos: CHECK (((dias_por_semana >= 1) AND (dias_por_semana <= 7)))
-- regla aviso_opcion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla aviso_opcion_horas_caben_en_los_dias: CHECK (((horas_por_semana IS NULL) OR (dias_por_semana IS NULL) OR (horas_por_semana <= (24 * dias_por_semana))))
-- regla aviso_opcion_horas_validas: CHECK (((horas_por_semana IS NULL) OR ((horas_por_semana >= 1) AND (horas_por_semana <= 168))))
-- regla aviso_opcion_moneda_fkey: FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales) ON UPDATE RESTRICT ON DELETE RESTRICT
-- regla aviso_opcion_orden_valido: CHECK (((orden >= 1) AND (orden <= 20)))
-- regla aviso_opcion_personas_validas: CHECK (((personas IS NULL) OR ((personas >= 1) AND (personas <= 999))))
-- regla aviso_opcion_pkey: PRIMARY KEY (tenant_id, id)
-- regla aviso_opcion_sueldo_en_su_moneda: CHECK (((sueldo)::numeric = round((sueldo)::numeric, (moneda_decimales)::integer)))
-- regla aviso_opcion_sueldo_positivo: CHECK (((sueldo IS NULL) OR ((sueldo)::numeric > (0)::numeric)))
-- regla aviso_opcion_unidad_fkey: FOREIGN KEY (unidad_codigo) REFERENCES empleo.unidad_de_pago(codigo) ON DELETE RESTRICT
CREATE INDEX aviso_opcion_aviso ON empleo.aviso_opcion USING btree (tenant_id, aviso_id);
CREATE UNIQUE INDEX aviso_opcion_orden_unico ON empleo.aviso_opcion USING btree (tenant_id, aviso_id, orden) WHERE (estado = 'activo'::text);
CREATE UNIQUE INDEX aviso_opcion_pkey ON empleo.aviso_opcion USING btree (tenant_id, id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON empleo.aviso_opcion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.aviso_opcion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.aviso_opcion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.aviso_opcion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.aviso_publicado (clase comun; seguridad por fila: no): La cara pública de un aviso, que se ve sin entrar. No guarda la dirección exacta ni el negocio que lo publica: solo su nombre público, vacío en un RUC de persona natural. Su id es el del aviso.
create table empleo.aviso_publicado (
  id uuid not null,  -- El id del aviso. A este id apunta la postulación.
  pais_codigo text not null,  -- El país del negocio.
  distrito text not null (estadísticas 0),  -- [personal] El distrito del local, por nombre, copia del local. Nunca la dirección.
  oficio_codigo text not null,  -- El oficio.
  puesto text not null,  -- El nombre del puesto.
  tareas text not null,  -- Qué se hace en el puesto.
  requiere_experiencia boolean not null,  -- Si el aviso pide experiencia.
  nombre_publico text (estadísticas 0),  -- [personal] El nombre del negocio, copia de nucleo.tenant, solo para la ficha. Vacío si el RUC es de una persona natural: no se muestra su nombre (RF-TAL-04).
  tiene_ruc_activo_y_habido boolean not null,  -- La insignia «RUC activo y habido», sin el número.
  numero_de_version integer not null,  -- La versión publicada del aviso (empleo.aviso_version.numero): la que acepta quien postula.
  situacion text not null,  -- visible, pausado (el RUC dejó de estar activo y habido) o cerrado. Solo lo visible y no vencido se muestra.
  publicado_en timestamp with time zone not null,  -- Cuándo se publicó o renovó por última vez.
  vence_en timestamp with time zone not null,  -- Hasta cuándo se muestra.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién lo publicó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  vaciado_en timestamp with time zone,  -- Cuándo el trabajo anonimizar_vencidos terminó de vaciar sus postulaciones (RF-TAL-20). Vacío mientras quede algo por vaciar; volver a publicar lo deja vacío otra vez.
  corregir_hasta timestamp with time zone,  -- Hasta cuándo el negocio puede volver a publicar sin gastar el aviso que cerró para corregir (RF-TAL-23): el cierre más los días de talento.dias_para_corregir, nunca después de vence_en. Vacío en cualquier otro caso: solo existe con la cara pública cerrada. Pasado el plazo, quien esperaba lee que el negocio cerró el aviso, sin un trabajo que pueda fallar.
  razon_social text (estadísticas 0),  -- [personal] La razón social de la empresa en la consulta de su país, copia de nucleo.empresa, solo para la ficha. Vacía si el RUC es de una persona natural o si todavía no se leyó (RF-TAL-04).
  cerrado_en timestamp with time zone,  -- Cuándo se cerró la cara pública. Llena si y solo si está cerrada. La pone la base al cerrarse y no cambia mientras siga cerrada, aunque el negocio la cierre otra vez o el equipo la retire; volver a publicar la deja vacía. Desde ella, o desde vence_en si venció antes, cuenta el plazo para vaciar sus postulaciones (RF-TAL-20).
  giro_codigo text,  -- A qué se dedica el negocio, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo o si eligió una opción que no se muestra («Otro»).
  desde_anio smallint,  -- Desde qué año trabaja el negocio, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo.
  tamano_codigo text,  -- Cuántas personas trabajan en el negocio, en rangos, copia de su ficha, solo para la página del aviso. Vacío si no lo dijo.
  frase text (estadísticas 0)  -- [personal] La frase que cuenta cómo es el negocio, copia de la vigente en su ficha, solo para la página del aviso. Vacía si no la escribió, si el RUC es de una persona natural (RF-TAL-04) y en todo aviso cerrado. La que espera al equipo nunca llega aquí.
);
-- regla aviso_publicado_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_publicado_cerrado_con_fecha: CHECK (((situacion = 'cerrado'::text) = (cerrado_en IS NOT NULL)))
-- regla aviso_publicado_corregir_antes_de_vencer: CHECK (((corregir_hasta IS NULL) OR (corregir_hasta <= vence_en)))
-- regla aviso_publicado_corregir_despues_de_publicar: CHECK (((corregir_hasta IS NULL) OR (corregir_hasta > publicado_en)))
-- regla aviso_publicado_corregir_solo_cerrado: CHECK (((corregir_hasta IS NULL) OR (situacion = 'cerrado'::text)))
-- regla aviso_publicado_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_publicado_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla aviso_publicado_frase_con_su_nombre: CHECK (((frase IS NULL) OR ((nombre_publico IS NOT NULL) AND (situacion <> 'cerrado'::text))))
-- regla aviso_publicado_giro_fkey: FOREIGN KEY (giro_codigo) REFERENCES empleo.giro_del_negocio(codigo) ON DELETE RESTRICT
-- regla aviso_publicado_oficio_fkey: FOREIGN KEY (oficio_codigo) REFERENCES empleo.oficio(codigo) ON DELETE RESTRICT
-- regla aviso_publicado_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla aviso_publicado_pkey: PRIMARY KEY (id)
-- regla aviso_publicado_situacion_valida: CHECK ((situacion = ANY (ARRAY['visible'::text, 'pausado'::text, 'cerrado'::text])))
-- regla aviso_publicado_tamano_fkey: FOREIGN KEY (tamano_codigo) REFERENCES empleo.tamano_del_negocio(codigo) ON DELETE RESTRICT
CREATE INDEX aviso_publicado_cerrado ON empleo.aviso_publicado USING btree (cerrado_en) WHERE ((situacion = 'cerrado'::text) AND (vaciado_en IS NULL));
CREATE INDEX aviso_publicado_lista ON empleo.aviso_publicado USING btree (publicado_en DESC, id DESC) WHERE ((situacion = 'visible'::text) AND (estado = 'activo'::text));
CREATE INDEX aviso_publicado_oficio ON empleo.aviso_publicado USING btree (oficio_codigo);
CREATE UNIQUE INDEX aviso_publicado_pkey ON empleo.aviso_publicado USING btree (id);
CREATE INDEX aviso_publicado_por_vaciar ON empleo.aviso_publicado USING btree (vence_en) WHERE (vaciado_en IS NULL);
CREATE INDEX aviso_publicado_vence ON empleo.aviso_publicado USING btree (vence_en);
CREATE TRIGGER cerrado_en_al_cambiar BEFORE UPDATE OF situacion, cerrado_en ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION empleo.poner_cuando_se_cerro();
CREATE TRIGGER cerrado_en_al_nacer BEFORE INSERT ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION empleo.poner_cuando_se_cerro();
CREATE TRIGGER direccion AFTER INSERT ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION empleo.direccion_al_publicar();
CREATE TRIGGER ficha BEFORE INSERT OR UPDATE OF situacion, publicado_en ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION empleo.ficha_al_publicar();
CREATE TRIGGER identidad BEFORE UPDATE OF id ON empleo.aviso_publicado FOR EACH ROW WHEN ((old.id IS DISTINCT FROM new.id)) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER retirado_no_vuelve BEFORE UPDATE OF situacion, corregir_hasta, numero_de_version ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION empleo.retirado_no_vuelve();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.aviso_publicado FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.aviso_publicado FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.aviso_version (clase libro; seguridad por fila: forzada): Cada versión publicada de un aviso, tal como salió: lo que acepta la persona al postular. Libro: solo se anexa.
create table empleo.aviso_version (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  aviso_id uuid not null,  -- El aviso.
  numero integer not null,  -- El número de la versión en ese aviso, desde 1.
  contenido jsonb not null,  -- El puesto, las tareas y las opciones como se publicaron. Los sueldos van como texto exacto, nunca como número con coma flotante.
  creado_en timestamp with time zone not null,  -- Cuándo se publicó. Lo pone la base.
  creado_por uuid,  -- Quién la publicó. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla aviso_version_aviso_fkey: FOREIGN KEY (tenant_id, aviso_id) REFERENCES empleo.aviso(tenant_id, id) ON DELETE RESTRICT
-- regla aviso_version_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla aviso_version_estado_valido: CHECK ((estado = 'activo'::text))
-- regla aviso_version_numero_valido: CHECK ((numero >= 1))
-- regla aviso_version_pkey: PRIMARY KEY (tenant_id, id)
CREATE UNIQUE INDEX aviso_version_numero_unico ON empleo.aviso_version USING btree (tenant_id, aviso_id, numero);
CREATE UNIQUE INDEX aviso_version_pkey ON empleo.aviso_version USING btree (tenant_id, id);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON empleo.aviso_version FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON empleo.aviso_version FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON empleo.aviso_version FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla empleo.bloqueo (clase persona; seguridad por fila: forzada): La persona bloqueó a un negocio (RF-TAL-13, decisión 4 del 7-dic-2026): desde entonces el negocio no ve sus postulaciones, no le escribe ni le propone entrevistas (CV064, como si se hubiera retirado), y su entrevista vigente con él quedó cancelada por ella. Uno vigente por persona y negocio. Desbloquear y reportar al negocio (RF-TAL-17) llegan después.
create table empleo.bloqueo (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta de quien bloqueó. Vacía al olvidarla.
  negocio_id uuid not null,  -- El negocio bloqueado: el dueño del aviso de la postulación desde la que bloqueó.
  postulacion_id uuid,  -- La postulación desde la que bloqueó. Vacía cuando esa postulación se vació (empleo.vaciar_postulacion): el bloqueo sigue valiendo para la persona y el negocio.
  bloqueado_en timestamp with time zone not null,  -- Cuándo bloqueó.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla bloqueo_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla bloqueo_cuenta_presente: CHECK (((olvidado_en IS NOT NULL) OR (cuenta_id IS NOT NULL)))
-- regla bloqueo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla bloqueo_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla bloqueo_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla bloqueo_olvido: CHECK (((olvidado_en IS NULL) OR (cuenta_id IS NULL)))
-- regla bloqueo_pkey: PRIMARY KEY (id)
-- regla bloqueo_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
CREATE INDEX bloqueo_cuenta ON empleo.bloqueo USING btree (cuenta_id);
CREATE INDEX bloqueo_negocio ON empleo.bloqueo USING btree (negocio_id);
CREATE UNIQUE INDEX bloqueo_pkey ON empleo.bloqueo USING btree (id);
CREATE INDEX bloqueo_postulacion ON empleo.bloqueo USING btree (postulacion_id);
CREATE UNIQUE INDEX bloqueo_uno_vigente ON empleo.bloqueo USING btree (cuenta_id, negocio_id) WHERE ((estado = 'activo'::text) AND (cuenta_id IS NOT NULL));
CREATE TRIGGER acceso_retirado AFTER INSERT ON empleo.bloqueo FOR EACH ROW EXECUTE FUNCTION empleo.anotar_bloqueo();
CREATE TRIGGER cuenta_de_su_postulacion BEFORE INSERT ON empleo.bloqueo FOR EACH ROW EXECUTE FUNCTION empleo.revisar_bloqueo_de_su_postulacion();
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, postulacion_id ON empleo.bloqueo FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR ((new.postulacion_id IS NOT NULL) AND (old.postulacion_id IS DISTINCT FROM new.postulacion_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.bloqueo FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.bloqueo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.bloqueo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.celular_visto (clase persona; seguridad por fila: forzada): Cada vez que el negocio vio el celular de una postulación (RF-TAL-11, decisión 2 del 7-dic-2026): la persona lo ve en Mis postulaciones. Una fila por vez, no una por día. Qué integrante lo vio no va aquí, donde la persona lee: queda en control.postulacion_vista y en empleo.operacion del negocio. La escribe solo empleo.contacto_de_postulacion.
create table empleo.celular_visto (
  id uuid not null,  -- UUIDv7.
  postulacion_id uuid not null,  -- La postulación cuyo celular se vio.
  cuenta_id uuid,  -- La cuenta de quien postuló (no la de quien lo vio): así la persona lo ve. Vacía al olvidarla.
  visto_en timestamp with time zone not null,  -- Cuándo lo vio el negocio.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  negocio_id uuid not null  -- El negocio de la postulación: lo pone la base desde ella y no cambia.
);
-- regla celular_visto_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla celular_visto_cuenta_presente: CHECK (((olvidado_en IS NOT NULL) OR (cuenta_id IS NOT NULL)))
-- regla celular_visto_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla celular_visto_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla celular_visto_olvido: CHECK (((olvidado_en IS NULL) OR (cuenta_id IS NULL)))
-- regla celular_visto_pkey: PRIMARY KEY (id)
-- regla celular_visto_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
CREATE INDEX celular_visto_cuenta ON empleo.celular_visto USING btree (cuenta_id);
CREATE INDEX celular_visto_de_la_postulacion ON empleo.celular_visto USING btree (postulacion_id, visto_en);
CREATE UNIQUE INDEX celular_visto_pkey ON empleo.celular_visto USING btree (id);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, postulacion_id ON empleo.celular_visto FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR (old.postulacion_id IS DISTINCT FROM new.postulacion_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.celular_visto FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_su_postulacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.celular_visto FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.celular_visto FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.celular_visto FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_anota (insert) para coddvisor_puertas_empleo revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.consentimiento_version (clase catalogo; seguridad por fila: no): Cada versión del texto de consentimiento que acepta la persona al postular. Rige la de número más alto ya vigente.
create table empleo.consentimiento_version (
  numero integer not null,  -- El número de la versión, desde 1.
  clave_de_texto text not null,  -- La clave del texto en el catálogo de textos.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo se pide.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  incluye_lo_elegido boolean not null default false  -- Si su texto dice que el negocio verá lo que la persona elige de las listas (estudios, experiencia, trabajos, horarios, jornadas, distritos, si puede empezar ya y lo que sabe hacer; RF-TAL-53). Si no lo dice, la copia no lo lleva.
);
-- regla consentimiento_version_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla consentimiento_version_numero_valido: CHECK ((numero >= 1))
-- regla consentimiento_version_pkey: PRIMARY KEY (numero)
CREATE UNIQUE INDEX consentimiento_version_pkey ON empleo.consentimiento_version USING btree (numero);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.consentimiento_version FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.consentimiento_version FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.direccion_de_aviso (clase comun; seguridad por fila: no): La dirección que se lee de cada aviso publicado, /aviso/<palabras>-<código> (RF-TAL-31). Se busca solo por el código; las palabras son para leerla. Nace con el aviso. El código no cambia nunca; las palabras se vacían una vez, cuando se borra la dirección del local (R21, RF-TAL-16), y el enlace sigue abriendo.
create table empleo.direccion_de_aviso (
  id uuid not null,  -- El id del aviso publicado.
  codigo text not null,  -- 6 letras y cifras al azar, sin 0, o, 1, l ni i.
  palabras text not null (estadísticas 0),  -- [personal] El puesto y el distrito del primer día en que se publicó, solo lo que puede viajar; si el puesto no puede, el oficio. Se vacían cuando se borra la dirección del local.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién publicó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién lo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla direccion_de_aviso_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla direccion_de_aviso_aviso_fkey: FOREIGN KEY (id) REFERENCES empleo.aviso_publicado(id) ON DELETE RESTRICT
-- regla direccion_de_aviso_codigo_unico: UNIQUE (codigo)
-- regla direccion_de_aviso_codigo_valido: CHECK ((codigo ~ '^[2-9a-hjkmnp-z]{6}$'::text))
-- regla direccion_de_aviso_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla direccion_de_aviso_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla direccion_de_aviso_palabras_validas: CHECK ((palabras ~ '^([a-z0-9]+(-[a-z0-9]+)*)?$'::text))
-- regla direccion_de_aviso_pkey: PRIMARY KEY (id)
CREATE UNIQUE INDEX direccion_de_aviso_codigo_unico ON empleo.direccion_de_aviso USING btree (codigo);
CREATE UNIQUE INDEX direccion_de_aviso_pkey ON empleo.direccion_de_aviso USING btree (id);
CREATE TRIGGER identidad BEFORE UPDATE OF id ON empleo.direccion_de_aviso FOR EACH ROW WHEN ((old.id IS DISTINCT FROM new.id)) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.direccion_de_aviso FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER solo_pierde_palabras BEFORE UPDATE ON empleo.direccion_de_aviso FOR EACH ROW EXECUTE FUNCTION empleo.direccion_solo_pierde_palabras();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo sobre palabras: UPDATE

-- tabla empleo.entrevista (clase persona; seguridad por fila: forzada): Las entrevistas de una postulación (RF-TAL-14): el negocio la propone desde Me interesa, en el local del aviso o por llamada, y la persona la acepta o la cancela. Una sola vigente (propuesta o aceptada) por postulación: entrevista_una_vigente. Aceptada, libera el celular al negocio hasta talento.horas_celular_despues horas después, y la dirección a la persona si es en el local (RF-TAL-11). La escriben solo las puertas de empleo. Qué integrante la propuso o la canceló no va aquí, donde la persona lee: queda en empleo.operacion del negocio (creado_por y resultado_id).
create table empleo.entrevista (
  id uuid not null,  -- UUIDv7.
  postulacion_id uuid not null,  -- La postulación.
  cuenta_id uuid,  -- La cuenta de quien postuló (no la de quien la propuso): así la persona la ve. Vacía al olvidarla.
  inicia_en timestamp with time zone not null,  -- El día y la hora de la entrevista, en el huso de su local (establecimiento_id).
  situacion text not null default 'propuesta'::text,  -- propuesta, aceptada, realizada (aceptada y su hora ya pasó: se anota al proponer la siguiente), cancelada u olvidada. Su ciclo de vida, aparte de estado.
  lado_que_cancelo text,  -- Quién la canceló: persona, negocio o coddvisor (el equipo retiró el aviso, RF-TAL-17). Vacío mientras está vigente.
  propuesta_en timestamp with time zone not null,  -- Cuándo la propuso el negocio.
  aceptada_en timestamp with time zone,  -- Cuándo la aceptó la persona.
  cancelada_en timestamp with time zone,  -- Cuándo se canceló.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base: aceptar y cancelar piden la que se vio.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  modalidad text not null,  -- Dónde es: en_local (en su establecimiento_id) o por_llamada (una llamada o videollamada al celular de la persona, a la hora acordada). La primera de una postulación es en el local solo si el negocio es persona jurídica y el equipo verificó la dirección de ese local (RF-TAL-14).
  negocio_id uuid not null,  -- El negocio de la postulación: lo pone la base desde ella y no cambia.
  establecimiento_id uuid not null  -- El local de la entrevista: el que tenía el aviso cuando el negocio la propuso. No cambia aunque el aviso pase a otro local (RF-TAL-11). También en una por llamada: su huso es el de la hora acordada.
);
-- regla entrevista_aceptada: CHECK (((situacion <> 'aceptada'::text) OR (aceptada_en IS NOT NULL)))
-- regla entrevista_cancelada: CHECK (((situacion <> 'cancelada'::text) OR ((lado_que_cancelo IS NOT NULL) AND (cancelada_en IS NOT NULL))))
-- regla entrevista_cancelada_por_valida: CHECK ((lado_que_cancelo = ANY (ARRAY['persona'::text, 'negocio'::text, 'coddvisor'::text])))
-- regla entrevista_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla entrevista_cuenta_presente: CHECK (((olvidado_en IS NOT NULL) OR (cuenta_id IS NOT NULL)))
-- regla entrevista_establecimiento_fkey: FOREIGN KEY (negocio_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla entrevista_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla entrevista_modalidad_valida: CHECK ((modalidad = ANY (ARRAY['en_local'::text, 'por_llamada'::text])))
-- regla entrevista_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla entrevista_olvido: CHECK ((((situacion = 'olvidada'::text) = (olvidado_en IS NOT NULL)) AND ((olvidado_en IS NULL) OR (cuenta_id IS NULL))))
-- regla entrevista_pkey: PRIMARY KEY (id)
-- regla entrevista_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
-- regla entrevista_realizada: CHECK (((situacion <> 'realizada'::text) OR ((aceptada_en IS NOT NULL) AND (lado_que_cancelo IS NULL) AND (cancelada_en IS NULL))))
-- regla entrevista_situacion_valida: CHECK ((situacion = ANY (ARRAY['propuesta'::text, 'aceptada'::text, 'realizada'::text, 'cancelada'::text, 'olvidada'::text])))
-- regla entrevista_vigente_sin_cancelar: CHECK (((situacion <> ALL (ARRAY['propuesta'::text, 'aceptada'::text])) OR ((lado_que_cancelo IS NULL) AND (cancelada_en IS NULL))))
-- regla entrevista_y_su_postulacion: UNIQUE (id, postulacion_id)
CREATE INDEX entrevista_aceptada_del_negocio ON empleo.entrevista USING btree (negocio_id, inicia_en) WHERE ((situacion = 'aceptada'::text) AND (estado = 'activo'::text));
CREATE INDEX entrevista_cuenta ON empleo.entrevista USING btree (cuenta_id, situacion);
CREATE INDEX entrevista_de_la_postulacion ON empleo.entrevista USING btree (postulacion_id, propuesta_en DESC);
CREATE INDEX entrevista_establecimiento ON empleo.entrevista USING btree (negocio_id, establecimiento_id);
CREATE UNIQUE INDEX entrevista_pkey ON empleo.entrevista USING btree (id);
CREATE UNIQUE INDEX entrevista_una_vigente ON empleo.entrevista USING btree (postulacion_id) WHERE (situacion = ANY (ARRAY['propuesta'::text, 'aceptada'::text]));
CREATE UNIQUE INDEX entrevista_y_su_postulacion ON empleo.entrevista USING btree (id, postulacion_id);
CREATE TRIGGER acceso_retirado AFTER UPDATE OF situacion ON empleo.entrevista FOR EACH ROW WHEN (((new.situacion = 'cancelada'::text) AND (old.situacion <> 'cancelada'::text))) EXECUTE FUNCTION empleo.anotar_entrevista_cancelada();
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, postulacion_id, establecimiento_id ON empleo.entrevista FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR (old.postulacion_id IS DISTINCT FROM new.postulacion_id) OR (old.establecimiento_id IS DISTINCT FROM new.establecimiento_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.entrevista FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_su_postulacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.entrevista FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.entrevista FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.entrevista FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_anota (insert) para coddvisor_puertas_empleo revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_cambia (update) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta)) revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.equipo_de_visita (clase catalogo; seguridad por fila: no): Desde qué equipo llega una visita a Talento (RF-TAL-24): celular, computadora o tableta. El panel muestra su nombre del catálogo de textos.
create table empleo.equipo_de_visita (
  codigo text not null,  -- El código estable del equipo: celular, computadora o tableta.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.
  orden smallint not null,  -- En qué orden se muestran cuando empatan.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla equipo_de_visita_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla equipo_de_visita_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla equipo_de_visita_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX equipo_de_visita_pkey ON empleo.equipo_de_visita USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.equipo_de_visita FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.equipo_de_visita FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.ficha_del_negocio (clase custodia; seguridad por fila: forzada): Lo que el negocio cuenta de sí mismo en sus avisos, además de su nombre (RF-TAL-54): una fila por negocio, desde que la guarda por primera vez. La escriben solo las puertas de la ficha. Lo que espera al equipo no está aquí: está en control.cambio_de_ficha.
create table empleo.ficha_del_negocio (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  giro_codigo text,  -- A qué se dedica, de empleo.giro_del_negocio. Vacío si no lo dijo.
  desde_anio smallint,  -- Desde qué año trabaja. Vacío si no lo dijo.
  tamano_codigo text,  -- Cuántas personas trabajan, en rangos, de empleo.tamano_del_negocio. Vacío si prefirió no decirlo.
  frase text (estadísticas 0),  -- [personal] La frase vigente que cuenta cómo es el negocio: la escribe a mano su dueña. Vacía si no la escribió, si el RUC es de una persona natural o si se olvidó.
  creado_en timestamp with time zone not null,  -- Cuándo se guardó por primera vez. Lo pone la base.
  creado_por uuid,  -- Quién la guardó por primera vez. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez, ella o el cambio que espera. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Vacío si lo hizo el equipo de Coddvisor al resolver: quién fue está en control.lectura_del_equipo. Lo pone la base.
  version integer not null,  -- Sube al guardar, al cancelar y al resolver: una sola para toda la ficha, también para lo que espera. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla ficha_del_negocio_desde_anio_valido: CHECK (((desde_anio >= 1000) AND (desde_anio <= 9999)))
-- regla ficha_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla ficha_del_negocio_frase_valida: CHECK (((btrim(frase) <> ''::text) AND (char_length(frase) <= 10000)))
-- regla ficha_del_negocio_giro_fkey: FOREIGN KEY (giro_codigo) REFERENCES empleo.giro_del_negocio(codigo) ON DELETE RESTRICT
-- regla ficha_del_negocio_pkey: PRIMARY KEY (tenant_id, id)
-- regla ficha_del_negocio_tamano_fkey: FOREIGN KEY (tamano_codigo) REFERENCES empleo.tamano_del_negocio(codigo) ON DELETE RESTRICT
-- regla ficha_del_negocio_tenant_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla ficha_del_negocio_una_por_negocio: UNIQUE (tenant_id)
CREATE UNIQUE INDEX ficha_del_negocio_pkey ON empleo.ficha_del_negocio USING btree (tenant_id, id);
CREATE UNIQUE INDEX ficha_del_negocio_una_por_negocio ON empleo.ficha_del_negocio USING btree (tenant_id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON empleo.ficha_del_negocio FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.ficha_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.ficha_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.ficha_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.giro_del_negocio (clase catalogo; seguridad por fila: no): La lista cerrada de a qué se dedica un negocio (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.
create table empleo.giro_del_negocio (
  codigo text not null,  -- El código estable.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo leen el negocio y quien busca trabajo.
  es_publico boolean not null default true,  -- Si el público lo lee en el aviso. Falso en «Otro», que no dice nada: el aviso no muestra a qué se dedica.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla giro_del_negocio_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla giro_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla giro_del_negocio_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX giro_del_negocio_pkey ON empleo.giro_del_negocio USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.giro_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.giro_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.llamado (clase persona; seguridad por fila: forzada): A qué aviso invitó un negocio a alguien de Mi gente (RF-TAL-64). Una vez por persona y aviso. Si postuló y si el aviso terminó no se guardan aquí: se leen de la postulación y del aviso.
create table empleo.llamado (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta de la persona. La pone la base desde Mi gente. Vacía al olvidarla.
  negocio_id uuid not null,  -- El negocio que llama. Lo pone la base desde Mi gente y no cambia.
  mi_gente_id uuid,  -- Su lugar en Mi gente cuando la llamaron. Vacío al olvidarla: por él se llegaría a su cuenta, si sigue en la lista.
  aviso_publicado_id uuid not null,  -- El aviso al que la invitan.
  situacion text not null default 'pendiente'::text,  -- pendiente, esta_vez_no (lo dijo ella), fuera (dejó de estar en Mi gente) u olvidada.
  llamada_en timestamp with time zone not null,  -- Cuándo la invitaron.
  respondida_en timestamp with time zone,  -- Cuándo dijo que esta vez no.
  olvidado_en timestamp with time zone,  -- Cuándo quedó sin su cuenta.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla llamado_aviso_fkey: FOREIGN KEY (aviso_publicado_id) REFERENCES empleo.aviso_publicado(id) ON DELETE RESTRICT
-- regla llamado_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla llamado_dueno_del_aviso_fkey: FOREIGN KEY (aviso_publicado_id, negocio_id) REFERENCES control.aviso_publicado_de(aviso_publicado_id, negocio_id) ON DELETE RESTRICT
-- regla llamado_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla llamado_estado_y_situacion: CHECK ((estado =
CASE
    WHEN (situacion = ANY (ARRAY['pendiente'::text, 'esta_vez_no'::text])) THEN 'activo'::text
    ELSE 'eliminado'::text
END))
-- regla llamado_mi_gente_fkey: FOREIGN KEY (mi_gente_id, negocio_id) REFERENCES empleo.mi_gente(id, negocio_id) ON DELETE RESTRICT
-- regla llamado_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla llamado_olvido: CHECK ((((olvidado_en IS NOT NULL) = (situacion = 'olvidada'::text)) AND ((cuenta_id IS NULL) = (situacion = 'olvidada'::text)) AND ((mi_gente_id IS NULL) = (situacion = 'olvidada'::text))))
-- regla llamado_pkey: PRIMARY KEY (id)
-- regla llamado_respuesta: CHECK (((respondida_en IS NOT NULL) = (situacion = 'esta_vez_no'::text)))
-- regla llamado_situacion_valida: CHECK ((situacion = ANY (ARRAY['pendiente'::text, 'esta_vez_no'::text, 'fuera'::text, 'olvidada'::text])))
CREATE INDEX llamado_aviso ON empleo.llamado USING btree (aviso_publicado_id);
CREATE INDEX llamado_de_mi_gente ON empleo.llamado USING btree (mi_gente_id, llamada_en DESC);
CREATE INDEX llamado_del_negocio ON empleo.llamado USING btree (negocio_id);
CREATE UNIQUE INDEX llamado_pkey ON empleo.llamado USING btree (id);
CREATE UNIQUE INDEX llamado_una_vez_por_aviso ON empleo.llamado USING btree (cuenta_id, aviso_publicado_id);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, mi_gente_id, aviso_publicado_id ON empleo.llamado FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR ((new.mi_gente_id IS NOT NULL) AND (old.mi_gente_id IS DISTINCT FROM new.mi_gente_id)) OR (old.aviso_publicado_id IS DISTINCT FROM new.aviso_publicado_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.llamado FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_mi_gente();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.llamado FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.llamado FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.llamado FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_avanza BEFORE UPDATE ON empleo.llamado FOR EACH ROW WHEN ((((old.situacion = 'esta_vez_no'::text) AND (new.situacion = 'pendiente'::text)) OR ((old.situacion = 'fuera'::text) AND (new.situacion <> ALL (ARRAY['fuera'::text, 'olvidada'::text]))) OR (old.situacion = 'olvidada'::text))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_cambia (update) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta)) revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT, UPDATE

-- tabla empleo.mensaje (clase persona; seguridad por fila: forzada): La conversación de una postulación entre la persona y el negocio, desde Me interesa (RF-TAL-13). Sin búsqueda: ningún índice ni puerta mira el texto. No es un libro: se vacía al olvidar a la persona, también lo que escribió el negocio. Qué integrante escribió no va aquí, donde la persona lee: queda en empleo.operacion del negocio (creado_por y resultado_id).
create table empleo.mensaje (
  id uuid not null,  -- UUIDv7.
  postulacion_id uuid not null,  -- La postulación de la conversación.
  cuenta_id uuid,  -- La cuenta de quien postuló, en todo mensaje (también en los del negocio): así la persona ve su conversación. Vacía al olvidarla.
  quien text not null,  -- Quién lo escribió: persona o negocio.
  texto text (estadísticas 0),  -- [personal] Lo que se escribió, de 1 a 1000 caracteres. Vacío al olvidar a la persona.
  escrito_en timestamp with time zone not null,  -- Cuándo se escribió. Ordena la conversación y cuenta el tope del día.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona. Desde entonces el texto queda vacío.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  negocio_id uuid not null  -- El negocio de la postulación: lo pone la base desde ella y no cambia.
);
-- regla mensaje_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla mensaje_cuenta_presente: CHECK (((olvidado_en IS NOT NULL) OR (cuenta_id IS NOT NULL)))
-- regla mensaje_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla mensaje_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla mensaje_olvido: CHECK (((olvidado_en IS NULL) OR ((texto IS NULL) AND (cuenta_id IS NULL))))
-- regla mensaje_pkey: PRIMARY KEY (id)
-- regla mensaje_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
-- regla mensaje_quien_valido: CHECK ((quien = ANY (ARRAY['persona'::text, 'negocio'::text])))
-- regla mensaje_texto_largo: CHECK (((texto IS NULL) OR ((btrim(texto) <> ''::text) AND (char_length(texto) <= 1000))))
-- regla mensaje_texto_presente: CHECK (((texto IS NOT NULL) OR (olvidado_en IS NOT NULL)))
CREATE INDEX mensaje_de_la_cuenta ON empleo.mensaje USING btree (cuenta_id) WHERE (cuenta_id IS NOT NULL);
CREATE INDEX mensaje_de_la_postulacion ON empleo.mensaje USING btree (postulacion_id, escrito_en, id);
CREATE UNIQUE INDEX mensaje_pkey ON empleo.mensaje USING btree (id);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, postulacion_id ON empleo.mensaje FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR (old.postulacion_id IS DISTINCT FROM new.postulacion_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.mensaje FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_su_postulacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.mensaje FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.mensaje FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.mensaje FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_anota (insert) para coddvisor_puertas_empleo revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.mi_gente (clase persona; seguridad por fila: forzada): A quién quiere volver a llamar un negocio, con su permiso (RF-TAL-64): la pregunta y lo que la persona aceptó. Una por postulación. Salir, decir que no, retirarse, bloquear o que el negocio la quite la dejan fuera, y no se guarda cuál fue. Quien nunca aceptó se distingue porque no tiene cuándo aceptó: ninguna puerta del negocio lo entrega.
create table empleo.mi_gente (
  id uuid not null,  -- UUIDv7. Es el número que ve el negocio, nunca el de la cuenta.
  cuenta_id uuid,  -- La cuenta de la persona. La pone la base desde su postulación. Vacía al olvidarla.
  negocio_id uuid not null,  -- El negocio que pregunta: el de la postulación. Lo pone la base y no cambia.
  establecimiento_id uuid not null,  -- El local que tenía el aviso al preguntar: la lista es suya. Lo pone la base, y no cambia aunque el aviso pase a otro.
  postulacion_id uuid,  -- La postulación por la que se preguntó. Vacía si se vació mientras la persona seguía en la lista, porque el permiso sigue, o al olvidarla.
  puesto text,  -- El puesto del aviso al preguntar. Lo pone la base. Se vacía al salir o vencer, como el nombre.
  origen text not null,  -- De dónde viene: para_la_proxima, si el negocio le respondió así.
  situacion text not null default 'preguntada'::text,  -- preguntada, guardada (aceptó), fuera (dijo que no, salió, se retiró, bloqueó, la quitaron o el equipo retiró el aviso: no se dice cuál), vencida (pasó su plazo) u olvidada. Solo avanza. Lo que venció se lee por su fecha, sin esperar al trabajo.
  nombre text (estadísticas 0),  -- [personal] El nombre que envió en esa postulación. Se copia al aceptar, nunca antes, y se vacía al salir, vencer u olvidarla.
  permiso_numero integer,  -- La versión del texto que aceptó (empleo.permiso_de_mi_gente).
  preguntada_en timestamp with time zone not null,  -- Cuándo se le preguntó.
  responder_hasta timestamp with time zone not null,  -- Hasta cuándo puede responder. Pasada esa hora ya no se acepta.
  aceptada_en timestamp with time zone,  -- Cuándo aceptó.
  renovada_en timestamp with time zone,  -- Cuándo lo renovó por última vez. Vacío si no renovó. El permiso dura lo que va de aquí, o de cuando aceptó, a vence_en.
  vence_en timestamp with time zone,  -- Hasta cuándo vale el permiso. La persona lo alarga al renovar.
  terminada_en timestamp with time zone,  -- Cuándo dejó de estar. Al olvidarla pasa a ser la hora en que se olvidó: la de antes coincidiría con la de su bloqueo.
  olvidado_en timestamp with time zone,  -- Cuándo quedó sin su cuenta.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla mi_gente_aceptada: CHECK (
CASE situacion
    WHEN 'preguntada'::text THEN (aceptada_en IS NULL)
    WHEN 'guardada'::text THEN (aceptada_en IS NOT NULL)
    ELSE true
END)
-- regla mi_gente_aceptada_a_tiempo: CHECK (((aceptada_en >= preguntada_en) AND (aceptada_en <= responder_hasta)))
-- regla mi_gente_aceptada_entera: CHECK ((num_nonnulls(permiso_numero, aceptada_en, vence_en) = ANY (ARRAY[0, 3])))
-- regla mi_gente_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla mi_gente_establecimiento_fkey: FOREIGN KEY (negocio_id, establecimiento_id) REFERENCES nucleo.establecimiento(tenant_id, id) ON DELETE RESTRICT
-- regla mi_gente_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla mi_gente_estado_y_situacion: CHECK ((estado =
CASE
    WHEN (situacion = ANY (ARRAY['preguntada'::text, 'guardada'::text])) THEN 'activo'::text
    ELSE 'eliminado'::text
END))
-- regla mi_gente_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla mi_gente_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla mi_gente_nombre_con_permiso: CHECK (((nombre IS NOT NULL) = (situacion = 'guardada'::text)))
-- regla mi_gente_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla mi_gente_olvido: CHECK ((((olvidado_en IS NOT NULL) = (situacion = 'olvidada'::text)) AND ((cuenta_id IS NULL) = (situacion = 'olvidada'::text)) AND ((situacion <> 'olvidada'::text) OR (postulacion_id IS NULL))))
-- regla mi_gente_origen_valido: CHECK ((origen = 'para_la_proxima'::text))
-- regla mi_gente_permiso_fkey: FOREIGN KEY (permiso_numero) REFERENCES empleo.permiso_de_mi_gente(numero) ON DELETE RESTRICT
-- regla mi_gente_pkey: PRIMARY KEY (id)
-- regla mi_gente_plazos: CHECK (((responder_hasta > preguntada_en) AND (vence_en > aceptada_en)))
-- regla mi_gente_puesto_mientras_esta: CHECK (((puesto IS NOT NULL) = (situacion = ANY (ARRAY['preguntada'::text, 'guardada'::text]))))
-- regla mi_gente_puesto_presente: CHECK ((btrim(puesto) <> ''::text))
-- regla mi_gente_renovada: CHECK (((renovada_en IS NULL) OR ((aceptada_en IS NOT NULL) AND (renovada_en > aceptada_en) AND (vence_en > renovada_en))))
-- regla mi_gente_situacion_valida: CHECK ((situacion = ANY (ARRAY['preguntada'::text, 'guardada'::text, 'fuera'::text, 'vencida'::text, 'olvidada'::text])))
-- regla mi_gente_terminada: CHECK (((terminada_en IS NOT NULL) = (situacion = ANY (ARRAY['fuera'::text, 'vencida'::text, 'olvidada'::text]))))
-- regla mi_gente_y_su_negocio: UNIQUE (id, negocio_id)
CREATE INDEX mi_gente_cuenta ON empleo.mi_gente USING btree (cuenta_id);
CREATE INDEX mi_gente_del_local ON empleo.mi_gente USING btree (negocio_id, establecimiento_id, estado, preguntada_en DESC, id DESC);
CREATE UNIQUE INDEX mi_gente_pkey ON empleo.mi_gente USING btree (id);
CREATE INDEX mi_gente_por_responder ON empleo.mi_gente USING btree (responder_hasta) WHERE (situacion = 'preguntada'::text);
CREATE INDEX mi_gente_por_vaciar ON empleo.mi_gente USING btree (id) WHERE ((situacion = ANY (ARRAY['fuera'::text, 'vencida'::text])) AND (postulacion_id IS NULL));
CREATE INDEX mi_gente_por_vencer ON empleo.mi_gente USING btree (vence_en) WHERE (situacion = 'guardada'::text);
CREATE UNIQUE INDEX mi_gente_una_por_postulacion ON empleo.mi_gente USING btree (postulacion_id);
CREATE UNIQUE INDEX mi_gente_una_viva_por_local ON empleo.mi_gente USING btree (cuenta_id, negocio_id, establecimiento_id) WHERE (estado = 'activo'::text);
CREATE UNIQUE INDEX mi_gente_y_su_negocio ON empleo.mi_gente USING btree (id, negocio_id);
CREATE TRIGGER acceso_retirado AFTER UPDATE OF situacion ON empleo.mi_gente FOR EACH ROW WHEN (((new.situacion = 'fuera'::text) AND (old.situacion <> 'fuera'::text))) EXECUTE FUNCTION empleo.anotar_fuera_de_mi_gente();
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, establecimiento_id, postulacion_id ON empleo.mi_gente FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR (old.establecimiento_id IS DISTINCT FROM new.establecimiento_id) OR ((new.postulacion_id IS NOT NULL) AND (old.postulacion_id IS DISTINCT FROM new.postulacion_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.mi_gente FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_la_pregunta();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.mi_gente FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.mi_gente FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.mi_gente FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER solo_avanza BEFORE UPDATE ON empleo.mi_gente FOR EACH ROW WHEN (((((old.origen IS DISTINCT FROM new.origen) OR (old.preguntada_en IS DISTINCT FROM new.preguntada_en)) OR (old.responder_hasta IS DISTINCT FROM new.responder_hasta)) OR ((new.puesto IS NOT NULL) AND (new.puesto IS DISTINCT FROM old.puesto)) OR ((old.nombre IS NOT NULL) AND (new.nombre IS NOT NULL) AND (new.nombre <> old.nombre)) OR ((old.aceptada_en IS NOT NULL) AND (new.aceptada_en IS DISTINCT FROM old.aceptada_en)) OR ((new.postulacion_id IS NULL) AND (old.postulacion_id IS NOT NULL) AND (new.situacion <> ALL (ARRAY['guardada'::text, 'olvidada'::text]))) OR ((old.situacion = 'guardada'::text) AND (new.situacion = 'preguntada'::text)) OR ((old.situacion = ANY (ARRAY['fuera'::text, 'vencida'::text])) AND ((new.situacion <> old.situacion) AND (new.situacion <> 'olvidada'::text))) OR (old.situacion = 'olvidada'::text))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_cambia (update) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta)) revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT, UPDATE

-- tabla empleo.motivo_de_la_ficha (clase catalogo; seguridad por fila: no): La lista cerrada de motivos con que el equipo de Coddvisor no aprueba el nombre o la frase de un negocio (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.
create table empleo.motivo_de_la_ficha (
  codigo text not null,  -- El código estable del motivo.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo leen el equipo y el negocio.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla motivo_de_la_ficha_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla motivo_de_la_ficha_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla motivo_de_la_ficha_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX motivo_de_la_ficha_pkey ON empleo.motivo_de_la_ficha USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.motivo_de_la_ficha FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.motivo_de_la_ficha FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.motivo_de_reporte (clase catalogo; seguridad por fila: no): La lista cerrada de motivos para reportar un aviso (RF-TAL-17, decisión D2 de la fundadora y el abogado). Sin texto libre. Se cambia cambiando el requerimiento.
create table empleo.motivo_de_reporte (
  codigo text not null,  -- El código estable del motivo.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo lee quien reporta y el equipo.
  gravedad smallint not null,  -- Cuán grave es: la cola del equipo muestra primero el caso con el motivo más grave (decisión D1: «posible trata» primero). Un caso sin reportes pesa cero.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla motivo_de_reporte_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla motivo_de_reporte_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla motivo_de_reporte_gravedad_valida: CHECK ((gravedad >= 0))
-- regla motivo_de_reporte_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX motivo_de_reporte_pkey ON empleo.motivo_de_reporte USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.motivo_de_reporte FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.motivo_de_reporte FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.motivo_de_respuesta (clase catalogo; seguridad por fila: no): La lista cerrada de motivos de Esta vez no (RF-TAL-12). Los ven solo la persona y ese negocio.
create table empleo.motivo_de_respuesta (
  codigo text not null,  -- El código estable del motivo.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo lee la persona, con un paso que puede dar.
  requiere_del_aviso text,  -- Lo que la versión del aviso que aceptó la persona debe decir para que el motivo valga: pide_experiencia. Vacío: vale siempre.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla motivo_de_respuesta_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla motivo_de_respuesta_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla motivo_de_respuesta_pkey: PRIMARY KEY (codigo)
-- regla motivo_de_respuesta_requiere_valido: CHECK ((requiere_del_aviso = 'pide_experiencia'::text))
CREATE UNIQUE INDEX motivo_de_respuesta_pkey ON empleo.motivo_de_respuesta USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.motivo_de_respuesta FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.motivo_de_respuesta FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.motivo_del_equipo (clase catalogo; seguridad por fila: no): La lista cerrada de motivos con que el equipo de Coddvisor rechaza o retira un aviso (RF-TAL-06, RF-TAL-17). Se cambia cambiando el requerimiento. El equipo elige solo los activos. retirado_al_restaurar no lo elige nadie: lo pone la base al volver a retirar un aviso después de restaurar una copia (R21), y el negocio lee su texto.
create table empleo.motivo_del_equipo (
  codigo text not null,  -- El código estable del motivo.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo lee el negocio.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla motivo_del_equipo_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla motivo_del_equipo_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla motivo_del_equipo_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX motivo_del_equipo_pkey ON empleo.motivo_del_equipo USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.motivo_del_equipo FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.motivo_del_equipo FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.novedades_vistas (clase persona; seguridad por fila: forzada): Hasta qué novedad vio cada cuenta en Novedades (RF-TAL-63), para decir cuáles están sin leer: una fila como persona y una por cada negocio donde trabaja. La escribe solo empleo.marcar_novedades_vistas. Al olvidarla queda vacía y eliminado.
create table empleo.novedades_vistas (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta que miró. Vacía al olvidarla.
  negocio_id uuid,  -- El negocio cuyas novedades miró. Vacío si miró las suyas, como quien busca trabajo, y al olvidarla.
  visto_hasta timestamp with time zone (estadísticas 0),  -- [personal] La fecha de la novedad más nueva que se le mostró. Nunca retrocede. Vacía al olvidarla.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla novedades_vistas_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla novedades_vistas_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla novedades_vistas_estado_y_olvido: CHECK ((estado =
CASE
    WHEN (olvidado_en IS NULL) THEN 'activo'::text
    ELSE 'eliminado'::text
END))
-- regla novedades_vistas_negocio_fkey: FOREIGN KEY (negocio_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla novedades_vistas_olvido: CHECK (
CASE
    WHEN (olvidado_en IS NULL) THEN ((cuenta_id IS NOT NULL) AND (visto_hasta IS NOT NULL))
    ELSE ((cuenta_id IS NULL) AND (negocio_id IS NULL) AND (visto_hasta IS NULL))
END)
-- regla novedades_vistas_pkey: PRIMARY KEY (id)
CREATE INDEX novedades_vistas_negocio ON empleo.novedades_vistas USING btree (negocio_id) WHERE (negocio_id IS NOT NULL);
CREATE UNIQUE INDEX novedades_vistas_pkey ON empleo.novedades_vistas USING btree (id);
CREATE UNIQUE INDEX novedades_vistas_una_por_lado ON empleo.novedades_vistas USING btree (cuenta_id, negocio_id) NULLS NOT DISTINCT WHERE (cuenta_id IS NOT NULL);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id ON empleo.novedades_vistas FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio_no_cambia BEFORE UPDATE OF negocio_id ON empleo.novedades_vistas FOR EACH ROW WHEN (((old.negocio_id IS DISTINCT FROM new.negocio_id) AND (new.olvidado_en IS NULL))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.novedades_vistas FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.novedades_vistas FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.novedades_vistas FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.oficio (clase catalogo; seguridad por fila: no): Los oficios de un aviso. Su nombre no lleva sexo ni edad: la ley prohíbe discriminar en un aviso.
create table empleo.oficio (
  codigo text not null,  -- El código estable del oficio.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla oficio_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla oficio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla oficio_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX oficio_pkey ON empleo.oficio USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.oficio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.oficio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.opcion_de_perfil (clase catalogo; seguridad por fila: no): Las opciones de cada lista del perfil de quien busca trabajo, por país (RF-TAL-53). Las siembra el paquete del país. Una opción retirada queda inactiva, nunca se borra: quien ya la tenía la conserva.
create table empleo.opcion_de_perfil (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  lista text not null,  -- De qué lista es: estudios, anios_de_experiencia, tiempo (cuánto duró un trabajo anterior), tipo_de_negocio, horario o jornada.
  codigo text not null,  -- El código estable de la opción: es lo que guarda el perfil. En anios_de_experiencia, sin_experiencia es siempre el de quien busca su primer trabajo.
  nombre text not null,  -- Cómo se lee la opción: es lo que lleva la copia que recibe el negocio.
  orden smallint not null,  -- En qué orden se muestra dentro de su lista.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró a la lista.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla opcion_de_perfil_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z0-9_]*$'::text))
-- regla opcion_de_perfil_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla opcion_de_perfil_lista_valida: CHECK ((lista = ANY (ARRAY['estudios'::text, 'anios_de_experiencia'::text, 'tiempo'::text, 'tipo_de_negocio'::text, 'horario'::text, 'jornada'::text])))
-- regla opcion_de_perfil_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla opcion_de_perfil_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla opcion_de_perfil_pkey: PRIMARY KEY (pais_codigo, lista, codigo)
CREATE UNIQUE INDEX opcion_de_perfil_pkey ON empleo.opcion_de_perfil USING btree (pais_codigo, lista, codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.opcion_de_perfil FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.opcion_de_perfil FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.opcion_publicada (clase comun; seguridad por fila: no): Las opciones de un aviso publicado, con su sueldo, sus horas y sus días por semana a la vista. Su id es el de la opción del aviso.
create table empleo.opcion_publicada (
  id uuid not null,  -- El id de la opción del aviso.
  aviso_publicado_id uuid not null,  -- El aviso publicado.
  orden smallint not null,  -- Su lugar en el aviso.
  sueldo nucleo.importe not null,  -- [no personal] El sueldo bruto por unidad de pago que ofrece el aviso, a la vista de todos: copia de empleo.aviso_opcion.sueldo al publicar, con su misma marca. Es del puesto, no de una persona: no dice cuánto cobra quien se contrate, y Coddvisor no anota a quién se contrató. Lo que cobra una persona es un dato sensible y va en su propia tabla.
  moneda_codigo text not null,  -- La moneda del sueldo.
  moneda_decimales smallint not null,  -- Los decimales de esa moneda.
  unidad_codigo text not null,  -- Cómo se paga.
  horas_por_semana smallint not null,  -- Cuántas horas por semana.
  personas smallint not null,  -- Cuántas personas busca.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  creado_por uuid,  -- Quién la publicó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  dias_por_semana smallint not null  -- Cuántos días por semana se trabaja, de 1 a 7; las horas por semana caben en ellos.
);
-- regla opcion_publicada_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla opcion_publicada_aviso_fkey: FOREIGN KEY (aviso_publicado_id) REFERENCES empleo.aviso_publicado(id) ON DELETE RESTRICT
-- regla opcion_publicada_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla opcion_publicada_dias_validos: CHECK (((dias_por_semana >= 1) AND (dias_por_semana <= 7)))
-- regla opcion_publicada_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla opcion_publicada_horas_caben_en_los_dias: CHECK ((horas_por_semana <= (24 * dias_por_semana)))
-- regla opcion_publicada_moneda_fkey: FOREIGN KEY (moneda_codigo, moneda_decimales) REFERENCES nucleo.moneda(codigo, decimales) ON UPDATE RESTRICT ON DELETE RESTRICT
-- regla opcion_publicada_pkey: PRIMARY KEY (id)
-- regla opcion_publicada_sueldo_en_su_moneda: CHECK (((sueldo)::numeric = round((sueldo)::numeric, (moneda_decimales)::integer)))
-- regla opcion_publicada_unidad_fkey: FOREIGN KEY (unidad_codigo) REFERENCES empleo.unidad_de_pago(codigo) ON DELETE RESTRICT
CREATE INDEX opcion_publicada_aviso ON empleo.opcion_publicada USING btree (aviso_publicado_id);
CREATE UNIQUE INDEX opcion_publicada_pkey ON empleo.opcion_publicada USING btree (id);
CREATE INDEX opcion_publicada_unidad ON empleo.opcion_publicada USING btree (unidad_codigo);
CREATE TRIGGER identidad BEFORE UPDATE OF id ON empleo.opcion_publicada FOR EACH ROW WHEN ((old.id IS DISTINCT FROM new.id)) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.opcion_publicada FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.opcion_publicada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.opcion_publicada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.operacion (clase custodia; seguridad por fila: forzada): Las operaciones del negocio ya hechas, por su op_id: repetir una devuelve lo mismo y no la hace dos veces. Guarda solo el identificador del resultado.
create table empleo.operacion (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  op_id uuid not null,  -- El número de la operación, que manda el cliente.
  tipo text not null,  -- Qué operación fue: guardar_aviso, publicar_aviso, cerrar_aviso, leer_postulaciones, responder, proponer_entrevista, cancelar_entrevista, contacto, escribir_mensaje, aceptar_terminos, guardar_ficha o cancelar_cambio_de_ficha.
  resultado_id uuid not null,  -- El identificador de lo que resultó: el aviso en las operaciones de un aviso, la aceptación en aceptar_terminos y, en las demás, lo que dejó su puerta.
  creado_en timestamp with time zone not null,  -- Cuándo se hizo. Lo pone la base.
  creado_por uuid,  -- Quién la hizo. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió. Lo pone la base.
  actualizado_por uuid,  -- Quién la cambió. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  huella text (estadísticas 0),  -- [personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía en las de R2, que comparan su aviso. No lleva secreto: la de un mensaje confirma el texto que el negocio le escribió a la persona a quien lo adivine, y la de guardar la ficha, el nombre y la frase que pidió. La de un mensaje se vacía con la postulación (empleo.vaciar_postulacion); la de la ficha, al guardar otra, al cancelar, al plazo del cambio y al olvidar.
  resultado jsonb  -- Lo que respondió la primera vez (responder: la situación que dejó), para responder lo mismo al repetirla.
);
-- regla operacion_actualizado_por_fkey: FOREIGN KEY (actualizado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla operacion_huella_valida: CHECK (((huella IS NULL) OR (huella ~ '^[0-9a-f]{64}$'::text)))
-- regla operacion_pkey: PRIMARY KEY (tenant_id, id)
-- regla operacion_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
CREATE UNIQUE INDEX operacion_op_id_unico ON empleo.operacion USING btree (tenant_id, op_id);
CREATE UNIQUE INDEX operacion_pkey ON empleo.operacion USING btree (tenant_id, id);
CREATE INDEX operacion_resultado ON empleo.operacion USING btree (tenant_id, resultado_id);
CREATE TRIGGER identidad BEFORE UPDATE OF tenant_id, id ON empleo.operacion FOR EACH ROW WHEN (((old.tenant_id IS DISTINCT FROM new.tenant_id) OR (old.id IS DISTINCT FROM new.id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.operacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.operacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.operacion_de_persona (clase persona; seguridad por fila: forzada): Las operaciones ya hechas por la persona, por su op_id: repetir una devuelve lo mismo que la primera vez (resultado), y con otros datos (otra huella) es CV051. Al olvidarla se vacían la cuenta, la huella y el resultado, y queda el op_id: repetir un pedido de antes de olvidar también es CV051 (RF-TAL-16). La del propio pedido de olvidar (olvidar_persona) nace sin la cuenta, para no borrar lo que la persona guardó después si se repite.
create table empleo.operacion_de_persona (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta. Vacía al olvidarla.
  op_id uuid not null,  -- El número de la operación, que manda el cliente. No se vacía al olvidarla: con él se reconoce un pedido de antes de olvidar y no se hace otra vez (empleo.operacion_de_persona_hecha). La fila olvidada no nombra a nadie, pero quien lee la base entera puede juntarla con su cuenta por la hora en que se olvidó (actualizado_en).
  tipo text not null,  -- Qué operación fue: guardar_perfil, postular, retirar_postulacion, aceptar_entrevista, cancelar_entrevista, escribir_mensaje, silenciar_conversacion, bloquear_negocio, aceptar_terminos u olvidar_persona.
  resultado_id uuid not null,  -- El identificador de lo que resultó: el perfil, la postulación, la entrevista o la aceptación de los términos. En olvidar_persona, el de la propia fila: no lleva a nada.
  huella text (estadísticas 0),  -- [personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía al olvidarla. No lleva secreto, y lo pedido lleva el celular, la fecha de nacimiento o los mensajes de la persona: confirma el dato a quien lo adivine.
  resultado jsonb,  -- Lo que respondió la primera vez, para responder lo mismo al repetirla: el id y la versión, o la situación. Vacío al olvidarla.
  creado_en timestamp with time zone not null,  -- Cuándo se hizo. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla operacion_de_persona_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla operacion_de_persona_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla operacion_de_persona_huella_valida: CHECK (((huella IS NULL) OR (huella ~ '^[0-9a-f]{64}$'::text)))
-- regla operacion_de_persona_olvido: CHECK (((cuenta_id IS NOT NULL) OR ((huella IS NULL) AND (resultado IS NULL))))
-- regla operacion_de_persona_pkey: PRIMARY KEY (id)
-- regla operacion_de_persona_tipo_valido: CHECK ((tipo ~ '^[a-z][a-z_]*$'::text))
CREATE UNIQUE INDEX operacion_de_persona_op_id_unico ON empleo.operacion_de_persona USING btree (cuenta_id, op_id);
CREATE UNIQUE INDEX operacion_de_persona_pkey ON empleo.operacion_de_persona USING btree (id);
CREATE INDEX operacion_de_persona_resultado ON empleo.operacion_de_persona USING btree (resultado_id) WHERE (cuenta_id IS NOT NULL);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id ON empleo.operacion_de_persona FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.operacion_de_persona FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.operacion_de_persona FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.operacion_de_persona FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.origen_de_visita (clase catalogo; seguridad por fila: no): De dónde llega una visita a Talento (RF-TAL-24). Se reconoce primero por la marca del enlace (el cartel de la puerta), después por el dominio de donde viene; sin enlace de donde venga es el origen sin_enlace, y cualquier otro dominio, el_resto. Un dominio, una marca o cada una de esas dos formas es de un solo origen a la vez. Cambiar uno es cerrar su vigencia y abrir otra con el mismo código.
create table empleo.origen_de_visita (
  codigo text not null,  -- El código estable del origen: cartel, whatsapp, facebook, buscadores, directo u otro_sitio.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.
  orden smallint not null,  -- En qué orden se muestran cuando empatan. No decide cuál reconoce: un dominio es de un solo origen a la vez.
  forma_de_reconocer text not null default 'dominio'::text,  -- Cómo se reconoce: marca (la que trae el enlace), dominio (de la página de donde viene), sin_enlace (no viene de ninguna) o el_resto (viene de un dominio que no es de otro origen). Así el código no nombra cuál es directo ni cuál otro sitio.
  dominios text[] not null default '{}'::text[],  -- Los dominios de donde llega, en minúsculas y sin «www.»; también cuentan sus subdominios. Incluye el nombre de la app cuando el celular lo da como referente (com.whatsapp). Vacío si no se reconoce por dominio.
  marca text,  -- La marca que trae el enlace (como ?de=cartel), en minúsculas. Vacía si no se reconoce por marca.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo rige, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla completos: TRIGGER DEFERRABLE
-- regla origen_de_visita_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla origen_de_visita_dominios_validos: CHECK (((array_position(dominios, NULL::text) IS NULL) AND (cardinality(dominios) = cardinality(string_to_array(array_to_string(dominios, ' '::text), ' '::text))) AND (array_to_string(dominios, ' '::text) ~ '^(([a-z0-9-]+\.)+[a-z0-9-]+( |$))*$'::text) AND (array_to_string(dominios, ' '::text) !~ '(^| )www\.'::text)))
-- regla origen_de_visita_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla origen_de_visita_marca_valida: CHECK ((marca ~ '^[a-z][a-z0-9_]*$'::text))
-- regla origen_de_visita_pkey: PRIMARY KEY (codigo, vigente_desde)
-- regla origen_de_visita_reconocible: CHECK ((((forma_de_reconocer = 'marca'::text) = (marca IS NOT NULL)) AND ((forma_de_reconocer = 'dominio'::text) = (cardinality(dominios) > 0))))
-- regla origen_de_visita_se_reconoce_por_valido: CHECK ((forma_de_reconocer = ANY (ARRAY['marca'::text, 'dominio'::text, 'sin_enlace'::text, 'el_resto'::text])))
-- regla origen_de_visita_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX origen_de_visita_pkey ON empleo.origen_de_visita USING btree (codigo, vigente_desde);
CREATE CONSTRAINT TRIGGER completos AFTER INSERT OR UPDATE ON empleo.origen_de_visita DEFERRABLE INITIALLY IMMEDIATE FOR EACH ROW EXECUTE FUNCTION empleo.catalogos_de_visita_completos();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.origen_de_visita FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_cruces BEFORE INSERT OR UPDATE ON empleo.origen_de_visita FOR EACH ROW EXECUTE FUNCTION empleo.origen_de_visita_sin_cruces();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.origen_de_visita FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.patron_de_robot (clase catalogo; seguridad por fila: no): Los textos que delatan a un robot en el navegador que dice un pedido (RF-TAL-24): si alguno aparece, la visita no se cuenta. Es la barrera del servidor; la del navegador descarta las recargas y los navegadores manejados por un programa. Un pedido sin navegador tampoco se cuenta, pero eso no es un texto: lo decide la puerta.
create table empleo.patron_de_robot (
  texto text not null,  -- El texto que se busca, en minúsculas, dentro del navegador en minúsculas. «bot/», «bot;» y «bot-», y no «bot» solo ni «bot » con espacio, para no confundir un celular cuya marca lo lleva (CUBOT KINGKONG).
  vigente_desde timestamp with time zone not null,  -- Desde cuándo se busca, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla patron_de_robot_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla patron_de_robot_pkey: PRIMARY KEY (texto, vigente_desde)
-- regla patron_de_robot_texto_valido: CHECK (((texto = lower(texto)) AND (length(texto) >= 3)))
-- regla patron_de_robot_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX patron_de_robot_pkey ON empleo.patron_de_robot USING btree (texto, vigente_desde);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.patron_de_robot FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_cruces BEFORE INSERT OR UPDATE ON empleo.patron_de_robot FOR EACH ROW EXECUTE FUNCTION empleo.patron_de_robot_sin_cruces();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.patron_de_robot FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.perfil_postulante (clase persona; seguridad por fila: forzada): El perfil rápido de quien busca trabajo: uno por cuenta. Ningún negocio lo lee: ve solo la copia que la persona envió al postular (RF-TAL-10).
create table empleo.perfil_postulante (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta de la persona. Vacía al olvidarla.
  nombre text (estadísticas 0),  -- [personal] El nombre con que se presenta.
  fecha_nacimiento date (estadísticas 0),  -- [personal] Su fecha de nacimiento: de ella sale si cumple la edad mínima. Nunca se copia ni la ve un negocio.
  distrito text (estadísticas 0),  -- [personal] El distrito donde vive, por nombre.
  celular text (estadísticas 0),  -- [personal] Su celular. Un negocio lo ve solo con la entrevista aceptada (RF-TAL-11).
  presentacion text (estadísticas 0),  -- [personal] Lo que cuenta de sí, hasta 500 caracteres.
  oficios text[] (estadísticas 0),  -- [personal] Los oficios que busca, del catálogo empleo.oficio, hasta 10 y sin repetir.
  experiencia text (estadísticas 0),  -- [personal] Su experiencia, como la escribe, hasta 500 caracteres.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona. Desde entonces el perfil queda vacío.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base: guardar pide la que se vio.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  pais_codigo text (estadísticas 0),  -- [personal] El país de cuyas listas eligió, en ISO 3166-1 de dos letras. Vacío si nunca eligió de una.
  division_territorial text (estadísticas 0),  -- [personal] El código del distrito donde vive, si lo eligió de la lista oficial. Vacío si lo escribió.
  estudios text (estadísticas 0),  -- [personal] Sus estudios, de la lista estudios de empleo.opcion_de_perfil.
  anios_de_experiencia text (estadísticas 0),  -- [personal] Cuánta experiencia tiene, de la lista anios_de_experiencia. Con sin_experiencia, sus trabajos anteriores no viajan en la copia.
  trabajos_anteriores jsonb (estadísticas 0),  -- [personal] Dónde trabajó antes: una lista de {oficio, negocio, tiempo}, con los códigos de empleo.oficio y de las listas tipo_de_negocio y tiempo. Nunca el nombre del negocio.
  horarios text[] (estadísticas 0),  -- [personal] Cuándo puede trabajar, de la lista horario.
  jornadas text[] (estadísticas 0),  -- [personal] Qué jornada busca, de la lista jornada.
  distritos_donde_puede text[] (estadísticas 0),  -- [personal] A qué distritos puede ir a trabajar, por su código.
  sabe_hacer text[] (estadísticas 0),  -- [personal] Lo que sabe hacer, por su código en empleo.requisito.
  puede_empezar_desde timestamp with time zone (estadísticas 0),  -- [personal] Cuándo marcó «Puedo empezar ya». Vale los días de talento.dias_de_empezar_ya: quien lo lee aplica el plazo.
  se_borra_en timestamp with time zone (estadísticas 0)  -- [personal] Cuándo se borra este perfil, que es de la dueña de un negocio (RF-TAL-60). Se escribe al leer el aviso y no se corre si después cambia el plazo. Vacía si no lo leyó; el trabajo y guardar el perfil la quitan si algo cambió después.
);
-- regla perfil_postulante_celular_valido: CHECK (((celular IS NULL) OR (celular ~ '^\+?[0-9]{6,15}$'::text)))
-- regla perfil_postulante_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla perfil_postulante_distrito_valido: CHECK (((distrito IS NULL) OR ((btrim(distrito) <> ''::text) AND (char_length(distrito) <= 120))))
-- regla perfil_postulante_distritos_largo: CHECK ((cardinality(distritos_donde_puede) <= 10))
-- regla perfil_postulante_division_valida: CHECK (((division_territorial IS NULL) OR ((btrim(division_territorial) <> ''::text) AND (distrito IS NOT NULL) AND (pais_codigo IS NOT NULL))))
-- regla perfil_postulante_elegido_con_pais: CHECK (((pais_codigo IS NOT NULL) OR ((estudios IS NULL) AND (anios_de_experiencia IS NULL) AND (trabajos_anteriores IS NULL) AND (horarios IS NULL) AND (jornadas IS NULL) AND (distritos_donde_puede IS NULL) AND (sabe_hacer IS NULL))))
-- regla perfil_postulante_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla perfil_postulante_experiencia_largo: CHECK (((experiencia IS NULL) OR (char_length(experiencia) <= 500)))
-- regla perfil_postulante_fecha_nacimiento_valida: CHECK (((fecha_nacimiento IS NULL) OR (fecha_nacimiento > '1900-01-01'::date)))
-- regla perfil_postulante_horarios_largo: CHECK ((cardinality(horarios) <= 100))
-- regla perfil_postulante_jornadas_largo: CHECK ((cardinality(jornadas) <= 100))
-- regla perfil_postulante_nombre_valido: CHECK (((nombre IS NULL) OR ((btrim(nombre) <> ''::text) AND (char_length(nombre) <= 120))))
-- regla perfil_postulante_oficios_largo: CHECK (((oficios IS NULL) OR (cardinality(oficios) <= 10)))
-- regla perfil_postulante_olvido: CHECK (((olvidado_en IS NULL) OR ((cuenta_id IS NULL) AND (nombre IS NULL) AND (fecha_nacimiento IS NULL) AND (distrito IS NULL) AND (celular IS NULL) AND (presentacion IS NULL) AND (oficios IS NULL) AND (experiencia IS NULL))))
-- regla perfil_postulante_olvido_de_la_fecha: CHECK (((olvidado_en IS NULL) OR (se_borra_en IS NULL)))
-- regla perfil_postulante_olvido_de_lo_elegido: CHECK (((olvidado_en IS NULL) OR ((pais_codigo IS NULL) AND (division_territorial IS NULL) AND (puede_empezar_desde IS NULL))))
-- regla perfil_postulante_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla perfil_postulante_pkey: PRIMARY KEY (id)
-- regla perfil_postulante_presentacion_largo: CHECK (((presentacion IS NULL) OR (char_length(presentacion) <= 500)))
-- regla perfil_postulante_sabe_hacer_largo: CHECK ((cardinality(sabe_hacer) <= 100))
-- regla perfil_postulante_trabajos_validos: CHECK (((jsonb_typeof(trabajos_anteriores) = 'array'::text) AND (jsonb_array_length(trabajos_anteriores) <= 10)))
CREATE UNIQUE INDEX perfil_postulante_pkey ON empleo.perfil_postulante USING btree (id);
CREATE INDEX perfil_postulante_por_borrar ON empleo.perfil_postulante USING btree (se_borra_en) WHERE (se_borra_en IS NOT NULL);
CREATE UNIQUE INDEX perfil_postulante_una_por_cuenta ON empleo.perfil_postulante USING btree (cuenta_id) WHERE (cuenta_id IS NOT NULL);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id ON empleo.perfil_postulante FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.perfil_postulante FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.perfil_postulante FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.perfil_postulante FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.permiso_de_mi_gente (clase catalogo; seguridad por fila: no): Cada versión del texto que acepta la persona para que un negocio la guarde en Mi gente (RF-TAL-64). Rige la de número más alto ya vigente. El texto de una versión no se edita: uno nuevo es otra versión.
create table empleo.permiso_de_mi_gente (
  numero integer not null,  -- El número de la versión, desde 1.
  clave_de_texto text not null,  -- La clave del texto en el catálogo de textos.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo se pide.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla permiso_de_mi_gente_clave_presente: CHECK ((btrim(clave_de_texto) <> ''::text))
-- regla permiso_de_mi_gente_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla permiso_de_mi_gente_numero_valido: CHECK ((numero >= 1))
-- regla permiso_de_mi_gente_pkey: PRIMARY KEY (numero)
CREATE UNIQUE INDEX permiso_de_mi_gente_pkey ON empleo.permiso_de_mi_gente USING btree (numero);
CREATE TRIGGER inmutable BEFORE UPDATE ON empleo.permiso_de_mi_gente FOR EACH ROW WHEN (((((old.numero IS DISTINCT FROM new.numero) OR (old.clave_de_texto IS DISTINCT FROM new.clave_de_texto)) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde)) OR (old.creado_en IS DISTINCT FROM new.creado_en))) EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.permiso_de_mi_gente FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.permiso_de_mi_gente FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT

-- tabla empleo.politica (clase catalogo; seguridad por fila: no): La política de Coddvisor Talento, con fecha: el cupo de la persona, los días que una postulación espera respuesta y la edad mínima propia. No es una ley: la cambia una migración que aprueba un administrador del repositorio. Una fila de un país manda sobre la de todo país.
create table empleo.politica (
  id uuid not null,  -- UUIDv7.
  pais_codigo text,  -- El país donde rige, en ISO 3166-1 de dos letras. Vacío: rige en todo país que no tenga la suya.
  clave text not null,  -- El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje, talento.letras_maximas_del_mensaje, talento.dias_por_vencer, talento.oficios_del_perfil, talento.trabajos_anteriores_del_perfil, talento.distritos_del_perfil, talento.dias_de_empezar_ya, talento.letras_de_la_frase, talento.letras_del_nombre_del_negocio, talento.dias_de_cambios_de_la_ficha, talento.dias_de_entrevistas_en_inicio, talento.dias_de_novedades, talento.meses_en_mi_gente, talento.dias_para_responder_mi_gente, talento.dias_para_renovar_mi_gente o talento.maximo_en_mi_gente.
  vigente_desde date not null,  -- Primer día en que rige. Rige hasta el día anterior a la fila siguiente de la misma clave y país.
  valor integer not null,  -- El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, para decir que un aviso está por vencer, desde hoy para contar las entrevistas en Inicio, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47), o cuántas letras llevan el nombre y la frase de un negocio y cuántos días se guarda el texto de un cambio resuelto (RF-TAL-54), o cuántos meses dura el permiso de Mi gente, cuántos días hay para responder o para renovar y cuántas personas caben por local (RF-TAL-64). O de cuántos días son las novedades (RF-TAL-63).
  fuente text not null,  -- De dónde sale: la decisión o el documento que lo fija.
  creado_en timestamp with time zone not null default now(),  -- Cuándo se cargó la fila.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla politica_borrar_el_perfil_desde_uno: CHECK (((clave <> 'talento.dias_para_borrar_el_perfil'::text) OR ((valor >= 1) AND (valor <= 3650))))
-- regla politica_celular_y_cancelaciones_desde_uno: CHECK (((clave <> ALL (ARRAY['talento.horas_celular_despues'::text, 'talento.cancelaciones_para_revisar'::text, 'talento.dias_de_cancelaciones'::text])) OR (valor >= 1)))
-- regla politica_clave_valida: CHECK ((clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'::text))
-- regla politica_dias_de_entrevistas_desde_uno: CHECK (((clave <> 'talento.dias_de_entrevistas_en_inicio'::text) OR (valor >= 1)))
-- regla politica_dias_de_novedades_para_todos: CHECK (((clave <> 'talento.dias_de_novedades'::text) OR (((valor >= 2) AND (valor <= 365)) AND (pais_codigo IS NULL))))
-- regla politica_dias_desde_uno: CHECK (((clave <> 'talento.dias_sin_respuesta'::text) OR (valor >= 1)))
-- regla politica_dias_para_corregir_desde_uno: CHECK (((clave <> 'talento.dias_para_corregir'::text) OR (valor >= 1)))
-- regla politica_dias_por_vencer_desde_uno: CHECK (((clave <> 'talento.dias_por_vencer'::text) OR (valor >= 1)))
-- regla politica_entrevista_y_mensajes_desde_uno: CHECK (((clave <> ALL (ARRAY['talento.dias_maximos_para_entrevista'::text, 'talento.mensajes_por_dia'::text])) OR (valor >= 1)))
-- regla politica_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla politica_ficha_entre_uno_y_techo: CHECK (((clave <> ALL (ARRAY['talento.letras_de_la_frase'::text, 'talento.letras_del_nombre_del_negocio'::text, 'talento.dias_de_cambios_de_la_ficha'::text])) OR ((valor >= 1) AND (valor <= 10000))))
-- regla politica_fuente_presente: CHECK ((btrim(fuente) <> ''::text))
-- regla politica_mensajes_a_coddvisor_con_techo: CHECK (((clave <> ALL (ARRAY['talento.dias_de_mensajes_respondidos'::text, 'talento.dias_de_mensajes_sin_responder'::text, 'talento.letras_minimas_del_mensaje'::text, 'talento.letras_maximas_del_mensaje'::text])) OR (valor <= 10000)))
-- regla politica_mensajes_a_coddvisor_desde_uno: CHECK (((clave <> ALL (ARRAY['talento.mensajes_a_coddvisor_al_dia'::text, 'talento.dias_de_mensajes_respondidos'::text, 'talento.dias_de_mensajes_sin_responder'::text, 'talento.letras_minimas_del_mensaje'::text, 'talento.letras_maximas_del_mensaje'::text])) OR (valor >= 1)))
-- regla politica_mi_gente_en_su_rango: CHECK (((clave <> ALL (ARRAY['talento.meses_en_mi_gente'::text, 'talento.dias_para_responder_mi_gente'::text, 'talento.dias_para_renovar_mi_gente'::text, 'talento.maximo_en_mi_gente'::text])) OR ((valor >=
CASE
    WHEN (clave = 'talento.meses_en_mi_gente'::text) THEN 2
    ELSE 1
END) AND (valor <=
CASE clave
    WHEN 'talento.meses_en_mi_gente'::text THEN 60
    WHEN 'talento.maximo_en_mi_gente'::text THEN 1000
    ELSE 60
END))))
-- regla politica_pais_valido: CHECK (((pais_codigo IS NULL) OR (pais_codigo ~ '^[A-Z]{2}$'::text)))
-- regla politica_perfil_en_su_rango: CHECK (((clave <> ALL (ARRAY['talento.oficios_del_perfil'::text, 'talento.trabajos_anteriores_del_perfil'::text, 'talento.distritos_del_perfil'::text, 'talento.dias_de_empezar_ya'::text])) OR ((valor >= 1) AND (valor <=
CASE
    WHEN (clave = 'talento.dias_de_empezar_ya'::text) THEN 365
    ELSE 10
END))))
-- regla politica_pkey: PRIMARY KEY (id)
-- regla politica_reportes_desde_uno: CHECK (((clave <> ALL (ARRAY['talento.reportes_por_aviso_al_dia'::text, 'talento.reportes_por_cuenta_al_dia'::text, 'talento.dias_tras_desestimar'::text])) OR (valor >= 1)))
-- regla politica_trabajos_desde_uno: CHECK (((clave <> ALL (ARRAY['talento.horas_entre_revisiones_de_ruc'::text, 'talento.dias_para_anonimizar_postulacion'::text, 'talento.dias_de_vistas'::text, 'talento.dias_perfil_sin_uso'::text, 'talento.dias_de_reportes'::text])) OR (valor >= 1)))
-- regla politica_una_cuenta_por_lado_si_o_no: CHECK (((clave <> 'talento.una_cuenta_por_lado'::text) OR (valor = ANY (ARRAY[0, 1]))))
-- regla politica_valor_no_negativo: CHECK ((valor >= 0))
CREATE UNIQUE INDEX politica_pkey ON empleo.politica USING btree (id);
CREATE UNIQUE INDEX politica_unica ON empleo.politica USING btree (pais_codigo, clave, vigente_desde) NULLS NOT DISTINCT WHERE (estado = 'activo'::text);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.politica FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.politica FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.postulacion (clase persona; seguridad por fila: forzada): Una por aviso público y cuenta: la copia de lo que la persona envió, la versión del aviso y la del consentimiento que aceptó, en qué va y hasta cuándo ocupa cupo. Apunta al aviso público, no al del negocio. El negocio la lee solo por empleo.leer_postulaciones.
create table empleo.postulacion (
  id uuid not null,  -- UUIDv7. Es el número que ve el negocio, nunca el de la cuenta.
  cuenta_id uuid,  -- La cuenta de quien postuló. Vacía al olvidarla.
  aviso_publicado_id uuid not null,  -- El aviso público al que postuló.
  opcion_publicada_id uuid not null,  -- La opción del aviso que eligió.
  numero_de_version_del_aviso integer not null,  -- La versión publicada del aviso que aceptó (empleo.aviso_version.numero).
  consentimiento_version integer not null,  -- La versión del texto de consentimiento que aceptó.
  copia jsonb (estadísticas 0),  -- [personal] La copia de lo que envió: nombre, distrito, oficios, experiencia y presentación. Nunca la fecha de nacimiento. Se vacía al retirarse o al olvidarla. Si aceptó un texto que lo dice, también lo que eligió de las listas, por su nombre (RF-TAL-53).
  celular_enviado text (estadísticas 0),  -- [personal] El celular que envió. Ninguna puerta lo entrega antes de una entrevista aceptada (RF-TAL-11). Se vacía al retirarse o al olvidarla.
  tiene_la_edad_minima boolean not null,  -- Si cumplía la edad mínima al postular. Lo que ve el negocio, en lugar de la fecha de nacimiento.
  situacion text not null default 'enviada'::text,  -- enviada, me_interesa, para_la_proxima, esta_vez_no, retirada, olvidada, aviso_cerrado (el negocio cerró el aviso sin responderle) o aviso_vencido (el aviso terminó su plazo sin responderle). Cambia solo por empleo.transicion (lo hace cumplir el disparador pasos_del_catalogo). Lo que se lee hoy lo dice empleo.postulacion_a_la_vista: una enviada de un aviso vencido ya se lee aviso_vencido, sin que nada la escriba. aviso_cerrado y aviso_vencido se escriben al cerrar el aviso porque terminó, cuando el aviso vuelve a mostrarse sobre lo que ya se leía terminado, y cuando la persona quita de su lista una enviada que ya se leía así (empleo.retirar_postulacion). Su ciclo de vida, aparte de estado.
  motivo_codigo text,  -- El motivo de Esta vez no, de la lista cerrada. Lo ven solo la persona y ese negocio. Se escribe solo en ese paso y se conserva si después la persona se retira o la olvidan (lo hace cumplir el disparador pasos_del_catalogo).
  vista_primera_en timestamp with time zone,  -- Cuándo la leyó el negocio por primera vez.
  respondida_en timestamp with time zone,  -- Cuándo respondió el negocio por última vez.
  enviada_en timestamp with time zone not null,  -- Cuándo postuló.
  vence_en timestamp with time zone not null,  -- Hasta cuándo ocupa cupo sin respuesta: enviada_en más los días de la política vigente al postular. Lo vencido deja de contar al leer, sin un trabajo que pueda fallar (RF-TAL-15).
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base: responder pide la que se leyó.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  negocio_id uuid not null,  -- El negocio dueño del aviso: lo pone la base desde control.aviso_publicado_de y no cambia. La puerta de ese negocio ve la fila; la de otro, no.
  quitada_en timestamp with time zone  -- Cuándo la persona quitó de su lista una postulación que ya se leía cerrada (aviso_cerrado o aviso_vencido), al retirarla (RF-TAL-23). Conserva su situación, con la copia y el celular vacíos, y puede volver a postular si el aviso vuelve (RF-TAL-08). Vacío mientras está en su lista.
);
-- regla postulacion_aviso_fkey: FOREIGN KEY (aviso_publicado_id) REFERENCES empleo.aviso_publicado(id) ON DELETE RESTRICT
-- regla postulacion_consentimiento_fkey: FOREIGN KEY (consentimiento_version) REFERENCES empleo.consentimiento_version(numero) ON DELETE RESTRICT
-- regla postulacion_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla postulacion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla postulacion_motivo_fkey: FOREIGN KEY (motivo_codigo) REFERENCES empleo.motivo_de_respuesta(codigo) ON DELETE RESTRICT
-- regla postulacion_negocio_del_aviso_fkey: FOREIGN KEY (aviso_publicado_id, negocio_id) REFERENCES control.aviso_publicado_de(aviso_publicado_id, negocio_id) ON DELETE RESTRICT
-- regla postulacion_olvido: CHECK ((((situacion = 'olvidada'::text) = (olvidado_en IS NOT NULL)) AND ((olvidado_en IS NULL) OR (cuenta_id IS NULL))))
-- regla postulacion_opcion_fkey: FOREIGN KEY (opcion_publicada_id) REFERENCES empleo.opcion_publicada(id) ON DELETE RESTRICT
-- regla postulacion_pkey: PRIMARY KEY (id)
-- regla postulacion_quitada_solo_terminada: CHECK (((quitada_en IS NULL) OR (situacion = ANY (ARRAY['aviso_cerrado'::text, 'aviso_vencido'::text, 'olvidada'::text]))))
-- regla postulacion_quitada_vacia: CHECK (((quitada_en IS NULL) OR ((copia IS NULL) AND (celular_enviado IS NULL))))
-- regla postulacion_situacion_valida: CHECK ((situacion = ANY (ARRAY['enviada'::text, 'me_interesa'::text, 'para_la_proxima'::text, 'esta_vez_no'::text, 'retirada'::text, 'olvidada'::text, 'aviso_cerrado'::text, 'aviso_vencido'::text])))
-- regla postulacion_vacia_al_salir: CHECK (((situacion <> ALL (ARRAY['retirada'::text, 'olvidada'::text])) OR ((copia IS NULL) AND (celular_enviado IS NULL))))
-- regla postulacion_vencimiento: CHECK ((vence_en > enviada_en))
-- regla postulacion_y_su_negocio: UNIQUE (id, negocio_id)
CREATE INDEX postulacion_consentimiento ON empleo.postulacion USING btree (consentimiento_version);
CREATE INDEX postulacion_cupo ON empleo.postulacion USING btree (cuenta_id, situacion, vence_en);
CREATE INDEX postulacion_del_aviso ON empleo.postulacion USING btree (aviso_publicado_id, enviada_en DESC, id DESC);
CREATE INDEX postulacion_enviada ON empleo.postulacion USING btree (enviada_en);
CREATE INDEX postulacion_me_interesa ON empleo.postulacion USING btree (negocio_id, aviso_publicado_id) WHERE ((situacion = 'me_interesa'::text) AND (estado = 'activo'::text));
CREATE INDEX postulacion_motivo ON empleo.postulacion USING btree (motivo_codigo) WHERE (motivo_codigo IS NOT NULL);
CREATE INDEX postulacion_opcion ON empleo.postulacion USING btree (opcion_publicada_id);
CREATE UNIQUE INDEX postulacion_pkey ON empleo.postulacion USING btree (id);
CREATE INDEX postulacion_sin_olvidar ON empleo.postulacion USING btree (aviso_publicado_id) WHERE (situacion <> 'olvidada'::text);
CREATE UNIQUE INDEX postulacion_una_por_aviso ON empleo.postulacion USING btree (aviso_publicado_id, cuenta_id) WHERE (cuenta_id IS NOT NULL);
CREATE UNIQUE INDEX postulacion_y_su_negocio ON empleo.postulacion USING btree (id, negocio_id);
CREATE TRIGGER acceso_retirado AFTER UPDATE OF situacion, quitada_en ON empleo.postulacion FOR EACH ROW WHEN ((((new.situacion = 'retirada'::text) AND (old.situacion <> 'retirada'::text)) OR ((new.quitada_en IS NOT NULL) AND (old.quitada_en IS NULL)))) EXECUTE FUNCTION empleo.anotar_postulacion_retirada();
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id ON empleo.postulacion FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER nace_enviada BEFORE INSERT ON empleo.postulacion FOR EACH ROW EXECUTE FUNCTION empleo.revisar_paso_de_postulacion();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.postulacion FOR EACH ROW EXECUTE FUNCTION empleo.poner_el_negocio_del_aviso();
CREATE TRIGGER pasos_del_catalogo BEFORE UPDATE OF situacion, motivo_codigo ON empleo.postulacion FOR EACH ROW EXECUTE FUNCTION empleo.revisar_paso_de_postulacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.postulacion FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.postulacion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.postulacion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_cambia (update) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta)) revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.postulacion_evento (clase persona; seguridad por fila: forzada): La línea de tiempo de cada postulación: cada paso, quién lo dio y cuándo. No es un libro: se vacía al olvidar a la persona.
create table empleo.postulacion_evento (
  id uuid not null,  -- UUIDv7.
  postulacion_id uuid not null,  -- La postulación.
  cuenta_id uuid,  -- La cuenta de quien postuló (no la de quien dio el paso): así la persona ve su línea de tiempo. Vacía al olvidarla.
  hacia text not null,  -- La situación a la que llegó la postulación, o el paso de su entrevista: entrevista_propuesta, entrevista_aceptada, entrevista_realizada (con la hora de la entrevista) o entrevista_cancelada.
  motivo_codigo text,  -- El motivo, si el paso lo lleva.
  quien text not null,  -- Quién dio el paso: persona, negocio, coddvisor (el equipo retiró el aviso y canceló la entrevista) o aviso (el aviso terminó: aviso_cerrado o aviso_vencido). Nunca qué integrante.
  ocurrido_en timestamp with time zone not null,  -- Cuándo se dio el paso.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  entrevista_id uuid,  -- La entrevista, si el paso es de una entrevista (propuesta, aceptada o cancelada).
  negocio_id uuid not null  -- El negocio de la postulación: lo pone la base desde ella y no cambia.
);
-- regla postulacion_evento_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla postulacion_evento_entrevista_de_la_postulacion_fkey: FOREIGN KEY (entrevista_id, postulacion_id) REFERENCES empleo.entrevista(id, postulacion_id) ON DELETE RESTRICT
-- regla postulacion_evento_entrevista_fkey: FOREIGN KEY (entrevista_id) REFERENCES empleo.entrevista(id) ON DELETE RESTRICT
-- regla postulacion_evento_entrevista_presente: CHECK (((hacia ~~ 'entrevista\_%'::text) = (entrevista_id IS NOT NULL)))
-- regla postulacion_evento_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla postulacion_evento_hacia_valido: CHECK ((hacia = ANY (ARRAY['enviada'::text, 'me_interesa'::text, 'para_la_proxima'::text, 'esta_vez_no'::text, 'retirada'::text, 'olvidada'::text, 'aviso_cerrado'::text, 'aviso_vencido'::text, 'entrevista_propuesta'::text, 'entrevista_aceptada'::text, 'entrevista_realizada'::text, 'entrevista_cancelada'::text])))
-- regla postulacion_evento_motivo_fkey: FOREIGN KEY (motivo_codigo) REFERENCES empleo.motivo_de_respuesta(codigo) ON DELETE RESTRICT
-- regla postulacion_evento_negocio_de_la_postulacion_fkey: FOREIGN KEY (postulacion_id, negocio_id) REFERENCES empleo.postulacion(id, negocio_id) ON DELETE RESTRICT
-- regla postulacion_evento_pkey: PRIMARY KEY (id)
-- regla postulacion_evento_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
-- regla postulacion_evento_quien_valido: CHECK ((quien = ANY (ARRAY['persona'::text, 'negocio'::text, 'coddvisor'::text, 'aviso'::text])))
CREATE INDEX postulacion_evento_cuenta ON empleo.postulacion_evento USING btree (cuenta_id);
CREATE INDEX postulacion_evento_entrevista ON empleo.postulacion_evento USING btree (entrevista_id) WHERE (entrevista_id IS NOT NULL);
CREATE INDEX postulacion_evento_motivo ON empleo.postulacion_evento USING btree (motivo_codigo) WHERE (motivo_codigo IS NOT NULL);
CREATE UNIQUE INDEX postulacion_evento_pkey ON empleo.postulacion_evento USING btree (id);
CREATE INDEX postulacion_evento_postulacion ON empleo.postulacion_evento USING btree (postulacion_id, ocurrido_en);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id, negocio_id, postulacion_id ON empleo.postulacion_evento FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)) OR (old.negocio_id IS DISTINCT FROM new.negocio_id) OR (old.postulacion_id IS DISTINCT FROM new.postulacion_id))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER negocio BEFORE INSERT ON empleo.postulacion_evento FOR EACH ROW EXECUTE FUNCTION empleo.poner_lo_de_su_postulacion();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.postulacion_evento FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.postulacion_evento FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.postulacion_evento FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_del_negocio_anota (insert) para coddvisor_puertas_empleo revisando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_del_negocio_lee (select) para coddvisor_puertas_empleo usando (negocio_id = ( SELECT nucleo.negocio_de_la_puerta() AS negocio_de_la_puerta))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.publicacion_usada (clase libro; seguridad por fila: forzada): Cada publicación o renovación que gastó una publicación del mes (RF-TAL-05). Libro: lo disponible se cuenta, nada se reinicia.
create table empleo.publicacion_usada (
  tenant_id uuid not null,  -- El negocio.
  id uuid not null,  -- UUIDv7.
  aviso_id uuid not null,  -- El aviso publicado o renovado.
  tipo text not null,  -- publicacion o renovacion.
  fecha_del_mes date not null,  -- El primer día del mes en que se gastó, en la fecha del local.
  creado_en timestamp with time zone not null,  -- Cuándo se gastó. Lo pone la base.
  creado_por uuid,  -- Quién la gastó. Lo pone la base.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla publicacion_usada_aviso_fkey: FOREIGN KEY (tenant_id, aviso_id) REFERENCES empleo.aviso(tenant_id, id) ON DELETE RESTRICT
-- regla publicacion_usada_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla publicacion_usada_estado_valido: CHECK ((estado = 'activo'::text))
-- regla publicacion_usada_mes_es_primer_dia: CHECK ((date_part('day'::text, fecha_del_mes) = (1)::double precision))
-- regla publicacion_usada_pkey: PRIMARY KEY (tenant_id, id)
-- regla publicacion_usada_tipo_valido: CHECK ((tipo = ANY (ARRAY['publicacion'::text, 'renovacion'::text])))
CREATE INDEX publicacion_usada_aviso ON empleo.publicacion_usada USING btree (tenant_id, aviso_id);
CREATE INDEX publicacion_usada_mes ON empleo.publicacion_usada USING btree (tenant_id, fecha_del_mes);
CREATE UNIQUE INDEX publicacion_usada_pkey ON empleo.publicacion_usada USING btree (tenant_id, id);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON empleo.publicacion_usada FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON empleo.publicacion_usada FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON empleo.publicacion_usada FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla empleo.requisito (clase catalogo; seguridad por fila: no): Lo que un aviso puede pedir y una persona puede decir que sabe hacer, por país (RF-TAL-30 y RF-TAL-53). Una sola lista, con las mismas palabras. Ningún criterio que discrimine (Ley 26772). La siembra el paquete del país; lo retirado queda inactivo.
create table empleo.requisito (
  pais_codigo text not null,  -- El país, en ISO 3166-1 de dos letras.
  codigo text not null,  -- El código estable del requisito.
  nombre text not null,  -- Cómo se lee, en el aviso y en el perfil.
  deja_fuera text not null,  -- A quién deja fuera si es indispensable: completa la frase «Deja fuera a quien».
  grupos text[] not null,  -- En qué grupos de un aviso puede ir: indispensable, suma, ensena. El que solo se enseña en el local no se ofrece en el perfil.
  es_de_todo_oficio boolean not null default false,  -- Si sirve para cualquier oficio. Si no, sale en los de empleo.requisito_de_oficio.
  es_para_el_perfil boolean not null default true,  -- Si una persona lo puede marcar en su perfil. No, cuando ahí se lee mal: conocer los productos de un local que no se nombra.
  orden smallint not null,  -- En qué orden se muestra.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró a la lista.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla requisito_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z0-9_]*$'::text))
-- regla requisito_deja_fuera_presente: CHECK ((btrim(deja_fuera) <> ''::text))
-- regla requisito_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla requisito_grupos_validos: CHECK (((cardinality(grupos) >= 1) AND (grupos <@ ARRAY['indispensable'::text, 'suma'::text, 'ensena'::text])))
-- regla requisito_nombre_presente: CHECK ((btrim(nombre) <> ''::text))
-- regla requisito_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla requisito_pkey: PRIMARY KEY (pais_codigo, codigo)
CREATE UNIQUE INDEX requisito_pkey ON empleo.requisito USING btree (pais_codigo, codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.requisito FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.requisito FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.requisito_de_oficio (clase catalogo; seguridad por fila: no): En qué oficios sale cada requisito que no es de todo oficio (RF-TAL-30).
create table empleo.requisito_de_oficio (
  pais_codigo text not null,  -- El país del requisito.
  requisito_codigo text not null,  -- El requisito.
  oficio_codigo text not null,  -- El oficio donde sale.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró a la lista.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla requisito_de_oficio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla requisito_de_oficio_oficio_fkey: FOREIGN KEY (oficio_codigo) REFERENCES empleo.oficio(codigo) ON DELETE RESTRICT
-- regla requisito_de_oficio_pkey: PRIMARY KEY (pais_codigo, requisito_codigo, oficio_codigo)
-- regla requisito_de_oficio_requisito_fkey: FOREIGN KEY (pais_codigo, requisito_codigo) REFERENCES empleo.requisito(pais_codigo, codigo) ON DELETE RESTRICT
CREATE INDEX requisito_de_oficio_oficio ON empleo.requisito_de_oficio USING btree (oficio_codigo);
CREATE UNIQUE INDEX requisito_de_oficio_pkey ON empleo.requisito_de_oficio USING btree (pais_codigo, requisito_codigo, oficio_codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.requisito_de_oficio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.requisito_de_oficio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT

-- tabla empleo.silencio (clase persona; seguridad por fila: forzada): Si la persona silenció las notificaciones de la conversación de una postulación (RF-TAL-13, decisión 4 del 7-dic-2026). Una fila por postulación. El negocio nunca lo sabe: ninguna puerta suya la lee. Las notificaciones llegan después; hoy solo se guarda y se devuelve.
create table empleo.silencio (
  id uuid not null,  -- UUIDv7.
  postulacion_id uuid not null,  -- La postulación de la conversación.
  cuenta_id uuid,  -- La cuenta de quien postuló. Vacía al olvidarla.
  esta_silenciada boolean not null,  -- Si la conversación está silenciada.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo nació. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla silencio_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla silencio_cuenta_presente: CHECK (((olvidado_en IS NOT NULL) OR (cuenta_id IS NOT NULL)))
-- regla silencio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla silencio_olvido: CHECK (((olvidado_en IS NULL) OR (cuenta_id IS NULL)))
-- regla silencio_pkey: PRIMARY KEY (id)
-- regla silencio_postulacion_fkey: FOREIGN KEY (postulacion_id) REFERENCES empleo.postulacion(id) ON DELETE RESTRICT
CREATE INDEX silencio_cuenta ON empleo.silencio USING btree (cuenta_id);
CREATE UNIQUE INDEX silencio_pkey ON empleo.silencio USING btree (id);
CREATE UNIQUE INDEX silencio_una_por_postulacion ON empleo.silencio USING btree (postulacion_id);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id ON empleo.silencio FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.silencio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.silencio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.silencio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.tamano_del_negocio (clase catalogo; seguridad por fila: no): La lista cerrada de cuántas personas trabajan en un negocio, en rangos y nunca la cifra (RF-TAL-54). Se cambia con una migración que aprueba un administrador del repositorio.
create table empleo.tamano_del_negocio (
  codigo text not null,  -- El código estable del rango.
  clave_de_texto text not null,  -- La clave de su texto en el catálogo de textos: lo leen el negocio y quien busca trabajo.
  orden smallint not null,  -- En qué orden se muestran, del más chico al más grande.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla tamano_del_negocio_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla tamano_del_negocio_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla tamano_del_negocio_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX tamano_del_negocio_pkey ON empleo.tamano_del_negocio USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.tamano_del_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.tamano_del_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.terminos_aceptados (clase persona; seguridad por fila: forzada): La parte de los términos que aceptó cada persona que busca trabajo (RF-TAL-34): una por cuenta y versión. La escribe solo empleo.aceptar_terminos_de_persona. Al olvidarla queda sin su cuenta y eliminado.
create table empleo.terminos_aceptados (
  id uuid not null,  -- UUIDv7.
  cuenta_id uuid,  -- La cuenta de quien aceptó. Vacía al olvidarla.
  terminos_version_id uuid not null,  -- La versión que aceptó.
  parte text not null,  -- Siempre persona: su llave no deja apuntar a una versión de la parte del negocio.
  version_vigente_desde timestamp with time zone not null,  -- Desde cuándo rige la versión que aceptó. Es la de la versión: lo exige su llave.
  olvidado_en timestamp with time zone,  -- Cuándo se olvidó a la persona.
  creado_en timestamp with time zone not null,  -- Cuándo aceptó. Lo pone la base.
  actualizado_en timestamp with time zone not null,  -- Cuándo cambió por última vez. Lo pone la base.
  version integer not null,  -- Sube en cada cambio. La pone la base.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla terminos_aceptados_cuenta_fkey: FOREIGN KEY (cuenta_id) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla terminos_aceptados_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla terminos_aceptados_estado_y_olvido: CHECK ((estado =
CASE
    WHEN (olvidado_en IS NULL) THEN 'activo'::text
    ELSE 'eliminado'::text
END))
-- regla terminos_aceptados_olvido: CHECK (((olvidado_en IS NOT NULL) = (cuenta_id IS NULL)))
-- regla terminos_aceptados_parte_fija: CHECK ((parte = 'persona'::text))
-- regla terminos_aceptados_pkey: PRIMARY KEY (id)
-- regla terminos_aceptados_version_fkey: FOREIGN KEY (terminos_version_id, parte, version_vigente_desde) REFERENCES empleo.terminos_version(id, parte, vigente_desde) ON DELETE RESTRICT
-- regla terminos_aceptados_ya_regia: CHECK ((creado_en >= version_vigente_desde))
CREATE UNIQUE INDEX terminos_aceptados_pkey ON empleo.terminos_aceptados USING btree (id);
CREATE UNIQUE INDEX terminos_aceptados_una_por_version ON empleo.terminos_aceptados USING btree (cuenta_id, terminos_version_id) WHERE (cuenta_id IS NOT NULL);
CREATE TRIGGER identidad BEFORE UPDATE OF id, cuenta_id ON empleo.terminos_aceptados FOR EACH ROW WHEN (((old.id IS DISTINCT FROM new.id) OR ((new.cuenta_id IS NOT NULL) AND (old.cuenta_id IS DISTINCT FROM new.cuenta_id)))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER lo_aceptado_no_cambia BEFORE UPDATE OF terminos_version_id, parte, version_vigente_desde ON empleo.terminos_aceptados FOR EACH ROW WHEN ((((old.terminos_version_id IS DISTINCT FROM new.terminos_version_id) OR (old.parte IS DISTINCT FROM new.parte)) OR (old.version_vigente_desde IS DISTINCT FROM new.version_vigente_desde))) EXECUTE FUNCTION nucleo.rechazar_cambio_de_identidad();
CREATE TRIGGER sello BEFORE INSERT OR UPDATE ON empleo.terminos_aceptados FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_fila_de_persona();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.terminos_aceptados FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.terminos_aceptados FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- política aislamiento (todo) para public usando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual))) revisando ((NOT ( SELECT nucleo.hay_puerta() AS hay_puerta)) AND (cuenta_id = ( SELECT nucleo.cuenta_actual() AS cuenta_actual)))
-- política puerta_sin_negocio (todo) para coddvisor_puertas_empleo usando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio) revisando ( SELECT nucleo.puerta_sin_negocio() AS puerta_sin_negocio)
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT, UPDATE

-- tabla empleo.terminos_aceptados_por_negocio (clase libro; seguridad por fila: forzada): La parte de los términos que aceptó cada negocio, con la cláusula de encargo de sus datos (RF-TAL-34): una por negocio y versión, y vale para todos sus integrantes. Libro: solo se anexa. La escribe solo empleo.aceptar_terminos_del_negocio.
create table empleo.terminos_aceptados_por_negocio (
  tenant_id uuid not null,  -- El negocio que aceptó.
  id uuid not null,  -- UUIDv7.
  terminos_version_id uuid not null,  -- La versión que aceptó.
  parte text not null,  -- Siempre negocio: su llave no deja apuntar a una versión de la parte de la persona.
  version_vigente_desde timestamp with time zone not null,  -- Desde cuándo rige la versión que aceptó. Es la de la versión: lo exige su llave.
  creado_en timestamp with time zone not null,  -- Cuándo aceptó. Lo pone la base.
  creado_por uuid,  -- Quién aceptó por el negocio. Lo pone la base, y nunca falta.
  estado text not null default 'activo'::text  -- Siempre activo: un libro solo se anexa. Un error se corrige con un movimiento inverso.
);
-- regla terminos_aceptados_por_negocio_creado_por_fkey: FOREIGN KEY (creado_por) REFERENCES control.cuenta(id) ON DELETE RESTRICT
-- regla terminos_aceptados_por_negocio_estado_valido: CHECK ((estado = 'activo'::text))
-- regla terminos_aceptados_por_negocio_negocio_fkey: FOREIGN KEY (tenant_id) REFERENCES nucleo.tenant(id) ON DELETE RESTRICT
-- regla terminos_aceptados_por_negocio_parte_fija: CHECK ((parte = 'negocio'::text))
-- regla terminos_aceptados_por_negocio_pkey: PRIMARY KEY (tenant_id, id)
-- regla terminos_aceptados_por_negocio_quien: CHECK ((creado_por IS NOT NULL))
-- regla terminos_aceptados_por_negocio_una_por_version: UNIQUE (tenant_id, terminos_version_id)
-- regla terminos_aceptados_por_negocio_version_fkey: FOREIGN KEY (terminos_version_id, parte, version_vigente_desde) REFERENCES empleo.terminos_version(id, parte, vigente_desde) ON DELETE RESTRICT
-- regla terminos_aceptados_por_negocio_ya_regia: CHECK ((creado_en >= version_vigente_desde))
CREATE UNIQUE INDEX terminos_aceptados_por_negocio_pkey ON empleo.terminos_aceptados_por_negocio USING btree (tenant_id, id);
CREATE UNIQUE INDEX terminos_aceptados_por_negocio_una_por_version ON empleo.terminos_aceptados_por_negocio USING btree (tenant_id, terminos_version_id);
CREATE TRIGGER inmutable BEFORE DELETE OR UPDATE ON empleo.terminos_aceptados_por_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER inmutable_al_vaciar BEFORE TRUNCATE ON empleo.terminos_aceptados_por_negocio FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sello BEFORE INSERT ON empleo.terminos_aceptados_por_negocio FOR EACH ROW EXECUTE FUNCTION nucleo.sellar_libro();
-- política aislamiento (todo) para public usando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual)) revisando (tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: INSERT, SELECT
-- permisos de coddvisor_puertas_empleo: INSERT, SELECT

-- tabla empleo.terminos_version (clase catalogo; seguridad por fila: no): Cada versión de los términos de Coddvisor Talento (RF-TAL-34), por parte y por país. Rige la de fecha más reciente que ya llegó. El texto, tal como lo escribió el abogado, es un documento del catálogo de textos. Una versión no cambia después de nacer, salvo su estado: toda corrección es una versión nueva. La carga una migración.
create table empleo.terminos_version (
  id uuid not null,  -- UUIDv7.
  parte text not null,  -- Quién la acepta: persona (quien busca trabajo) o negocio (quien publica, una vez por negocio).
  pais_codigo text not null,  -- El país donde rige, en ISO 3166-1 de dos letras.
  numero integer not null,  -- El número de la versión en su serie (su parte y su país): 1, 2, 3, sin saltos.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo rige. Cada versión rige después de todas las anteriores de su serie: el número y la fecha van en el mismo orden. Puede ser futura, para avisar antes de un cambio de fondo.
  es_de_fondo boolean not null,  -- Si es un cambio de fondo: desde que rige, se pide aceptar otra vez. La versión 1 lo es siempre. Una corrección que no lo es no se vuelve a pedir.
  huella text not null,  -- SHA-256 en hexadecimal del documento de esa versión: si el texto cambia sin subir de versión, la prueba falla.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla terminos_version_es_resumen: CHECK ((huella ~ '^[0-9a-f]{64}$'::text))
-- regla terminos_version_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla terminos_version_fecha_unica: UNIQUE (parte, pais_codigo, vigente_desde)
-- regla terminos_version_fecha_valida: CHECK (isfinite(vigente_desde))
-- regla terminos_version_numero_unico: UNIQUE (parte, pais_codigo, numero)
-- regla terminos_version_numero_valido: CHECK ((numero >= 1))
-- regla terminos_version_pais_valido: CHECK ((pais_codigo ~ '^[A-Z]{2}$'::text))
-- regla terminos_version_parte_valida: CHECK ((parte = ANY (ARRAY['persona'::text, 'negocio'::text])))
-- regla terminos_version_pkey: PRIMARY KEY (id)
-- regla terminos_version_primera_de_fondo: CHECK (((numero > 1) OR es_de_fondo))
-- regla terminos_version_y_su_parte: UNIQUE (id, parte, vigente_desde)
CREATE UNIQUE INDEX terminos_version_fecha_unica ON empleo.terminos_version USING btree (parte, pais_codigo, vigente_desde);
CREATE UNIQUE INDEX terminos_version_numero_unico ON empleo.terminos_version USING btree (parte, pais_codigo, numero);
CREATE UNIQUE INDEX terminos_version_pkey ON empleo.terminos_version USING btree (id);
CREATE UNIQUE INDEX terminos_version_y_su_parte ON empleo.terminos_version USING btree (id, parte, vigente_desde);
CREATE TRIGGER en_orden BEFORE INSERT ON empleo.terminos_version FOR EACH ROW EXECUTE FUNCTION empleo.revisar_orden_de_los_terminos();
CREATE TRIGGER inmutable BEFORE UPDATE ON empleo.terminos_version FOR EACH ROW WHEN (((((((((old.id IS DISTINCT FROM new.id) OR (old.parte IS DISTINCT FROM new.parte)) OR (old.pais_codigo IS DISTINCT FROM new.pais_codigo)) OR (old.numero IS DISTINCT FROM new.numero)) OR (old.vigente_desde IS DISTINCT FROM new.vigente_desde)) OR (old.es_de_fondo IS DISTINCT FROM new.es_de_fondo)) OR (old.huella IS DISTINCT FROM new.huella)) OR (old.creado_en IS DISTINCT FROM new.creado_en))) EXECUTE FUNCTION nucleo.rechazar_cambio_en_libro();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.terminos_version FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.terminos_version FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.tipo_de_pagina (clase catalogo; seguridad por fila: no): Los tipos de página de Talento que cuenta el contador de visitas (RF-TAL-24). Lo más visto se cuenta por tipo de página, nunca por cada aviso: «Un aviso» suma las visitas a todos. Cambiar uno es cerrar su vigencia y abrir otra con el mismo código.
create table empleo.tipo_de_pagina (
  codigo text not null,  -- El código estable del tipo de página: portada, avisos, aviso, para_negocios, publicar_aviso u otra.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos: lo lee el equipo en sus cifras.
  orden smallint not null,  -- En qué orden se muestran cuando empatan.
  es_el_resto boolean not null default false,  -- Si es el tipo de toda página que no es de otro: a lo sumo uno vigente. Así el código no nombra cuál es.
  vigente_desde timestamp with time zone not null,  -- Desde cuándo se cuenta, como instante.
  vigente_hasta timestamp with time zone,  -- Hasta cuándo, sin incluir ese instante. Vacío mientras rige.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla completos: TRIGGER DEFERRABLE
-- regla tipo_de_pagina_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla tipo_de_pagina_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla tipo_de_pagina_pkey: PRIMARY KEY (codigo, vigente_desde)
-- regla tipo_de_pagina_vigencia: CHECK (((vigente_hasta IS NULL) OR (vigente_hasta > vigente_desde)))
CREATE UNIQUE INDEX tipo_de_pagina_pkey ON empleo.tipo_de_pagina USING btree (codigo, vigente_desde);
CREATE CONSTRAINT TRIGGER completos AFTER INSERT OR UPDATE ON empleo.tipo_de_pagina DEFERRABLE INITIALLY IMMEDIATE FOR EACH ROW EXECUTE FUNCTION empleo.catalogos_de_visita_completos();
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.tipo_de_pagina FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_cruces BEFORE INSERT OR UPDATE ON empleo.tipo_de_pagina FOR EACH ROW EXECUTE FUNCTION empleo.tipo_de_pagina_sin_cruces();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.tipo_de_pagina FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.transicion (clase catalogo; seguridad por fila: no): Los pasos permitidos de una postulación, y quién puede darlos (RF-TAL-12). Se cambia cambiando el requerimiento.
create table empleo.transicion (
  desde text not null,  -- La situación de la postulación antes del paso.
  hacia text not null,  -- La situación después del paso.
  quien text not null,  -- Quién lo da: persona, negocio o aviso (el aviso terminó: lo cerró el negocio porque terminó, venció o pasó su plazo para corregir; RF-TAL-23).
  requiere_motivo boolean not null default false,  -- Si el paso lleva un motivo de la lista cerrada (Esta vez no). Sin él, no lleva ninguno.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
);
-- regla transicion_a_otra_situacion: CHECK ((desde <> hacia))
-- regla transicion_desde_valido: CHECK ((desde = ANY (ARRAY['enviada'::text, 'me_interesa'::text, 'para_la_proxima'::text, 'esta_vez_no'::text, 'retirada'::text, 'olvidada'::text, 'aviso_cerrado'::text, 'aviso_vencido'::text])))
-- regla transicion_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla transicion_hacia_valido: CHECK ((hacia = ANY (ARRAY['enviada'::text, 'me_interesa'::text, 'para_la_proxima'::text, 'esta_vez_no'::text, 'retirada'::text, 'olvidada'::text, 'aviso_cerrado'::text, 'aviso_vencido'::text])))
-- regla transicion_pkey: PRIMARY KEY (desde, hacia, quien)
-- regla transicion_quien_valido: CHECK ((quien = ANY (ARRAY['persona'::text, 'negocio'::text, 'aviso'::text])))
CREATE UNIQUE INDEX transicion_pkey ON empleo.transicion USING btree (desde, hacia, quien);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.transicion FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.transicion FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- tabla empleo.unidad_de_pago (clase catalogo; seguridad por fila: no): Cómo se paga una opción: por hora, por día, por semana o al mes. Cómo se lleva el sueldo mínimo a cada unidad lo dice el país, en nucleo.parametro_legal (laboral.sueldo_minimo.por_unidad.<codigo>).
create table empleo.unidad_de_pago (
  codigo text not null,  -- El código estable de la unidad.
  clave_de_texto text not null,  -- La clave de su nombre en el catálogo de textos.
  orden smallint not null,  -- En qué orden se muestran.
  creado_en timestamp with time zone not null default now(),  -- Cuándo entró al catálogo.
  estado text not null default 'activo'::text,  -- activo: se muestra y cuenta en los reportes. inactivo: se muestra y no cuenta. eliminado: no se muestra. La fila nunca se borra.
  escala_con text not null  -- Con qué crece lo que se cobra en la semana: horas (se paga por hora), dias (se paga por día) o ninguna (el sueldo es de la semana o del mes y ya paga el descanso). Lo usa la regla del mínimo cuando el promedio de horas al día llega al umbral del país (RF-TAL-03).
);
-- regla unidad_de_pago_codigo_valido: CHECK ((codigo ~ '^[a-z][a-z_]*$'::text))
-- regla unidad_de_pago_escala_con_valida: CHECK ((escala_con = ANY (ARRAY['horas'::text, 'dias'::text, 'ninguna'::text])))
-- regla unidad_de_pago_estado_valido: CHECK ((estado = ANY (ARRAY['activo'::text, 'inactivo'::text, 'eliminado'::text])))
-- regla unidad_de_pago_pkey: PRIMARY KEY (codigo)
CREATE UNIQUE INDEX unidad_de_pago_pkey ON empleo.unidad_de_pago USING btree (codigo);
CREATE TRIGGER sin_borrar BEFORE DELETE ON empleo.unidad_de_pago FOR EACH ROW EXECUTE FUNCTION nucleo.rechazar_borrado();
CREATE TRIGGER sin_vaciar BEFORE TRUNCATE ON empleo.unidad_de_pago FOR EACH STATEMENT EXECUTE FUNCTION nucleo.rechazar_borrado();
-- permisos de coddvisor_app: SELECT
-- permisos de coddvisor_libros: SELECT
-- permisos de coddvisor_puertas_empleo: SELECT

-- La persona abierta por el portero acepta una entrevista suya (otra no existe para ella: CV043) que sigue propuesta en la versión que vio (CV076), no pasó (CV077, con ya_paso en el detalle) y es de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043 con proceso_detenido en el detalle, que la ajena no lleva), mirados en ese orden. Una en un local olvidado no se acepta (CV197). Una primera entrevista en el local se acepta solo si el local de la entrevista todavía la permite (empleo.motivo_sin_en_local: persona jurídica y dirección verificada tal como está hoy); si no, CV171. Desde entonces el negocio recibe su celular y ella la dirección del local (RF-TAL-11). Anota el paso. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.aceptar_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_aviso uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'aceptar_entrevista', v_huella) is not null then
    return 'aceptada';
  end if;
  -- El candado del negocio, antes de trabar la postulación y la entrevista: el
  -- mismo del local que se olvida (RF-TAL-16).
  select e.negocio_id into v_negocio from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = v_cuenta and e.estado = 'activo';
  if found then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if not exists (select 1 from empleo.postulacion p
                 where p.id = v_entrevista.postulacion_id and p.cuenta_id = v_cuenta and p.situacion = 'me_interesa') then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- Primero lo que la entrevista ya no es (cambió o pasó): con el proceso
  -- detenido, «no puede aceptar, puede cancelarla» sería falso para una cancelada,
  -- una aceptada o una pasada.
  if v_entrevista.situacion <> 'propuesta' or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  -- La misma regla que al proponer: cerrado o vencido, el proceso sigue;
  -- detenido, lo que se propuso antes no se acepta (R8, decisión 6). El detalle
  -- la separa de la entrevista que no existe: hasta aquí solo llega su dueña.
  select p.negocio_id, p.aviso_publicado_id into strict v_negocio, v_aviso
    from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
  if not empleo.el_proceso_sigue(v_negocio, v_aviso) then
    raise exception 'El proceso de este aviso está detenido' using errcode = 'CV043', detail = 'proceso_detenido';
  end if;
  -- En un local olvidado no hay adónde ir.
  if v_entrevista.modalidad = 'en_local'
     and empleo.local_de_la_entrevista_olvidado(v_negocio, v_entrevista.establecimiento_id, v_cuenta, nucleo.tenant_actual()) then
    raise exception 'El local de la entrevista ya no está' using errcode = 'CV197';
  end if;
  -- La regla de la primera entrevista se mira otra vez sobre el local de la
  -- entrevista, el que tenía el aviso al proponerla: si la dirección cambió o
  -- la marca se revocó desde entonces, no se acepta (decisión del 12-dic-2026;
  -- R8, decisión 13).
  if v_entrevista.modalidad = 'en_local'
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    if empleo.motivo_sin_en_local_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta,
         nucleo.tenant_actual()) is not null then
      raise exception 'La primera entrevista en el local ya no tiene la dirección verificada' using errcode = 'CV171';
    end if;
  end if;
  update empleo.entrevista set situacion = 'aceptada', aceptada_en = pg_catalog.now()
    where id = p_entrevista and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_cuenta, 'entrevista_aceptada', 'persona',
            pg_catalog.clock_timestamp(), p_entrevista);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'aceptar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'aceptada'));
  return 'aceptada';
end
$function$
;

-- La persona abierta por el portero acepta la versión de los términos que rige en su parte y en ese país (RF-TAL-34). Otra versión, CV194, con la que rige en el detalle; sin ninguna que rija, CV070. Toma el candado de la persona, y su cuenta tiene que seguir activa (CV058). Aceptar otra vez no deja otra aceptación: devuelve la misma (id, numero y aceptadoEn). El mismo op_id repetido devuelve lo mismo aunque esa versión ya no rija; con otros datos, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.aceptar_terminos_de_persona(p_op_id uuid, p_pais_codigo text, p_numero integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('pais', p_pais_codigo, 'numero', p_numero));
  v_hecha jsonb;
  v_version empleo.terminos_version;
  v_id uuid;
  v_cuando timestamptz;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'aceptar_terminos', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  v_version := empleo.version_de_los_terminos('persona', p_pais_codigo);
  if p_numero is distinct from v_version.numero then
    raise exception 'La versión que se acepta no es la que rige' using errcode = 'CV194',
      detail = v_version.numero::text;
  end if;
  -- Con el candado de la persona tomado, lo que no está aquí no lo está escribiendo otro.
  select a.id, a.creado_en into v_id, v_cuando from empleo.terminos_aceptados a
    where a.cuenta_id = v_cuenta and a.terminos_version_id = v_version.id;
  if not found then
    insert into empleo.terminos_aceptados (id, cuenta_id, terminos_version_id, parte, version_vigente_desde)
      values (nucleo.uuid_nuevo(), v_cuenta, v_version.id, v_version.parte, v_version.vigente_desde)
      returning id, creado_en into v_id, v_cuando;
  end if;
  v_hecha := pg_catalog.jsonb_build_object('id', v_id, 'numero', v_version.numero, 'aceptadoEn', v_cuando);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'aceptar_terminos', v_id, v_huella, v_hecha);
  return v_hecha;
end
$function$
;

-- Quien puede publicar por el negocio abierto por el portero (talento.publicar_avisos, en todo el negocio o en un local; CV044 si no) acepta por él la versión de los términos que rige en la parte del negocio y en ese país, que tiene que ser el de una empresa suya (22023 si no; RF-TAL-34). Otra versión, CV194, con la que rige en el detalle; sin ninguna que rija, CV070. Vale para todo el negocio y queda quién aceptó. Aceptar otra vez, la misma persona u otra, no deja otra aceptación: devuelve la primera (id, numero y aceptadoEn, sin quién). El mismo op_id repetido devuelve lo mismo aunque esa versión ya no rija; con otros datos, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.aceptar_terminos_del_negocio(p_op_id uuid, p_pais_codigo text, p_numero integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('pais', p_pais_codigo, 'numero', p_numero));
  v_hecha jsonb;
  v_version empleo.terminos_version;
  v_id uuid;
  v_cuando timestamptz;
begin
  perform empleo.revisar_contexto();
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'aceptar_terminos', v_huella);
  -- El permiso, con el candado del op_id ya tomado y antes de responder uno ya
  -- hecho (como publicar_aviso): a quien dieron de baja mientras esperaba, no.
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  if v_hecha is not null then
    return v_hecha;
  end if;
  -- Los del país de su empresa (decisión 3): esto es un libro, y una aceptación
  -- de un país que no es el suyo no se podría quitar.
  if not exists (select 1 from nucleo.empresa e
                 where e.tenant_id = v_tenant and e.pais_codigo = p_pais_codigo and e.estado = 'activo') then
    raise exception 'El negocio no tiene una empresa en %', p_pais_codigo using errcode = '22023';
  end if;
  v_version := empleo.version_de_los_terminos('negocio', p_pais_codigo);
  if p_numero is distinct from v_version.numero then
    raise exception 'La versión que se acepta no es la que rige' using errcode = 'CV194',
      detail = v_version.numero::text;
  end if;
  insert into empleo.terminos_aceptados_por_negocio (tenant_id, id, terminos_version_id, parte, version_vigente_desde)
    values (v_tenant, nucleo.uuid_nuevo(), v_version.id, v_version.parte, v_version.vigente_desde)
    on conflict (tenant_id, terminos_version_id) do nothing;
  -- Otra vez después de la última espera (la clave única): esto es un libro, y a
  -- quien suspendieron mientras esperaba no puede quedar como quien aceptó.
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  -- La suya o la de quien llegó antes: esta orden ya ve lo que el choque esperó.
  select a.id, a.creado_en into strict v_id, v_cuando from empleo.terminos_aceptados_por_negocio a
    where a.tenant_id = v_tenant and a.terminos_version_id = v_version.id;
  v_hecha := pg_catalog.jsonb_build_object('id', v_id, 'numero', v_version.numero, 'aceptadoEn', v_cuando);
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'aceptar_terminos', v_id, v_huella, v_hecha);
  return v_hecha;
end
$function$
;

-- Qué pasa con lo de la persona si acepta la invitación de ese negocio (RF-TAL-60): cuántas postulaciones se retiran y cuántas entrevistas por venir se cancelan con ellas, si su perfil queda guardado, y la huella de lo que leyó, que se devuelve al aceptar. Sin una invitación vigente de ese negocio a su correo, CV043, exista o no. Con la regla apagada, o si ya trabaja en un negocio, no se retira nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.al_aceptar(p_negocio uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_cruza boolean := empleo.una_cuenta_por_lado() and not identidad.trabaja_en_un_negocio(v_cuenta);
  v_ids uuid[] := case when v_cruza then empleo.por_retirar(v_cuenta, p_negocio) else '{}'::uuid[] end;
  v_como jsonb := empleo.lo_que_se_retira(v_cuenta, v_ids);
begin
  -- Sin una invitación vigente no dice nada: con un negocio cualquiera, cuántas
  -- se retiran diría de qué negocio es un aviso.
  if not identidad.tiene_invitacion(v_cuenta, p_negocio) then
    raise exception 'La cuenta no tiene una invitación de ese negocio' using errcode = 'CV043';
  end if;
  return pg_catalog.jsonb_build_object(
    'retira', pg_catalog.cardinality(v_ids),
    'entrevistas', (select count(*) from pg_catalog.jsonb_array_elements(v_como) x where x ->> 'entrevista' is not null),
    'guardaElPerfil', v_cruza and exists (select 1 from empleo.perfil_postulante p
                                           where p.cuenta_id = v_cuenta and p.estado = 'activo'),
    'enterado', empleo.huella(v_como));
end
$function$
;

-- Lo que Talento hace cuando un local se olvida (RF-TAL-16), en la misma transacción. Si lo pide una cuenta que no pidió antes que la olviden, CV196 y todo sigue igual; el sistema, sin cuenta, pasa. Cierra todo aviso del negocio que no esté cerrado, y el que se cerró para corregir y sigue en su plazo, con quien esperaba respuesta y su caso en la cola; uno que el equipo retiró sigue retirado, con su motivo; cancela por el negocio las citas en ese local que no pasaron, y las cuenta (las de llamada siguen); vacía la huella de su dirección verificada y las palabras del enlace de todo aviso del negocio; vacía la frase del negocio y lo que esperaba al equipo (empleo.vaciar_ficha); y anota el local en control.olvido con tipo «local». Corre como el dueño de las puertas de empleo: identidad, que vacía el local, no lee empleo. Saca además a quienes estaban en Mi gente de ese local (RF-TAL-64).
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.al_olvidar_un_local()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_avisos uuid[];
  v_id uuid;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
  v_pais text;
begin
  -- Los vetos van aquí. Hoy hay uno: borrar la dirección pide haber pedido antes
  -- que la olviden (decisión 18), porque no se deshace y la ruta se puede llamar
  -- sola. El sistema, que vuelve a olvidar sin cuenta, pasa. Aquí suman el suyo
  -- la segunda entrega de R21 (no, si el equipo pausó el negocio) y el paso 12
  -- de las bases (no, si el negocio usa el sistema de gestión) (decisión 21).
  if v_cuenta is not null and not exists (
       select 1 from control.olvido o
        where o.tipo = 'cuenta'
          and o.resumen = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    raise exception 'Borrar la dirección pide haber pedido antes que la olviden' using errcode = 'CV196';
  end if;

  -- El candado del negocio (publicar, cerrar, proponer una cita, anotar el RUC,
  -- la cola del equipo) y el de verificar la dirección de este local: lo que se
  -- hace a la vez termina antes y se ve aquí, o espera y encuentra el local
  -- olvidado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.tenant_id::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || new.tenant_id::text || '|' || new.id::text, 0));

  -- Todo lo que va a cambiar se traba antes, en el orden de toda puerta: los
  -- avisos, su cara pública y las postulaciones, cada uno por su id.
  -- Todo aviso que no esté cerrado, y el cerrado para corregir mientras corre su
  -- plazo: ya nadie lo va a volver a publicar, y quien esperaba lo lee ahora
  -- (RF-TAL-23). Uno que el equipo retiró sigue retirado, con su motivo: cerrar
  -- no deshace un retiro (RF-TAL-17).
  v_avisos := array(select a.id from empleo.aviso a
                     where a.tenant_id = new.tenant_id and a.estado = 'activo'
                       and (a.situacion <> 'cerrado'
                            or exists (select 1 from empleo.aviso_publicado p
                                        where p.id = a.id and p.corregir_hasta > pg_catalog.clock_timestamp()))
                       and not (a.situacion = 'rechazado'
                                and empleo.retirada_por_el_equipo(new.tenant_id, a.id,
                                      (select p.numero_de_version from empleo.aviso_publicado p where p.id = a.id)))
                     order by a.id for update);
  perform 1 from empleo.aviso_publicado p where p.id = any (v_avisos) order by p.id for no key update;
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  perform 1 from empleo.postulacion p
    where p.id in (select x.id from empleo.postulacion x where x.aviso_publicado_id = any (v_avisos) and x.situacion = 'enviada'
                   union
                   select e.postulacion_id from empleo.entrevista e
                    where e.negocio_id = new.tenant_id and e.modalidad = 'en_local' and e.estado = 'activo'
                      and e.situacion in ('propuesta', 'aceptada')
                   union
                   -- Las de quienes están en la lista de este local: el trabajo de la
                   -- noche las toma en este orden, y así ninguno espera al otro.
                   select g.postulacion_id from empleo.mi_gente g
                    where g.negocio_id = new.tenant_id and g.establecimiento_id = new.id and g.estado = 'activo')
    order by p.id for update;
  perform nucleo.cerrar_puerta();

  -- Todo aviso del negocio que no esté cerrado, aunque sea de otro local: el
  -- negocio se queda sin ninguno.
  foreach v_id in array v_avisos loop
    select a.* into strict v_aviso from empleo.aviso a where a.tenant_id = new.tenant_id and a.id = v_id;
    select p.* into v_publico from empleo.aviso_publicado p
      where p.id = v_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = new.tenant_id);
    perform empleo.cerrar_aviso_trabado(v_aviso, v_publico, 'termino');
  end loop;

  -- Las citas en este local que no pasaron se cancelan por el negocio y cuentan
  -- como cualquier cancelación (RF-TAL-14). Las de llamada siguen. Una propuesta
  -- cuya hora ya pasó también se cancela: nadie la aceptó y no queda pendiente
  -- en un local vacío. Una aceptada cuya hora pasó ya se hizo.
  perform nucleo.abrir_puerta('empleo.al_olvidar_un_local');
  for v_entrevista in
    select e.* from empleo.entrevista e
     where e.negocio_id = new.tenant_id and e.establecimiento_id = new.id and e.modalidad = 'en_local' and e.estado = 'activo'
       and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
     order by e.postulacion_id
     for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
    perform empleo.cancelar_entrevista_trabada(new.tenant_id, v_postulacion, v_entrevista, v_pais);
  end loop;
  -- La lista de Mi gente es del local: se va con él (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g
                                          where g.negocio_id = new.tenant_id and g.establecimiento_id = new.id));
  perform nucleo.cerrar_puerta();

  -- La huella de su dirección verificada, en todas sus marcas.
  update control.direccion_verificada
     set huella_de_la_direccion = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where negocio_id = new.tenant_id and establecimiento_id = new.id and olvidado_en is null;
  -- Las palabras del enlace de todo aviso del negocio, también de los cerrados:
  -- llevan el distrito. El enlace sigue abriendo por su código (RF-TAL-31).
  update empleo.direccion_de_aviso d
     set palabras = ''
   where d.palabras <> ''
     and d.id in (select x.aviso_publicado_id from control.aviso_publicado_de x where x.negocio_id = new.tenant_id);

  -- Lo que el negocio escribió de sí mismo: su frase y lo que esperaba al equipo (RF-TAL-54).
  perform empleo.vaciar_ficha();

  insert into control.olvido (id, tipo, resumen)
    values (nucleo.uuid_nuevo(), 'local', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(new.id::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  return null;
end
$function$
;

-- Lo que Talento hace cuando una cuenta entra a trabajar en un negocio (RF-TAL-60), en la misma transacción. Si lo registra y tiene un perfil o postuló, CV481, salvo que ya sea dueña principal de otro. Si acepta una invitación y no trabajaba en ninguno, retira por ella sus postulaciones a otros negocios (empleo.retirar_postulacion_de); si hay alguna y la transacción no trae la huella de haberlas leído (coddvisor.enterado, de empleo.al_aceptar), CV482. Si otra operación tiene una de ellas, 55P03, sin esperarla. No toca su perfil. Reactivar a quien estaba suspendido no hace nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.al_sumarse_a_un_negocio()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
begin
  -- Solo cuando la cuenta entra a trabajar: nace activa, o vuelve de una baja.
  if new.situacion <> 'activa' or new.estado <> 'activo'
     or (tg_op = 'UPDATE' and old.estado = 'activo' and old.situacion in ('activa', 'suspendida')) then
    return null;
  end if;
  if not empleo.una_cuenta_por_lado() then
    return null;
  end if;
  -- El candado de la persona ya lo tomó identidad.copiar_membresia, que corre
  -- antes por su nombre. Lo suyo se lee como ella, sin ningún negocio abierto.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(null, new.cuenta_id);
  if new.es_principal then
    -- Registra un negocio: quien ya es dueña principal de otro ya pasó de lado.
    if (exists (select 1 from empleo.perfil_postulante p where p.cuenta_id = new.cuenta_id and p.estado = 'activo')
        or exists (select 1 from empleo.postulacion p where p.cuenta_id = new.cuenta_id and p.estado = 'activo'))
       and not identidad.es_duena_de_alguno(new.cuenta_id, new.id) then
      raise exception 'Una cuenta que busca trabajo no registra un negocio' using errcode = 'CV481';
    end if;
  elsif not identidad.trabaja_en_un_negocio(new.cuenta_id, new.id) then
    -- Acepta una invitación y cruza de lado: se retira lo que otros negocios
    -- todavía leen, si eso es lo que la persona leyó antes de aceptar.
    v_ids := empleo.por_retirar(new.cuenta_id, new.tenant_id);
    -- Todas trabadas antes de mirarlas, y sin esperar: con los integrantes de este
    -- negocio ya trabados, esperar a otro negocio frenaría suspender o invitar
    -- aquí. Si una está ocupada, 55P03: «intente de nuevo».
    perform 1 from empleo.postulacion p where p.id = any(v_ids) order by p.id for update nowait;
    if pg_catalog.cardinality(v_ids) > 0
       and nullif(pg_catalog.current_setting('coddvisor.enterado', true), '')
           is distinct from empleo.huella(empleo.lo_que_se_retira(new.cuenta_id, v_ids)) then
      raise exception 'Lo que se retira al aceptar no es lo que la persona leyó' using errcode = 'CV482';
    end if;
    foreach v_id in array v_ids loop
      perform empleo.retirar_postulacion_de(new.cuenta_id, v_id, null);
    end loop;
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return null;
end
$function$
;

-- El disparador de control.revision_del_equipo que anota en control.acceso_retirado que el equipo retiró un aviso (RF-TAL-16, RF-TAL-17), sin decir por qué: el negocio dejó de leer a quienes postularon y de escribirles. Rechazar, aprobar o desestimar no anota nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_aviso_retirado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('aviso', new.aviso_id, 'retirado', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- El disparador de empleo.bloqueo que anota en control.acceso_retirado que una persona bloqueó a un negocio (RF-TAL-13, RF-TAL-16), con la huella de cada postulación suya a ese negocio: la lista no puede llevar su cuenta ni el negocio, y una copia puede no tener la postulación desde la que lo bloqueó.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_bloqueo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_postulacion uuid;
begin
  -- Una entrada por cada postulación suya a ese negocio, no solo por la que usó
  -- para bloquearlo: si esa es posterior a la copia, la copia la trae sin ella, y
  -- con cualquiera de las otras se vuelve a poner el bloqueo.
  for v_postulacion in
    select x.id from (select new.postulacion_id as id
                      union
                      select p.id from empleo.postulacion p
                       where p.cuenta_id = new.cuenta_id and p.negocio_id = new.negocio_id) x
     where x.id is not null
     order by x.id
  loop
    perform control.anotar_acceso_retirado('bloqueo', v_postulacion, 'bloqueado', (pg_catalog.now() at time zone 'UTC')::date);
  end loop;
  return null;
end
$function$
;

-- El disparador de control.direccion_verificada que anota en control.acceso_retirado que la dirección de un local dejó de darse por verificada (RF-TAL-14, RF-TAL-16): el negocio ya no puede citar ahí a quien postula por primera vez. Verificarla no anota nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_direccion_revocada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('direccion', new.establecimiento_id, 'revocada',
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- El disparador de empleo.entrevista que anota en control.acceso_retirado que una entrevista se canceló y de qué lado (RF-TAL-16): el negocio dejó de recibir el celular, y la persona, la dirección.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_entrevista_cancelada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('entrevista', new.id, 'cancelada_por_' || new.lado_que_cancelo,
    (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- El disparador de empleo.mi_gente que anota en control.acceso_retirado que alguien dejó de estar en la lista de un negocio (RF-TAL-64, RF-TAL-16), para no devolverla al restaurar una copia.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_fuera_de_mi_gente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('mi_gente', new.id, 'fuera', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- Anota que la operación con ese op_id ya se hizo, con el aviso que resultó.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_operacion(p_op_id uuid, p_tipo text, p_aviso_id uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into empleo.operacion (tenant_id, id, op_id, tipo, resultado_id)
    values (nucleo.tenant_actual(), nucleo.uuid_nuevo(), p_op_id, p_tipo, p_aviso_id)
  $function$
;

-- Anota que la operación de la persona con ese op_id ya se hizo: qué pidió (su huella) y qué respondió.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_operacion_de_persona(p_cuenta uuid, p_op_id uuid, p_tipo text, p_resultado_id uuid, p_huella text, p_resultado jsonb)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into empleo.operacion_de_persona (id, cuenta_id, op_id, tipo, resultado_id, huella, resultado)
    values (nucleo.uuid_nuevo(), p_cuenta, p_op_id, p_tipo, p_resultado_id, p_huella, p_resultado)
  $function$
;

-- Anota que la operación del negocio con ese op_id ya se hizo: qué pidió (su huella) y qué respondió.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_operacion_del_negocio(p_op_id uuid, p_tipo text, p_resultado_id uuid, p_huella text, p_resultado jsonb)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into empleo.operacion (tenant_id, id, op_id, tipo, resultado_id, huella, resultado)
    values (nucleo.tenant_actual(), nucleo.uuid_nuevo(), p_op_id, p_tipo, p_resultado_id, p_huella, p_resultado)
  $function$
;

-- El disparador de empleo.postulacion que anota en control.acceso_retirado que la persona se retiró (RF-TAL-16). También cuando quita de su lista una que ya terminó: las dos cosas le quitan al negocio su copia y su celular.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.anotar_postulacion_retirada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform control.anotar_acceso_retirado('postulacion', new.id, 'retirada', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$function$
;

-- Anota un reporte (RF-TAL-17) con el motivo de la lista (22023 si no), el op_id trabado (lo mismo: recibido sin sumar; otros datos, o de lo que solo se contó y ya se vació: CV051; de lo que solo se contó con la misma cuenta, recibido sin comparar los datos, que no se guardan), el aviso a la vista (o, desde una postulación, aunque ya no lo esté; si no, CV043), el tope de la cuenta en el día del local del aviso, desde su medianoche, también con lo que solo se contó (CV082 con la próxima medianoche del local, cuando se libera), y el candado del negocio. Con ese candado lee otra vez la versión de la cara pública y elige el caso: el pendiente del aviso; si no, el que lo retiró, mientras siga retirado, aunque el motivo sea más grave (R34); si no, el último desestimado si sigue valiendo (D4; un motivo más grave que los suyos abre uno nuevo, y también una versión aceptada que ese caso no tiene, R34); si no, uno nuevo. Sube la gravedad del caso; pasado el tope del aviso en el día del local solo se cuenta por motivo (el primero de un caso nuevo siempre se guarda), y si vino de una cuenta deja su cuenta, su op_id y su hora en control.reporte_contado_de_cuenta (sin cuenta no deja fila: repetirlo suma otra vez, D3). Escribe el caso sin cuenta. Anota en control.version_del_caso la versión que estaba a la vista al llegar el pedido y, si postuló, la que aceptó (p_version_aceptada; vacía si no postuló), cuando es otra: también si el reporte solo se contó (R34). Nunca la IP. La llaman solo empleo.reportar_aviso y empleo.reportar_desde_postulacion.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text, p_solo_visible boolean, p_version_aceptada integer)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_zona text;
  v_inicio timestamptz;
  v_hoy date;
  v_tope integer;
  v_caso control.revision_del_equipo;
  v_version_de_hoy integer;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
  v_cuenta_del_contado uuid;
  v_es_el_mismo boolean;
begin
  if p_op_id is null or p_aviso is null or p_motivo is null then
    raise exception 'Reportar pide su op_id, el aviso y el motivo' using errcode = '22004';
  end if;
  select m.gravedad into v_gravedad from empleo.motivo_de_reporte m where m.codigo = p_motivo and m.estado = 'activo';
  if not found then
    raise exception 'El motivo no es de la lista' using errcode = '22023';
  end if;
  -- El op_id, trabado: repetirlo con lo mismo responde lo mismo sin sumar otro.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.reporte|' || p_op_id::text, 0));
  select * into v_hecho from control.reporte_de_aviso r where r.op_id = p_op_id;
  if found then
    v_es_el_mismo := v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
      and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen;
  else
    -- Lo que solo se contó, si vino de una cuenta. La fila no dice qué aviso fue,
    -- a propósito: basta con que sea de la misma cuenta. Vaciada (se olvidó a la
    -- persona, o pasó el día), no es de nadie: contarlo otra vez volvería a
    -- anotar su cuenta (RF-TAL-16).
    select c.cuenta_id into v_cuenta_del_contado from control.reporte_contado_de_cuenta c where c.op_id = p_op_id;
    if found then
      v_es_el_mismo := coalesce(v_cuenta_del_contado = p_cuenta, false);
    end if;
  end if;
  if v_es_el_mismo then
    return 'recibido';
  elsif not v_es_el_mismo then
    -- Sin el op_id: el registro de la base no dice con qué número fue.
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El día de los dos topes es el del local del aviso, como el de las lecturas
  -- (R10, decisión 13): empieza a su medianoche. Si alguien reporta avisos de
  -- dos zonas el mismo día, el tope de su cuenta se cuenta en la zona del aviso
  -- que reporta ahora; con un solo país no pasa.
  v_zona := empleo.zona_del_aviso(v_negocio, p_aviso, v_cuenta_previa, v_tenant_previo);
  v_inicio := empleo.inicio_de_hoy(v_zona);
  v_hoy := (pg_catalog.now() at time zone v_zona)::date;

  -- El tope de la cuenta: en el día del local, lo guardado y lo que solo se
  -- contó pasado el tope del aviso; el detalle dice la próxima medianoche del
  -- local, cuando se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    if (select count(*) from (
          select 1 from control.reporte_de_aviso r
            where r.cuenta_id = p_cuenta and r.reportado_en >= v_inicio
          union all
          select 1 from control.reporte_contado_de_cuenta k
            where k.cuenta_id = p_cuenta and k.reportado_en >= v_inicio) y) >= v_tope then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char(((v_hoy + 1)::timestamp at time zone v_zona) at time zone 'UTC',
                                    'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- La versión de la cara pública, leída otra vez con el candado tomado: la de
  -- arriba es la que estaba a la vista al llegar el pedido. Mientras esto
  -- esperaba, el equipo pudo aprobar la vuelta de un retirado: con la de arriba,
  -- el reporte de un aviso a la vista se perdería en el caso que ya se resolvió.
  -- El reporte anota la de arriba; el caso se busca con la de hoy.
  select p.numero_de_version into strict v_version_de_hoy from empleo.aviso_publicado p where p.id = p_aviso;
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el que lo retiró, mientras siga
  -- retirado (la condición de empleo.retirada_por_el_equipo), aunque este motivo
  -- sea más grave: el equipo ya decidió y no queda nada que retirar (R34); si
  -- no, el último desestimado mientras siga valiendo (hace menos de
  -- talento.dias_tras_desestimar días, sin un motivo más grave que los suyos,
  -- con la misma versión del aviso y, si quien reporta postuló con otra, con esa
  -- también en el caso: si no, nadie leería lo que aceptó); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso
        and r.situacion = 'retirada_por_el_equipo' and r.numero_de_version_retirada >= v_version_de_hoy
      order by r.numero_de_version_retirada desc, r.id desc limit 1;
    if not found then
      select * into v_caso from control.revision_del_equipo r
        where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
          and r.situacion = 'desestimada' and r.estado = 'activo'
        order by r.resuelto_en desc, r.id desc limit 1;
      if found then
        select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
        v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
        if v_version_del_caso is distinct from v_version_de_hoy
           or v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
           or v_gravedad > v_caso.gravedad
           or (p_version_aceptada <> v_version_de_hoy
               and not exists (select 1 from control.version_del_caso x
                     where x.revision_id = v_caso.id and x.numero_de_version = p_version_aceptada)) then
          v_caso := null;
        end if;
      end if;
    end if;
    if v_caso.id is null then
      insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, gravedad)
        values (nucleo.uuid_nuevo(), v_negocio, p_aviso, 'reporte', v_gravedad)
        returning * into v_caso;
      v_nuevo := true;
    end if;
  end if;
  -- La gravedad del caso sube con su motivo más grave: así lo ordena la cola.
  if v_gravedad > v_caso.gravedad then
    update control.revision_del_equipo set gravedad = v_gravedad where id = v_caso.id;
  end if;

  -- Pasado el tope del aviso en el día, solo se cuenta por motivo (D3). El
  -- primer reporte de un caso nuevo siempre se guarda: el caso dice por qué entró.
  v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_aviso_al_dia');
  if not v_nuevo
     and (select count(*) from control.reporte_de_aviso r
          where r.aviso_publicado_id = p_aviso
            and r.reportado_en >= v_inicio) >= v_tope then
    insert into control.reportes_del_dia (revision_id, fecha_local, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, fecha_local, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día, y su op_id
    -- para reconocer el pedido repetido.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, op_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, p_op_id, pg_catalog.clock_timestamp());
    end if;
  else
    insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo, origen,
        numero_de_version, cuenta_id, reportado_en)
      values (nucleo.uuid_nuevo(), p_op_id, p_aviso, v_negocio, v_caso.id, p_motivo, p_origen,
        v_publicado.numero_de_version, p_cuenta, pg_catalog.clock_timestamp());
  end if;
  -- Qué versiones tocó, también si solo se contó (R34): la que estaba a la vista
  -- y, si postuló con otra, la que aceptó. Sin decir quién ni a qué hora.
  insert into control.version_del_caso (revision_id, numero_de_version, papel)
    select v_caso.id, x.numero, x.papel
      from (values (v_publicado.numero_de_version, 'publicada'), (p_version_aceptada, 'aceptada')) x (numero, papel)
      where x.papel = 'publicada' or x.numero <> v_publicado.numero_de_version
    on conflict do nothing;
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$function$
;

-- Anota en el negocio abierto lo que dijo la consulta de su RUC (CV043 si el RUC no es el suyo), que hace el servidor con el puerto del país, si la cuenta puede publicar (CV044). Manda la consulta más reciente por su hora, no la que llega última. Si no está activo y habido, pausa sus avisos públicos en la misma transacción, con el candado del negocio. No guarda el RUC ni la razón social.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.anotar_verificacion(p_identificador text, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  -- Anota quien puede publicar en algún local del negocio; un vendedor, no (CV044).
  if not identidad.tiene_permiso('talento.publicar_avisos', null) then
    raise exception 'La cuenta no tiene el permiso talento.publicar_avisos' using errcode = 'CV044';
  end if;
  -- El candado, antes de comparar: si una corrección lo tiene, espera y lee el nuevo.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- Lo consultado es el RUC de este negocio: si la sesión cambió de negocio
  -- mientras se consultaba, lo de uno no se anota en otro.
  if p_consultado_en is null or not exists (
       select 1 from nucleo.empresa e
       where e.tenant_id = v_tenant and e.identificador_tributario = p_identificador and e.estado = 'activo') then
    raise exception 'La consulta no es del RUC de este negocio' using errcode = 'CV043';
  end if;
  perform empleo.anotar_verificacion_de(v_tenant, p_situacion, p_persona_natural, p_fuente, p_consultado_en, null);
end
$function$
;

-- El núcleo de anotar la consulta del RUC de un negocio (RF-TAL-04), con el candado del negocio: anota lo que dijo (nunca con hora futura) y, si es la consulta más reciente y el RUC no está activo y habido, pausa sus avisos públicos en la misma transacción. Nunca los reanuda. Con el número de un trabajo ya anotado no anota otra vez y devuelve false. Pide el negocio abierto en el contexto (sus avisos son de custodia). La llaman empleo.anotar_verificacion y el trabajo revisar_ruc; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_verificacion_de(p_negocio uuid, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone, p_trabajo_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_consultado_en timestamptz := least(p_consultado_en, pg_catalog.now());
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  insert into control.verificacion_negocio (id, negocio_id, situacion, es_persona_natural, fuente, consultado_en, trabajo_id)
    values (nucleo.uuid_nuevo(), p_negocio, p_situacion, p_persona_natural, p_fuente, v_consultado_en, p_trabajo_id)
    on conflict (trabajo_id) do nothing;
  -- El mismo trabajo, reintentado: ya está anotada y ya pausó lo que debía.
  if not found then
    return false;
  end if;
  -- Una consulta de antes de la última corrección era del identificador anterior.
  if v_consultado_en <= empleo.ultima_correccion_del_identificador(p_negocio) then
    return true;
  end if;
  -- Una respuesta vieja que llega tarde queda en el registro, pero no manda.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_negocio and v.estado = 'activo' and v.consultado_en > v_consultado_en) then
    return true;
  end if;
  -- De una persona natural no se guarda una frase, ni espera un cambio: pudo escribirlos
  -- con un RUC de empresa y corregirlo después (RF-TAL-04, RF-TAL-54).
  if p_persona_natural and (
       exists (select 1 from empleo.ficha_del_negocio f where f.tenant_id = p_negocio and f.frase is not null)
       or exists (select 1 from control.cambio_de_ficha c where c.negocio_id = p_negocio and c.vaciado_en is null)) then
    perform empleo.vaciar_ficha();
  end if;
  if p_situacion <> 'activo_y_habido' then
    -- En orden de id, como los toma la carga del padrón: así no se traban.
    perform 1 from empleo.aviso_publicado p join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
      where d.negocio_id = p_negocio and p.situacion = 'visible' order by p.id for no key update of p;
    update empleo.aviso_publicado p set situacion = 'pausado'
      from control.aviso_publicado_de d
      where d.aviso_publicado_id = p.id and d.negocio_id = p_negocio and p.situacion = 'visible';
    update empleo.aviso set situacion = 'pausado' where tenant_id = p_negocio and situacion = 'publicado';
  end if;
  return true;
end
$function$
;

-- Suma una visita a Talento en su fila de control.visita_por_hora, en la hora del día del país (pais.zona_horaria; sin ella, CV040), y devuelve si contó (RF-TAL-24). Un robot (empleo.patron_de_robot) o un pedido sin navegador no se cuentan: devuelve falso. Una página fuera del catálogo vigente se cuenta en la página del resto; un origen o un equipo fuera del catálogo, 22023. La zona es la que rige en la fecha del país. No recibe a quién ni qué aviso. Espera un candado a lo sumo 200 ms: una visita que no se pudo anotar se pierde. La llama la ruta pública de visitas, sin cuenta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.anotar_visita(p_pais text, p_tipo_de_pagina text, p_origen text, p_equipo text, p_navegador text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET lock_timeout TO '200ms'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_zona text;
  v_local timestamp;
  v_tipo text;
begin
  -- Un robot, o un pedido que no dice su navegador, no se cuenta.
  if p_navegador is null or pg_catalog.btrim(p_navegador) = '' or exists (
       select 1 from empleo.patron_de_robot p
        where p.estado = 'activo' and p.vigente_desde <= v_ahora
          and (p.vigente_hasta is null or v_ahora < p.vigente_hasta)
          and pg_catalog.strpos(pg_catalog.lower(p_navegador), p.texto) > 0) then
    return false;
  end if;
  -- Una página que el catálogo vigente no tiene se cuenta en la página del resto.
  select t.codigo into v_tipo from empleo.tipo_de_pagina t
   where t.estado = 'activo' and t.vigente_desde <= v_ahora and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)
     and (t.codigo = p_tipo_de_pagina or t.es_el_resto)
   order by (t.codigo = p_tipo_de_pagina) desc
   limit 1;
  -- El origen y el equipo salen de sus catálogos; lo demás es un dato inválido.
  if v_tipo is null
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.codigo = p_origen and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.equipo_de_visita q where q.codigo = p_equipo and q.estado = 'activo') then
    raise exception 'La página, el origen o el equipo de la visita no están en el catálogo' using errcode = '22023';
  end if;
  -- El día y la hora son los del país, con la zona que rige en la fecha del
  -- país (03, «la fecha del hecho»; sin una, CV040): la de la fecha UTC da el
  -- día del país, y con ese día se lee la zona que rige.
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone 'UTC')::date)).valor;
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (v_ahora at time zone v_zona)::date)).valor;
  v_local := v_ahora at time zone v_zona;
  insert into control.visita_por_hora as v (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
    values (p_pais, v_local::date, pg_catalog.date_part('hour', v_local)::smallint, v_tipo, p_origen, p_equipo, 1)
    on conflict (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo)
    do update set entradas = v.entradas + 1;
  return true;
end
$function$
;

-- Anota que el negocio leyó el celular (contacto) o la conversación de una postulación, una vez por día del local y sin gastar lecturas, con la membresía de quien lee. La usan solo las puertas de R4 del negocio.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.anotar_vista_sin_cupo(p_tenant uuid, p_postulacion uuid, p_zona text, p_puerta text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), p_tenant, p_postulacion, m.id, pg_catalog.now(),
             (pg_catalog.now() at time zone p_zona)::date, false, p_puerta
      from identidad.membresia m
      where m.tenant_id = p_tenant and m.cuenta_id = nucleo.cuenta_actual() and m.situacion = 'activa' and m.estado = 'activo'
    on conflict (negocio_id, postulacion_id, fecha_local, puerta) where puerta in ('contacto', 'conversacion') do nothing
  $function$
;

-- El puesto y el distrito del aviso de un caso de la cola. Abre ese negocio solo dentro de la llamada. La llaman solo las puertas del equipo; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.aviso_del_caso(p_negocio uuid, p_aviso uuid, p_cuenta uuid)
 RETURNS TABLE(puesto text, distrito text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  return query
    select a.puesto, coalesce(l.distrito, l.division_territorial)
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where a.tenant_id = p_negocio and a.id = p_aviso;
  perform nucleo.firmar_contexto(null, p_cuenta);
end
$function$
;

-- Cómo está hoy un aviso que ya salió al público, en una palabra para el equipo (RF-TAL-17): a_la_vista, pausado, vencido, cerrado, corrigiendose (lo cerró para corregirlo, o ya lo está cambiando), esperando_al_equipo, no_aprobado o retirado (lo retiró el equipo y no ha vuelto). Pide el negocio firmado. La llama solo empleo.leer_caso.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.aviso_hoy(p_negocio uuid, p_aviso uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case
        when a.situacion = 'rechazado' and empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version) then 'retirado'
        when a.situacion = 'rechazado' then 'no_aprobado'
        when a.situacion = 'en_revision' then 'esperando_al_equipo'
        when a.situacion = 'borrador' or (a.situacion = 'cerrado' and p.corregir_hasta > pg_catalog.now()) then 'corrigiendose'
        when a.situacion = 'cerrado' then 'cerrado'
        when p.vence_en <= pg_catalog.now() then 'vencido'
        when a.situacion = 'pausado' then 'pausado'
        when a.situacion = 'publicado' then 'a_la_vista'
      end
      from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id
     where a.tenant_id = p_negocio and a.id = p_aviso
  $function$
;

-- La persona abierta por el portero bloquea al negocio del aviso de una postulación suya (CV043 si no lo es): desde entonces el negocio no ve sus postulaciones, no le escribe ni le propone entrevistas (CV064, como si se hubiera retirado), ella tampoco le escribe (CV081), y su entrevista vigente con él se cancela por ella (una aceptada cuya hora ya pasó queda realizada) y se anota en la línea de tiempo. Bloquear otra vez no cambia nada. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051. Reportar al negocio llega con RF-TAL-17.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.bloquear_negocio(p_op_id uuid, p_postulacion uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'bloquear_negocio', v_huella) is not null then
    return 'bloqueado';
  end if;
  if empleo.bloquear_negocio_de(v_cuenta, p_postulacion) is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'bloquear_negocio', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'bloqueado'));
  return 'bloqueado';
end
$function$
;

-- El núcleo de bloquear al negocio de una postulación (RF-TAL-13, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Cancela, por ella, su entrevista vigente con ese negocio; una aceptada cuya hora ya pasó queda realizada. Devuelve si el bloqueo es nuevo: bloquear otra vez no pone otro. Desde una postulación que no es suya, o que ya se vació, no hace nada y devuelve vacío. No revisa quién lo pide: eso lo hace empleo.bloquear_negocio. La aplicación no la ejecuta. La saca además de todas las listas de Mi gente de ese negocio (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.bloquear_negocio_de(p_cuenta uuid, p_postulacion uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_aviso uuid;
  v_negocio uuid;
  v_ids uuid[];
  v_nuevos integer;
  v_pasada record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
begin
  if p_cuenta is null or p_postulacion is null then
    raise exception 'Bloquear pide la persona y su postulación' using errcode = '22004';
  end if;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = p_cuenta and p.estado = 'activo';
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return null;
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso;
  -- Sus postulaciones a ese negocio, trabadas en orden de id: una propuesta o
  -- un mensaje del negocio a la vez espera o ya terminó, y después ve el bloqueo.
  v_ids := array(select p.id from empleo.postulacion p
                   join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
                  where p.cuenta_id = p_cuenta and d.negocio_id = v_negocio
                  order by p.id for update of p);
  insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
    values (nucleo.uuid_nuevo(), p_cuenta, v_negocio, p_postulacion, pg_catalog.now())
    on conflict (cuenta_id, negocio_id) where estado = 'activo' and cuenta_id is not null do nothing;
  get diagnostics v_nuevos = row_count;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, con la hora de la entrevista.
  for v_pasada in
    update empleo.entrevista e set situacion = 'realizada'
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion = 'aceptada'
        and e.inicia_en <= pg_catalog.now()
      returning e.id, e.postulacion_id, e.inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_pasada.postulacion_id, p_cuenta, 'entrevista_realizada', 'persona',
              v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente con ese negocio se cancela por ella: el negocio lo
  -- ve como una cancelación de la persona y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada')
      order by e.postulacion_id
      for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    perform empleo.cancelar_entrevista_trabada(v_negocio, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  -- Deja de estar en las listas de ese negocio, en todos sus locales, también si ya
  -- lo había bloqueado (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.cuenta_id = p_cuenta and g.negocio_id = v_negocio));
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_nuevos > 0;
end
$function$
;

-- Si la fecha que la dueña leyó sigue valiendo (RF-TAL-60): no, si después de leerla un negocio le respondió una postulación, porque entonces algo volvió a estar en curso y el plazo empieza otra vez.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.borrado_que_vale(p_cuenta uuid, p_fecha timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select p_fecha is not null
     and not exists (select 1 from empleo.postulacion p
                      where p.cuenta_id = p_cuenta and p.estado = 'activo'
                        and p.respondida_en > p_fecha
                              - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_para_borrar_el_perfil')))
$function$
;

-- Frena todo cambio de control.cambio_de_ficha que no sea reemplazar, cancelar o resolver el que espera, o vaciar el texto de uno resuelto (RF-TAL-54).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.cambio_de_ficha_solo_avanza()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (new.id, new.negocio_id, new.pais_codigo) is not distinct from (old.id, old.negocio_id, old.pais_codigo) then
    -- Mientras espera, el negocio lo cambia por otro, el equipo lo resuelve o se cancela.
    if old.situacion = 'pendiente' then
      -- Al resolverlo, el texto es el que se leyó.
      if new.situacion in ('aprobado', 'no_aprobado')
         and (new.nombre, new.frase, new.vaciado_en) is distinct from (old.nombre, old.frase, old.vaciado_en) then
        raise exception 'Un cambio de la ficha se resuelve con el texto que se leyó' using errcode = 'CV002';
      end if;
      return new;
    end if;
    -- Resuelto, solo se vacía su texto, una vez.
    if old.vaciado_en is null and new.vaciado_en is not null
       and (new.situacion, new.motivo_codigo, new.resuelto_en) is not distinct from (old.situacion, old.motivo_codigo, old.resuelto_en) then
      return new;
    end if;
  end if;
  raise exception 'Un cambio de la ficha ya resuelto no cambia: solo se vacía su texto' using errcode = 'CV002';
end
$function$
;

-- Los cambios de nombre o de frase que esperan al equipo, el más antiguo primero, hasta 100 (50 si no se dice): si cambia el nombre, la frase o los dos, y desde cuándo. No dice de qué negocio ni qué escribió, así que no anota; para eso está empleo.leer_cambio_de_ficha. Solo el equipo que revisa la cola (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cambios_de_ficha_del_equipo(p_limite integer)
 RETURNS TABLE(cambio_id uuid, cambia_nombre boolean, cambia_frase boolean, entro_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.revisar_equipo();
  return query
    select c.id, c.nombre is not null, c.frase is not null, c.creado_en from control.cambio_de_ficha c
     where c.situacion = 'pendiente'
     order by c.creado_en, c.id
     limit least(greatest(coalesce(p_limite, 50), 1), 100);
end
$function$
;

-- Cancela el cambio de nombre o de frase que espera al equipo (RF-TAL-54): su texto se vacía y lo público no cambia. Pide la versión de la ficha que se vio: si otra persona guardó antes, CV057. Cancelar uno ya cancelado da lo mismo; uno que el equipo ya resolvió, CV054; uno de otro negocio, CV043. Solo quien administra todo el negocio (CV044). El mismo op_id no lo hace dos veces.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cancelar_cambio_de_ficha(p_op_id uuid, p_cambio uuid, p_version integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cambio control.cambio_de_ficha;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('cambio', p_cambio, 'version', p_version));
begin
  perform empleo.revisar_contexto();
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio cambia su ficha' using errcode = 'CV044';
  end if;
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_cambio_de_ficha', v_huella) is not null then
    return;
  end if;
  select * into v_cambio from control.cambio_de_ficha c
    where c.id = p_cambio and c.negocio_id = v_tenant for update;
  if not found then
    raise exception 'El cambio no existe para ese negocio' using errcode = 'CV043';
  end if;
  if v_cambio.situacion in ('aprobado', 'no_aprobado') then
    raise exception 'El equipo ya resolvió el cambio' using errcode = 'CV054';
  end if;
  if v_cambio.situacion = 'pendiente' then
    -- Otra persona pudo escribir otro en el mismo cambio: se cancela el que se vio.
    if p_version is distinct from (select f.version from empleo.ficha_del_negocio f where f.tenant_id = v_tenant) then
      raise exception 'La ficha cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update control.cambio_de_ficha
       set situacion = 'cancelado', nombre = null, frase = null, resuelto_en = pg_catalog.now(),
           vaciado_en = pg_catalog.now(), estado = 'eliminado'
     where id = v_cambio.id;
    -- La misma versión para toda la ficha: quien la tenía abierta lee que cambió.
    update empleo.ficha_del_negocio set frase = frase where tenant_id = v_tenant;
    perform empleo.vaciar_huellas_de_la_ficha('infinity');
  end if;
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_cambio_de_ficha', p_cambio, v_huella, null);
end
$function$
;

-- Cancela una entrevista vigente de ese negocio por el lado que se diga (persona, negocio o coddvisor), sin nadie abierto (RF-TAL-16): abre el negocio y vuelve al contexto de quien llamó. Deja lo mismo que la puerta de ese lado (empleo.cancelar_entrevista_trabada). Devuelve si la canceló: una que ya no está vigente, o que no es de ese negocio, no cambia. No revisa quién lo pide, ni si su hora ya pasó. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cancelar_entrevista_de(p_negocio uuid, p_entrevista uuid, p_lado text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_id uuid;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_pais text;
  v_cancelada boolean := false;
begin
  if p_negocio is null or p_entrevista is null or p_lado is null then
    raise exception 'Cancelar pide el negocio, la entrevista y quién la cancela' using errcode = '22004';
  end if;
  if p_lado not in ('persona', 'negocio', 'coddvisor') then
    raise exception 'El lado % no existe', p_lado using errcode = '22023';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, null);
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_de');
  select e.postulacion_id into v_id from empleo.entrevista e
    where e.id = p_entrevista and e.negocio_id = p_negocio and e.estado = 'activo';
  if found then
    -- Primero la postulación, después la entrevista: el orden de toda puerta.
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_id for update;
    select e.* into strict v_entrevista from empleo.entrevista e where e.id = p_entrevista for update;
    -- Aunque su hora ya haya pasado: en la copia seguía en pie, y se había
    -- cancelado antes de ocurrir.
    if v_entrevista.situacion in ('propuesta', 'aceptada') then
      select a.pais_codigo into strict v_pais from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
      perform empleo.cancelar_entrevista_trabada(p_negocio, v_postulacion, v_entrevista, v_pais, p_lado);
      v_cancelada := true;
    end if;
  end if;
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cancelada;
end
$function$
;

-- El negocio abierto cancela una entrevista vigente de una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13), con su membresía vigente y el permiso de revisar en el local (CV042, CV044, CV043), revisados después de cada espera, y la versión que vio (CV076 si cambió o ya no está vigente). Una aceptada cuya hora ya pasó ya se hizo: CV077 con ya_paso en el detalle, y no se anota nada. Desde entonces el celular deja de entregarse. Anota el paso en la línea de tiempo. Si la persona ya la había aceptado, con el candado empleo.cancelaciones del negocio la anota en control.cancelacion_del_negocio con la hora del reloj y, con talento.cancelaciones_para_revisar en talento.dias_de_cancelaciones días, deja al negocio en la cola del equipo (empleo.revisar_cancelaciones). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cancelar_entrevista_del_negocio(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_postulacion_id uuid;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  if empleo.operacion_del_negocio_hecha(p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  perform nucleo.abrir_puerta('empleo.cancelar_entrevista_del_negocio');
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e where e.id = p_entrevista and e.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, v_postulacion_id);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.postulacion_id = v_postulacion.id for update;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: no se cancela ni cuenta para la cola.
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
    v_local.establecimiento_id, v_local.pais_codigo);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$function$
;

-- Cancelar una entrevista del lado del negocio, para las puertas: si la persona ya la había aceptado, toma el candado empleo.cancelaciones del negocio y, después de esa espera, revisa otra vez el permiso de revisar en el local. Lo demás lo hace empleo.cancelar_entrevista_trabada. Pide la puerta firmada abierta, la postulación y la entrevista trabadas, la entrevista vigente y, si es aceptada, que su hora no haya pasado. La llaman empleo.cancelar_entrevista_del_negocio y, desde R8, empleo.responder; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cancelar_entrevista_por_el_negocio(p_tenant uuid, p_postulacion empleo.postulacion, p_entrevista empleo.entrevista, p_establecimiento uuid, p_pais_codigo text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Cancelar una que la persona ya aceptó cuenta para la cola del equipo. Se
  -- anota con el candado que las cuenta tomado y con la hora del reloj: una
  -- resolución del equipo a la vez queda antes o después, nunca en medio. Tras
  -- esa espera se revisa otra vez el permiso.
  if p_entrevista.situacion = 'aceptada' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
    perform empleo.revisar_permiso('talento.revisar_postulantes', p_establecimiento);
  end if;
  perform empleo.cancelar_entrevista_trabada(p_tenant, p_postulacion, p_entrevista, p_pais_codigo);
end
$function$
;

-- El núcleo de cancelar una entrevista (RF-TAL-14): la deja cancelada por ese lado (persona, negocio o coddvisor; negocio, si no se dice) y anota el paso en la línea de tiempo. Si la cancela el negocio y la persona ya la había aceptado, la cuenta en control.cancelacion_del_negocio con el candado empleo.cancelaciones del negocio y revisa si va a la cola del equipo; solo para eso usa el país. No revisa quién lo pide. Pide la puerta firmada abierta, o a la persona de la entrevista, y la postulación y la entrevista vigente trabadas. La llaman las puertas que cancelan, el local olvidado, empleo.retirar_aviso_de y empleo.cancelar_entrevista_de; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cancelar_entrevista_trabada(p_tenant uuid, p_postulacion empleo.postulacion, p_entrevista empleo.entrevista, p_pais_codigo text, p_lado text DEFAULT 'negocio'::text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta_al_negocio boolean := p_lado = 'negocio' and p_entrevista.situacion = 'aceptada';
begin
  -- Solo las del negocio se cuentan, y solo si la persona ya había aceptado. El
  -- mismo candado que las cuenta: quien viene de la puerta ya lo tiene y no
  -- espera.
  if v_cuenta_al_negocio then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
  end if;
  update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = p_lado, cancelada_en = pg_catalog.now()
    where id = p_entrevista.id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion.id, p_postulacion.cuenta_id, 'entrevista_cancelada', p_lado,
            pg_catalog.clock_timestamp(), p_entrevista.id);
  if v_cuenta_al_negocio then
    insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en)
      values (p_entrevista.id, p_tenant, pg_catalog.clock_timestamp());
    perform empleo.revisar_cancelaciones(p_tenant, p_postulacion.aviso_publicado_id, p_pais_codigo);
  end if;
end
$function$
;

-- La persona abierta por el portero cancela una entrevista suya (CV043 si no lo es), propuesta o aceptada, en la versión que vio (CV076); una aceptada cuya hora ya pasó ya se hizo (CV077, con ya_paso en el detalle). El negocio lo ve en la línea de tiempo y deja de recibir su celular. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra entrevista, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cancelar_mi_entrevista(p_op_id uuid, p_entrevista uuid, p_version integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('entrevista', p_entrevista));
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'cancelar_entrevista', v_huella) is not null then
    return 'cancelada';
  end if;
  v_entrevista := empleo.trabar_mi_entrevista(v_cuenta, p_entrevista);
  if v_entrevista.situacion not in ('propuesta', 'aceptada') or p_version is distinct from v_entrevista.version then
    raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
  end if;
  if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.now() then
    raise exception 'La entrevista ya pasó' using errcode = 'CV077', detail = 'ya_paso';
  end if;
  select p.* into strict v_postulacion from empleo.postulacion p
    where p.id = v_entrevista.postulacion_id and p.cuenta_id = v_cuenta;
  perform empleo.cancelar_entrevista_trabada(v_entrevista.negocio_id, v_postulacion, v_entrevista, null, 'persona');
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'cancelar_entrevista', p_entrevista, v_huella,
    pg_catalog.jsonb_build_object('situacion', 'cancelada'));
  return 'cancelada';
end
$function$
;

-- Los catálogos de visitas tienen siempre, vigentes ahora, un origen sin enlace, uno del resto y una página del resto (23514). Se puede diferir hasta confirmar.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.catalogos_de_visita_completos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
begin
  if not exists (select 1 from empleo.origen_de_visita o
                  where o.forma_de_reconocer = 'sin_enlace' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                    and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.origen_de_visita o
                     where o.forma_de_reconocer = 'el_resto' and o.estado = 'activo' and o.vigente_desde <= v_ahora
                       and (o.vigente_hasta is null or v_ahora < o.vigente_hasta))
     or not exists (select 1 from empleo.tipo_de_pagina t
                     where t.es_el_resto and t.estado = 'activo' and t.vigente_desde <= v_ahora
                       and (t.vigente_hasta is null or v_ahora < t.vigente_hasta)) then
    raise exception 'El catálogo de visitas se quedaría sin el origen sin enlace, el del resto o la página del resto' using errcode = '23514';
  end if;
  return null;
end
$function$
;

-- El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue), y hasta las horas de talento.horas_celular_despues vigentes el día en que la persona aceptó, contadas desde la hora de la entrevista (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13). Anota cada entrega, también la de un op_id repetido, en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que lo lee y lo anota (RF-TAL-11); empleo.contacto_de_postulacion solo la llama. Con él devuelve hasta cuándo se puede ver (visible_hasta) y la hora en que se entregó, la misma que queda anotada (visto_en): con las dos, la pantalla cuenta lo que falta sin creerle a su reloj y deja de mostrarlo a tiempo.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.celular_de_postulacion(p_op_id uuid, p_postulacion uuid)
 RETURNS TABLE(celular text, visible_hasta timestamp with time zone, visto_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
  v_repetida boolean;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
  v_hasta timestamptz;
  v_visto timestamptz;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida no se anota otra operación, pero se vuelve a mirar la entrevista
  -- y la entrega se anota: el celular nunca se guarda en la operación.
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'contacto', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.celular_de_postulacion');
  -- Trabada, como al leer: olvidar a la persona espera o ya terminó.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  v_entrevista := empleo.entrevista_vigente(p_postulacion);
  -- La hora de la entrega, después de esperar la postulación: si la espera cruzó
  -- el límite, el celular ya no sale.
  v_visto := pg_catalog.clock_timestamp();
  -- Fuera de Me interesa o con el proceso detenido (por el RUC, por un retiro
  -- del equipo o en revisión), tampoco. Cerrar un aviso pausado no lo abre.
  if v_postulacion.situacion <> 'me_interesa'
     or not empleo.el_proceso_sigue(v_tenant, v_postulacion.aviso_publicado_id)
     or v_entrevista.situacion is distinct from 'aceptada' then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  -- La ventana es la que la persona aceptó: la política vigente ese día.
  v_hasta := v_entrevista.inicia_en
    + pg_catalog.make_interval(hours => empleo.horas_celular_despues(v_local.pais_codigo, v_entrevista.aceptada_en));
  if v_visto > v_hasta then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'contacto');
  -- Cada entrega, también la de un op_id repetido: cada vez que el negocio lo
  -- ve queda anotado (decisión 2 del 7-dic-2026), y la persona lo ve.
  insert into empleo.celular_visto (id, postulacion_id, cuenta_id, visto_en)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, v_visto);
  if not v_repetida then
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'contacto', p_postulacion, v_huella, '{}'::jsonb);
  end if;
  perform nucleo.cerrar_puerta();
  return query select v_postulacion.celular_enviado, v_hasta, v_visto;
end
$function$
;

-- Cierra un aviso del negocio abierto (CV043 si no es suyo), con el permiso de publicar en su local (CV044), por su motivo (22023 si no es de la lista) y desde lo que vio (p_desde; vacío, 22004). Con termino, cada postulación que se lee enviada (empleo.esperan_respuesta) pasa a aviso_cerrado con su paso dado por el aviso y libera su cupo; también termina uno que se estaba corrigiendo. Con corregir, nadie recibe nada y se fija hasta cuándo (empleo.plazo_para_corregir). Me interesa y lo ya respondido no cambian. Deja de mostrarse y, si esperaba al equipo, su caso de primer aviso o de aviso retirado queda cerrada_por_el_negocio. Devuelve situacion, avisadas (cuántas recibieron el cierre, solo las que ve el negocio) y yaEstaba: verdadero si no hizo nada porque ya no está como se vio, porque el equipo lo retiró (RF-TAL-17), porque ya se puede corregir o porque ya estaba terminado. Toma el candado del negocio. El mismo op_id repetido devuelve lo mismo; con otro aviso, motivo o desde, CV051 (RF-TAL-23).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid, p_motivo text, p_desde text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('aviso', p_aviso_id, 'motivo', p_motivo, 'desde', p_desde));
  v_hecha jsonb;
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar, que anotar el RUC y que la cola del equipo:
  -- cerrar y aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como publicar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'cerrar_aviso', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  if p_motivo is null or p_motivo not in ('termino', 'corregir') then
    raise exception 'Cerrar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Se cierra desde lo que el negocio vio: nunca a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  select p.* into v_publico from empleo.aviso_publicado p
    where p.id = p_aviso_id
      and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    -- No «for update»: quien quita su postulación de la lista la escribe dos
    -- veces, y la segunda revisa sus claves foráneas (for key share) sobre esta
    -- fila mientras el cierre espera esa postulación. Se trabarían entre sí.
    -- Con postular (for share) sigue chocando, que es lo que hace falta.
    for no key update;
  -- No se hace nada y se responde cómo está si:
  --   ya no está como lo vio (otro lo cerró, lo publicó o el RUC lo pausó);
  --   el equipo lo retiró: cerrar no deshace un retiro (RF-TAL-17);
  --   quiere corregir algo que ya no se muestra: ya lo puede cambiar.
  if v_aviso.situacion <> p_desde
     or (v_aviso.situacion = 'rechazado'
         and empleo.retirada_por_el_equipo(v_tenant, p_aviso_id, v_publico.numero_de_version))
     or (p_motivo = 'corregir' and v_aviso.situacion in ('borrador', 'rechazado', 'cerrado')) then
    -- Se anota igual: el mismo pedido, repetido cuando el aviso ya volvió a
    -- estar como lo vio, no lo cierra.
    v_resultado := pg_catalog.jsonb_build_object('situacion', v_aviso.situacion, 'avisadas', 0, 'yaEstaba', true);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
    return v_resultado;
  end if;
  v_resultado := empleo.cerrar_aviso_trabado(v_aviso, v_publico, p_motivo);
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'cerrar_aviso', p_aviso_id, v_huella, v_resultado);
  return v_resultado;
end
$function$
;

-- El núcleo de cerrar un aviso (RF-TAL-23): cierra el aviso y su cara pública (vacía si nunca se publicó), retira su caso de la cola si esperaba al equipo y, con termino, cierra cada postulación que esperaba respuesta. Devuelve lo que responde empleo.cerrar_aviso. No revisa quién lo pide ni guarda un op_id. Se llama con el negocio del aviso firmado, su candado empleo.publicaciones tomado y las dos filas trabadas. Lo llaman empleo.cerrar_aviso y el local olvidado (RF-TAL-16); la aplicación no lo ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cerrar_aviso_trabado(p_aviso empleo.aviso, p_publico empleo.aviso_publicado, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz;
  v_ids uuid[] := '{}';
  v_avisadas integer := 0;
begin
  -- La hora se toma con la cara pública trabada: quien postuló antes de este
  -- candado ya confirmó y entra; quien espera, ya no lo encuentra a la vista.
  v_ahora := pg_catalog.clock_timestamp();

  if p_motivo = 'termino' then
    perform nucleo.abrir_puerta('empleo.cerrar_aviso');
    -- Trabadas por id: retirar o responder a la vez espera o ya terminó.
    perform 1 from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso.id and p.negocio_id = p_aviso.tenant_id and p.situacion = 'enviada'
      order by p.id for update;
    -- En una sentencia aparte, ya con las filas trabadas: lo que se retiró o
    -- se respondió mientras esperaba aquí ya se ve.
    select coalesce(pg_catalog.array_agg(e.id), '{}'), (pg_catalog.count(*) filter (where e.la_ve))::integer
      into v_ids, v_avisadas
      from empleo.esperan_respuesta(p_aviso.tenant_id, p_aviso.id, v_ahora) e;
    update empleo.postulacion set situacion = 'aviso_cerrado' where id = any (v_ids);
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
      select nucleo.uuid_nuevo(), p.id, p.cuenta_id, 'aviso_cerrado', 'aviso', v_ahora
      from empleo.postulacion p where p.id = any (v_ids);
    perform nucleo.cerrar_puerta();
  end if;

  if p_aviso.situacion <> 'cerrado' then
    update empleo.aviso set situacion = 'cerrado' where tenant_id = p_aviso.tenant_id and id = p_aviso.id;
  end if;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'cerrada_por_el_negocio', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = p_aviso.tenant_id and r.aviso_id = p_aviso.id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  -- La cara pública. Un plazo que ya pasó se queda: borrarlo volvería a mostrar
  -- como enviado lo que la persona ya leyó cerrado. Lo ya cerrado sin nada que
  -- cambiar no se vuelve a escribir: su última hora dice cuándo terminó.
  if p_publico.situacion in ('visible', 'pausado') then
    update empleo.aviso_publicado set situacion = 'cerrado',
        corregir_hasta = case when p_motivo = 'corregir' then empleo.plazo_para_corregir(p_publico, v_ahora) end
      where id = p_aviso.id;
  elsif p_motivo = 'termino' and p_publico.corregir_hasta > v_ahora then
    update empleo.aviso_publicado set corregir_hasta = null where id = p_aviso.id;
  end if;

  -- Terminar lo ya terminado no cambió nada. Mira avisadas, que no cuenta a quien
  -- bloqueó al negocio: con las que pasaron (v_ids), un aviso cerrado antes de R8
  -- diría que alguien más esperaba, y solo de quien lo bloqueó (RF-TAL-13). A esa
  -- persona el cierre le llega igual.
  return pg_catalog.jsonb_build_object('situacion', 'cerrado', 'avisadas', v_avisadas,
    'yaEstaba', p_aviso.situacion = 'cerrado' and v_avisadas = 0
                and not coalesce(p_publico.corregir_hasta > v_ahora, false));
end
$function$
;

-- Las cifras de Talento que ve el equipo (RF-TAL-24), en vivo y en la zona del país que regía cada día (pais.zona_horaria; sin ella, CV040): la serie por día o por hora de desde a hasta (visitas, postulaciones por enviada_en y respondidas a tiempo, con la primera respuesta del negocio antes de su vence_en), lo más visto, de dónde llegan y desde qué equipo, y lo de ahora: negocios verificados (los que publicaron en el país y cuya última consulta del RUC lo dio activo y habido) y avisos abiertos y pausados. Solo sumas, de lo activo (BD-18): ningún nombre ni id de un negocio, un aviso o una persona. No anota nada. Solo una persona del equipo abierta en Talento con la parte «cifras» abierta (CV052). Por día hasta un año y por hora hasta una semana (22023). Lee las postulaciones sin negocio, solo para sumar.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cifras_de_talento(p_pais text, p_desde date, p_hasta date, p_unidad text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_inicio timestamptz;
  v_fin timestamptz;
  v_paso interval;
  v_tope integer;
  v_resultado jsonb;
begin
  -- Solo una persona del equipo abierta en Talento cuyo rol ve las cifras, con
  -- su segundo paso: un rol de otro sistema no llega a las de Talento (como la
  -- cola, 20261219100000_la_cola_exige_talento.sql).
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('cifras') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve las cifras' using errcode = 'CV052';
  end if;
  -- Por día, hasta un año; por hora, hasta una semana.
  v_tope := case p_unidad when 'dia' then 366 when 'hora' then 6 end;
  if v_tope is null or p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > v_tope then
    raise exception 'Las cifras se piden por día (hasta un año) o por hora (hasta una semana), de una fecha a otra' using errcode = '22023';
  end if;
  -- El período en instantes, para que el índice por enviada_en sirva: cada
  -- borde con la zona que regía ese día (03, «la fecha del hecho»).
  v_inicio := p_desde::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_desde)).valor;
  v_fin := (p_hasta + 1)::timestamp at time zone (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', p_hasta)).valor;
  v_paso := case p_unidad when 'dia' then interval '1 day' else interval '1 hour' end;

  -- Las postulaciones son de cada persona: se leen sin negocio, solo para sumar.
  perform nucleo.abrir_puerta_sin_negocio('empleo.cifras_de_talento');
  with dias as (
    -- Cada día del país con su zona de ese día, y sus bordes en instantes.
    select d::date as fecha_local, z.valor as zona,
           d::timestamp at time zone z.valor as desde, (d::date + 1)::timestamp at time zone z.valor as hasta
      from pg_catalog.generate_series(p_desde::timestamp, p_hasta::timestamp, interval '1 day') d
      cross join lateral nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', d::date) z),
  -- Los días seguidos con la misma zona, en un solo tramo: casi siempre uno,
  -- así cada postulación se une a pocos tramos y no a cada día.
  tramos as (
    select t.zona, pg_catalog.min(t.desde) as desde, pg_catalog.max(t.hasta) as hasta
      from (select x.zona, x.desde, x.hasta,
                   x.fecha_local - (pg_catalog.row_number() over (partition by x.zona order by x.fecha_local))::integer as grupo
              from dias x) t
     group by t.zona, t.grupo),
  periodos as (
    select g as inicio
      from pg_catalog.generate_series(p_desde::timestamp, (p_hasta + 1)::timestamp - v_paso, v_paso) g),
  visitas as (
    select case p_unidad when 'dia' then v.fecha_local::timestamp else v.fecha_local + pg_catalog.make_interval(hours => v.hora) end as inicio,
           v.tipo_de_pagina_codigo, v.origen_codigo, v.equipo, v.entradas
      from control.visita_por_hora v
     where v.pais_codigo = p_pais and v.fecha_local between p_desde and p_hasta and v.estado = 'activo'),
  -- Cada suma por período, de una sola pasada; la serie solo las junta.
  visitas_por_periodo as (
    select v.inicio, sum(v.entradas)::integer as n from visitas v group by v.inicio),
  postulaciones as (
    select pg_catalog.date_trunc(case p_unidad when 'dia' then 'day' else 'hour' end, p.enviada_en at time zone z.zona) as inicio,
           exists (select 1 from empleo.postulacion_evento e
                    where e.postulacion_id = p.id and e.quien = 'negocio' and e.estado = 'activo'
                      and e.ocurrido_en <= p.vence_en) as a_tiempo
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      join tramos z on p.enviada_en >= z.desde and p.enviada_en < z.hasta
     where p.enviada_en >= v_inicio and p.enviada_en < v_fin and a.pais_codigo = p_pais
       and p.estado = 'activo' and a.estado = 'activo'),
  postulaciones_por_periodo as (
    select x.inicio, count(*)::integer as n, (count(*) filter (where x.a_tiempo))::integer as a_tiempo
      from postulaciones x group by x.inicio),
  serie as (
    select pg_catalog.jsonb_build_object(
             'inicio', pg_catalog.to_char(r.inicio, case p_unidad when 'dia' then 'YYYY-MM-DD' else 'YYYY-MM-DD"T"HH24:00' end),
             'visitas', coalesce(v.n, 0),
             'postulaciones', coalesce(x.n, 0),
             'respondidasATiempo', coalesce(x.a_tiempo, 0)
           ) as fila, r.inicio
      from periodos r
      left join visitas_por_periodo v on v.inicio = r.inicio
      left join postulaciones_por_periodo x on x.inicio = r.inicio),
  avisos as (
    select a.situacion, d.negocio_id
      from empleo.aviso_publicado a
      join control.aviso_publicado_de d on d.aviso_publicado_id = a.id
     where a.pais_codigo = p_pais and a.vence_en > v_ahora and a.estado = 'activo')
  select pg_catalog.jsonb_build_object(
    'serie', coalesce((select pg_catalog.jsonb_agg(s.fila order by s.inicio) from serie s), '[]'::jsonb),
    'paginas', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.tipo_de_pagina_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'origenes', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                            from (select v.origen_codigo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    'equipos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', x.c, 'visitas', x.n) order by x.n desc, x.c)
                           from (select v.equipo as c, sum(v.entradas)::integer as n from visitas v group by 1) x), '[]'::jsonb),
    -- Los negocios que publicaron en el país y cuya última consulta del RUC lo dio activo y habido.
    'negociosVerificados', (select count(*)::integer from (
        select distinct on (vn.negocio_id) vn.situacion
          from control.verificacion_negocio vn
         where vn.estado = 'activo'
           and vn.negocio_id in (select d.negocio_id from control.aviso_publicado_de d
                                   join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
                                  where a.pais_codigo = p_pais and a.estado = 'activo')
         order by vn.negocio_id, vn.consultado_en desc, vn.id desc) u
       where u.situacion = 'activo_y_habido'),
    'avisosAbiertos', (select count(*)::integer from avisos a where a.situacion = 'visible'),
    'avisosPausados', (select count(*)::integer from avisos a where a.situacion = 'pausado'))
    into v_resultado;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$function$
;

-- La lista de códigos de un campo de lo que se guarda, sin repetir (22023 si no es una lista de textos). Vacío si el campo es null o una lista sin nada.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.codigos_elegidos(p_datos jsonb, p_campo text)
 RETURNS text[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_codigos text[];
begin
  if pg_catalog.jsonb_typeof(p_datos -> p_campo) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_datos -> p_campo) is distinct from 'array'
     or exists (select 1 from pg_catalog.jsonb_array_elements(p_datos -> p_campo) e
                 where pg_catalog.jsonb_typeof(e) <> 'string') then
    raise exception '% va en una lista de códigos', p_campo using errcode = '22023';
  end if;
  v_codigos := array(select pg_catalog.jsonb_array_elements_text(p_datos -> p_campo));
  if (select count(distinct c) from pg_catalog.unnest(v_codigos) c) <> pg_catalog.cardinality(v_codigos) then
    raise exception '% trae un código repetido', p_campo using errcode = '22023';
  end if;
  return nullif(v_codigos, '{}'::text[]);
end
$function$
;

-- Los casos pendientes de la cola del equipo de Coddvisor, hasta 100: primero el de motivo más grave (un caso sin reportes pesa cero), después el más antiguo. De un caso de reporte, cuántos reportes tiene (también los de pasado el tope) y su motivo más grave; nunca quién reportó. Corta en el límite con el índice de la cola antes de leer avisos y reportes. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.cola_del_equipo(p_limite integer)
 RETURNS TABLE(revision_id uuid, motivo_de_entrada text, puesto text, distrito text, entro_en timestamp with time zone, gravedad integer, reportes integer, motivo_mas_grave text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
begin
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'cola');
  -- La cola cruza negocios: la lee la puerta, como dueña de las tablas, sin
  -- abrir ninguno. Entrega solo lo que hace falta para elegir un caso; el
  -- más grave primero (D1: «posible trata» va primero), después el más antiguo.
  perform nucleo.firmar_contexto(null, v_cuenta);
  -- Primero se eligen los casos con el índice de la cola, cortando en el
  -- límite; recién después se lee el aviso y se cuentan sus reportes.
  return query
    select r.id, r.motivo_de_entrada, x.puesto, x.distrito, r.creado_en,
           r.gravedad::integer, coalesce(g.reportes, 0), g.motivo
    from (select c.* from control.revision_del_equipo c
           where c.situacion = 'pendiente' and c.estado = 'activo'
           order by c.gravedad desc, c.creado_en, c.id
           limit least(greatest(coalesce(p_limite, 50), 1), 100)) r
    left join lateral (
      select sum(y.veces)::integer as reportes,
             (pg_catalog.array_agg(m.codigo order by m.gravedad desc, m.orden))[1] as motivo
        from (select rp.motivo_codigo, 1 as veces from control.reporte_de_aviso rp
               where rp.revision_id = r.id and rp.estado = 'activo'
              union all
              select d.motivo_codigo, d.de_mas from control.reportes_del_dia d
               where d.revision_id = r.id and d.estado = 'activo') y
        join empleo.motivo_de_reporte m on m.codigo = y.motivo_codigo) g on r.motivo_de_entrada = 'reporte'
    cross join lateral empleo.aviso_del_caso(r.negocio_id, r.aviso_id, v_cuenta) x
    order by r.gravedad desc, r.creado_en, r.id;
end
$function$
;

-- El número del texto de consentimiento que se pide hoy. Sin uno vigente, CV070.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.consentimiento_vigente()
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_numero integer;
begin
  select max(c.numero) into v_numero from empleo.consentimiento_version c
    where c.estado = 'activo' and c.vigente_desde <= pg_catalog.now();
  if v_numero is null then
    raise exception 'No hay un texto de consentimiento vigente' using errcode = 'CV070';
  end if;
  return v_numero;
end
$function$
;

-- El celular solo, sin hasta cuándo se puede ver: llama a empleo.celular_de_postulacion, con sus mismas reglas y sus mismos errores (RF-TAL-11). Queda para el servidor publicado antes de esa puerta; se quita en otra migración cuando nadie la llame (BD-15).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.contacto_de_postulacion(p_op_id uuid, p_postulacion uuid)
 RETURNS text
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select c.celular from empleo.celular_de_postulacion(p_op_id, p_postulacion) c $function$
;

-- Lo que el negocio recibe del perfil (RF-TAL-10 y RF-TAL-53): nunca el correo, el celular ni la fecha de nacimiento. Lo elegido de las listas entra solo si la versión del consentimiento que se aceptó lo incluye, con su nombre y sin lo que no se llenó. Sin experiencia, no van los trabajos anteriores ni lo que escribió de ellos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.copia_del_perfil(p_perfil empleo.perfil_postulante, p_consentimiento integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_copia jsonb;
  v_incluye boolean;
begin
  -- Quien marca «Sin experiencia» no envía lo que escribió antes de sus trabajos. Sigue en su perfil hasta que lo quite.
  v_copia := pg_catalog.jsonb_build_object('nombre', p_perfil.nombre, 'distrito', p_perfil.distrito,
    'oficios', pg_catalog.to_jsonb(coalesce(p_perfil.oficios, '{}'::text[])),
    'experiencia', case when p_perfil.anios_de_experiencia is distinct from 'sin_experiencia' then p_perfil.experiencia end,
    'presentacion', p_perfil.presentacion);
  -- Solo lo que dice el texto que aceptó. Una versión que no lo dice no lo envía.
  select c.incluye_lo_elegido into v_incluye from empleo.consentimiento_version c where c.numero = p_consentimiento;
  if v_incluye is not true then
    return v_copia;
  end if;
  -- Va el nombre de cada opción, no solo su código: el negocio lee lo que se envió
  -- aunque la lista cambie. Lo que la persona no llenó no entra. Lo elegido y
  -- después retirado conserva su nombre.
  return v_copia || pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
    'estudios', (select o.nombre from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'estudios' and o.codigo = p_perfil.estudios),
    'aniosDeExperiencia', (select o.nombre from empleo.opcion_de_perfil o
                            where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'anios_de_experiencia'
                              and o.codigo = p_perfil.anios_de_experiencia),
    'trabajosAnteriores', case when p_perfil.anios_de_experiencia is distinct from 'sin_experiencia' then (
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oficio', t.trabajo ->> 'oficio', 'negocio', n.nombre,
                                  'tiempo', u.nombre) order by t.n)
        from pg_catalog.jsonb_array_elements(p_perfil.trabajos_anteriores) with ordinality t(trabajo, n)
        join empleo.opcion_de_perfil n on n.pais_codigo = p_perfil.pais_codigo and n.lista = 'tipo_de_negocio'
                                      and n.codigo = t.trabajo ->> 'negocio'
        join empleo.opcion_de_perfil u on u.pais_codigo = p_perfil.pais_codigo and u.lista = 'tiempo'
                                      and u.codigo = t.trabajo ->> 'tiempo') end,
    'horarios', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'horario' and o.codigo = any (p_perfil.horarios)),
    'jornadas', (select pg_catalog.jsonb_agg(o.nombre order by o.orden, o.codigo) from empleo.opcion_de_perfil o
                  where o.pais_codigo = p_perfil.pais_codigo and o.lista = 'jornada' and o.codigo = any (p_perfil.jornadas)),
    'distritosDondePuede', (
      select pg_catalog.jsonb_agg(d.nombre_a_la_vista order by e.n)
        from pg_catalog.unnest(p_perfil.distritos_donde_puede) with ordinality e(codigo, n)
        join nucleo.division_territorial d on d.pais_codigo = p_perfil.pais_codigo and d.codigo = e.codigo),
    'sabeHacer', (select pg_catalog.jsonb_agg(q.nombre order by q.orden, q.codigo) from empleo.requisito q
                   where q.pais_codigo = p_perfil.pais_codigo and q.codigo = any (p_perfil.sabe_hacer)),
    'puedeEmpezarYa', case when empleo.puede_empezar_ya(p_perfil.puede_empezar_desde, p_perfil.pais_codigo) then true end));
end
$function$
;

-- La dueña principal del negocio abierto corrige su identificador tributario mientras no envió ningún aviso a publicar (CV114), con el candado de las publicaciones. Dice qué identificador vio: si ya no es ese, CV116. Repetirla con el mismo op_id no hace nada; con otro identificador, CV051. El identificador llega ya revisado con la regla del país.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.corregir_identificador_tributario(p_op_id uuid, p_visto text, p_identificador text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedido text;
  v_de_hoy text;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar y anotar una consulta: no se cruzan.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- Quién, antes de responder un op_id ya hecho (como publicar_aviso).
  if not identidad.es_la_duena_principal() then
    raise exception 'Solo la dueña principal corrige el identificador' using errcode = 'CV089';
  end if;
  if empleo.operacion_hecha(p_op_id, 'corregir_identificador', v_tenant) then
    -- Lo que pidió esa vez. Sin anotación pidió el mismo que vio.
    select c.identificador_nuevo into v_pedido from control.correccion_del_identificador c
      where c.negocio_id = v_tenant and c.op_id = p_op_id and c.estado = 'activo';
    if not found then
      v_pedido := p_visto;
    end if;
    if v_pedido is distinct from p_identificador then
      raise exception 'El op_id % ya se usó en otra operación', p_op_id using errcode = 'CV051';
    end if;
    return;
  end if;
  -- Si el negocio abierto es otro que el que la persona mira, eso es lo primero
  -- que tiene que leer: lo demás hablaría de un negocio que no ve.
  select e.identificador_tributario into v_de_hoy from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  if v_de_hoy is distinct from p_visto then
    raise exception 'El identificador ya no es el que la persona vio' using errcode = 'CV116';
  end if;
  if exists (select 1 from empleo.publicacion_usada p where p.tenant_id = v_tenant) then
    raise exception 'El negocio ya envió un aviso: su identificador no se corrige aquí' using errcode = 'CV114';
  end if;
  perform identidad.cambiar_identificador_tributario(p_op_id, p_visto, p_identificador);
  perform empleo.anotar_operacion(p_op_id, 'corregir_identificador', v_tenant);
end
$function$
;

-- Por cada aviso: cuántas postulaciones esperan su primera respuesta (las que se leen enviadas, las mismas de empleo.esperan_respuesta con la_ve, que cuenta y cierra al cerrar un aviso), en cuántas conversaciones de Me interesa el último mensaje es de la persona, cuántas postularon (el total de la lista) y cuándo cumple sus días sin respuesta la primera que espera (empleo.postulacion.vence_en). Cuenta solo lo que ve el negocio (empleo.la_ve_el_negocio). Es la única cuenta: la usan empleo.lo_que_espera_al_negocio (Mis avisos, RF-TAL-39) y empleo.pendientes_del_negocio (Inicio, RF-TAL-58), con la puerta de su negocio abierta y los avisos que ya revisaron. No mira de quién es el aviso ni el permiso. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cuentas_de_avisos(p_negocio uuid, p_avisos uuid[])
 RETURNS TABLE(aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer, primera_vence_en timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select v.id, e.esperan,
           (select pg_catalog.count(*)::integer
            from empleo.postulacion p
            where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio
              -- Va aparte, aunque la_ve_el_negocio ya mire el estado: usa el índice postulacion_me_interesa y
              -- se salta lo ya terminado antes de revisar si el negocio lo ve.
              and p.situacion = 'me_interesa' and p.estado = 'activo'
              and (select m.quien from empleo.mensaje m
                   where m.postulacion_id = p.id and m.estado = 'activo'
                   order by m.escrito_en desc, m.id desc limit 1) = 'persona'
              and empleo.la_ve_el_negocio(p_negocio, p)),
           e.postularon, e.primera_vence_en
    from pg_catalog.unnest(p_avisos) v (id)
    -- Si una enviada de este aviso todavía se lee enviada depende del aviso, no de la persona: se pregunta una vez
    -- por aviso, como en empleo.postulaciones_con_etapa. Un aviso que nunca salió no tiene fila: nadie espera.
    left join lateral (
      select empleo.postulacion_a_la_vista('enviada', 'activo', a.vence_en, a.corregir_hasta) = 'enviada' as abierto
      from empleo.aviso_publicado a where a.id = v.id) x on true
    cross join lateral (
      select pg_catalog.count(*)::integer as postularon,
             (pg_catalog.count(*) filter (where x.abierto and p.situacion = 'enviada'))::integer as esperan,
             pg_catalog.min(p.vence_en) filter (where x.abierto and p.situacion = 'enviada') as primera_vence_en
      from empleo.postulacion p
      where p.aviso_publicado_id = v.id and p.negocio_id = p_negocio
        -- La condición de empleo.la_ve_el_negocio va escrita aquí, a sabiendas: llamarla por cada postulación
        -- tardaba 0.3 segundos con 20,000. Si una cambia, cambia la otra: lo-que-espera-al-negocio.test.ts compara
        -- estos números con la lista y con empleo.esperan_respuesta en cada forma de salir de ellas.
        and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada') and p.quitada_en is null
        and not exists (select 1 from control.revision_del_equipo r
                        where r.negocio_id = p_negocio and r.aviso_id = p.aviso_publicado_id
                          and r.situacion = 'retirada_por_el_equipo'
                          and r.numero_de_version_retirada >= p.numero_de_version_del_aviso)
        and not exists (select 1 from empleo.bloqueo b
                        where b.cuenta_id = p.cuenta_id and b.negocio_id = p_negocio and b.estado = 'activo')) e
  $function$
;

-- Cuántas postulaciones de la cuenta a avisos de ese país ocupan cupo hoy y cuándo se libera la primera (RF-TAL-15). Ocupa la que sigue enviada, no venció su espera y se lee enviada (empleo.postulacion_a_la_vista): la de un aviso vencido o fuera de su plazo para corregir ya no ocupa, sin un trabajo que la escriba (RF-TAL-23). Se libera en lo primero que llegue: su espera, el vencimiento del aviso o el fin del plazo para corregir.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.cupo_ocupado(p_cuenta uuid, p_pais_codigo text, OUT ocupadas integer, OUT se_libera_en timestamp with time zone)
 RETURNS record
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select count(*)::integer, min(least(p.vence_en, a.vence_en, a.corregir_hasta)) from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = p_cuenta and p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
        and a.pais_codigo = p_pais_codigo
        and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada'
  $function$
;

-- Si la regla de una cuenta para cada lado rige y si la cuenta abierta trabaja en un negocio (RF-TAL-60): lo poco que cada página necesita para su menú. Lo demás lo dice empleo.mi_lado.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.de_que_lado()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.jsonb_build_object('rige', empleo.una_cuenta_por_lado(),
                                       'trabaja', identidad.trabaja_en_un_negocio(empleo.revisar_persona()))
$function$
;

-- Cada postulación pedida que es del negocio y sigue a la vista (empleo.la_ve_el_negocio), con el día de hoy en el huso de su local y ese local. La usa solo empleo.leer_postulaciones, con la puerta abierta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.dia_de_cada_postulacion(p_tenant uuid, p_ids uuid[])
 RETURNS TABLE(postulacion_id uuid, fecha date, establecimiento_id uuid)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select p.id, (pg_catalog.now() at time zone l.zona_horaria)::date, l.id
    from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id and d.negocio_id = p_tenant
    join empleo.aviso a on a.tenant_id = p_tenant and a.id = p.aviso_publicado_id
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where p.id = any(p_ids) and empleo.la_ve_el_negocio(p_tenant, p)
  $function$
;

-- Cuántos días de lo que cambió muestra Novedades (RF-TAL-63): la política talento.dias_de_novedades, una para todos.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.dias_de_novedades()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select empleo.politica_de_hoy(null, 'talento.dias_de_novedades') $function$
;

-- Los días de publicación más largos de cualquier plan: el mayor talento.dias_publicado de configuracion.derecho, en cualquier estado (CV041 si ningún plan lo tiene), para no sacar de la lista un aviso que se publicó con un plan que después cambió. Acota la lista pública (RF-TAL-07): nada a la vista se publicó hace más días. Bajar los días de un plan saca de la lista, antes de vencer, los avisos ya publicados con más días: se planea junto con lo que ya está a la vista.
-- dueño: migrador; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.dias_de_publicacion_mas_largos()
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_dias integer;
begin
  select pg_catalog.max(d.valor) into v_dias
    from configuracion.derecho d
   where d.clave = 'talento.dias_publicado';
  -- Sin el derecho, la lista no se vacía en silencio: CV041, como en
  -- configuracion.derecho_del_negocio.
  if v_dias is null then
    raise exception 'Ningún plan tiene el derecho talento.dias_publicado' using errcode = 'CV041';
  end if;
  return v_dias;
end;
$function$
;

-- Con cuántos días o menos un aviso a la vista está «por vencer» en Mis avisos (RF-TAL-51): la política talento.dias_por_vencer que rige hoy en ese país. No lee nada de un negocio ni de una persona.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.dias_por_vencer(p_pais_codigo text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_por_vencer') $function$
;

-- El disparador que le da su dirección a un aviso cuando se publica por primera vez.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.direccion_al_publicar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.poner_direccion(new.id, new.puesto, new.distrito, new.oficio_codigo);
  return null;
end
$function$
;

-- Frena (CV002) todo cambio en la dirección de un aviso que no sea vaciar sus palabras: el código y el aviso no cambian nunca (RF-TAL-31).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.direccion_solo_pierde_palabras()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (new.codigo, new.estado) is distinct from (old.codigo, old.estado)
     or (new.palabras is distinct from old.palabras and new.palabras <> '') then
    raise exception 'La dirección de un aviso no cambia: solo pierde sus palabras, cuando se borra la dirección del local' using errcode = 'CV002';
  end if;
  return new;
end
$function$
;

-- La marca de la dirección nace con quién, salvo la que se vuelve a quitar al restaurar una copia, con la fuente al_restaurar y una entrada de ese local en control.acceso_retirado (R21, RF-TAL-14). Frena todo cambio de control.direccion_verificada que no sea vaciar quién la puso pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25) o vaciar una vez la huella de un local olvidado, con su fecha (R21, RF-TAL-16).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.direccion_solo_vacia_quien()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    -- Una sola excepción: la que se vuelve a quitar al restaurar una copia. Quién
    -- la quitó se perdió con ella; que se quitó lo dice la entrada de ese local.
    if new.verificada_por is null
       and not (new.fuente is not distinct from 'al_restaurar'
                and control.acceso_ya_retirado('direccion', new.establecimiento_id)) then
      raise exception 'La marca de la dirección dice quién la puso' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.verificada_por is null and old.verificada_por is not null
     and (new.id, new.negocio_id, new.establecimiento_id, new.huella_de_la_direccion, new.esta_verificada, new.fuente,
          new.verificada_en, new.estado, new.olvidado_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.huella_de_la_direccion, old.esta_verificada,
          old.fuente, old.verificada_en, old.estado, old.olvidado_en)
     and old.verificada_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  -- El local se olvidó: la huella se vacía una vez, y nada más cambia (R21).
  if old.olvidado_en is null and new.olvidado_en is not null and new.huella_de_la_direccion is null
     and new.estado = 'eliminado'
     and (new.id, new.negocio_id, new.establecimiento_id, new.esta_verificada, new.fuente, new.verificada_por,
          new.verificada_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.esta_verificada, old.fuente,
          old.verificada_por, old.verificada_en)
     and exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = old.negocio_id and l.id = old.establecimiento_id and l.olvidado_en is not null) then
    return new;
  end if;
  raise exception 'La marca de la dirección solo se anexa: cambian solo quién la puso, pasados los años de la política, y la huella de un local olvidado' using errcode = 'CV002';
end
$function$
;

-- Si el proceso de quien está en Me interesa sigue en un aviso (RF-TAL-23, RF-TAL-11): la última consulta del RUC del negocio dice activo_y_habido, el equipo no tiene el aviso retirado y no espera su revisión. No mira si el aviso está publicado, cerrado o vencido: cerrado o vencido, sigue. Sin una consulta del RUC, falso. Solo lee control y lo público, así que vale con el negocio o con la persona abiertos. La llaman empleo.proponer_entrevista, empleo.aceptar_entrevista y empleo.celular_de_postulacion, para negar, y empleo.mi_entrevista y empleo.mis_postulaciones, para no ofrecer ni pedir aceptar una propuesta; toda puerta que entregue el celular la usa. En empleo.mi_entrevista solo cuenta para la propuesta: la persona conserva la dirección de la cita que ya aceptó. La aplicación no la ejecuta. También empleo.entrevista_se_puede_responder, la regla de empleo.mis_postulaciones y empleo.mis_pendientes (RF-TAL-63).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.el_proceso_sigue(p_negocio uuid, p_aviso uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce((select v.situacion = 'activo_y_habido' from control.verificacion_negocio v
                     where v.negocio_id = p_negocio and v.estado = 'activo'
                     order by v.consultado_en desc, v.id desc limit 1), false)
      -- Retirado y todavía sin volver: lo público sigue en la versión retirada o en una anterior.
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso,
        (select a.numero_de_version from empleo.aviso_publicado a where a.id = p_aviso))
      -- Esperando al equipo.
      and not exists (select 1 from control.revision_del_equipo r
                      where r.negocio_id = p_negocio and r.aviso_id = p_aviso
                        and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
                        and r.situacion = 'pendiente' and r.estado = 'activo')
  $function$
;

-- Cuántas postulaciones de la cuenta siguen en curso (RF-TAL-60): la enviada con su aviso abierto y la que está en Me interesa. Para la próxima ya terminó: el negocio respondió. La de un negocio que la persona bloqueó, también.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.en_curso(p_cuenta uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select count(*)::integer from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
   where p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null
     and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) in ('enviada', 'me_interesa')
     and not empleo.negocio_bloqueado(p.cuenta_id, p.negocio_id)
$function$
;

-- Un texto como se escribe en una dirección, de hasta p_largo letras.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.en_direccion(p_texto text, p_largo integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.btrim(
    case when pg_catalog.length(s.v) <= p_largo or pg_catalog.substr(s.v, p_largo + 1, 1) = '-'
         then pg_catalog.left(s.v, p_largo)
         else pg_catalog.regexp_replace(pg_catalog.left(s.v, p_largo), '-[^-]*$', '') end,
    '-')
  from (select pg_catalog.btrim(pg_catalog.regexp_replace(
          pg_catalog.regexp_replace(normalize(pg_catalog.lower(coalesce(p_texto, '')), nfd), '[̀-ͯ]', '', 'g'),
          '[^a-z0-9]+', '-', 'g'), '-') as v) s
$function$
;

-- Si a la persona se le pide responder esa entrevista (RF-TAL-09, RF-TAL-63): está propuesta, su hora no llegó, el proceso sigue y, si es la primera y en el local, el local de hoy la permite. La usan empleo.mis_postulaciones y empleo.mis_pendientes. Recibe el negocio y el aviso de su postulación, la cuenta y el negocio que estaba abierto, que devuelve como estaba.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.entrevista_se_puede_responder(p_negocio uuid, p_aviso uuid, p_entrevista empleo.entrevista, p_cuenta uuid, p_tenant_previo uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select p_entrevista.situacion = 'propuesta' and p_entrevista.inicia_en > pg_catalog.now()
       and empleo.el_proceso_sigue(p_negocio, p_aviso)
       and not (p_entrevista.modalidad = 'en_local'
                and empleo.fue_propuesta_como_primera(p_entrevista.postulacion_id, p_entrevista.id, p_entrevista.propuesta_en)
                and empleo.motivo_sin_en_local_de_la_entrevista(p_negocio, p_entrevista.establecimiento_id,
                      p_cuenta, p_tenant_previo) is not null)
  $function$
;

-- La entrevista vigente (propuesta o aceptada) de una postulación, o vacía. Hay una sola: entrevista_una_vigente.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.entrevista_vigente(p_postulacion uuid)
 RETURNS empleo.entrevista
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select e.* from empleo.entrevista e
    where e.postulacion_id = p_postulacion and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
  $function$
;

-- Nada si la persona del equipo abierta en Talento tiene un rol que ve esa parte del panel (cifras, cola, quienes); si no, CV052. El servidor la llama antes de revisar el pedido, para que quien no ve la parte reciba que no existe aunque el pedido venga mal (decisión 6). No lee ni anota nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.equipo_ve(p_parte text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede(p_parte) then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y un rol que ve esa parte, la ve en Talento' using errcode = 'CV052';
  end if;
end
$function$
;

-- Si el equipo de Coddvisor ya aprobó un primer aviso de ese negocio (RF-TAL-06), aunque hoy esté cerrado o retirado. Uno rechazado, o un caso de otro motivo, no cuenta. Desde ahí publica sin pasar por la cola, y su nombre y su frase nuevos esperan al equipo (RF-TAL-54).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.equipo_ya_aprobo(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from control.revision_del_equipo r
                  where r.negocio_id = p_negocio and r.motivo_de_entrada = 'primer_aviso' and r.situacion = 'aprobada'
                    and r.estado = 'activo')
$function$
;

-- Si la última consulta del identificador del negocio, posterior a su última corrección, dice que no es de una persona natural. Sin una consulta así, no se sabe y responde que no. No mira si está activo y habido.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.es_negocio_de_empresa(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce((
    select not v.es_persona_natural
      from control.verificacion_negocio v
     where v.negocio_id = p_negocio and v.estado = 'activo'
       and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
     order by v.consultado_en desc, v.id desc limit 1), false)
$function$
;

-- Si la última consulta del identificador del negocio, posterior a su última corrección, dice que es de una persona natural. Sin una consulta así, no se sabe y responde que no: el revés de empleo.es_negocio_de_empresa, que tampoco lo supone.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.es_negocio_de_persona(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce((
    select v.es_persona_natural
      from control.verificacion_negocio v
     where v.negocio_id = p_negocio and v.estado = 'activo'
       and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
     order by v.consultado_en desc, v.id desc limit 1), false)
$function$
;

-- Si el negocio cuenta como persona jurídica: la última consulta de su RUC dice activo_y_habido y no persona natural. Cerrado por defecto: sin consulta, con un RUC que no existe, no habido o de baja, o de persona natural, falso (mostrar menos es lo seguro).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.es_persona_juridica(p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce((
      select v.situacion = 'activo_y_habido' and v.es_persona_natural = false
      from control.verificacion_negocio v
      where v.negocio_id = p_negocio and v.estado = 'activo'
        and v.consultado_en > empleo.ultima_correccion_del_identificador(p_negocio)
      order by v.consultado_en desc, v.id desc
      limit 1), false)
  $function$
;

-- Si la entrevista que se propondría en una postulación es la primera: todavía no hubo una realizada (una aceptada cuya hora ya pasó cuenta como realizada). Una cancelada no cuenta. Se llama con el negocio abierto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.es_primera_entrevista(p_postulacion uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select not exists (
      select 1 from empleo.entrevista e
      where e.postulacion_id = p_postulacion and e.estado = 'activo'
        and empleo.situacion_a_la_vista(e.situacion, e.inicia_en) = 'realizada')
  $function$
;

-- La persona abierta por el portero le escribe a Coddvisor (RF-TAL-47): un asunto de empleo.asunto_de_mensaje y un texto, sin los espacios de los lados, del largo que dice la política; para el mínimo no cuentan los espacios ni lo que no se ve (22023). Repetir el op_id con lo mismo no guarda otro ni gasta el tope; con otros datos, CV051; uno que ya se vació no se guarda de nuevo. Pasado talento.mensajes_a_coddvisor_al_dia en el día del país, CV340 con cuándo se libera. Un país sin zona horaria, CV040. Sin cuenta, CV058. Devuelve «recibido».
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.escribir_a_coddvisor(p_op_id uuid, p_pais text, p_asunto text, p_texto text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text := pg_catalog.btrim(coalesce(p_texto, ''), E' \t\r\n');
  -- Espacios y letras que no se ven: no cuentan para el largo mínimo.
  c_no_se_ven constant text := '[\s\u0000-\u0020\u007F-\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180B-\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0]';
  v_hecho control.mensaje_a_coddvisor;
  v_zona text;
begin
  if p_op_id is null or p_pais is null or p_asunto is null then
    raise exception 'Escribir a Coddvisor pide su op_id, el país y el asunto' using errcode = '22004';
  end if;
  -- El candado de la persona: dos envíos a la vez se cuentan de a uno, y uno que
  -- espera a que termine de olvidarse ya no se guarda.
  perform empleo.trabar_persona_viva(v_cuenta);
  select * into v_hecho from control.mensaje_a_coddvisor m where m.cuenta_id = v_cuenta and m.op_id = p_op_id;
  if found then
    if (v_hecho.pais_codigo, v_hecho.asunto_codigo, v_hecho.texto) is not distinct from (p_pais, p_asunto, v_texto) then
      return 'recibido';
    end if;
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  -- Un reintento que llega después de vaciarlo (la persona se olvidó o venció su plazo) no lo revive.
  if exists (select 1 from control.mensaje_a_coddvisor m where m.op_id = p_op_id and m.vaciado_en is not null) then
    return 'recibido';
  end if;
  if not exists (select 1 from empleo.asunto_de_mensaje a where a.codigo = p_asunto and a.estado = 'activo') then
    raise exception 'El asunto no es de la lista' using errcode = '22023';
  end if;
  -- El día es el del país: un país sin su zona horaria no tiene Talento (CV040).
  v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor;
  if pg_catalog.char_length(pg_catalog.regexp_replace(v_texto, c_no_se_ven, '', 'g'))
       < empleo.politica_de_hoy(p_pais, 'talento.letras_minimas_del_mensaje')
     or pg_catalog.char_length(v_texto) > empleo.politica_de_hoy(p_pais, 'talento.letras_maximas_del_mensaje') then
    raise exception 'El mensaje no tiene el largo que pide la política' using errcode = '22023';
  end if;
  -- El tope cuenta todos los de la cuenta: los de hoy en el país que pide y los de
  -- hoy en el país desde donde salieron, así cambiar de país no lo salta. Los dos
  -- días de antes solo acotan la lectura: ningún día de hoy empezó hace más.
  -- Olvidarse sí lo libera: también saca de la cola lo que envió.
  if (select count(*) from control.mensaje_a_coddvisor m
       where m.cuenta_id = v_cuenta and m.enviado_en >= pg_catalog.now() - interval '2 days'
         and m.enviado_en >= least(empleo.inicio_de_hoy(v_zona), empleo.inicio_de_hoy(
               (nucleo.parametro_vigente(m.pais_codigo, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor)))
     >= empleo.politica_de_hoy(p_pais, 'talento.mensajes_a_coddvisor_al_dia') then
    raise exception 'La cuenta llegó al tope de mensajes a Coddvisor del día' using errcode = 'CV340',
      detail = pg_catalog.to_char((((pg_catalog.now() at time zone v_zona)::date + 1)::timestamp at time zone v_zona) at time zone 'UTC',
                                  'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;
  -- Los sellos no repiten la cuenta: se escribe firmado sin ella.
  perform nucleo.firmar_contexto(v_tenant, null);
  insert into control.mensaje_a_coddvisor (id, op_id, cuenta_id, pais_codigo, asunto_codigo, texto, enviado_en)
    values (nucleo.uuid_nuevo(), p_op_id, v_cuenta, p_pais, p_asunto, v_texto, pg_catalog.now());
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  return 'recibido';
end
$function$
;

-- El negocio abierto escribe en la conversación de una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17), con el permiso de revisar en el local (CV044), solo en Me interesa (CV074), de 1 a 1000 caracteres (22023) y hasta el freno del día de talento.mensajes_por_dia (CV078). Nunca sabe si la persona silenció la conversación. El mismo op_id repetido devuelve el mismo mensaje; con otros datos, o si la persona se retiró o bloqueó al negocio después, CV051. Devuelve su id.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.escribir_mensaje_del_negocio(p_op_id uuid, p_postulacion uuid, p_texto text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text;
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_id uuid;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  v_texto := empleo.texto_de_mensaje(p_texto);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'escribir_mensaje', v_huella);
  perform nucleo.abrir_puerta('empleo.escribir_mensaje_del_negocio');
  if v_hecha is not null then
    -- Al retirarse la persona, lo guardado para repetir el mensaje se vacía y
    -- repetirlo da CV051. Si bloqueó al negocio, lo mismo: devolver su id diría
    -- cuál de las dos fue (RF-TAL-13). El mensaje se mira aquí, después de lo
    -- guardado: si la persona se fue en medio, de una forma o de la otra, ya se ve.
    if not exists (select 1 from empleo.mensaje m
                   where m.id = (v_hecha ->> 'id')::uuid and m.estado = 'activo'
                     and not empleo.negocio_bloqueado(m.cuenta_id, v_tenant)) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    perform nucleo.cerrar_puerta();
    return (v_hecha ->> 'id')::uuid;
  end if;
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'negocio', v_local.pais_codigo, v_local.zona_horaria);
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, 'negocio', v_texto, pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$
;

-- La persona abierta por el portero escribe en la conversación de una postulación suya (CV043 si no lo es), solo en Me interesa (CV074; retirada tampoco), si no bloqueó al negocio (CV081: la conversación quedó cerrada para los dos), si el equipo no retiró el aviso (CV175, RF-TAL-17), de 1 a 1000 caracteres (22023) y hasta el tope del día del local de talento.mensajes_por_dia (CV078). Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve el mismo mensaje; con otros datos, CV051. Devuelve su id.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.escribir_mi_mensaje(p_op_id uuid, p_postulacion uuid, p_texto text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_texto text := empleo.texto_de_mensaje(p_texto);
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_negocio uuid;
  v_pais text;
  v_id uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'texto', v_texto));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'escribir_mensaje', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Bloquear cierra la conversación para los dos: ella tampoco le escribe.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'Usted bloqueó a este negocio: la conversación quedó cerrada' using errcode = 'CV081';
  end if;
  -- El equipo retiró el aviso: el negocio ya no lee, y ella no escribe a quien
  -- no la va a leer. Con la fila trabada, en su propia sentencia.
  if empleo.retirada_por_el_equipo(v_negocio, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo retiró este aviso: la conversación quedó cerrada' using errcode = 'CV175';
  end if;
  perform empleo.revisar_tope_de_mensajes(p_postulacion, 'persona', v_pais,
    empleo.zona_del_aviso(v_negocio, v_postulacion.aviso_publicado_id, v_cuenta, v_tenant));
  v_id := nucleo.uuid_nuevo();
  insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
    values (v_id, p_postulacion, v_cuenta, 'persona', v_texto, pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'escribir_mensaje', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$
;

-- Las postulaciones de un aviso del negocio que a esa hora se leen enviadas (empleo.postulacion_a_la_vista): las que reciben el cierre si el aviso terminó (RF-TAL-23). la_ve dice si el negocio la ve (empleo.la_ve_el_negocio): los números que se le muestran cuentan solo esas, para no delatar un bloqueo. Las que cortó un retiro del equipo no están: el negocio no las cierra (RF-TAL-17). La llaman empleo.vista_del_cierre y empleo.cerrar_aviso_trabado, con la puerta de su negocio abierta; la aplicación no la ejecuta. Mis avisos e Inicio cuentan lo mismo con empleo.cuentas_de_avisos, en un solo recorrido: una prueba compara las dos.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.esperan_respuesta(p_negocio uuid, p_aviso uuid, p_ahora timestamp with time zone, OUT id uuid, OUT la_ve boolean)
 RETURNS SETOF record
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select p.id, empleo.la_ve_el_negocio(p_negocio, p)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.aviso_publicado_id = p_aviso and p.negocio_id = p_negocio and p.situacion = 'enviada'
      and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta, p_ahora) = 'enviada'
      -- Lo que cortó un retiro del equipo no lo cierra el negocio, tampoco si
      -- guardó el aviso retirado y ahora está en borrador (RF-TAL-17).
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version_del_aviso)
  $function$
;

-- La versión de los términos que rige en una parte y un país (vigente: numero y vigenteDesde; vacío si todavía no hay) y si quien está abierto por el portero está al día (alDia, de empleo.terminos_al_dia). Sin una versión que rija, nadie está al día. La usan empleo.mis_terminos y empleo.terminos_de_mi_negocio; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.estado_de_los_terminos(p_parte text, p_pais_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_version empleo.terminos_version;
begin
  begin
    v_version := empleo.version_de_los_terminos(p_parte, p_pais_codigo);
  exception when sqlstate 'CV070' then
    -- Todavía no hay textos en ese país: no es un error de quien mira.
    return pg_catalog.jsonb_build_object('vigente', null, 'alDia', false);
  end;
  return pg_catalog.jsonb_build_object(
    'vigente', pg_catalog.jsonb_build_object('numero', v_version.numero, 'vigenteDesde', v_version.vigente_desde),
    'alDia', empleo.terminos_al_dia(p_parte, p_pais_codigo));
end
$function$
;

-- En qué etapa de Postulantes está una postulación (RF-TAL-49), por cómo se lee hoy (empleo.postulacion_a_la_vista) y la situación de su última entrevista: nuevos, me_interesan, entrevista (Me interesa con la última propuesta, aceptada o realizada), para_la_proxima, esta_vez_no o cerradas (esperaba y el aviso terminó). Vacía si el negocio no la ve. Es el único lugar que lo decide: depende solo de lo que el negocio respondió, de su entrevista y de si el aviso terminó (RF-TAL-21). Una situación que no conoce, de la postulación o de la entrevista, falla con 20000. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.etapa_de_postulacion(p_a_la_vista text, p_entrevista text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Sin else a propósito: una situación nueva sin etapa falla (20000) en vez de esconder a alguien.
  case
    when p_a_la_vista = 'enviada' then return 'nuevos';
    when p_a_la_vista = 'me_interesa' then
      case
        when p_entrevista in ('propuesta', 'aceptada', 'realizada') then return 'entrevista';
        when p_entrevista in ('cancelada', 'olvidada') or p_entrevista is null then return 'me_interesan';
      end case;
    when p_a_la_vista in ('para_la_proxima', 'esta_vez_no') then return p_a_la_vista;
    when p_a_la_vista in ('aviso_cerrado', 'aviso_vencido') then return 'cerradas';
    -- Lo que el negocio no ve no está en ninguna etapa.
    when p_a_la_vista in ('retirada', 'olvidada') or p_a_la_vista is null then return null;
  end case;
end
$function$
;

-- Frena (CV480) a la cuenta que trabaja en un negocio, activa o suspendida, si la regla de una cuenta para cada lado ya rige (RF-TAL-60). Se llama con la persona trabada. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.exigir_lado_de_la_persona(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if empleo.una_cuenta_por_lado() and identidad.trabaja_en_un_negocio(p_cuenta) then
    raise exception 'Una cuenta que trabaja en un negocio no busca trabajo' using errcode = 'CV480';
  end if;
end
$function$
;

-- El freno de los términos (RF-TAL-34): si quien está abierto por el portero no aceptó los de su parte en ese país (empleo.terminos_al_dia), CV193, con la versión que rige en el detalle. Sin una versión que rija, CV070: tampoco deja pasar. Todavía no la llama nadie: la llaman empleo.postular y empleo.publicar_aviso desde que los textos del abogado estén cargados (R21, decisión 8), siempre después de buscar su op_id. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.exigir_terminos(p_parte text, p_pais_codigo text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not empleo.terminos_al_dia(p_parte, p_pais_codigo) then
    raise exception 'Falta aceptar los términos' using errcode = 'CV193',
      detail = (empleo.version_de_los_terminos(p_parte, p_pais_codigo)).numero::text;
  end if;
end
$function$
;

-- Pone el aviso del negocio abierto en lo público, sin la dirección ni el negocio en la lista, con su vencimiento según el plan y sin plazo para corregir (RF-TAL-23). Si el RUC ya no está activo y habido, lo deja pausado. Una fila pública de otro negocio con el mismo id es CV043. La llaman solo publicar_aviso y la aprobación del equipo; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.exponer_aviso(p_aviso_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_lugar record;
  v_ver record;
  v_numero integer;
  v_visible boolean;
  v_dueno uuid;
  v_dias integer := configuracion.derecho_del_negocio('talento.dias_publicado');
begin
  -- La fila pública es del negocio que la expuso primero: otro con el mismo id no la toca.
  insert into control.aviso_publicado_de (aviso_publicado_id, negocio_id) values (p_aviso_id, v_tenant)
    on conflict (aviso_publicado_id) do nothing;
  select d.negocio_id into strict v_dueno from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso_id;
  if v_dueno <> v_tenant then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- RF-TAL-04: sin el RUC activo y habido según su última consulta, queda pausado, nunca visible.
  select v.situacion, v.es_persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre, e.razon_social
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, requiere_experiencia,
      nombre_publico, razon_social, tiene_ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.requiere_experiencia, case when v_ver.es_persona_natural then null else v_lugar.nombre end,
            case when v_ver.es_persona_natural then null else v_lugar.razon_social end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      requiere_experiencia = excluded.requiere_experiencia, nombre_publico = excluded.nombre_publico,
      razon_social = excluded.razon_social,
      tiene_ruc_activo_y_habido = excluded.tiene_ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo', vaciado_en = null,
      -- El aviso vuelve: ya no se está corrigiendo (RF-TAL-23).
      corregir_hasta = null;

  update empleo.opcion_publicada p set estado = 'eliminado'
    where p.aviso_publicado_id = p_aviso_id and p.estado = 'activo'
      and not exists (select 1 from empleo.aviso_opcion o
                      where o.tenant_id = v_tenant and o.id = p.id and o.aviso_id = p_aviso_id and o.estado = 'activo');
  insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales,
      unidad_codigo, horas_por_semana, dias_por_semana, personas)
    select o.id, p_aviso_id, o.orden, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo,
           o.horas_por_semana, o.dias_por_semana, o.personas
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
    on conflict (id) do update set orden = excluded.orden, sueldo = excluded.sueldo,
      moneda_codigo = excluded.moneda_codigo, moneda_decimales = excluded.moneda_decimales,
      unidad_codigo = excluded.unidad_codigo, horas_por_semana = excluded.horas_por_semana,
      dias_por_semana = excluded.dias_por_semana,
      personas = excluded.personas, estado = 'activo';
end
$function$
;

-- El disparador que pone en la cara pública de un aviso la ficha vigente de su negocio al publicarlo, renovarlo o volver de la pausa, y que le quita la frase al cerrarlo (RF-TAL-54). La frase va solo si el aviso muestra el nombre: nunca la de una persona natural.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.ficha_al_publicar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if new.situacion = 'cerrado' then
    new.frase := null;
    return new;
  end if;
  -- Al publicar o renovar (cambia su fecha) y al volver a la vista. Una pausa no
  -- copia nada, y sin el negocio abierto no hay ficha que leer.
  if v_tenant is null or not (tg_op = 'INSERT' or new.publicado_en is distinct from old.publicado_en
                              or (new.situacion = 'visible' and old.situacion <> 'visible')) then
    return new;
  end if;
  new.giro_codigo := null;
  new.desde_anio := null;
  new.tamano_codigo := null;
  new.frase := null;
  select case when g.es_publico then f.giro_codigo end, f.desde_anio, f.tamano_codigo,
         case when new.nombre_publico is not null then f.frase end
    into new.giro_codigo, new.desde_anio, new.tamano_codigo, new.frase
    from empleo.ficha_del_negocio f
    left join empleo.giro_del_negocio g on g.codigo = f.giro_codigo
    where f.tenant_id = v_tenant and f.estado = 'activo';
  return new;
end
$function$
;

-- Qué fila de la base es cada huella de la lista de accesos retirados de ese tipo (RF-TAL-16), con su negocio y su cuenta. La cuenta de una postulación o una entrevista ya olvidada sale vacía, y la de un aviso o una dirección siempre: son de un negocio. Un aviso sale si tuvo cara pública o si espera al equipo; el local de una dirección, si tiene una marca vigente. Una fila que la copia no tiene no sale. Calcula la huella de todas las filas de su tabla, una vez por tipo y solo si hay huellas que buscar. Pide la puerta sin negocio abierta: sin ella no ve las postulaciones ni las entrevistas.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.filas_de_la_lista(p_tipo text, p_resumenes text[])
 RETURNS TABLE(resumen text, fila uuid, negocio uuid, cuenta uuid)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- Con join y no con = any: así se arma una tabla de las huellas buscadas, en
  -- vez de comparar cada fila con cada una.
  select h.resumen, h.fila, h.negocio, h.cuenta
    from (select distinct b.resumen from pg_catalog.unnest(p_resumenes) as b(resumen)) b
    join (select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.fila::text, 'UTF8')), 'hex') as resumen, x.*
            from (select m.membresia_id as fila, m.negocio_id as negocio, m.cuenta_id as cuenta
                    from control.membresia_de_cuenta m where p_tipo = 'membresia'
                  union all
                  select e.id, null, e.cuenta_id from control.equipo_coddvisor e where p_tipo = 'equipo'
                  union all
                  -- El bloqueo se anota con cada postulación de la persona a ese negocio.
                  select p.id, p.negocio_id, p.cuenta_id from empleo.postulacion p where p_tipo in ('postulacion', 'bloqueo')
                  union all
                  select c.id, c.negocio_id, c.cuenta_id from empleo.entrevista c where p_tipo = 'entrevista'
                  union all
                  select g.id, g.negocio_id, g.cuenta_id from empleo.mi_gente g where p_tipo = 'mi_gente'
                  union all
                  -- El aviso que tuvo cara pública y el que esperaba al equipo. Uno que
                  -- está en los dos lados sale una vez. Un borrador no sale: su tabla
                  -- pide su negocio, y la huella no lo dice (empleo.publicar_aviso).
                  (select d.aviso_publicado_id, d.negocio_id, null::uuid from control.aviso_publicado_de d where p_tipo = 'aviso'
                   union
                   select r.aviso_id, r.negocio_id, null::uuid from control.revision_del_equipo r
                    where p_tipo = 'aviso' and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
                      and r.situacion = 'pendiente' and r.estado = 'activo')
                  union all
                  select distinct v.establecimiento_id, v.negocio_id, null::uuid from control.direccion_verificada v
                   where p_tipo = 'direccion' and v.estado = 'activo') x
           where pg_catalog.cardinality(p_resumenes) > 0) h on h.resumen = b.resumen
$function$
;

-- Si una entrevista se propuso como la primera de su postulación: antes de ella no hubo una realizada. Como proponer pide que no haya otra vigente, las de antes ya estaban realizadas o canceladas y no cambian: la respuesta es la misma que dio proponer.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.fue_propuesta_como_primera(p_postulacion uuid, p_entrevista uuid, p_propuesta_en timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select not exists (
      select 1 from empleo.entrevista o
      where o.postulacion_id = p_postulacion and o.id <> p_entrevista and o.estado = 'activo'
        and o.propuesta_en < p_propuesta_en
        and empleo.situacion_a_la_vista(o.situacion, o.inicia_en) = 'realizada')
  $function$
;

-- Crea o cambia un aviso que no está publicado, pausado ni en revisión, con sus opciones, para quien tiene permiso de publicar en ese local; el permiso se revisa antes que el op_id. Cambiarlo pide la versión que se vio (vacía al crear): si otro lo guardó antes, CV057. Es la única puerta que escribe el aviso vivo: la aplicación solo lo lee. El mismo op_id no lo guarda dos veces. Espera al olvido de ese local si se hace a la vez; en uno olvidado, CV043.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.guardar_aviso(p_op_id uuid, p_aviso_id uuid, p_establecimiento uuid, p_oficio text, p_puesto text, p_tareas text, p_pide_experiencia boolean, p_opciones jsonb, p_version integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_pais text;
  v_zona text;
  v_minimo nucleo.parametro_legal;
  v_decimales smallint;
  v_opcion jsonb;
  v_orden smallint := 0;
begin
  perform empleo.revisar_contexto();
  if p_aviso_id is null then
    raise exception 'Guardar un aviso pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

  -- El local, trabado antes que el aviso, como al olvidarlo: si se está
  -- olvidando, espera y abajo ya no lo encuentra; si no, el olvido espera a que
  -- este aviso quede guardado, y lo cierra (RF-TAL-16).
  perform 1 from nucleo.establecimiento l where l.tenant_id = v_tenant and l.id = p_establecimiento for share;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if found then
    perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
    -- Uno pausado tampoco: volver a mostrarlo no revisa de nuevo lo que tiene.
    if v_aviso.situacion in ('en_revision', 'publicado', 'pausado') then
      raise exception 'Un aviso % no se cambia: ciérrelo y publique otro', v_aviso.situacion using errcode = 'CV045';
    end if;
    -- Se cambia sobre lo que vio quien guarda: si otro lo guardó antes, no lo pisa.
    if p_version is distinct from v_aviso.version then
      raise exception 'El aviso cambió desde que se abrió' using errcode = 'CV057';
    end if;
    update empleo.aviso set establecimiento_id = p_establecimiento, oficio_codigo = p_oficio,
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), requiere_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, requiere_experiencia)
      values (v_tenant, p_aviso_id, p_establecimiento, p_oficio, p_puesto, coalesce(p_tareas, ''),
              coalesce(p_pide_experiencia, false));
  end if;

  -- El sueldo va en la moneda del sueldo mínimo del país del local.
  select e.pais_codigo, l.zona_horaria into v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = p_establecimiento and l.estado = 'activo';
  if not found then
    raise exception 'El local no es del negocio' using errcode = 'CV043';
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', (pg_catalog.now() at time zone v_zona)::date);
  select m.decimales into strict v_decimales from nucleo.moneda m where m.codigo = v_minimo.moneda_codigo;

  for v_opcion in select x from pg_catalog.jsonb_array_elements(p_opciones) x loop
    v_orden := v_orden + 1;
    insert into empleo.aviso_opcion (tenant_id, id, aviso_id, orden, sueldo, moneda_codigo, moneda_decimales,
        unidad_codigo, horas_por_semana, dias_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'diasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$function$
;

-- Guarda la ficha del negocio abierto (RF-TAL-54), sobre la versión que se vio (cero la primera vez): si cambió, CV057. A qué se dedica, el año y cuántas personas pasan al momento a sus avisos a la vista o pausados. El nombre y la frase nuevos esperan al equipo si ya aprobó un primer aviso de ese negocio; quitar la frase o volver a lo que se ve no espera, y cancela lo que esperaba. Con RUC de persona natural el nombre no espera y no hay frase. Un dato que no sirve es CV400, con su campo y su porqué. Solo quien administra todo el negocio (CV044). El mismo op_id no guarda dos veces.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.guardar_ficha(p_op_id uuid, p_version integer, p_nombre text, p_giro text, p_desde_anio integer, p_tamano text, p_frase text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text := empleo.una_linea(p_nombre);
  v_frase text := nullif(empleo.una_linea(p_frase), '');
  v_giro text := nullif(p_giro, '');
  v_tamano text := nullif(p_tamano, '');
  -- Espacios y letras que no se ven: un nombre hecho solo de ellas está vacío.
  c_no_se_ven constant text := '[\s\u0000-\u0020\u007F-\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180B-\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0]';
  v_huella text;
  v_vigente text;
  v_ficha empleo.ficha_del_negocio;
  v_espera control.cambio_de_ficha;
  v_pais text;
  v_anio integer;
  v_persona boolean;
  v_lee_el_equipo boolean;
  v_nombre_en_espera text;
  v_frase_en_espera text;
begin
  perform empleo.revisar_contexto();
  -- El candado de publicar, aprobar y anotar el RUC: lo primero que toma quien toca la ficha.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  -- El permiso, después de esperar y antes de responder un op_id ya hecho.
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.administra_el_negocio() then
    raise exception 'Solo quien administra todo el negocio cambia su ficha' using errcode = 'CV044';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('nombre', v_nombre, 'giro', v_giro, 'desdeAnio', p_desde_anio,
                                                          'tamano', v_tamano, 'frase', v_frase));
  if empleo.operacion_del_negocio_hecha(p_op_id, 'guardar_ficha', v_huella) is not null then
    return;
  end if;

  -- Quien borró la dirección de sus locales pidió que se olvide lo suyo: sin un local, no
  -- hay ficha que guardar, y lo escrito ya no tendría quién lo vacíe (RF-TAL-16).
  if not exists (select 1 from nucleo.establecimiento l where l.tenant_id = v_tenant and l.olvidado_en is null) then
    raise exception 'El negocio ya no tiene un local' using errcode = 'CV400', detail = 'ficha,sin_local';
  end if;

  -- El vigente, limpio igual que el que llega: uno guardado con un tabulador no es otro.
  select empleo.una_linea(t.nombre) into strict v_vigente from nucleo.tenant t where t.id = v_tenant;
  select * into v_ficha from empleo.ficha_del_negocio f where f.tenant_id = v_tenant for update;
  -- Se guarda sobre lo que se vio: si otra persona guardó antes, o el equipo resolvió, no se pisa.
  if coalesce(v_ficha.version, 0) is distinct from p_version then
    raise exception 'La ficha cambió desde que se abrió' using errcode = 'CV057';
  end if;
  select e.pais_codigo into strict v_pais from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  v_persona := empleo.es_negocio_de_persona(v_tenant);

  -- Lo que ya estaba guardado vale aunque hoy pase el tope o ya no esté en la lista.
  if pg_catalog.regexp_replace(v_nombre, c_no_se_ven, '', 'g') = '' then
    raise exception 'Falta el nombre del negocio' using errcode = 'CV400', detail = 'nombre,vacio';
  end if;
  if v_nombre <> v_vigente
     and pg_catalog.char_length(v_nombre) > empleo.politica_de_hoy(v_pais, 'talento.letras_del_nombre_del_negocio') then
    raise exception 'El nombre del negocio es muy largo' using errcode = 'CV400', detail =
      'nombre,largo,' || empleo.politica_de_hoy(v_pais, 'talento.letras_del_nombre_del_negocio');
  end if;
  if v_giro is distinct from v_ficha.giro_codigo and v_giro is not null
     and not exists (select 1 from empleo.giro_del_negocio g where g.codigo = v_giro and g.estado = 'activo') then
    raise exception 'A qué se dedica no es de la lista' using errcode = 'CV400', detail = 'giro,no_existe';
  end if;
  if v_tamano is distinct from v_ficha.tamano_codigo and v_tamano is not null
     and not exists (select 1 from empleo.tamano_del_negocio z where z.codigo = v_tamano and z.estado = 'activo') then
    raise exception 'Cuántas personas trabajan no es de la lista' using errcode = 'CV400', detail = 'tamano,no_existe';
  end if;
  if p_desde_anio is not null then
    -- Hoy es el del país del negocio: el 31 de diciembre de noche todavía no es el año que sigue.
    v_anio := pg_catalog.date_part('year', pg_catalog.now() at time zone
      (nucleo.parametro_vigente(v_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor)::integer;
    if p_desde_anio > v_anio then
      raise exception 'Ese año todavía no llega' using errcode = 'CV400', detail = 'desdeAnio,no_llega';
    end if;
    if p_desde_anio < 1000 then
      raise exception 'El año va con sus cuatro cifras' using errcode = 'CV400', detail = 'desdeAnio,no_existe';
    end if;
  end if;
  if v_frase is not null and pg_catalog.regexp_replace(v_frase, c_no_se_ven, '', 'g') = '' then
    v_frase := null;
  end if;
  if v_frase is not null and v_persona then
    raise exception 'Un negocio con RUC de persona natural no lleva frase' using errcode = 'CV400', detail = 'frase,persona';
  end if;
  if v_frase is distinct from v_ficha.frase and v_frase is not null then
    if pg_catalog.char_length(v_frase) > empleo.politica_de_hoy(v_pais, 'talento.letras_de_la_frase') then
      raise exception 'La frase es muy larga' using errcode = 'CV400', detail =
        'frase,largo,' || empleo.politica_de_hoy(v_pais, 'talento.letras_de_la_frase');
    end if;
    -- Quien postula escribe por Talento (plan de R46, decisión 9). Un teléfono es el mismo
    -- en cifras árabes, persas o devanagari.
    if not empleo.puede_viajar(pg_catalog.translate(pg_catalog.regexp_replace(v_frase, '[\u200C\u200D\uFE00-\uFE0F]', '', 'g'),
         U&'\0660\0661\0662\0663\0664\0665\0666\0667\0668\0669\06F0\06F1\06F2\06F3\06F4\06F5\06F6\06F7\06F8\06F9\0966\0967\0968\0969\096A\096B\096C\096D\096E\096F',
         '012345678901234567890123456789')) then
      raise exception 'La frase trae un teléfono, un correo o un enlace' using errcode = 'CV400', detail = 'frase,contacto';
    end if;
  end if;

  -- Lo escrito a mano que cambia espera al equipo, si ya aprobó un primer aviso.
  v_lee_el_equipo := not v_persona and empleo.equipo_ya_aprobo(v_tenant);
  if v_lee_el_equipo then
    if v_nombre <> v_vigente then v_nombre_en_espera := v_nombre; end if;
    if v_frase is not null and v_frase is distinct from v_ficha.frase then v_frase_en_espera := v_frase; end if;
  elsif v_nombre <> v_vigente then
    perform identidad.cambiar_nombre_del_negocio(v_nombre);
  end if;
  if v_ficha.id is null then
    v_ficha.id := nucleo.uuid_nuevo();
    insert into empleo.ficha_del_negocio (tenant_id, id, giro_codigo, desde_anio, tamano_codigo, frase)
      values (v_tenant, v_ficha.id, v_giro, p_desde_anio, v_tamano,
              case when v_frase_en_espera is null then v_frase end);
  else
    -- Una frase que espera deja la que ya se ve.
    update empleo.ficha_del_negocio f
       set giro_codigo = v_giro, desde_anio = p_desde_anio, tamano_codigo = v_tamano,
           frase = case when v_frase_en_espera is null then v_frase else f.frase end
     where f.tenant_id = v_tenant and f.id = v_ficha.id;
  end if;

  -- Uno solo en espera: guardar otro cambia ese mismo; volver a lo que ya se ve lo cancela.
  select * into v_espera from control.cambio_de_ficha c
    where c.negocio_id = v_tenant and c.situacion = 'pendiente' for update;
  if v_nombre_en_espera is not null or v_frase_en_espera is not null then
    if v_espera.id is null then
      insert into control.cambio_de_ficha (id, negocio_id, pais_codigo, nombre, frase)
        values (nucleo.uuid_nuevo(), v_tenant, v_pais, v_nombre_en_espera, v_frase_en_espera);
    elsif (v_espera.nombre, v_espera.frase) is distinct from (v_nombre_en_espera, v_frase_en_espera) then
      update control.cambio_de_ficha set nombre = v_nombre_en_espera, frase = v_frase_en_espera where id = v_espera.id;
    end if;
  elsif v_espera.id is not null then
    update control.cambio_de_ficha
       set situacion = 'cancelado', nombre = null, frase = null, resuelto_en = pg_catalog.now(),
           vaciado_en = pg_catalog.now(), estado = 'eliminado'
     where id = v_espera.id;
  end if;

  perform empleo.poner_ficha_en_avisos();
  -- Con el candado tomado, todo guardado anterior ya terminó, aunque empezara después que este.
  perform empleo.vaciar_huellas_de_la_ficha('infinity');
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'guardar_ficha', v_ficha.id, v_huella, null);
end
$function$
;

-- La persona abierta por el portero guarda su perfil (RF-TAL-08 y RF-TAL-53). Pide la versión que vio (vacía la primera vez; si cambió, CV057). Un campo que no llega queda como estaba y uno vacío se quita: una página abierta desde antes no borra lo que no conoce. Lo elegido sale de las listas activas de su país, o ya lo tenía (22023); por encima de un tope solo queda lo que ya tenía (CV390, con el campo y el máximo). Con un distrito de la lista, su nombre sale de ella. Repetir el op_id con los mismos datos devuelve lo guardado (con otros, CV051).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.guardar_perfil(p_op_id uuid, p_datos jsonb, p_version integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text;
  v_hecha jsonb;
  -- Lo guardado, y sobre eso lo que llega: al final se escribe entero.
  v_antes empleo.perfil_postulante;
  v_perfil empleo.perfil_postulante;
  v_existe boolean;
  v_version integer;
begin
  if pg_catalog.jsonb_typeof(p_datos) is distinct from 'object' then
    raise exception 'El perfil va en un objeto' using errcode = '22023';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('datos', p_datos, 'version', p_version));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'guardar_perfil', v_huella);
  if v_hecha is not null then
    return v_hecha;
  end if;
  perform empleo.exigir_lado_de_la_persona(v_cuenta);

  select * into v_antes from empleo.perfil_postulante p
    where p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  v_existe := found;
  -- Se cambia sobre lo que vio la persona: si lo guardó en otra pestaña, no lo pisa.
  if p_version is distinct from v_antes.version then
    raise exception 'El perfil cambió desde que se abrió' using errcode = 'CV057';
  end if;
  v_perfil := v_antes;

  -- El país de las listas. Si cambia, lo elegido en las del otro ya no vale.
  if nullif(p_datos ->> 'pais', '') is not null and p_datos ->> 'pais' is distinct from v_antes.pais_codigo then
    v_antes.division_territorial := null;
    v_antes.estudios := null;
    v_antes.anios_de_experiencia := null;
    v_antes.trabajos_anteriores := null;
    v_antes.horarios := null;
    v_antes.jornadas := null;
    v_antes.distritos_donde_puede := null;
    v_antes.sabe_hacer := null;
    v_perfil := v_antes;
    v_perfil.pais_codigo := p_datos ->> 'pais';
  end if;
  if v_perfil.pais_codigo is null
     and exists (select 1 from pg_catalog.jsonb_each(p_datos) d
                  where d.key in ('distritoCodigo', 'estudios', 'aniosDeExperiencia', 'trabajosAnteriores', 'horarios',
                                  'jornadas', 'distritosDondePuede', 'sabeHacer')
                    -- Vaciar algo no pide país: quien escribe su distrito a mano borra el código.
                    and d.value not in ('null'::jsonb, '[]'::jsonb, '""'::jsonb)) then
    raise exception 'Lo que se elige de una lista lleva su país' using errcode = '22023';
  end if;

  -- Lo que se escribe. Un campo que no llega queda como estaba; uno vacío se quita.
  if p_datos ? 'nombre' then
    v_perfil.nombre := nullif(pg_catalog.btrim(p_datos ->> 'nombre'), '');
  end if;
  if p_datos ? 'fechaNacimiento' then
    v_perfil.fecha_nacimiento := nullif(p_datos ->> 'fechaNacimiento', '')::date;
  end if;
  if p_datos ? 'celular' then
    v_perfil.celular := nullif(pg_catalog.btrim(p_datos ->> 'celular'), '');
  end if;
  if p_datos ? 'presentacion' then
    v_perfil.presentacion := nullif(pg_catalog.btrim(p_datos ->> 'presentacion'), '');
  end if;
  if p_datos ? 'experiencia' then
    v_perfil.experiencia := nullif(pg_catalog.btrim(p_datos ->> 'experiencia'), '');
  end if;

  -- El distrito donde vive: con un código, manda la lista; escrito, va sin código.
  if p_datos ? 'distrito' then
    v_perfil.distrito := nullif(pg_catalog.btrim(p_datos ->> 'distrito'), '');
    if v_perfil.distrito is distinct from v_antes.distrito then
      v_perfil.division_territorial := null;
    end if;
  end if;
  if p_datos ? 'distritoCodigo' then
    v_perfil.division_territorial := nullif(p_datos ->> 'distritoCodigo', '');
    if v_perfil.division_territorial is not null then
      select d.nombre_a_la_vista into v_perfil.distrito from nucleo.division_territorial d
        where d.pais_codigo = v_perfil.pais_codigo and d.codigo = v_perfil.division_territorial
          and (d.estado = 'activo' or d.codigo = v_antes.division_territorial);
      if not found then
        raise exception 'El distrito no está en la lista de su país' using errcode = '22023';
      end if;
    end if;
  end if;

  -- Los oficios que busca.
  if p_datos ? 'oficios' then
    v_perfil.oficios := coalesce(empleo.codigos_elegidos(p_datos, 'oficios'), '{}'::text[]);
    if exists (select 1 from pg_catalog.unnest(v_perfil.oficios) o(codigo)
                where o.codigo <> all (coalesce(v_antes.oficios, '{}'::text[]))
                  and not exists (select 1 from empleo.oficio x where x.codigo = o.codigo and x.estado = 'activo')) then
      raise exception 'Un oficio no está en el catálogo' using errcode = '22023';
    end if;
    perform empleo.revisar_tope_del_perfil('oficios', v_perfil.oficios, v_antes.oficios,
      empleo.politica_de_hoy(v_perfil.pais_codigo, 'talento.oficios_del_perfil'));
  end if;

  -- Las listas de una sola respuesta.
  if p_datos ? 'estudios' then
    v_perfil.estudios := nullif(p_datos ->> 'estudios', '');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'estudios',
      pg_catalog.array_remove(array[v_perfil.estudios], null), array[v_antes.estudios]);
  end if;
  if p_datos ? 'aniosDeExperiencia' then
    v_perfil.anios_de_experiencia := nullif(p_datos ->> 'aniosDeExperiencia', '');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'anios_de_experiencia',
      pg_catalog.array_remove(array[v_perfil.anios_de_experiencia], null), array[v_antes.anios_de_experiencia]);
  end if;

  -- Los trabajos anteriores: tres códigos cada uno, y nada más que eso.
  if p_datos ? 'trabajosAnteriores' then
    v_perfil.trabajos_anteriores := empleo.trabajos_elegidos(v_perfil.pais_codigo, p_datos -> 'trabajosAnteriores',
      v_antes.trabajos_anteriores);
  end if;

  -- Cuándo y dónde puede.
  if p_datos ? 'horarios' then
    v_perfil.horarios := empleo.codigos_elegidos(p_datos, 'horarios');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'horario', v_perfil.horarios, v_antes.horarios);
  end if;
  if p_datos ? 'jornadas' then
    v_perfil.jornadas := empleo.codigos_elegidos(p_datos, 'jornadas');
    perform empleo.revisar_opciones_del_perfil(v_perfil.pais_codigo, 'jornada', v_perfil.jornadas, v_antes.jornadas);
  end if;
  if p_datos ? 'distritosDondePuede' then
    v_perfil.distritos_donde_puede := empleo.codigos_elegidos(p_datos, 'distritosDondePuede');
    if exists (select 1 from pg_catalog.unnest(v_perfil.distritos_donde_puede) n(codigo)
                where n.codigo <> all (coalesce(v_antes.distritos_donde_puede, '{}'::text[]))
                  and not exists (select 1 from nucleo.division_territorial d
                                   where d.pais_codigo = v_perfil.pais_codigo and d.codigo = n.codigo
                                     and d.estado = 'activo')) then
      raise exception 'Un distrito no está en la lista de su país' using errcode = '22023';
    end if;
    perform empleo.revisar_tope_del_perfil('distritos', v_perfil.distritos_donde_puede, v_antes.distritos_donde_puede,
      empleo.politica_de_hoy(v_perfil.pais_codigo, 'talento.distritos_del_perfil'));
  end if;
  if p_datos ? 'puedeEmpezarYa' then
    -- Marcado y en su plazo, sigue desde cuando se marcó: guardar otra cosa no lo renueva.
    v_perfil.puede_empezar_desde := case
      when not coalesce((p_datos ->> 'puedeEmpezarYa')::boolean, false) then null
      when empleo.puede_empezar_ya(v_antes.puede_empezar_desde, v_perfil.pais_codigo) then v_antes.puede_empezar_desde
      else pg_catalog.now() end;
  end if;

  -- Lo que sabe hacer: de la lista de requisitos, sin lo que solo se enseña en el
  -- local ni lo que no va en un perfil. No se compara con sus oficios: al cambiarlos
  -- no pierde lo que ya había marcado.
  if p_datos ? 'sabeHacer' then
    v_perfil.sabe_hacer := empleo.codigos_elegidos(p_datos, 'sabeHacer');
    if exists (select 1 from pg_catalog.unnest(v_perfil.sabe_hacer) n(codigo)
                where n.codigo <> all (coalesce(v_antes.sabe_hacer, '{}'::text[]))
                  and not exists (select 1 from empleo.requisito r
                                   where r.pais_codigo = v_perfil.pais_codigo and r.codigo = n.codigo and r.estado = 'activo'
                                     and r.es_para_el_perfil and r.grupos && array['indispensable', 'suma'])) then
      raise exception 'Algo de lo que sabe hacer no está en la lista' using errcode = '22023';
    end if;
  end if;

  if v_existe then
    update empleo.perfil_postulante set
        nombre = v_perfil.nombre, fecha_nacimiento = v_perfil.fecha_nacimiento, distrito = v_perfil.distrito,
        celular = v_perfil.celular, presentacion = v_perfil.presentacion, oficios = v_perfil.oficios,
        experiencia = v_perfil.experiencia, pais_codigo = v_perfil.pais_codigo,
        division_territorial = v_perfil.division_territorial, estudios = v_perfil.estudios,
        anios_de_experiencia = v_perfil.anios_de_experiencia, trabajos_anteriores = v_perfil.trabajos_anteriores,
        horarios = v_perfil.horarios, jornadas = v_perfil.jornadas,
        distritos_donde_puede = v_perfil.distritos_donde_puede, sabe_hacer = v_perfil.sabe_hacer,
        puede_empezar_desde = v_perfil.puede_empezar_desde,
        -- La fecha en que se borraba vale para lo que tenía cuando la leyó (RF-TAL-60).
        se_borra_en = null
      where id = v_perfil.id and cuenta_id = v_cuenta
      returning version into v_version;
  else
    v_perfil.id := nucleo.uuid_nuevo();
    insert into empleo.perfil_postulante (id, cuenta_id, nombre, fecha_nacimiento, distrito, celular, presentacion,
        oficios, experiencia, pais_codigo, division_territorial, estudios, anios_de_experiencia, trabajos_anteriores,
        horarios, jornadas, distritos_donde_puede, sabe_hacer, puede_empezar_desde)
      values (v_perfil.id, v_cuenta, v_perfil.nombre, v_perfil.fecha_nacimiento, v_perfil.distrito, v_perfil.celular,
        v_perfil.presentacion, v_perfil.oficios, v_perfil.experiencia, v_perfil.pais_codigo,
        v_perfil.division_territorial, v_perfil.estudios, v_perfil.anios_de_experiencia, v_perfil.trabajos_anteriores,
        v_perfil.horarios, v_perfil.jornadas, v_perfil.distritos_donde_puede, v_perfil.sabe_hacer,
        v_perfil.puede_empezar_desde)
      returning version into v_version;
  end if;
  v_hecha := pg_catalog.jsonb_build_object('id', v_perfil.id, 'version', v_version);
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'guardar_perfil', v_perfil.id, v_huella, v_hecha);
  return v_hecha;
end
$function$
;

-- Cuántas horas después de la entrevista ve el negocio el celular: talento.horas_celular_despues vigente el día (UTC) de la aceptación, o hoy si todavía no se aceptó. Sin valor vigente, CV070.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.horas_celular_despues(p_pais_codigo text, p_aceptada_en timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select empleo.politica_vigente(p_pais_codigo, 'talento.horas_celular_despues',
      (coalesce(p_aceptada_en, pg_catalog.now()) at time zone 'UTC')::date)
  $function$
;

-- La huella de lo que pide una operación: SHA-256 del jsonb, que ya ordena sus claves. El mismo op_id con otra huella es CV051.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.huella(p_pedido jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_pedido::text, 'UTF8')), 'hex') $function$
;

-- La huella de la dirección de un local: la dirección, el distrito y la división territorial sin mayúsculas ni espacios de más, firmada con el secreto de la base como identidad.huella: sin el secreto, una lista de direcciones no la confirma. La misma dirección escrita con otras mayúsculas da la misma huella. Si el secreto cambia, toda marca deja de valer y se verifica de nuevo (cerrado por defecto).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.huella_de_la_direccion(p_direccion text, p_distrito text, p_division text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select nucleo.firma_del_contexto('empleo.direccion|' || pg_catalog.jsonb_build_object(
      'direccion', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_direccion, ''), '\s+', ' ', 'g'))),
      'distrito', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_distrito, ''), '\s+', ' ', 'g'))),
      'division', pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_division, ''), '\s+', ' ', 'g'))))::text)
  $function$
;

-- La huella del nombre y la frase vigentes de un negocio, firmada con el secreto de la base, como la de la dirección de un local. Vacía si el negocio nunca guardó su ficha. Pide ese negocio firmado en el contexto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.huella_de_la_ficha(p_negocio uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select nucleo.firma_del_contexto('empleo.ficha|' || pg_catalog.jsonb_build_object('nombre', t.nombre, 'frase', f.frase)::text)
    from empleo.ficha_del_negocio f
    join nucleo.tenant t on t.id = f.tenant_id
   where f.tenant_id = p_negocio and f.estado = 'activo'
$function$
;

-- El primer instante del día de hoy en el huso del local: desde ahí cuenta el tope de mensajes del día.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.inicio_de_hoy(p_zona text)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.date_trunc('day', pg_catalog.now() at time zone p_zona) at time zone p_zona $function$
;

-- Si a la persona se le avisa de los mensajes de una postulación suya (RF-TAL-09, RF-TAL-63): está en Me interesa, no la silenció, no bloqueó al negocio y el equipo no retiró el aviso. La usan empleo.mis_postulaciones y empleo.mis_noticias.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.la_persona_conversa(p_cuenta uuid, p_postulacion uuid, p_situacion text, p_negocio uuid, p_aviso uuid, p_numero_de_version integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select p_situacion = 'me_interesa'
      and not exists (select 1 from empleo.silencio s
                      where s.postulacion_id = p_postulacion and s.esta_silenciada and s.estado = 'activo')
      and not empleo.negocio_bloqueado(p_cuenta, p_negocio)
      and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p_numero_de_version)
  $function$
;

-- Si el negocio ve una postulación a un aviso suyo: ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de una versión que el equipo retiró (RF-TAL-17), ni de una persona que lo bloqueó (RF-TAL-13). Es la condición de toda lista o cuenta de postulaciones del negocio: una nueva la usa en vez de repetirla, o la cuenta delataría el bloqueo. Hay una sola copia, a sabiendas y por velocidad: en empleo.cuentas_de_avisos (RF-TAL-51 y RF-TAL-58). Si cambia aquí, cambia allá. No dice de quién es el aviso: eso lo filtra quien la llama, con la puerta firmada abierta. La usan las puertas; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.la_ve_el_negocio(p_negocio uuid, p_postulacion empleo.postulacion)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  return p_postulacion.estado = 'activo' and p_postulacion.situacion not in ('retirada', 'olvidada')
    and p_postulacion.quitada_en is null
    and not empleo.retirada_por_el_equipo(p_negocio, p_postulacion.aviso_publicado_id,
                                          p_postulacion.numero_de_version_del_aviso)
    and not empleo.negocio_bloqueado(p_postulacion.cuenta_id, p_negocio);
end
$function$
;

-- Lo anotado nace con quién, y frena todo cambio de control.lectura_del_equipo que no sea vaciar su cuenta pasados los años de talento.anios_con_nombre_en_lo_anotado (R13).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.lectura_solo_vacia_la_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Lo anotado por el equipo dice quién' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.revision_id, new.mensaje_id, new.cambio_de_ficha_id, new.puerta, new.creado_en, new.estado)
         is not distinct from (old.id, old.revision_id, old.mensaje_id, old.cambio_de_ficha_id, old.puerta, old.creado_en, old.estado)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$function$
;

-- La dueña leyó que su perfil se va a borrar (RF-TAL-60): fija la fecha, a los días de talento.dias_para_borrar_el_perfil, y la devuelve. Leerlo otra vez da la misma. Si no hay un perfil por borrar, CV484.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.leer_aviso_de_borrado()
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_fecha timestamptz;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  if not empleo.perfil_por_borrar(v_cuenta) then
    raise exception 'Esta cuenta no tiene un perfil por borrar' using errcode = 'CV484';
  end if;
  -- La primera lectura fija la fecha; las demás la repiten.
  update empleo.perfil_postulante p
     set se_borra_en = pg_catalog.now()
           + pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_para_borrar_el_perfil'))
   where p.cuenta_id = v_cuenta and p.estado = 'activo' and not empleo.borrado_que_vale(v_cuenta, p.se_borra_en);
  select p.se_borra_en into strict v_fecha from empleo.perfil_postulante p
   where p.cuenta_id = v_cuenta and p.estado = 'activo';
  return v_fecha;
end
$function$
;

-- Un cambio de nombre o de frase que espera al equipo (RF-TAL-54): lo que se ve hoy, lo nuevo (vacío si no cambia), la versión que se lee, y el RUC y la razón social si es de una empresa. Anota la lectura en control.lectura_del_equipo con la puerta «ficha». Uno que no existe, se canceló o ya se resolvió, CV043. Solo el equipo que revisa la cola (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.leer_cambio_de_ficha(p_cambio uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_cambio control.cambio_de_ficha;
  v_nombre text;
  v_frase text;
  v_empresa jsonb;
begin
  -- Trabado: si a la vez se reemplaza o se cancela, se lee entero lo de antes o lo de después.
  select * into v_cambio from control.cambio_de_ficha c
    where c.id = p_cambio and c.situacion = 'pendiente' for share;
  if not found then
    raise exception 'El cambio no existe o ya no espera' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, cambio_de_ficha_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_cambio, 'ficha');
  perform nucleo.firmar_contexto(v_cambio.negocio_id, v_cuenta);
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_cambio.negocio_id;
  select f.frase into v_frase from empleo.ficha_del_negocio f where f.tenant_id = v_cambio.negocio_id;
  -- Su RUC y su razón social, para comparar el nombre. El de una persona natural, nunca: lleva su documento.
  if empleo.es_negocio_de_empresa(v_cambio.negocio_id) then
    select pg_catalog.jsonb_build_object('identificadorTributario', e.identificador_tributario,
        'razonSocial', e.razon_social, 'miradaEn', e.razon_social_mirada_en)
      into v_empresa from nucleo.empresa e
      where e.tenant_id = v_cambio.negocio_id and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return pg_catalog.jsonb_build_object(
    'id', v_cambio.id, 'version', v_cambio.version, 'entroEn', v_cambio.creado_en,
    'nombre', v_nombre, 'nombreNuevo', v_cambio.nombre,
    'frase', v_frase, 'fraseNueva', v_cambio.frase, 'empresa', v_empresa);
end
$function$
;

-- Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. Uno de reporte trae también cómo está el aviso hoy (avisoHoy, empleo.aviso_hoy) y los textos que se reportaron, tal como salieron (textos, empleo.textos_del_caso): el puesto, las tareas y las opciones del caso son los de hoy (R34). El caso del primer aviso de una persona jurídica trae la dirección de su local, su huella (la que pide verificar_direccion_del_local) y si la última marca del equipo sigue valiendo (direccionDelLocal); a una persona natural, nunca. El caso del primer aviso de una empresa trae además su identificador, su razón social y cuándo se miró (empresa); el de una persona natural, nunca. Salvo en uno de cancelaciones, trae la frase del negocio (RF-TAL-54); y el del primer aviso, si el negocio ya guardó su ficha, la huella del nombre y la frase que se leen, que pide empleo.resolver_revision. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.leer_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_direccion jsonb;
  v_empresa jsonb;
  v_dias integer;
  v_desde timestamptz;
  v_frase text;
  v_huella_de_la_ficha text;
begin
  select * into v_caso from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'caso');
  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Las cancelaciones que lo trajeron: desde la revisión de cancelaciones
  -- anterior (o los días de la política vigente al entrar) hasta que se
  -- resolvió (o hasta hoy). Solo las fechas: ni la persona ni la entrevista.
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    v_dias := empleo.politica_vigente((select a.pais_codigo from empleo.aviso_publicado a where a.id = v_caso.aviso_id),
      'talento.dias_de_cancelaciones', (v_caso.creado_en at time zone 'UTC')::date);
    select greatest(v_caso.creado_en - pg_catalog.make_interval(days => v_dias),
                    coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
      into v_desde
      from control.revision_del_equipo r
      where r.negocio_id = v_caso.negocio_id and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
        and r.estado = 'activo' and r.id <> v_caso.id and r.resuelto_en <= v_caso.creado_en;
    select pg_catalog.jsonb_build_object('veces', count(*),
             'fechas', coalesce(pg_catalog.jsonb_agg(x.cancelada_en order by x.cancelada_en), '[]'::jsonb))
      into v_cancelaciones
      from control.cancelacion_del_negocio x
      where x.negocio_id = v_caso.negocio_id and x.cancelada_en >= v_desde
        and x.cancelada_en <= coalesce(v_caso.resuelto_en, pg_catalog.now());
  end if;
  -- Los reportes: cuántos por motivo y cuándo. Nunca quién ni de dónde.
  if v_caso.motivo_de_entrada = 'reporte' then
    v_reportes := empleo.reportes_del_caso(v_caso.id);
  end if;
  -- El primer aviso de una persona jurídica: la dirección de su local y si la
  -- última marca del equipo sigue valiendo, para verificarla (RF-TAL-14). A una
  -- persona natural, o sin una consulta válida del RUC, nunca.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_persona_juridica(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object(
        'negocio', v_caso.negocio_id, 'local', l.id, 'nombre', l.nombre, 'direccion', l.direccion,
        'huella', empleo.huella_de_la_direccion(l.direccion, l.distrito, l.division_territorial),
        'verificada', empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null,
        'verificadaEn', case when empleo.motivo_sin_en_local(v_caso.negocio_id, l.id) is null then
          (select d.verificada_en from control.direccion_verificada d
            where d.negocio_id = v_caso.negocio_id and d.establecimiento_id = l.id and d.estado = 'activo'
            order by d.verificada_en desc, d.id desc limit 1) end)
      into v_direccion
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso de una empresa: su RUC y su razón social, para compararlos
  -- con el nombre que escribió (RF-TAL-06). De una persona natural, nunca: su
  -- RUC lleva su documento. Vale también con el RUC de baja.
  if v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_negocio_de_empresa(v_caso.negocio_id) then
    select pg_catalog.jsonb_build_object('identificadorTributario', e.identificador_tributario,
        'razonSocial', e.razon_social, 'miradaEn', e.razon_social_mirada_en)
      into v_empresa
      from empleo.aviso a
      join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
      join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
      where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  end if;
  -- El primer aviso se aprueba con el nombre y la frase que se leyeron. La huella va antes de leerlos: si el
  -- negocio guarda en medio, no calza y se vuelve a leer. Al revés, se aprobaría lo que
  -- nadie leyó.
  if v_caso.motivo_de_entrada = 'primer_aviso' then
    v_huella_de_la_ficha := empleo.huella_de_la_ficha(v_caso.negocio_id);
  end if;
  -- El primer aviso y el que vuelve, y uno reportado: la frase que se ve, o que se
  -- va a ver, en el aviso (RF-TAL-54). De una persona natural no hay.
  if v_caso.motivo_de_entrada <> 'cancelaciones' and not empleo.es_negocio_de_persona(v_caso.negocio_id) then
    select f.frase into v_frase from empleo.ficha_del_negocio f where f.tenant_id = v_caso.negocio_id;
  end if;
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.requiere_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes,
      'direccionDelLocal', v_direccion,
      'empresa', v_empresa,
      'frase', v_frase,
      'huellaDeLaFicha', v_huella_de_la_ficha,
      'avisoHoy', null, 'textos', null)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  -- Un reporte: cómo está el aviso hoy y los textos que se reportaron, al lado
  -- del de hoy, que el negocio pudo cambiar después (R34).
  if v_caso.motivo_de_entrada = 'reporte' then
    v_resultado := v_resultado || pg_catalog.jsonb_build_object(
      'avisoHoy', empleo.aviso_hoy(v_caso.negocio_id, v_caso.aviso_id),
      'textos', empleo.textos_del_caso(v_caso.negocio_id, v_caso.aviso_id, v_caso.id, v_resultado));
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$function$
;

-- La lista que vive fuera de la base (RF-TAL-16), en el orden del id de sus entradas: una lista de {id, tipo, huella, como_quedo, dia}. La rechaza entera (CV420) si una entrada no tiene un id que diga cuándo se anotó (UUIDv7), un tipo conocido con el cómo quedó de su tipo (vacío, en un olvido), una huella de 64 letras o un día que sea fecha; si repite un id; o si trae con otros datos una entrada que la base ya tiene. El error dice el lugar de la entrada, nunca su huella. La usan empleo.volver_a_olvidar y empleo.olvidos_pendientes.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.leer_la_lista_de_olvidados(p_lista jsonb, OUT ids uuid[], OUT tipos text[], OUT resumenes text[], OUT como_quedaron text[], OUT dias date[])
 RETURNS record
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_mala record;
begin
  if p_lista is null or pg_catalog.jsonb_typeof(p_lista) <> 'array' then
    raise exception 'La lista de olvidados no es una lista' using errcode = 'CV420';
  end if;
  -- Qué le falta a la primera entrada que está mal. El error dice cuál es por su
  -- lugar en la lista, nunca su huella: es un dato personal.
  select e.lugar, e.falta into v_mala
    from (select l.lugar,
                 case
                   when pg_catalog.jsonb_typeof(l.x) <> 'object' then 'todo'
                   when pg_catalog.jsonb_typeof(l.x -> 'id') is distinct from 'string'
                     or not pg_catalog.pg_input_is_valid(l.x ->> 'id', 'uuid') then 'id'
                   -- El id dice cuándo se anotó: es un UUIDv7.
                   when pg_catalog.uuid_extract_version((l.x ->> 'id')::uuid) is distinct from 7 then 'id'
                   when pg_catalog.jsonb_typeof(l.x -> 'huella') is distinct from 'string'
                     or l.x ->> 'huella' !~ '^[0-9a-f]{64}$' then 'huella'
                   when pg_catalog.jsonb_typeof(l.x -> 'dia') is distinct from 'string'
                     or l.x ->> 'dia' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
                     or not pg_catalog.pg_input_is_valid(l.x ->> 'dia', 'date') then 'día'
                   when coalesce(l.x ->> 'tipo', '')
                     not in ('cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente') then 'tipo'
                   -- Un olvido no dice cómo quedó; un acceso, lo de su tipo: las
                   -- mismas formas que acceso_retirado_como_quedo_de_su_tipo.
                   when not case l.x ->> 'tipo'
                     when 'membresia' then coalesce(l.x ->> 'como_quedo', '') in ('suspendida', 'de_baja', 'sin_rol')
                     when 'equipo' then coalesce(l.x ->> 'como_quedo', '') = 'cerrado'
                     when 'postulacion' then coalesce(l.x ->> 'como_quedo', '') = 'retirada'
                     when 'entrevista' then coalesce(l.x ->> 'como_quedo', '')
                       in ('cancelada_por_persona', 'cancelada_por_negocio', 'cancelada_por_coddvisor')
                     when 'bloqueo' then coalesce(l.x ->> 'como_quedo', '') = 'bloqueado'
                     when 'aviso' then coalesce(l.x ->> 'como_quedo', '') = 'retirado'
                     when 'direccion' then coalesce(l.x ->> 'como_quedo', '') = 'revocada'
                     when 'mi_gente' then coalesce(l.x ->> 'como_quedo', '') = 'fuera'
                     else l.x ->> 'como_quedo' is null end then 'cómo quedó'
                 end as falta
            from pg_catalog.jsonb_array_elements(p_lista) with ordinality as l(x, lugar)) e
   where e.falta is not null
   order by e.lugar
   limit 1;
  if found then
    raise exception 'La entrada % de la lista de olvidados está mal: %', v_mala.lugar, v_mala.falta using errcode = 'CV420';
  end if;
  select coalesce(pg_catalog.array_agg(l.id order by l.id), '{}'), coalesce(pg_catalog.array_agg(l.tipo order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.huella order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.como_quedo order by l.id), '{}'),
         coalesce(pg_catalog.array_agg(l.dia order by l.id), '{}')
    into ids, tipos, resumenes, como_quedaron, dias
    from pg_catalog.jsonb_to_recordset(p_lista) as l(id uuid, tipo text, huella text, como_quedo text, dia date);
  if pg_catalog.cardinality(ids) <> (select pg_catalog.count(distinct x.id) from pg_catalog.unnest(ids) as x(id)) then
    raise exception 'La lista de olvidados repite una entrada' using errcode = 'CV420';
  end if;
  -- Lo anotado no cambia: la misma entrada con otros datos es una lista alterada.
  if exists (select 1 from rows from (pg_catalog.unnest(ids), pg_catalog.unnest(tipos), pg_catalog.unnest(resumenes),
                                       pg_catalog.unnest(como_quedaron), pg_catalog.unnest(dias)) as l(id, tipo, resumen, como_quedo, dia)
               join (select o.id, o.tipo, o.resumen, null as como_quedo, (o.olvidado_en at time zone 'UTC')::date as dia
                       from control.olvido o
                     union all
                     select a.id, a.tipo, a.resumen, a.como_quedo, a.fecha_de_retiro from control.acceso_retirado a) x on x.id = l.id
              where (x.tipo, x.resumen, x.como_quedo, x.dia) is distinct from (l.tipo, l.resumen, l.como_quedo, l.dia)) then
    raise exception 'La lista de olvidados dice otra cosa que lo anotado en una entrada' using errcode = 'CV420';
  end if;
end
$function$
;

-- Un mensaje a Coddvisor entero, con el nombre y el correo de quien escribió y el nombre de los negocios donde trabaja (hasta 10), para responderle (RF-TAL-47). Anota la lectura en control.lectura_del_equipo con la puerta «mensaje». Uno que no existe o ya se vació, CV043. Pide la parte «mensajes», que se abre con el código de la app (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.leer_mensaje_a_coddvisor(p_mensaje uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_mensajes();
  v_mensaje control.mensaje_a_coddvisor;
  v_contacto record;
  v_negocio uuid;
  v_nombre text;
  v_negocios text[] := '{}';
begin
  -- Trabado: si a la vez se vacía, o ya no existe o se lee entero.
  select * into v_mensaje from control.mensaje_a_coddvisor m
    where m.id = p_mensaje and m.vaciado_en is null for share;
  if not found then
    raise exception 'El mensaje no existe' using errcode = 'CV043';
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, mensaje_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_mensaje, 'mensaje');
  select * into v_contacto from identidad.contacto_para_responder(v_mensaje.cuenta_id);
  -- Los negocios donde trabaja, por su nombre: el equipo sabe de qué local habla.
  for v_negocio in
    select m.negocio_id from control.membresia_de_cuenta m
     where m.cuenta_id = v_mensaje.cuenta_id and m.situacion_de_la_membresia = 'activa'
       and m.estado_de_la_membresia = 'activo'
     order by m.negocio_id limit 10
  loop
    perform nucleo.firmar_contexto(v_negocio, v_cuenta);
    select t.nombre into v_nombre from nucleo.tenant t where t.id = v_negocio and t.estado <> 'eliminado';
    if v_nombre is not null then v_negocios := v_negocios || v_nombre; end if;
  end loop;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return pg_catalog.jsonb_build_object(
    'id', v_mensaje.id, 'asunto', v_mensaje.asunto_codigo, 'texto', v_mensaje.texto,
    'situacion', v_mensaje.situacion, 'enviadoEn', v_mensaje.enviado_en, 'respondidoEn', v_mensaje.respondido_en,
    'nombre', v_contacto.nombre, 'correo', v_contacto.correo, 'negocios', pg_catalog.to_jsonb(v_negocios));
end
$function$
;

-- Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa la membresía y el permiso de revisar en el local de cada aviso (CV042, CV044, CV043), que todas sean de sus avisos y sigan a la vista (empleo.la_ve_el_negocio, CV064; si el equipo retiró el aviso de alguna que la persona no retiró ni escondió bloqueando al negocio, CV174, RF-TAL-17) y que ninguna sea de quien lee (CV093), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), revisa otra vez la membresía y el permiso con el candado tomado, anota cada vista y recién entrega la copia, si cumple la edad, cómo se lee hoy (empleo.postulacion_a_la_vista), los toques que el negocio puede dar desde esa lectura (empleo.transicion: ninguno sobre lo que ya se lee cerrado, RF-TAL-23) y los motivos que respalda la versión del aviso que aceptó la persona. Releer la misma el mismo día no gasta otra lectura, y el mismo op_id repetido no gasta ni anota (con otras postulaciones, CV051). Nunca la cuenta, el celular ni la fecha de nacimiento.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.leer_postulaciones(p_op_id uuid, p_ids uuid[])
 RETURNS TABLE(id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, copia jsonb, cumple_la_edad boolean, enviada_en timestamp with time zone, respondida_en timestamp with time zone, version integer, pasos jsonb, motivos jsonb, situacion_a_la_vista text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
  v_huella text;
  v_repetida boolean;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null order by x);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', null);
  -- El mismo op_id repetido no gasta ni anota otra lectura: vuelve a entregar
  -- lo que sigue a la vista. Con otras postulaciones, CV051.
  v_huella := empleo.huella(pg_catalog.to_jsonb(v_ids));
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'leer_postulaciones', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Lo enviado a un aviso que el equipo retiró se dice con su propio código,
  -- ya con las filas trabadas. Lo que la persona retiró sigue siendo CV064, y
  -- lo de quien bloqueó al negocio, también: si no, se distinguirían (RF-TAL-13).
  if exists (select 1 from empleo.postulacion p
             where p.id = any(v_ids) and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
               and p.quitada_en is null
               and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)
               and empleo.retirada_por_el_equipo(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso)) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;
  -- Quien postuló y después se sumó al negocio no lee su propia postulación.
  if exists (select 1 from empleo.postulacion p where p.id = any(v_ids) and p.cuenta_id = nucleo.cuenta_actual()) then
    raise exception 'Un integrante no lee su propia postulación' using errcode = 'CV093';
  end if;

  if not v_repetida then
    -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
    -- Mientras esperaba, la membresía pudo cambiar: se revisa otra vez antes de anotar.
    for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
      perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
    end loop;
    v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
    for v_dia in
      select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
      where not exists (select 1 from control.postulacion_vista v
                        where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                          and v.fecha_local = x.fecha and v.usa_cupo)
      group by x.fecha
    loop
      if (select count(*) from control.postulacion_vista v
          where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.usa_cupo) + v_dia.nuevas > v_tope then
        raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
      end if;
    end loop;

    -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
    -- La membresía es la vigente de quien lee (sin clave foránea hacia
    -- identidad: otro módulo).
    v_membresia := identidad.membresia_vigente();
    insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, usa_cupo, puerta)
      select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
             not exists (select 1 from control.postulacion_vista v
                         where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                           and v.fecha_local = x.fecha and v.usa_cupo),
             'leer_postulaciones'
      from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
    update empleo.postulacion p set vista_primera_en = pg_catalog.now()
      where p.id = any(v_ids) and p.vista_primera_en is null
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'leer_postulaciones', v_ids[1], v_huella, '{}'::jsonb);
  end if;

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de
  -- nacimiento. Con los toques que puede dar y los motivos que respalda la
  -- versión del aviso que aceptó la persona.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.tiene_la_edad_minima,
           p.enviada_en, p.respondida_en, p.version,
           -- Sobre lo que ya se lee cerrado no hay toques (RF-TAL-23).
           empleo.pasos_del_negocio(empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)),
           empleo.motivos_respaldados(v_tenant, p.aviso_publicado_id, p.numero_de_version_del_aviso),
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- La lista que se guarda fuera de la base para poder volver a olvidar después de restaurar una copia (RF-TAL-16, RNF-PRO-05): cada olvido (cuenta o local) y cada acceso retirado (membresia, equipo, postulacion, entrevista, bloqueo, aviso o direccion), con el id de su entrada, la huella de lo olvidado, cómo quedó (solo en los accesos) y el día en UTC, en el orden en que se anotaron. Es la forma que recibe empleo.volver_a_olvidar. La huella es un dato personal seudónimo. La ejecuta solo el rol del flujo, coddvisor_olvidos.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION empleo.lista_de_olvidados()
 RETURNS TABLE(id uuid, tipo text, huella text, como_quedo text, dia date)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select o.id, o.tipo, o.resumen, null::text, (o.olvidado_en at time zone 'UTC')::date from control.olvido o
  union all
  select a.id, a.tipo, a.resumen, a.como_quedo, a.fecha_de_retiro from control.acceso_retirado a
  order by 1
$function$
;

-- Las opciones activas de cada lista del perfil de un país y los topes que rigen hoy (RF-TAL-53). Un país sin listas responde con ninguna opción. Es un dato del país: no mira quién pide.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.listas_del_perfil(p_pais_codigo text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.jsonb_build_object(
    'pais', p_pais_codigo,
    'topes', pg_catalog.jsonb_build_object(
      'oficios', empleo.politica_de_hoy(p_pais_codigo, 'talento.oficios_del_perfil'),
      'trabajosAnteriores', empleo.politica_de_hoy(p_pais_codigo, 'talento.trabajos_anteriores_del_perfil'),
      'distritos', empleo.politica_de_hoy(p_pais_codigo, 'talento.distritos_del_perfil'),
      'diasDeEmpezarYa', empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_empezar_ya')),
    'opciones', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('lista', o.lista, 'codigo', o.codigo, 'nombre', o.nombre)
                                  order by o.lista, o.orden, o.codigo)
        from empleo.opcion_de_perfil o
       where o.pais_codigo = p_pais_codigo and o.estado = 'activo'), '[]'::jsonb))
$function$
;

-- Lo que leyó y decidió el equipo de Talento, de lo más nuevo a lo más viejo (RF-TAL-25): cada lectura o decisión con su puerta (cola, caso, negocios, decision, mensaje, mensaje_respondido, ficha o ficha_resuelta), su caso, su mensaje o su cambio de ficha si lo tiene, cuándo, y quién con su nombre mientras la fila guarde su cuenta (talento.anios_con_nombre_en_lo_anotado). Hasta 100 por página (50 si no se dice), con el id de la última como cursor de la siguiente, o vacío al final; un cursor ajeno, 22023. Una anotación que confirma mientras se recorre sale al volver a la primera página. Solo una persona del equipo abierta en Talento cuyo rol ve la parte «quienes» (CV052). No anota nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.lo_anotado(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_despues uuid;
  v_filas jsonb;
  v_ultimo uuid;
  v_hay_mas boolean;
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra en Talento, ve lo anotado' using errcode = 'CV052';
  end if;
  -- El cursor se revisa después del rol: a quien no ve, no se le dice nada más.
  if p_cursor is not null then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_despues := p_cursor::uuid;
  end if;
  -- La página se corta con la clave antes de buscar los nombres.
  with pagina as (
    select l.id, l.cuenta_id, l.puerta, l.revision_id, l.mensaje_id, l.cambio_de_ficha_id, l.creado_en
      from control.lectura_del_equipo l
     where v_despues is null or l.id < v_despues
     order by l.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', e.id, 'cuentaId', e.cuenta_id, 'nombre', n.nombre, 'puerta', e.puerta,
           'revisionId', e.revision_id, 'mensajeId', e.mensaje_id, 'cambioDeFichaId', e.cambio_de_ficha_id, 'cuando', e.creado_en) order by e.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas e
    left join identidad.nombres_del_equipo((select pg_catalog.array_agg(distinct x.cuenta_id) from estas x)) n
      on n.cuenta_id = e.cuenta_id;
  return pg_catalog.jsonb_build_object('filas', v_filas,
    'cursor', case when v_hay_mas then v_ultimo end);
end
$function$
;

-- Por cada aviso pedido del negocio abierto donde la cuenta revisa postulantes (RF-TAL-18, RF-TAL-39): cuántas postulaciones esperan su primera respuesta (enviadas que todavía se pueden responder) y en cuántas conversaciones de Me interesa el último mensaje es de la persona. Y cuántas postularon: el total de esa lista. Cuenta solo las que ve el negocio (empleo.la_ve_el_negocio), las mismas de empleo.postulaciones_del_aviso: retirar, olvidar, bloquear y el retiro del equipo dejan de contar a la vez que salen de la lista. Que la persona silencie no cambia nada. Los cuenta empleo.cuentas_de_avisos, la misma función de Inicio. Un aviso ajeno, o de un local sin el permiso, no trae fila y no da error; uno sin nadie trae ceros. Hasta 200 avisos distintos por vez (22023). Solo tres números: ni nombres, ni ids de postulaciones. No abre, no anota y no gasta lecturas (RF-TAL-10).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.lo_que_espera_al_negocio(p_avisos uuid[])
 RETURNS TABLE(aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_pedidos uuid[];
  v_locales uuid[];
  v_avisos uuid[];
begin
  perform empleo.revisar_contexto();
  v_pedidos := array(select distinct x from pg_catalog.unnest(p_avisos) x where x is not null);
  if pg_catalog.cardinality(v_pedidos) > 200 then
    raise exception 'Se cuentan hasta 200 avisos por vez' using errcode = '22023';
  end if;
  -- Un aviso de otro negocio, o de un local donde no revisa postulantes, no da
  -- error: no trae su fila. El permiso se pregunta una vez por local.
  v_locales := array(
    select l.id from (select distinct a.establecimiento_id as id from empleo.aviso a
                      where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo') l
    where identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  v_avisos := array(
    select a.id from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = any (v_pedidos) and a.estado = 'activo'
      and a.establecimiento_id = any (v_locales));
  perform nucleo.abrir_puerta('empleo.lo_que_espera_al_negocio');
  return query
    select c.aviso_id, c.esperan_respuesta, c.le_escribieron, c.postularon
    from empleo.cuentas_de_avisos(v_tenant, v_avisos) c;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- Cómo están esas postulaciones: su situación y su entrevista por venir, si la hay. De aquí sale la huella de lo que la persona lee antes de aceptar una invitación (RF-TAL-60): si un negocio le respondió o le propuso una entrevista después, ya no es lo mismo. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.lo_que_se_retira(p_cuenta uuid, p_ids uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', p.id, 'situacion', p.situacion, 'entrevista', e.id, 'entrevistaEn', e.situacion) order by p.id), '[]'::jsonb)
    from empleo.postulacion p
    left join lateral (select x.id, x.situacion from empleo.entrevista x
                        where x.postulacion_id = p.id and x.cuenta_id = p_cuenta and x.estado = 'activo'
                          and x.situacion in ('propuesta', 'aceptada') and x.inicia_en > pg_catalog.now()
                        order by x.id limit 1) e on true
   where p.id = any(p_ids)
$function$
;

-- Si el local de una entrevista se olvidó (RF-TAL-16), leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista y empleo.mi_entrevista, que tienen abierta a la persona; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.local_de_la_entrevista_olvidado(p_negocio uuid, p_local uuid, p_cuenta uuid, p_tenant_previo uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_olvidado boolean;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_olvidado := exists (select 1 from nucleo.establecimiento l
                        where l.tenant_id = p_negocio and l.id = p_local and l.olvidado_en is not null);
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_olvidado;
end
$function$
;

-- El local del aviso de una postulación, su huso horario, la situación del aviso del negocio y el país del aviso público. Se llama con el negocio abierto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.local_de_la_postulacion(p_tenant uuid, p_aviso uuid, OUT establecimiento_id uuid, OUT zona_horaria text, OUT situacion_del_aviso text, OUT pais_codigo text)
 RETURNS record
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select a.establecimiento_id, l.zona_horaria, a.situacion, p.pais_codigo
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join empleo.aviso_publicado p on p.id = a.id
    where a.tenant_id = p_tenant and a.id = p_aviso
  $function$
;

-- De qué negocio es cada local cuya huella trae la lista (RF-TAL-16), y si ya está olvidado. Mira el local de cada negocio con ese negocio firmado, sin cuenta, y vuelve al contexto de quien llamó: tarda lo que tarda en pasar por todos los negocios, y solo se usa al restaurar una copia. Un local que la copia no tiene no sale.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.locales_de_la_lista(p_resumenes text[])
 RETURNS TABLE(resumen text, negocio uuid, local_id uuid, olvidado boolean)
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_negocio uuid;
begin
  if pg_catalog.cardinality(p_resumenes) = 0 then
    return;
  end if;
  -- El local solo se ve con su negocio firmado, y la huella no dice de cuál es:
  -- se mira en todos. Los negocios salen de control.membresia_de_cuenta, que no
  -- tiene seguridad por fila: todo negocio nace con la membresía de quien lo abre.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  for v_negocio in select distinct m.negocio_id from control.membresia_de_cuenta m order by m.negocio_id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    return query
      select h.resumen, v_negocio, h.id, h.olvidado
        from (select l.id, l.olvidado_en is not null as olvidado,
                     pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(l.id::text, 'UTF8')), 'hex') as resumen
                from nucleo.establecimiento l where l.tenant_id = v_negocio) h
       where h.resumen = any (p_resumenes);
  end loop;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
end
$function$
;

-- El nombre del local de una entrevista, su distrito, su huso y, solo si se pide, su dirección exacta, leídos abriendo su negocio solo dentro de la llamada. La llaman empleo.mi_entrevista, que pide la dirección solo con la entrevista aceptada (RF-TAL-11), y empleo.mis_postulaciones, que nunca la pide (RF-TAL-09); la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.lugar_de_la_entrevista(p_negocio uuid, p_local uuid, p_cuenta uuid, p_tenant_previo uuid, p_con_direccion boolean, OUT nombre text, OUT direccion text, OUT distrito text, OUT zona_horaria text)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  select l.nombre, case when p_con_direccion then l.direccion end, coalesce(l.distrito, l.division_territorial),
         l.zona_horaria
    into nombre, direccion, distrito, zona_horaria
    from nucleo.establecimiento l where l.tenant_id = p_negocio and l.id = p_local;
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  if zona_horaria is null then
    raise exception 'El local no existe' using errcode = 'CV043';
  end if;
end
$function$
;

-- La cuenta abierta por el portero vio sus novedades hasta esa fecha, la de la más nueva que se le mostró (RF-TAL-63). El lado sale de cómo se abrió: con un negocio abierto, las de ese negocio; sin uno, las suyas como persona. Nunca retrocede ni pasa de la hora de la base, y repetirla no cambia nada: por eso no pide op_id. Vacía, 22004; sin cuenta, CV058.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.marcar_novedades_vistas(p_hasta timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  if p_hasta is null then
    raise exception 'Falta hasta qué novedad vio' using errcode = '22004';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  insert into empleo.novedades_vistas as n (id, cuenta_id, negocio_id, visto_hasta)
    values (nucleo.uuid_nuevo(), v_cuenta, nucleo.tenant_actual(), least(p_hasta, pg_catalog.now()))
    on conflict (cuenta_id, negocio_id) where cuenta_id is not null
    do update set visto_hasta = excluded.visto_hasta where n.visto_hasta < excluded.visto_hasta;
end
$function$
;

-- Frena todo cambio de control.mensaje_a_coddvisor que no sea marcarlo como respondido o vaciarlo entero (RF-TAL-47).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.mensaje_solo_responde_o_vacia()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if (new.id, new.op_id, new.pais_codigo, new.asunto_codigo, new.enviado_en)
     is not distinct from (old.id, old.op_id, old.pais_codigo, old.asunto_codigo, old.enviado_en)
     and old.vaciado_en is null then
    -- Responder: solo desde pendiente, y nada más cambia.
    if old.situacion = 'pendiente' and new.situacion = 'respondido' and new.respondido_en is not null
       and (new.cuenta_id, new.texto, new.vaciado_en, new.estado)
           is not distinct from (old.cuenta_id, old.texto, old.vaciado_en, old.estado) then
      return new;
    end if;
    -- Vaciar: entero, y el que nadie respondió queda cerrado.
    if new.vaciado_en is not null and new.cuenta_id is null and new.texto is null and new.estado = 'eliminado'
       and new.respondido_en is not distinct from old.respondido_en
       and new.situacion = (case when old.situacion = 'pendiente' then 'cerrado' else old.situacion end) then
      return new;
    end if;
  end if;
  raise exception 'Un mensaje a Coddvisor solo se responde o se vacía' using errcode = 'CV002';
end
$function$
;

-- Los mensajes a Coddvisor que esperan respuesta, el más antiguo primero, hasta 100 (50 si no se dice): solo su asunto y cuándo llegaron. No dice quién escribió ni qué, así que no anota y va con la parte «cola»; para eso está empleo.leer_mensaje_a_coddvisor, que pide la parte «mensajes». Solo el equipo que revisa la cola (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mensajes_del_equipo(p_limite integer)
 RETURNS TABLE(mensaje_id uuid, asunto text, enviado_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.revisar_equipo();
  return query
    select m.id, m.asunto_codigo, m.enviado_en from control.mensaje_a_coddvisor m
     where m.situacion = 'pendiente'
     order by m.enviado_en, m.id
     limit least(greatest(coalesce(p_limite, 50), 1), 100);
end
$function$
;

-- La conversación de una postulación a un aviso del negocio abierto que sigue a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17), con el permiso de revisar en el local (CV044): hasta 50 mensajes por vez, en orden, después del cursor (el id del último que vio). Sin búsqueda ni filtro por texto, y nunca qué integrante escribió. Anota la lectura (puerta conversacion) una vez por día, sin gastar lecturas.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mensajes_del_negocio(p_postulacion uuid, p_despues_de uuid, p_limite integer)
 RETURNS TABLE(id uuid, quien text, texto text, escrito_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.mensajes_del_negocio');
  -- Trabada, como al leer: la vista que se anota no queda apuntando a una persona ya olvidada.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'conversacion');
  if p_despues_de is not null then
    select m.escrito_en into v_desde from empleo.mensaje m where m.id = p_despues_de and m.postulacion_id = p_postulacion;
  end if;
  return query
    select m.id, m.quien, m.texto, m.escrito_en
    from empleo.mensaje m
    where m.postulacion_id = p_postulacion and m.estado = 'activo'
      and (v_desde is null or (m.escrito_en, m.id) > (v_desde, p_despues_de))
    order by m.escrito_en, m.id
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$function$
;

-- El cupo de postulaciones de la persona abierta por el portero en un país, cuántas de sus postulaciones a avisos de ese país lo ocupan hoy y cuándo se libera el primero (RF-TAL-15). Lee lo mismo que aplica postular: empleo.politica_de_hoy y empleo.cupo_ocupado.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_cupo(p_pais_codigo text)
 RETURNS TABLE(cupo integer, ocupadas integer, se_libera_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  cupo := empleo.politica_de_hoy(p_pais_codigo, 'talento.cupo_de_postulaciones');
  select c.ocupadas, c.se_libera_en into ocupadas, se_libera_en from empleo.cupo_ocupado(v_cuenta, p_pais_codigo) c;
  return next;
end
$function$
;

-- La última entrevista de una postulación de la persona abierta por el portero (CV043 si la postulación no es suya), o vacío: su situación (realizada si era aceptada y su hora ya pasó), versión y modalidad (la ve antes de aceptar), el día y la hora con el huso del local, el distrito y el nombre de su local (el de la entrevista, aunque el aviso haya pasado a otro), la dirección exacta solo si está aceptada o realizada, es en el local y, si se propuso como la primera, ese local todavía la permite (si no, direccionPorRevisar es verdadero y la dirección va vacía), leída al momento (RF-TAL-11), y cuántas horas después ve el negocio su celular (la política vigente al aceptar, o la de hoy; vacío sin política). Con la entrevista propuesta, yaPaso dice si su hora ya pasó, con el reloj de la base, y ya no se puede aceptar; y procesoDetenido dice si el proceso está detenido (empleo.el_proceso_sigue) y por eso no se puede aceptar, sin decir el motivo. Nunca quién del negocio la propuso. De un local olvidado van vacíos el distrito, el nombre y la dirección, y no está por revisar (RF-TAL-16).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_entrevista(p_postulacion uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_negocio uuid;
  v_pais text;
  v_lugar record;
  v_horas integer;
  v_por_revisar boolean := false;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  v_entrevista := empleo.ultima_entrevista(p_postulacion);
  if v_entrevista.id is null or v_entrevista.cuenta_id is distinct from v_cuenta then
    return null;
  end if;
  select d.negocio_id, a.pais_codigo into strict v_negocio, v_pais
    from control.aviso_publicado_de d join empleo.aviso_publicado a on a.id = d.aviso_publicado_id
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  -- Una primera entrevista en el local, con la regla mirada otra vez sobre el
  -- local de la entrevista: si ya no vale, la dirección no se entrega.
  if v_entrevista.modalidad = 'en_local' and v_entrevista.situacion in ('propuesta', 'aceptada', 'realizada')
     and empleo.fue_propuesta_como_primera(v_entrevista.postulacion_id, v_entrevista.id, v_entrevista.propuesta_en) then
    v_por_revisar := empleo.motivo_sin_en_local_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta,
      v_tenant) is not null;
  end if;
  -- Un local olvidado no está por revisar: ya no está, y su dirección, su
  -- distrito y su nombre van vacíos (RF-TAL-16).
  if v_por_revisar
     and empleo.local_de_la_entrevista_olvidado(v_negocio, v_entrevista.establecimiento_id, v_cuenta, v_tenant) then
    v_por_revisar := false;
  end if;
  -- El lugar es el de la entrevista, no el que el aviso tenga ahora (R8,
  -- decisión 13): si el aviso cambió de local, la persona va al que le dijeron.
  -- La dirección exacta, leída al momento, solo aceptada (o ya realizada), en
  -- el local y con la regla de la primera entrevista cumplida: por llamada no hace falta ir.
  select * into strict v_lugar from empleo.lugar_de_la_entrevista(v_negocio, v_entrevista.establecimiento_id, v_cuenta, v_tenant,
    v_entrevista.situacion in ('aceptada', 'realizada') and v_entrevista.modalidad = 'en_local' and not v_por_revisar);
  -- Sin política vigente, la pantalla no dice el número: no deja de mostrar la entrevista.
  begin
    v_horas := empleo.horas_celular_despues(v_pais, v_entrevista.aceptada_en);
  exception when sqlstate 'CV070' then
    v_horas := null;
  end;
  return pg_catalog.jsonb_build_object(
    'id', v_entrevista.id, 'situacion', empleo.situacion_a_la_vista(v_entrevista.situacion, v_entrevista.inicia_en),
    'version', v_entrevista.version, 'modalidad', v_entrevista.modalidad,
    'iniciaEn', v_entrevista.inicia_en, 'zonaHoraria', v_lugar.zona_horaria,
    'distrito', v_lugar.distrito,
    'local', v_lugar.nombre, 'direccion', v_lugar.direccion, 'direccionPorRevisar', v_por_revisar,
    'canceladaPor', v_entrevista.lado_que_cancelo, 'propuestaEn', v_entrevista.propuesta_en,
    'aceptadaEn', v_entrevista.aceptada_en, 'canceladaEn', v_entrevista.cancelada_en,
    'horasCelularDespues', v_horas,
    -- Con el reloj de la base, el mismo con que empleo.aceptar_entrevista la niega (CV077).
    'yaPaso', v_entrevista.situacion = 'propuesta' and v_entrevista.inicia_en <= pg_catalog.now(),
    -- Solo para la propuesta: aceptada, la persona conserva su cita.
    'procesoDetenido', v_entrevista.situacion = 'propuesta'
      and not empleo.el_proceso_sigue(v_negocio, v_postulacion.aviso_publicado_id));
end
$function$
;

-- La ficha del negocio abierto, para cualquiera de sus integrantes con membresía vigente (CV042): lo que se ve hoy, su versión (cero si nunca se guardó), lo que espera al equipo, el motivo si lo último no se aprobó, si la cuenta la puede cambiar, su razón social, cómo está su RUC y los dos largos de la política. Trae siempre el identificador tributario: el de una persona lleva su documento, y el servidor lo entrega solo a quien administra todo el negocio (RF-TAL-04).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_ficha()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ficha empleo.ficha_del_negocio;
  v_ultimo control.cambio_de_ficha;
  v_empresa record;
  v_nombre text;
  v_persona boolean;
  v_ruc text;
begin
  perform empleo.revisar_contexto();
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_tenant;
  select e.identificador_tributario, e.pais_codigo, e.razon_social into strict v_empresa from nucleo.empresa e
    where e.tenant_id = v_tenant and e.estado = 'activo' order by e.creado_en, e.id limit 1;
  select * into v_ficha from empleo.ficha_del_negocio f where f.tenant_id = v_tenant and f.estado = 'activo';
  select * into v_ultimo from control.cambio_de_ficha c
    where c.negocio_id = v_tenant order by c.creado_en desc, c.id desc limit 1;
  v_persona := empleo.es_negocio_de_persona(v_tenant);
  select v.situacion into v_ruc from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
      and v.consultado_en > empleo.ultima_correccion_del_identificador(v_tenant)
    order by v.consultado_en desc, v.id desc limit 1;
  return pg_catalog.jsonb_build_object(
    'version', coalesce(v_ficha.version, 0),
    'nombre', v_nombre,
    'giro', v_ficha.giro_codigo,
    'desdeAnio', v_ficha.desde_anio,
    'tamano', v_ficha.tamano_codigo,
    'frase', case when v_persona then null else v_ficha.frase end,
    'puedeCambiar', identidad.administra_el_negocio(),
    -- Si un nombre o una frase nuevos esperarían al equipo: para decirlo antes de guardar.
    'loNuevoEspera', not v_persona and empleo.equipo_ya_aprobo(v_tenant),
    'enEspera', case when v_ultimo.situacion = 'pendiente' then pg_catalog.jsonb_build_object(
      'id', v_ultimo.id, 'nombre', v_ultimo.nombre, 'frase', v_ultimo.frase, 'desde', v_ultimo.creado_en) end,
    -- El motivo se lee hasta que se guarda otra cosa: resolver y la ficha llevan la misma hora.
    'noAprobado', case when v_ultimo.situacion = 'no_aprobado' and v_ultimo.vaciado_en is null
                             and v_ficha.actualizado_en <= v_ultimo.resuelto_en then pg_catalog.jsonb_build_object(
      'nombre', v_ultimo.nombre, 'frase', v_ultimo.frase, 'motivo', v_ultimo.motivo_codigo) end,
    'identificadorTributario', v_empresa.identificador_tributario,
    'paisCodigo', v_empresa.pais_codigo,
    'razonSocial', case when v_persona then null else v_empresa.razon_social end,
    'situacionDelRuc', v_ruc,
    'esDePersona', case when v_ruc is null then null else v_persona end,
    'letrasDelNombre', empleo.politica_de_hoy(v_empresa.pais_codigo, 'talento.letras_del_nombre_del_negocio'),
    'letrasDeLaFrase', empleo.politica_de_hoy(v_empresa.pais_codigo, 'talento.letras_de_la_frase'));
end
$function$
;

-- De qué lado está la cuenta abierta y qué le queda del otro (RF-TAL-60): si la regla ya rige, si trabaja en un negocio, si tiene un perfil guardado, cuántas postulaciones siguen en curso, si puede registrar un negocio, si falta avisarle que su perfil se borra y, si ya lo leyó, cuándo. Solo de ella: nada de su equipo.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_lado()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_trabaja boolean := identidad.trabaja_en_un_negocio(v_cuenta);
  v_perfil empleo.perfil_postulante;
  v_tiene boolean;
  v_por_borrar boolean := empleo.perfil_por_borrar(v_cuenta);
begin
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  v_tiene := found;
  return pg_catalog.jsonb_build_object(
    'rige', empleo.una_cuenta_por_lado(),
    'trabaja', v_trabaja,
    'tienePerfil', v_tiene,
    'enCurso', empleo.en_curso(v_cuenta),
    'puedeRegistrar', not empleo.una_cuenta_por_lado()
      or not (v_tiene or exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.estado = 'activo'))
      or identidad.es_duena_de_alguno(v_cuenta),
    'porAvisar', v_por_borrar and not empleo.borrado_que_vale(v_cuenta, v_perfil.se_borra_en),
    'seBorraEn', case when v_por_borrar and empleo.borrado_que_vale(v_cuenta, v_perfil.se_borra_en)
                      then v_perfil.se_borra_en end);
end
$function$
;

-- El perfil de la persona abierta por el portero, con su versión, o vacío si todavía no lo tiene. «Puedo empezar ya» sale solo dentro de su plazo, y lo que Coddvisor retiró de una lista sale con su nombre en retiradas (RF-TAL-53).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_perfil()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  return (select pg_catalog.jsonb_build_object('id', p.id, 'nombre', p.nombre,
            'fechaNacimiento', p.fecha_nacimiento::text, 'distrito', p.distrito, 'celular', p.celular,
            'presentacion', p.presentacion, 'oficios', pg_catalog.to_jsonb(coalesce(p.oficios, '{}'::text[])),
            'experiencia', p.experiencia, 'version', p.version,
            'pais', p.pais_codigo, 'distritoCodigo', p.division_territorial, 'estudios', p.estudios,
            'aniosDeExperiencia', p.anios_de_experiencia,
            'trabajosAnteriores', coalesce(p.trabajos_anteriores, '[]'::jsonb),
            'horarios', pg_catalog.to_jsonb(coalesce(p.horarios, '{}'::text[])),
            'jornadas', pg_catalog.to_jsonb(coalesce(p.jornadas, '{}'::text[])),
            'distritosDondePuede', coalesce((
              select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', d.codigo, 'nombre', d.nombre_a_la_vista) order by e.n)
                from pg_catalog.unnest(p.distritos_donde_puede) with ordinality e(codigo, n)
                join nucleo.division_territorial d on d.pais_codigo = p.pais_codigo and d.codigo = e.codigo), '[]'::jsonb),
            'sabeHacer', pg_catalog.to_jsonb(coalesce(p.sabe_hacer, '{}'::text[])),
            'puedeEmpezarYa', empleo.puede_empezar_ya(p.puede_empezar_desde, p.pais_codigo),
            -- Lo que ya no se ofrece y la persona todavía tiene: su nombre, que las listas de hoy no traen.
            'retiradas', coalesce((
              select pg_catalog.jsonb_agg(r.fila order by r.fila ->> 'lista', r.fila ->> 'codigo') from (
                select pg_catalog.jsonb_build_object('lista', o.lista, 'codigo', o.codigo, 'nombre', o.nombre) as fila
                  from empleo.opcion_de_perfil o
                 where o.pais_codigo = p.pais_codigo and o.estado <> 'activo'
                   and case o.lista
                         when 'estudios' then o.codigo = p.estudios
                         when 'anios_de_experiencia' then o.codigo = p.anios_de_experiencia
                         when 'horario' then o.codigo = any (p.horarios)
                         when 'jornada' then o.codigo = any (p.jornadas)
                         when 'tipo_de_negocio' then p.trabajos_anteriores @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('negocio', o.codigo))
                         when 'tiempo' then p.trabajos_anteriores @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('tiempo', o.codigo))
                       end
                union all
                select pg_catalog.jsonb_build_object('lista', 'sabe_hacer', 'codigo', q.codigo, 'nombre', q.nombre)
                  from empleo.requisito q
                 where q.pais_codigo = p.pais_codigo and q.codigo = any (p.sabe_hacer)
                   and not (q.estado = 'activo' and q.es_para_el_perfil and q.grupos && array['indispensable', 'suma'])) r), '[]'::jsonb))
          from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo');
end
$function$
;

-- Una postulación de la persona abierta por el portero, con su copia, su motivo, cómo se lee hoy (empleo.postulacion_a_la_vista) y hasta cuándo se corrige su aviso si el negocio lo está corrigiendo (RF-TAL-23), si ocupa cupo (la regla de empleo.cupo_ocupado), si se puede retirar o quitar de su lista (con la misma lectura que empleo.retirar_postulacion: lo que se lee cerrado se quita; lo demás, si el catálogo empleo.transicion lo deja), la situación y el momento de su última entrevista, las últimas 20 veces que el negocio vio su celular y cuántas fueron, si silenció la conversación, si bloqueó al negocio y su línea de tiempo. La de otra persona, o la que quitó de su lista, no existe para ella (CV043). Nunca el número de la cuenta ni qué integrante vio el celular.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mi_postulacion(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_resultado jsonb;
begin
  select pg_catalog.jsonb_build_object(
      'id', p.id, 'avisoPublicadoId', p.aviso_publicado_id, 'opcionPublicadaId', p.opcion_publicada_id,
      'puesto', a.puesto, 'distrito', a.distrito, 'situacion', p.situacion, 'motivo', p.motivo_codigo,
      'situacionALaVista', empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta),
      'corregirHasta', case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end,
      'copia', p.copia, 'enviadaEn', p.enviada_en, 'venceEn', p.vence_en, 'respondidaEn', p.respondida_en,
      'ocupaCupo', p.situacion = 'enviada' and p.vence_en > pg_catalog.now()
                   and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada',
      -- Con la misma lectura que usa retirar_postulacion: lo que ya se lee
      -- cerrado se puede quitar de la lista, esté guardado así o solo se lea;
      -- lo demás, si el catálogo deja retirarlo.
      'sePuedeRetirar', empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta)
                          in ('aviso_cerrado', 'aviso_vencido')
                        or exists (select 1 from empleo.transicion t
                                   where t.desde = empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en,
                                                                                 a.corregir_hasta)
                                     and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo'),
      'entrevistaSituacion', e.situacion, 'entrevistaEn', e.inicia_en,
      -- Las últimas 20 veces, en orden, y cuántas fueron en total.
      'celularVistoEn', coalesce((select pg_catalog.jsonb_agg(u.visto_en order by u.visto_en, u.id)
                                  from (select v.visto_en, v.id from empleo.celular_visto v
                                        where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'
                                        order by v.visto_en desc, v.id desc limit 20) u),
                                 '[]'::jsonb),
      'celularVistoVeces', (select count(*) from empleo.celular_visto v
                            where v.postulacion_id = p.id and v.cuenta_id = v_cuenta and v.estado = 'activo'),
      'silenciada', coalesce((select s.esta_silenciada from empleo.silencio s
                              where s.postulacion_id = p.id and s.cuenta_id = v_cuenta and s.estado = 'activo'), false),
      'negocioBloqueado', empleo.negocio_bloqueado(v_cuenta, d.negocio_id),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = p.id and x.cuenta_id = v_cuenta and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u
                       where u.cuenta_id = v_cuenta) e on true
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null;
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$function$
;

-- La conversación de una postulación de la persona abierta por el portero (CV043 si no es suya): hasta 50 mensajes por vez, en orden, después del cursor. Sin búsqueda ni filtro por texto, y nunca qué integrante del negocio escribió. Retirada, ya no se lee.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mis_mensajes(p_postulacion uuid, p_despues_de uuid, p_limite integer)
 RETURNS TABLE(id uuid, quien text, texto text, escrito_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_situacion text;
  v_desde timestamptz;
begin
  select p.situacion into v_situacion from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- Retirada, la conversación se cierra para los dos.
  if v_situacion in ('retirada', 'olvidada') then
    return;
  end if;
  if p_despues_de is not null then
    select m.escrito_en into v_desde from empleo.mensaje m
      where m.id = p_despues_de and m.postulacion_id = p_postulacion and m.cuenta_id = v_cuenta;
  end if;
  return query
    select m.id, m.quien, m.texto, m.escrito_en
    from empleo.mensaje m
    where m.postulacion_id = p_postulacion and m.cuenta_id = v_cuenta and m.estado = 'activo'
      and (v_desde is null or (m.escrito_en, m.id) > (v_desde, p_despues_de))
    order by m.escrito_en, m.id
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$function$
;

-- Lo que cambió en las postulaciones de la persona abierta por el portero (RF-TAL-63), en los días de talento.dias_de_novedades, lo más nuevo primero: la última respuesta del negocio, la entrevista que le cancelaron, el último mensaje si es del negocio y el aviso que terminó sin respuesta. Nada de un negocio que bloqueó. tipo es la situación, entrevista_cancelada o mensaje; nunca el texto de un mensaje ni el motivo. Por páginas, desde la fecha, la postulación y el tipo de la última fila; sin_leer compara con p_visto, que la página siguiente devuelve como vino en visto_hasta, o con lo guardado. Hasta 50. Con un negocio abierto, CV058. No cambia nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mis_noticias(p_desde timestamp with time zone, p_desde_postulacion uuid, p_desde_tipo text, p_visto timestamp with time zone, p_limite integer)
 RETURNS TABLE(tipo text, postulacion_id uuid, puesto text, negocio text, ocurrido_en timestamp with time zone, sin_leer boolean, visto_hasta timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona_sin_negocio();
  v_dias integer := empleo.politica_de_hoy(null, 'talento.dias_de_novedades');
  v_visto timestamptz := coalesce(p_visto,
    (select n.visto_hasta from empleo.novedades_vistas n where n.cuenta_id = v_cuenta and n.negocio_id is null),
    '-infinity');
begin
  return query
    with mias as materialized (
      select p.id, p.situacion, p.respondida_en, p.negocio_id, p.aviso_publicado_id, p.numero_de_version_del_aviso,
             a.puesto, a.nombre_publico,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Cuándo terminó, si se lee terminado por la hora: lo mismo que anota empleo.retirar_postulacion_de.
             case when a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta else a.vence_en end as termino_en
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null and p.situacion <> 'retirada'
    ), noticias as (
      -- La última respuesta. «Le interesa» se calla si después le propuso una entrevista: una sola fila.
      select m.situacion as tipo, m.id, m.puesto, m.nombre_publico, m.respondida_en as ocurrido_en
      from mias m
      where m.situacion in ('me_interesa', 'para_la_proxima', 'esta_vez_no')
        and not (m.situacion = 'me_interesa'
                 and exists (select 1 from empleo.entrevista e
                             where e.postulacion_id = m.id and e.estado = 'activo' and e.propuesta_en >= m.respondida_en))
      union all
      -- La que canceló una respuesta tiene su misma hora: la dice la respuesta.
      select 'entrevista_cancelada', m.id, m.puesto, m.nombre_publico, e.cancelada_en
      from empleo.entrevista e join mias m on m.id = e.postulacion_id and m.situacion = 'me_interesa'
      where e.cuenta_id = v_cuenta and e.situacion = 'cancelada' and e.estado = 'activo'
        and e.lado_que_cancelo in ('negocio', 'coddvisor') and e.cancelada_en > m.respondida_en
        -- Cancelar una cuya hora ya pasó es solo el paso para proponer otra: no se le avisa de una cita de ayer.
        and e.cancelada_en < e.inicia_en
        -- Con otra entrevista después, esta ya no dice nada.
        and e.id = (empleo.ultima_entrevista(m.id)).id
      union all
      select 'mensaje', m.id, m.puesto, m.nombre_publico, u.escrito_en
      from mias m cross join lateral (
        select x.quien, x.escrito_en from empleo.mensaje x
        where x.postulacion_id = m.id and x.estado = 'activo' order by x.escrito_en desc, x.id desc limit 1) u
      where m.situacion = 'me_interesa' and u.quien = 'negocio'
      union all
      select m.a_la_vista, m.id, m.puesto, m.nombre_publico,
             case when m.situacion = 'enviada' then m.termino_en
                  else (select pg_catalog.max(v.ocurrido_en) from empleo.postulacion_evento v
                        where v.postulacion_id = m.id and v.hacia = m.situacion and v.estado = 'activo') end
      from mias m where m.a_la_vista in ('aviso_cerrado', 'aviso_vencido')
    ), en_orden as materialized (
      select n.* from noticias n
      where n.ocurrido_en > pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
        and (p_desde is null or (n.ocurrido_en, n.id, n.tipo) < (p_desde, p_desde_postulacion, p_desde_tipo))
      order by n.ocurrido_en desc, n.id desc, n.tipo desc
    )
    -- Si bloqueó al negocio y si todavía conversa se pregunta al final y ya en orden: solo por las que se van a
    -- mostrar, no por todas.
    select n.tipo, n.id, n.puesto, n.nombre_publico, n.ocurrido_en, n.ocurrido_en > v_visto, v_visto
    from en_orden n
    where not empleo.negocio_bloqueado(v_cuenta, (select m.negocio_id from mias m where m.id = n.id))
      and (n.tipo <> 'mensaje'
       or (select empleo.la_persona_conversa(v_cuenta, m.id, m.situacion, m.negocio_id, m.aviso_publicado_id,
                                             m.numero_de_version_del_aviso) from mias m where m.id = n.id))
    limit least(greatest(coalesce(p_limite, 20), 1), 50);
end
$function$
;

-- Lo que la persona abierta por el portero tiene por hacer (RF-TAL-63): las entrevistas propuestas que todavía puede responder (empleo.entrevista_se_puede_responder), la de hora más cercana primero, con el puesto, el nombre público del negocio (vacío si no lo muestra, RF-TAL-04), el huso del local y cuántas hay en total. Hasta 50. Con un negocio abierto, CV058. No cambia nada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mis_pendientes(p_limite integer)
 RETURNS TABLE(postulacion_id uuid, puesto text, negocio text, inicia_en timestamp with time zone, zona_horaria text, total integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona_sin_negocio();
begin
  return query
    with suyas as materialized (
      select p.id, a.puesto, a.nombre_publico, p.negocio_id, e.inicia_en, e.establecimiento_id
      from empleo.entrevista e
      join empleo.postulacion p on p.id = e.postulacion_id and p.cuenta_id = v_cuenta
                               and p.estado = 'activo' and p.quitada_en is null
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where e.cuenta_id = v_cuenta and e.situacion = 'propuesta' and e.estado = 'activo'
        and empleo.entrevista_se_puede_responder(p.negocio_id, p.aviso_publicado_id, e, v_cuenta, null)
    ), primeras as materialized (
      select s.*, (pg_catalog.count(*) over ())::integer as cuantas from suyas s
      order by s.inicia_en, s.id limit least(greatest(coalesce(p_limite, 20), 1), 50)
    )
    select s.id, s.puesto, s.nombre_publico, s.inicia_en,
           (empleo.lugar_de_la_entrevista(s.negocio_id, s.establecimiento_id, v_cuenta, null, false)).zona_horaria,
           s.cuantas
    from primeras s order by s.inicia_en, s.id;
end
$function$
;

-- Las postulaciones de la persona abierta por el portero, sin las que quitó de su lista, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23). Además (RF-TAL-09, R30): la entrevista propuesta o aceptada cuya hora no llegó, con el huso de su local (el de la entrevista, aunque el aviso haya pasado a otro); quién escribió lo último en la conversación (persona o negocio), vacío si no está en Me interesa, si la persona la silenció, si bloqueó al negocio o si el equipo retiró el aviso; y qué va primero: responder_entrevista (solo si empleo.aceptar_entrevista la dejaría aceptar: el proceso sigue, empleo.el_proceso_sigue, y una primera en el local todavía vale, empleo.motivo_sin_en_local; si no, la propuesta se ve pero no se pide responderla), leer_mensaje, ir_a_la_entrevista o vacío. No entrega el texto de ningún mensaje ni la dirección de la entrevista.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mis_postulaciones(p_cursor uuid DEFAULT NULL::uuid, p_limite integer DEFAULT NULL::integer)
 RETURNS TABLE(id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text, situacion text, motivo_codigo text, enviada_en timestamp with time zone, vence_en timestamp with time zone, respondida_en timestamp with time zone, ocupa_cupo boolean, situacion_a_la_vista text, corregir_hasta timestamp with time zone, entrevista_situacion text, entrevista_en timestamp with time zone, entrevista_zona_horaria text, ultimo_mensaje_de text, lo_primero text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    with pagina as materialized (
      select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
             p.enviada_en, p.vence_en, p.respondida_en, p.negocio_id, p.numero_de_version_del_aviso,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
             case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end as corregir_hasta
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
        and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
      order by p.enviada_en desc, p.id desc
      limit least(greatest(coalesce(p_limite, 50), 1), 50)
    )
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.puesto, p.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.a_la_vista = 'enviada',
           p.a_la_vista, p.corregir_hasta,
           e.situacion, e.inicia_en,
           -- El huso es el del local de la entrevista, no el del que el aviso tenga ahora (R8, decisión 13).
           case when e.situacion is not null then
             (empleo.lugar_de_la_entrevista(p.negocio_id, e.establecimiento_id, v_cuenta, v_tenant, false)).zona_horaria end,
           m.quien,
           -- Las dos negativas de empleo.aceptar_entrevista que no se ven en la fila: el proceso
           -- detenido (CV043) y la primera en un local que ya no la permite (CV171). La propuesta
           -- sigue a la vista, pero no se pide responderla.
           case when e.situacion = 'propuesta'
                     and empleo.entrevista_se_puede_responder(p.negocio_id, p.aviso_publicado_id, e.fila, v_cuenta, v_tenant)
                  then 'responder_entrevista'
                when m.quien = 'negocio' then 'leer_mensaje'
                when e.situacion = 'aceptada' then 'ir_a_la_entrevista' end
    from pagina p
    -- La vigente cuya hora no llegó: una propuesta pasada ya no se acepta (CV077) y una aceptada pasada ya se realizó.
    left join lateral (
      select v.situacion, v.inicia_en, v.establecimiento_id, v as fila from empleo.entrevista_vigente(p.id) v
      where v.inicia_en > pg_catalog.now()
    ) e on true
    -- El último mensaje, solo donde la persona todavía conversa.
    left join lateral (
      select x.quien from empleo.mensaje x
      where x.postulacion_id = p.id and x.estado = 'activo'
        and empleo.la_persona_conversa(v_cuenta, p.id, p.situacion, p.negocio_id, p.aviso_publicado_id,
                                       p.numero_de_version_del_aviso)
      order by x.escrito_en desc, x.id desc
      limit 1
    ) m on true
    order by p.enviada_en desc, p.id desc;
end
$function$
;

-- Para la persona abierta por el portero (CV058 si no hay): qué versión de los términos rige en su parte y ese país, y si ya la tiene aceptada (empleo.estado_de_los_terminos). Solo lee.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.mis_terminos(p_pais_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.revisar_persona();
  return empleo.estado_de_los_terminos('persona', p_pais_codigo);
end
$function$
;

-- Por qué la primera entrevista en ese local no puede ser en el local: persona_natural (empleo.es_persona_juridica es falso: la última consulta del RUC no dice activo_y_habido de persona jurídica, o no hay consulta) o direccion_sin_verificar (el local no está activo, o la última marca del equipo sobre ese local no está, se revocó, su huella ya no es la de la dirección de hoy o es anterior a una consulta que dijo persona natural o sin situación válida). Null si puede. Se llama con el negocio abierto.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.motivo_sin_en_local(p_tenant uuid, p_local uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_lugar record;
  v_marca record;
begin
  -- La última consulta del RUC manda. Cerrado por defecto: lo que no es una
  -- persona jurídica activa y habida cuenta como persona natural.
  if not empleo.es_persona_juridica(p_tenant) then
    return 'persona_natural';
  end if;
  -- Solo un local activo: uno desactivado o eliminado no recibe a nadie.
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_tenant and l.id = p_local and l.estado = 'activo';
  if not found then
    return 'direccion_sin_verificar';
  end if;
  select d.esta_verificada, d.huella_de_la_direccion, d.verificada_en into v_marca from control.direccion_verificada d
    where d.negocio_id = p_tenant and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if not found or not v_marca.esta_verificada
     or v_marca.huella_de_la_direccion is distinct from
        empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial) then
    return 'direccion_sin_verificar';
  end if;
  -- Una marca de antes de que una consulta lo dijera persona natural (o sin
  -- situación válida) no vuelve a valer: se verifica de nuevo.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_tenant and v.estado = 'activo'
               and (v.es_persona_natural or v.situacion <> 'activo_y_habido')
               and v.consultado_en >= v_marca.verificada_en) then
    return 'direccion_sin_verificar';
  end if;
  return null;
end
$function$
;

-- empleo.motivo_sin_en_local sobre el local de una entrevista, leído abriendo su negocio solo dentro de la llamada y dejando el contexto como estaba. La llaman empleo.aceptar_entrevista, empleo.mi_entrevista y empleo.mis_postulaciones, que tienen abierta a la persona; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.motivo_sin_en_local_de_la_entrevista(p_negocio uuid, p_local uuid, p_cuenta uuid, p_tenant_previo uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_motivo text;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  v_motivo := empleo.motivo_sin_en_local(p_negocio, p_local);
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  return v_motivo;
end
$function$
;

-- Los motivos de Esta vez no que respalda la versión del aviso que aceptó la persona, con la clave de su texto, en su orden. La misma lista revisa responder (CV066).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.motivos_respaldados(p_tenant uuid, p_aviso uuid, p_numero integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('codigo', m.codigo, 'clave', m.clave_de_texto)
                      order by m.orden, m.codigo), '[]'::jsonb)
    from empleo.motivo_de_respuesta m
    where m.estado = 'activo'
      and (m.requiere_del_aviso is null
           or (m.requiere_del_aviso = 'pide_experiencia' and exists (
                 select 1 from empleo.aviso_version v
                 where v.tenant_id = p_tenant and v.aviso_id = p_aviso and v.numero = p_numero
                   and coalesce((v.contenido ->> 'pideExperiencia')::boolean, false))))
  $function$
;

-- Si la persona tiene bloqueado al negocio. La llaman las puertas del negocio con la puerta firmada abierta, y mi_postulacion; la aplicación no la ejecuta. empleo.cuentas_de_avisos copia esta condición, por velocidad: si cambia aquí, cambia allá.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.negocio_bloqueado(p_cuenta uuid, p_negocio uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from empleo.bloqueo b
                   where b.cuenta_id = p_cuenta and b.negocio_id = p_negocio and b.estado = 'activo')
  $function$
;

-- Los negocios que empleo.es_negocio_de_empresa dice que sí, en orden.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.negocios_de_empresa()
 RETURNS SETOF uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid;
begin
  -- Salta de un negocio al siguiente por el índice: el registro tiene una
  -- consulta por negocio y por día, y leerlo entero crecería sin fin.
  select v.negocio_id into v_negocio from control.verificacion_negocio v order by v.negocio_id limit 1;
  while v_negocio is not null loop
    if empleo.es_negocio_de_empresa(v_negocio) then
      return next v_negocio;
    end if;
    select (select v.negocio_id from control.verificacion_negocio v
             where v.negocio_id > v_negocio order by v.negocio_id limit 1) into v_negocio;
  end loop;
end
$function$
;

-- Los negocios que consultaron su RUC en Talento, para el panel del equipo (RF-TAL-04): su id, su nombre, cómo figura su RUC según la consulta más reciente (situacionDelRuc) y desde la primera consulta seguida que dijo lo mismo (desde), y si algo suyo espera una revisión (esperaRevision). Primero lo que espera, después el resto; en cada grupo, el negocio más nuevo primero. Hasta 100 por página (50 si no se dice), con un cursor «grupo|id» para la siguiente, o vacío al final; un cursor ajeno, 22023. Los dos grupos de una página salen de una misma foto. Un negocio eliminado no sale, así que una página puede traer menos que el límite. Nunca el RUC, la razón social ni la dirección. Solo una persona del equipo abierta en Talento cuyo rol ve la cola (CV052). Anota la lectura (puerta negocios) antes de entregar.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.negocios_del_equipo(p_cursor text, p_limite integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_grupo integer := 0;
  v_despues uuid;
  v_ids uuid[];
  v_grupos integer[];
  v_n uuid;
  v_i integer;
  v_situacion text;
  v_desde timestamptz;
  v_nombre text;
  v_estado text;
  v_filas jsonb := '[]'::jsonb;
  v_cursor text;
begin
  if p_cursor is not null then
    if p_cursor !~ '^[01]\|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'El cursor no es de esta lista' using errcode = '22023';
    end if;
    v_grupo := pg_catalog.split_part(p_cursor, '|', 1)::integer;
    v_despues := pg_catalog.split_part(p_cursor, '|', 2)::uuid;
  end if;
  insert into control.lectura_del_equipo (id, cuenta_id, puerta) values (nucleo.uuid_nuevo(), v_cuenta, 'negocios');

  -- Grupo 0, lo que espera al equipo: son pocos, del índice de la cola.
  -- Grupo 1, los demás que consultaron su RUC, del índice de la verificación
  -- (negocio_id, consultado_en). Uno de más dice que hay otra página.
  with espera as (
    select distinct r.negocio_id
      from control.revision_del_equipo r
     where r.situacion = 'pendiente' and r.estado = 'activo'
       and exists (select 1 from control.verificacion_negocio v where v.negocio_id = r.negocio_id)
  ), pagina as (
    (select e.negocio_id, 0 as grupo
       from espera e
      where v_grupo = 0 and (v_despues is null or e.negocio_id < v_despues)
      order by e.negocio_id desc
      limit v_limite + 1)
    union all
    (select v.negocio_id, 1 as grupo
       from control.verificacion_negocio v
      where (v_grupo = 0 or v_despues is null or v.negocio_id < v_despues)
        and not exists (select 1 from espera e where e.negocio_id = v.negocio_id)
      group by v.negocio_id
      order by v.negocio_id desc
      limit v_limite + 1)
  ), primeras as (
    select x.negocio_id, x.grupo from pagina x order by x.grupo, x.negocio_id desc limit v_limite + 1
  )
  select coalesce(pg_catalog.array_agg(x.negocio_id order by x.grupo, x.negocio_id desc), '{}'),
         coalesce(pg_catalog.array_agg(x.grupo order by x.grupo, x.negocio_id desc), '{}')
    into v_ids, v_grupos
    from primeras x;

  if pg_catalog.cardinality(v_ids) > v_limite then
    v_ids := v_ids[1:v_limite];
    v_grupos := v_grupos[1:v_limite];
    v_cursor := v_grupos[v_limite]::text || '|' || v_ids[v_limite]::text;
  end if;

  for v_i in 1 .. coalesce(pg_catalog.cardinality(v_ids), 0) loop
    v_n := v_ids[v_i];
    -- Cómo figura según la última consulta, y desde la primera consulta
    -- seguida que dijo lo mismo: si dejó de estar habido y volvió, desde la
    -- vuelta. «Seguida» va en el mismo orden que elige la última (cuándo y
    -- después el id), así dos consultas de la misma hora no dejan «desde» vacío.
    -- Lo consultado antes de la última corrección del RUC era del anterior: sin
    -- una consulta del nuevo, la situación va vacía.
    -- Una sola sentencia: la situación y su «desde» salen de la misma foto.
    with ultima as (
      select v.situacion, v.consultado_en, v.id
        from control.verificacion_negocio v
       where v.negocio_id = v_n and v.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
       order by v.consultado_en desc, v.id desc
       limit 1
    ), otra as (
      select w.consultado_en, w.id
        from control.verificacion_negocio w, ultima u
       where w.negocio_id = v_n and w.situacion <> u.situacion
         and w.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
       order by w.consultado_en desc, w.id desc
       limit 1
    )
    select u.situacion,
           (select min(v.consultado_en)
              from control.verificacion_negocio v
             where v.negocio_id = v_n and v.situacion = u.situacion
               and v.consultado_en > empleo.ultima_correccion_del_identificador(v_n)
               and (not exists (select 1 from otra)
                    or (v.consultado_en, v.id) > (select o.consultado_en, o.id from otra o)))
      into v_situacion, v_desde
      from ultima u;
    -- El nombre del negocio se lee con ese negocio abierto solo para leerlo.
    perform nucleo.firmar_contexto(v_n, v_cuenta);
    select t.nombre, t.estado into v_nombre, v_estado from nucleo.tenant t where t.id = v_n;
    perform nucleo.firmar_contexto(null, v_cuenta);
    if v_estado is distinct from 'eliminado' then
      v_filas := v_filas || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'id', v_n, 'nombre', v_nombre, 'situacionDelRuc', v_situacion, 'desde', v_desde,
        'esperaRevision', v_grupos[v_i] = 0));
    end if;
  end loop;
  return pg_catalog.jsonb_build_object('filas', v_filas, 'cursor', v_cursor);
end
$function$
;

-- Vacía la cuenta, el nombre, el puesto y la postulación de las filas dadas de Mi gente, de sus llamados y de las operaciones guardadas que los nombran (RF-TAL-64, RF-TAL-20). Quien la llama tiene abierta la puerta sin negocio. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.olvidar_de_mi_gente(p_ids uuid[])
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      -- Una sola lista y no un «o»: con el «o», recorre la tabla entera cada vez.
      and o.resultado_id = any (array(
            select x.id from pg_catalog.unnest(p_ids) as x(id)
            union all
            select l.id from empleo.llamado l where l.mi_gente_id = any (p_ids)));
  update empleo.llamado set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null,
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where mi_gente_id = any (p_ids) and cuenta_id is not null;
  update empleo.mi_gente set cuenta_id = null, situacion = 'olvidada', nombre = null, puesto = null,
      postulacion_id = null, terminada_en = pg_catalog.now(), olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = any (p_ids) and cuenta_id is not null;
$function$
;

-- Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), la cuenta de sus reportes (que quedan en su caso), la de los términos que aceptó (eliminados), lo que le escribió a Coddvisor, sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id y lo anota sin la cuenta: el mismo pedido repetido la olvida igual si no guardó nada después y, si guardó algo, es CV051 y no toca nada; con otro op_id, la olvida otra vez. Cuando responde, siempre la olvidó. Haber mirado sus novedades después (RF-TAL-63) también cuenta como algo guardado.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.olvidar_persona(p_op_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_fila uuid := nucleo.uuid_nuevo();
  v_repetido boolean := false;
  v_olvidada boolean;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  -- El candado va antes de buscar: de dos iguales a la vez, la segunda ve lo
  -- que anotó la primera.
  perform empleo.trabar_persona(v_cuenta);
  if exists (select 1 from control.olvido o where o.resumen =
       pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex')) then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    v_repetido := exists (select 1 from empleo.operacion_de_persona o
                          where o.cuenta_id is null and o.op_id = p_op_id and o.tipo = 'olvidar_persona');
    perform nucleo.cerrar_puerta();
  end if;
  -- Repetido, y con algo que guardó después: ni lo borra ni dice que la olvidó.
  if v_repetido
     and (exists (select 1 from empleo.operacion_de_persona o where o.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_de_aviso r where r.cuenta_id = v_cuenta)
          or exists (select 1 from control.reporte_contado_de_cuenta k where k.cuenta_id = v_cuenta)
          or exists (select 1 from empleo.novedades_vistas n where n.cuenta_id = v_cuenta)
          or exists (select 1 from control.mensaje_a_coddvisor m where m.cuenta_id = v_cuenta)) then
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;
  v_olvidada := empleo.olvidar_persona_de(v_cuenta, true);
  if not v_repetido then
    perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
    insert into empleo.operacion_de_persona (id, op_id, tipo, resultado_id, estado)
      values (v_fila, p_op_id, 'olvidar_persona', v_fila, 'eliminado');
    perform nucleo.cerrar_puerta();
  end if;
  return v_olvidada;
end
$function$
;

-- El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, los términos que aceptó, su perfil, sus operaciones guardadas y sus códigos para entrar (identidad.olvidar_codigos_de), sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido, con tipo «cuenta». Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona, el trabajo anonimizar_vencidos y, al restaurar una copia, empleo.volver_a_olvidar; la aplicación no la ejecuta. También vacía hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63). Vacía además lo suyo en Mi gente (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
  v_olvidada boolean;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform empleo.trabar_persona(p_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Olvidar sella como el sistema: su cuenta no queda en actualizado_por de nada.
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja
  -- escribirla. Se abre antes de juntar lo suyo: así lo ve entero, venga de
  -- donde venga la llamada, y no depende de la puerta de quien llamó.
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidar_persona');
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = p_cuenta order by p.id for update);
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- A quién bloqueó.
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- En qué listas de Mi gente estuvo y a qué la invitaron (RF-TAL-64). Primero su
  -- lugar, trabado en orden de id, y después sus llamados, como al sacarla: quien la
  -- está invitando termina antes y se ve aquí, o ya no la encuentra.
  perform 1 from empleo.mi_gente g where g.cuenta_id = p_cuenta order by g.id for update;
  update empleo.llamado set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null,
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update empleo.mi_gente set cuenta_id = null, situacion = 'olvidada', nombre = null, puesto = null,
      postulacion_id = null, terminada_en = pg_catalog.now(), olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = p_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = p_cuenta;
  -- Lo que le escribió a Coddvisor, respondido o no: sale de la cola y queda vacío (RF-TAL-47).
  update control.mensaje_a_coddvisor
     set cuenta_id = null, texto = null, vaciado_en = pg_catalog.now(), estado = 'eliminado',
         situacion = case when situacion = 'pendiente' then 'cerrado' else situacion end
   where cuenta_id = p_cuenta;
  -- Los términos que aceptó como persona. Lo que aceptó por un negocio es un
  -- libro de ese negocio, y ahí se queda.
  update empleo.terminos_aceptados set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Hasta qué novedad vio, como persona y en cada negocio (RF-TAL-63).
  update empleo.novedades_vistas
     set cuenta_id = null, negocio_id = null, visto_hasta = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
   where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  perform empleo.vaciar_perfil_de(p_cuenta);
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  perform nucleo.cerrar_puerta();
  if p_anotar_olvido then
    insert into control.olvido (id, tipo, resumen)
      values (nucleo.uuid_nuevo(), 'cuenta', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  -- Sus códigos para entrar, por la huella de su correo: antes de vaciarlo, que
  -- después ya no se encuentran (RF-TAL-55).
  perform identidad.olvidar_codigos_de(p_cuenta);
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$function$
;

-- Qué falta por volver a olvidar después de restaurar una copia (RF-TAL-16, RNF-PRO-05), por tipo. Recibe la lista que vive fuera de la base, que rechaza entera si está mal (CV420), y el id de la última entrada de control.olvido y de control.acceso_retirado que tenía la copia como llegó, antes de migrar; vacíos, no se mide nada contra la copia. Pendientes: las entradas de la lista que su tabla no tiene, las cuentas anotadas a las que les queda algo en Talento de antes de anotarlas (no mira control.cuenta: quien es integrante de un negocio la conserva) y los locales anotados que siguen con sus datos. Con una sola, no se abre. Perdidas: lo que tenía la copia (o, sin copia, lo que tiene la base) y la lista no trae. Viejas: las entradas de la lista anotadas más de un día antes de la última de la copia y que la copia no tiene, que son de una lista alterada o equivocada: se mira antes de volver a olvidar, que las anotaría. Devuelve solo cuántas, nunca de quién. Quien volvió a tener un acceso después de perderlo no está pendiente. No cambia nada. La ejecuta solo el rol del flujo de restaurar.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION empleo.olvidos_pendientes(p_lista jsonb, p_ultimo_olvido uuid, p_ultimo_acceso uuid)
 RETURNS TABLE(tipo text, pendientes integer, perdidas integer, viejas integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_lista record;
  v_sin_olvidar text[];
  v_locales text[];
begin
  v_lista := empleo.leer_la_lista_de_olvidados(p_lista);
  if (p_ultimo_olvido is not null and pg_catalog.uuid_extract_version(p_ultimo_olvido) is distinct from 7)
     or (p_ultimo_acceso is not null and pg_catalog.uuid_extract_version(p_ultimo_acceso) is distinct from 7) then
    raise exception 'La última entrada de la copia no dice cuándo se anotó' using errcode = 'CV420';
  end if;

  -- Lo anotado como olvidado a lo que todavía le queda algo de antes de anotarlo.
  -- El límite es el milisegundo en que se anotó: los primeros 48 bits de su id.
  perform nucleo.abrir_puerta_sin_negocio('empleo.olvidos_pendientes');
  v_sin_olvidar := array(
    select o.resumen
      from control.olvido o
      join (select x.id, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.id::text, 'UTF8')), 'hex') as resumen
              from control.cuenta x) c on c.resumen = o.resumen
     where o.tipo = 'cuenta' and empleo.queda_algo_de(c.id, (pg_catalog.left(o.id::text, 13) || '-0000-0000-000000000000')::uuid));
  perform nucleo.cerrar_puerta();
  v_locales := array(select o.resumen from control.olvido o where o.tipo = 'local');
  v_sin_olvidar := v_sin_olvidar || array(select l.resumen from empleo.locales_de_la_lista(v_locales) l where not l.olvidado);

  return query
    with
    de_la_lista as (
      select l.id, l.tipo, l.resumen
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)),
    -- Un olvido se mide por su huella, que es única; un acceso, por su id: la
    -- misma membresía puede tener dos bajas (decisión 14).
    faltan as (
      select l.id, l.tipo
        from de_la_lista l
       where case when l.tipo in ('cuenta', 'local')
               then not exists (select 1 from control.olvido o where o.resumen = l.resumen)
               else not exists (select 1 from control.acceso_retirado a where a.id = l.id) end),
    -- Lo anotado después de cargar la copia (una migración que se vuelve a
    -- correr, lo que arrastra volver a olvidar) no es algo que la lista perdió.
    perdidas as (
      select o.id, o.tipo from control.olvido o
       where (p_ultimo_olvido is null or o.id <= p_ultimo_olvido)
         -- Con su tipo: la dirección de un local lleva la misma huella que el
         -- local olvidado, y taparía que la lista lo perdió.
         and not exists (select 1 from de_la_lista l where l.resumen = o.resumen and l.tipo = o.tipo)
      union all
      select a.id, a.tipo from control.acceso_retirado a
       where (p_ultimo_acceso is null or a.id <= p_ultimo_acceso)
         and not exists (select 1 from de_la_lista l where l.id = a.id)),
    -- Las tablas solo se anexan: lo anotado mucho antes de la última entrada de
    -- la copia tendría que estar en la copia. Los primeros 48 bits de un UUIDv7
    -- son los milisegundos en que nació; un día son 86 400 000.
    viejas as (
      select f.id, f.tipo
        from faltan f
       where ('0x' || pg_catalog.left(pg_catalog.replace(f.id::text, '-', ''), 12))::bigint
             < ('0x' || pg_catalog.left(pg_catalog.replace(
                  (case when f.tipo in ('cuenta', 'local') then p_ultimo_olvido else p_ultimo_acceso end)::text, '-', ''), 12))::bigint
               - 86400000)
    select t.tipo,
           ((select pg_catalog.count(*) from faltan f where f.tipo = t.tipo)
            + (select pg_catalog.count(*) from control.olvido o where o.tipo = t.tipo and o.resumen = any (v_sin_olvidar)))::integer,
           (select pg_catalog.count(*) from perdidas p where p.tipo = t.tipo)::integer,
           (select pg_catalog.count(*) from viejas v where v.tipo = t.tipo)::integer
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) with ordinality as t(tipo, orden)
     order by t.orden;
end
$function$
;

-- Lo que respondió la primera vez la operación de la persona con ese op_id, o vacío si no se hizo. Con otro tipo u otros datos (otra huella), CV051. También CV051, sin distinguirse, si ese op_id es de un pedido que ya se olvidó o se vació (su fila quedó sin cuenta, RF-TAL-16): repetirlo no trae de vuelta lo olvidado. Para saberlo abre la puerta sin negocio solo en esa consulta, que da un sí o un no, y la cierra. Se llama con el candado de la persona tomado y sin una puerta abierta (CV099).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.operacion_de_persona_hecha(p_cuenta uuid, p_op_id uuid, p_tipo text, p_huella text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tipo text;
  v_huella text;
  v_resultado jsonb;
  v_no_vale boolean;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  if nucleo.hay_puerta() then
    raise exception 'El op_id se busca sin una puerta abierta: al terminar quedaría cerrada' using errcode = 'CV099';
  end if;
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from empleo.operacion_de_persona o
    where o.cuenta_id = p_cuenta and o.op_id = p_op_id and o.estado = 'activo';
  if found then
    v_no_vale := v_tipo <> p_tipo or v_huella is distinct from p_huella;
  else
    -- Un pedido de antes de olvidar (RF-TAL-16): su fila quedó con el op_id y
    -- sin la cuenta. Hacerlo otra vez traería de vuelta lo olvidado.
    perform nucleo.abrir_puerta_sin_negocio('empleo.operacion_de_persona_hecha');
    v_no_vale := exists (select 1 from empleo.operacion_de_persona o
                         where o.cuenta_id is null and o.op_id = p_op_id);
    perform nucleo.cerrar_puerta();
  end if;
  -- Un solo error para los dos casos, sin el op_id: el registro de la base no
  -- distingue un pedido olvidado.
  if v_no_vale then
    raise exception 'El op_id ya se usó con otros datos' using errcode = 'CV051';
  end if;
  -- Vacío si no se hizo.
  return v_resultado;
end
$function$
;

-- Lo que respondió la primera vez la operación del negocio abierto con ese op_id, o vacío si no se hizo. Traba el op_id hasta el final de la transacción. Con otro tipo u otros datos (otra huella), CV051.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.operacion_del_negocio_hecha(p_op_id uuid, p_tipo text, p_huella text)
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
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.operacion|' || nucleo.tenant_actual()::text || '|' || p_op_id::text, 0));
  select o.tipo, o.huella, o.resultado into v_tipo, v_huella, v_resultado from empleo.operacion o
    where o.tenant_id = nucleo.tenant_actual() and o.op_id = p_op_id and o.estado = 'activo';
  if not found then
    return null;
  end if;
  if v_tipo <> p_tipo or v_huella is distinct from p_huella then
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;
  return coalesce(v_resultado, '{}'::jsonb);
end
$function$
;

-- Si la operación con ese op_id ya se hizo en el negocio abierto. Traba el op_id hasta el final de la transacción. El mismo op_id con otra operación o con otro aviso es CV051.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.operacion_hecha(p_op_id uuid, p_tipo text, p_aviso_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tipo text;
  v_resultado uuid;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.operacion|' || nucleo.tenant_actual()::text || '|' || p_op_id::text, 0));
  select o.tipo, o.resultado_id into v_tipo, v_resultado from empleo.operacion o
    where o.tenant_id = nucleo.tenant_actual() and o.op_id = p_op_id and o.estado = 'activo';
  if not found then
    return false;
  end if;
  if v_tipo <> p_tipo or v_resultado <> p_aviso_id then
    raise exception 'El op_id % ya se usó en otra operación', p_op_id using errcode = 'CV051';
  end if;
  return true;
end
$function$
;

-- Un origen no tiene dos vigencias activas que se cruzan, y un dominio, una marca, el origen sin enlace y el del resto son de un solo origen a la vez (23P01).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.origen_de_visita_sin_cruces()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.origen_de_visita'));
  if new.estado = 'activo' and exists (
       select 1 from empleo.origen_de_visita o
       where o.estado = 'activo' and (o.codigo, o.vigente_desde) <> (new.codigo, new.vigente_desde)
         and pg_catalog.tstzrange(o.vigente_desde, o.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)
         and (o.codigo = new.codigo
              or exists (select 1 from pg_catalog.unnest(o.dominios) a(d), pg_catalog.unnest(new.dominios) b(d)
                          where a.d = b.d or a.d like '%.' || b.d or b.d like '%.' || a.d)
              or o.marca = new.marca
              or (new.forma_de_reconocer in ('sin_enlace', 'el_resto') and o.forma_de_reconocer = new.forma_de_reconocer))) then
    raise exception 'El origen % se cruza con otra vigencia: el mismo código, un dominio o una marca de otro, o una segunda forma sin enlace o del resto', new.codigo
      using errcode = '23P01';
  end if;
  return new;
end
$function$
;

-- Guarda la razón social que la carga del padrón leyó de cada identificador, y cuándo se miró; null es que la buscó y no la pudo leer. Escribe solo si el identificador sigue siendo el de un negocio activo de empresa y si algo cambia, y salta la empresa que otro está cambiando. Devuelve los identificadores que cambió.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION empleo.padron_anotar_razones_sociales(p_pais text, p_identificadores text[], p_razones text[])
 RETURNS SETOF text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid;
  v_empresa record;
  v_razon text;
  -- Un mapa para buscar por clave: recorrer los arreglos por cada negocio
  -- crecería al cuadrado, y una carga que no termina deja vencer el padrón.
  v_leidas jsonb;
begin
  if p_identificadores is null or p_razones is null
     or pg_catalog.cardinality(p_identificadores) <> pg_catalog.cardinality(p_razones) then
    raise exception 'Cada identificador va con su razón social, o con null' using errcode = '22023';
  end if;
  v_leidas := pg_catalog.jsonb_object(p_identificadores, p_razones);
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) order by n.id loop
    perform nucleo.firmar_contexto(v_negocio, null);
    -- La consulta no lleva el mapa: PostgreSQL lo copiaría entero por cada
    -- negocio. Se busca en él fuera de ella.
    for v_empresa in
      select e.id, e.identificador_tributario, e.razon_social, e.razon_social_mirada_en
        from nucleo.empresa e join nucleo.tenant t on t.id = e.tenant_id
       where e.tenant_id = v_negocio and e.estado = 'activo' and t.estado = 'activo' and e.pais_codigo = p_pais
    loop
      continue when not (v_leidas ? v_empresa.identificador_tributario);
      v_razon := nullif(pg_catalog.btrim(v_leidas ->> v_empresa.identificador_tributario), '');
      continue when v_empresa.razon_social_mirada_en is not null and v_empresa.razon_social is not distinct from v_razon;
      if nucleo.anotar_razon_social(v_empresa.id, v_empresa.identificador_tributario, v_razon) then
        return next v_empresa.identificador_tributario;
      end if;
    end loop;
  end loop;
  perform nucleo.firmar_contexto(null, null);
end
$function$
;

-- Los identificadores de empresa con negocio activo en el país, para que la carga del padrón busque su razón social. Nunca el de una persona natural, que lleva su documento, ni el de un negocio sin consultar o cuyas consultas siempre dijeron que no existe.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION empleo.padron_identificadores_con_negocio(p_pais text)
 RETURNS SETOF text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid;
begin
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) loop
    perform nucleo.firmar_contexto(v_negocio, null);
    return query
      select e.identificador_tributario
        from nucleo.empresa e join nucleo.tenant t on t.id = e.tenant_id
       where e.tenant_id = v_negocio and e.estado = 'activo' and t.estado = 'activo' and e.pais_codigo = p_pais
         -- Otra vez, con la misma foto que el identificador: si lo corrigen a uno
         -- de persona natural mientras se arma la lista, ese no sale.
         and empleo.es_negocio_de_empresa(e.tenant_id)
         -- Uno que nunca existió puede ser un documento mal puesto, guardado antes
         -- de que se revisara al registrar. El que existió y ya no está sí se
         -- busca: si no, quien espera su razón social esperaría para siempre.
         and exists (
               select 1 from control.verificacion_negocio v
                where v.negocio_id = e.tenant_id and v.estado = 'activo' and v.situacion <> 'no_existe'
                  and v.consultado_en > empleo.ultima_correccion_del_identificador(e.tenant_id));
  end loop;
  perform nucleo.firmar_contexto(null, null);
end
$function$
;

-- Pone en los avisos a la vista o pausados de las empresas del país la razón social que hoy tiene su empresa, y dice cuántos cambió. La llama la carga del padrón después de empleo.padron_anotar_razones_sociales. Nunca toca los de una persona natural ni los cerrados.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_padron
CREATE OR REPLACE FUNCTION empleo.padron_publicar_razones_sociales(p_pais text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocio uuid;
  v_cuantos integer;
  v_aviso record;
  v_avisos uuid[] := '{}';
  v_razones text[] := '{}';
begin
  -- Primero recorre los negocios sin trabar nada: son todos, aunque hoy cambie
  -- uno, y quien postula traba la cara pública de su aviso (RF-TAL-08).
  for v_negocio in select n.id from empleo.negocios_de_empresa() n(id) loop
    perform nucleo.firmar_contexto(v_negocio, null);
    for v_aviso in
      select p.id, e.razon_social
        from control.aviso_publicado_de d
        join empleo.aviso_publicado p on p.id = d.aviso_publicado_id
        join empleo.aviso a on a.tenant_id = d.negocio_id and a.id = d.aviso_publicado_id
        join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
        join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
       where d.negocio_id = v_negocio and p.pais_codigo = p_pais
         and p.situacion in ('visible', 'pausado') and p.razon_social is distinct from e.razon_social
    loop
      v_avisos := array_append(v_avisos, v_aviso.id);
      v_razones := array_append(v_razones, v_aviso.razon_social);
    end loop;
  end loop;
  perform nucleo.firmar_contexto(null, null);
  -- Después toma solo lo que cambia y lo escribe de una vez. En orden de id,
  -- como lo toma empleo.anotar_verificacion_de al pausarlos: así no se traban.
  -- Vuelve a mirar la situación: lo que se cerró mientras tanto no se toca, ya
  -- no se muestra y su última fecha de cambio decide cuándo se vacía.
  perform 1 from empleo.aviso_publicado p
    where p.id = any(v_avisos) and p.situacion in ('visible', 'pausado')
    order by p.id for no key update of p;
  update empleo.aviso_publicado p set razon_social = n.razon_social
    from unnest(v_avisos, v_razones) as n(id, razon_social)
    where p.id = n.id and p.situacion in ('visible', 'pausado');
  get diagnostics v_cuantos = row_count;
  return v_cuantos;
end
$function$
;

-- Los toques que el negocio puede dar desde una situación, del catálogo empleo.transicion, y si cada uno pide motivo.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.pasos_del_negocio(p_situacion text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('toque', t.hacia, 'requiereMotivo', t.requiere_motivo)
                      order by t.hacia), '[]'::jsonb)
    from empleo.transicion t
    where t.desde = p_situacion and t.quien = 'negocio' and t.estado = 'activo'
  $function$
;

-- Un patrón de robot no tiene dos vigencias activas que se cruzan (23P01): cerrar una no deja la otra viva.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.patron_de_robot_sin_cruces()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.patron_de_robot|' || new.texto));
  if new.estado = 'activo' and exists (
       select 1 from empleo.patron_de_robot p
       where p.estado = 'activo' and p.texto = new.texto and p.vigente_desde <> new.vigente_desde
         and pg_catalog.tstzrange(p.vigente_desde, p.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)) then
    raise exception 'El patrón de robot % ya tiene otra vigencia que se cruza con esta', new.texto
      using errcode = '23P01';
  end if;
  return new;
end
$function$
;

-- Lo que dice el Inicio del negocio (RF-TAL-58) de cada aviso con alguna postulación, en todos los locales activos donde la cuenta revisa postulantes (RF-TAL-18): los tres números de empleo.lo_que_espera_al_negocio, contados por la misma función, cuándo cumple sus días sin respuesta la primera que espera (vacío si nadie espera; puede haber pasado, y todavía se le responde), cuántos días eran cuando postuló y cuándo termina el aviso: su vencimiento o el final de su plazo para corregirlo, lo que llegue antes. Sin tope de avisos. Ni nombres, ni ids de postulaciones. No abre, no anota y no gasta lecturas (RF-TAL-10).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.pendientes_del_negocio()
 RETURNS TABLE(aviso_id uuid, esperan_respuesta integer, le_escribieron integer, postularon integer, primera_vence_en timestamp with time zone, primera_dias integer, termina_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_locales uuid[];
  v_avisos uuid[];
begin
  perform empleo.revisar_contexto();
  -- Los locales activos, los mismos de Mis avisos. El permiso se pregunta una vez por local.
  v_locales := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.estado = 'activo'
      and identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  v_avisos := array(
    select a.id from empleo.aviso a
    where a.tenant_id = v_tenant and a.estado = 'activo' and a.establecimiento_id = any (v_locales));
  perform nucleo.abrir_puerta('empleo.pendientes_del_negocio');
  return query
    select c.aviso_id, c.esperan_respuesta, c.le_escribieron, c.postularon, c.primera_vence_en,
           -- Los días con que postuló: si después cambia la política, lo suyo no se mueve (RF-TAL-15).
           (select pg_catalog.date_part('day', w.vence_en - w.enviada_en)::integer from empleo.postulacion w
             where w.aviso_publicado_id = c.aviso_id and w.negocio_id = v_tenant
               and w.situacion = 'enviada' and w.vence_en = c.primera_vence_en
             order by w.enviada_en, w.id limit 1),
           -- Lo que llegue antes: su vencimiento o, si se cerró para corregirlo, el final de ese plazo.
           least(p.vence_en, p.corregir_hasta)
    from empleo.cuentas_de_avisos(v_tenant, v_avisos) c
    join empleo.aviso_publicado p on p.id = c.aviso_id
    where c.postularon > 0;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- Si el perfil de esa cuenta se tiene que borrar (RF-TAL-60): la regla rige, es la dueña principal de un negocio y no le queda ninguna postulación en curso. El de quien trabaja en un negocio ajeno se guarda.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.perfil_por_borrar(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select empleo.una_cuenta_por_lado()
     and exists (select 1 from empleo.perfil_postulante p where p.cuenta_id = p_cuenta and p.estado = 'activo')
     and empleo.en_curso(p_cuenta) = 0
     and identidad.es_duena_de_alguno(p_cuenta)
$function$
;

-- El valor más chico vigente hoy de una política de empleo en todos los países que la tienen (y la de todo país). Los trabajos lo usan para filtrar por rango con su índice antes de mirar el plazo de cada país.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.plazo_menor_de_hoy(p_clave text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.min(empleo.politica_de_hoy(x.pais_codigo, p_clave))
      from (select distinct p.pais_codigo from empleo.politica p where p.clave = p_clave) x
  $function$
;

-- Hasta cuándo tendría el negocio para corregir un aviso si lo cierra a esa hora (RF-TAL-23): los días de talento.dias_para_corregir de su país, sin pasar de su vencimiento. Vacío si el aviso no se está mostrando ni está pausado, o si ya venció: no hay nada que corregir gratis. La llaman empleo.vista_del_cierre, que lo promete, y empleo.cerrar_aviso_trabado, que lo fija; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.plazo_para_corregir(p_aviso empleo.aviso_publicado, p_ahora timestamp with time zone)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case when p_aviso.situacion in ('visible', 'pausado') and p_aviso.vence_en > p_ahora then
      least(p_ahora + pg_catalog.make_interval(
              days => empleo.politica_de_hoy(p_aviso.pais_codigo, 'talento.dias_para_corregir')),
            p_aviso.vence_en) end
  $function$
;

-- El valor de la política de Talento que rige hoy (día de UTC) en un país. La única fuente del cupo y de los días sin respuesta, para mi_cupo y para postular.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.politica_de_hoy(p_pais_codigo text, p_clave text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select empleo.politica_vigente(p_pais_codigo, p_clave, (pg_catalog.now() at time zone 'UTC')::date) $function$
;

-- El valor de la política de Talento que rige en un país a una fecha: el del país si lo tiene, si no el de todo país. Sin uno vigente, CV070.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.politica_vigente(p_pais_codigo text, p_clave text, p_fecha date)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_valor integer;
begin
  select p.valor into v_valor from empleo.politica p
    where p.clave = p_clave and p.estado = 'activo' and p.vigente_desde <= p_fecha
      and (p.pais_codigo = p_pais_codigo or p.pais_codigo is null)
    order by (p.pais_codigo is null), p.vigente_desde desc
    limit 1;
  if v_valor is null then
    raise exception 'La política % no tiene un valor vigente a la fecha %', p_clave, p_fecha using errcode = 'CV070';
  end if;
  return v_valor;
end
$function$
;

-- Pone cuándo se cerró la cara pública de un aviso (RF-TAL-20): al pasar a cerrado, la hora de ese momento; mientras siga cerrado, la que ya tenía, aunque alguien escriba otra; abierto, ninguna. La usan los disparadores cerrado_en_al_nacer y cerrado_en_al_cambiar.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.poner_cuando_se_cerro()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.situacion is distinct from 'cerrado' then
    new.cerrado_en := null;
  elsif tg_op = 'UPDATE' and old.situacion = 'cerrado' then
    new.cerrado_en := old.cerrado_en;
  else
    -- La hora de después de los candados: la de cuando de verdad se cerró.
    new.cerrado_en := pg_catalog.clock_timestamp();
  end if;
  return new;
end
$function$
;

-- Le pone su dirección a un aviso publicado, con un código libre (CV190 si no halla uno en 20 intentos). La llaman el disparador de empleo.aviso_publicado y la migración que la crea.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.poner_direccion(p_aviso uuid, p_puesto text, p_distrito text, p_oficio text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_letras constant text := '23456789abcdefghjkmnpqrstuvwxyz';
  v_palabras text;
  v_codigo text;
  v_azar bytea;
begin
  v_palabras := case when empleo.puede_viajar(p_puesto) then empleo.en_direccion(p_puesto, 28) else '' end;
  if v_palabras = '' then
    v_palabras := case when p_oficio = 'otro' then 'personal' else empleo.en_direccion(p_oficio, 28) end;
  end if;
  -- El distrito entra si puede viajar, solo y junto a lo anterior: dos mitades de un número no.
  if empleo.puede_viajar(p_distrito)
     and empleo.puede_viajar(pg_catalog.replace(
           pg_catalog.concat_ws('-', nullif(v_palabras, ''), empleo.en_direccion(p_distrito, 22)), '-', ' ')) then
    v_palabras := pg_catalog.concat_ws('-', nullif(v_palabras, ''), nullif(empleo.en_direccion(p_distrito, 22), ''));
  end if;

  for i in 1..20 loop
    v_azar := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    select pg_catalog.string_agg(pg_catalog.substr(v_letras, pg_catalog.get_byte(v_azar, n) % pg_catalog.length(v_letras) + 1, 1), '' order by n)
      into strict v_codigo from pg_catalog.generate_series(0, 5) n;
    insert into empleo.direccion_de_aviso (id, codigo, palabras) values (p_aviso, v_codigo, v_palabras)
      on conflict (codigo) do nothing;
    if found then
      return;
    end if;
  end loop;
  raise exception 'No se halló un código libre para la dirección del aviso' using errcode = 'CV190';
end
$function$
;

-- Pone en una postulación nueva el negocio dueño de su aviso, aunque quien inserta mande otro.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.poner_el_negocio_del_aviso()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  select d.negocio_id into new.negocio_id
    from control.aviso_publicado_de d
   where d.aviso_publicado_id = new.aviso_publicado_id;
  return new;
end
$function$
;

-- Pone la ficha y el nombre vigentes del negocio abierto en sus avisos a la vista o pausados, y dice cuántos cambió (RF-TAL-54). No gasta una publicación ni mueve su vencimiento ni su versión publicada. Un aviso que no muestra el nombre (RUC de persona natural) tampoco recibe la frase. Se llama con el candado de las publicaciones del negocio tomado. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.poner_ficha_en_avisos()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_nombre text;
  v_giro text;
  v_desde smallint;
  v_tamano text;
  v_frase text;
  v_ids uuid[];
  v_contexto record;
  v_persona boolean;
begin
  select t.nombre into strict v_nombre from nucleo.tenant t where t.id = v_tenant;
  select case when g.es_publico then f.giro_codigo end, f.desde_anio, f.tamano_codigo, f.frase
    into v_giro, v_desde, v_tamano, v_frase
    from empleo.ficha_del_negocio f
    left join empleo.giro_del_negocio g on g.codigo = f.giro_codigo
    where f.tenant_id = v_tenant and f.estado = 'activo';
  -- De una persona natural el aviso no dice el nombre, ni aunque antes lo dijera: la
  -- última consulta de su RUC manda (RF-TAL-04).
  v_persona := empleo.es_negocio_de_persona(v_tenant);
  -- Solo lo que cambia, en orden de id, como la carga del padrón y la pausa por el
  -- RUC: así no se traban. Nunca uno cerrado, ni uno vencido, que nadie ve: al
  -- renovarlo copia la ficha de ese día. Quitar la frase sí llega a los vencidos.
  v_ids := array(select p.id from empleo.aviso_publicado p
                  where p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
                    and p.situacion in ('visible', 'pausado')
                    and (p.vence_en > pg_catalog.now() or (p.frase is not null and v_frase is null))
                    and ((v_persona and p.nombre_publico is not null)
                         or (p.giro_codigo, p.desde_anio, p.tamano_codigo) is distinct from (v_giro, v_desde, v_tamano)
                         or (p.nombre_publico is not null and (p.nombre_publico, p.frase) is distinct from (v_nombre, v_frase)))
                  order by p.id for no key update);
  -- La cara pública la lee cualquiera, con sus sellos: esta copia sella como el
  -- sistema, para que la cuenta de quien guardó o aprobó no quede a la vista. Quién
  -- fue lo dice la ficha y, si lo leyó el equipo, control.lectura_del_equipo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  update empleo.aviso_publicado p
     set giro_codigo = v_giro, desde_anio = v_desde, tamano_codigo = v_tamano,
         nombre_publico = case when p.nombre_publico is null or v_persona then null else v_nombre end,
         razon_social = case when v_persona then null else p.razon_social end,
         frase = case when p.nombre_publico is null or v_persona then null else v_frase end
   where p.id = any (v_ids) and p.situacion in ('visible', 'pausado');
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return pg_catalog.cardinality(v_ids);
end
$function$
;

-- El disparador que pone en empleo.mi_gente lo de la postulación por la que se pregunta: el negocio, la cuenta, el local de su aviso y el puesto (RF-TAL-64). Quien pregunta no los elige.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.poner_lo_de_la_pregunta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- for share: si otra transacción la está retirando, espera y ve cómo quedó.
  select p.negocio_id, p.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.postulacion p
   where p.id = new.postulacion_id
     for share;
  -- La lista es del local del aviso: si no, la vería el encargado de otro.
  select a.establecimiento_id, a.puesto into new.establecimiento_id, new.puesto
    from empleo.postulacion p join empleo.aviso a on a.tenant_id = p.negocio_id and a.id = p.aviso_publicado_id
   where p.id = new.postulacion_id;
  return new;
end
$function$
;

-- El disparador que pone en empleo.llamado el negocio y la cuenta de quien está en Mi gente (RF-TAL-64). Si ya no está o su permiso venció, aunque el trabajo de la noche no haya pasado, 23514: no queda un llamado a quien salió a la vez.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.poner_lo_de_mi_gente()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- for share: si otra transacción la está sacando, espera y ve cómo quedó.
  select g.negocio_id, g.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.mi_gente g
   where g.id = new.mi_gente_id and g.situacion = 'guardada' and g.vence_en > pg_catalog.now()
     for share;
  if not found then
    raise exception 'Solo se llama a quien está en Mi gente' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Pone en una fila nueva que cuelga de una postulación el negocio y la cuenta de esa postulación, aunque quien inserta mande otros.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.poner_lo_de_su_postulacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  select p.negocio_id, p.cuenta_id into new.negocio_id, new.cuenta_id
    from empleo.postulacion p
   where p.id = new.postulacion_id
     for share;
  return new;
end
$function$
;

-- Las postulaciones de la cuenta a otros negocios que ella todavía podría retirar (RF-TAL-60): las que empleo.transicion le deja y las que terminaron con su aviso, menos las que ya quitó de su lista y las de p_negocio. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.por_retirar(p_cuenta uuid, p_negocio uuid)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(pg_catalog.array_agg(p.id order by p.id), '{}'::uuid[]) from empleo.postulacion p
   where p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null
     and p.negocio_id <> p_negocio
     -- Lo que ella misma podría retirar, según el catálogo de pasos; lo que terminó con su aviso, también.
     and (p.situacion in ('aviso_cerrado', 'aviso_vencido')
          or exists (select 1 from empleo.transicion t
                      where t.desde = p.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo'))
$function$
;

-- Cómo se lee hoy una postulación (RF-TAL-23), de su situación y su estado, y del vencimiento y el plazo para corregir de su aviso público: una enviada se lee aviso_cerrado si el plazo para corregir ya pasó, aviso_vencido si el aviso ya venció, y enviada si no, a la hora p_ahora (de fábrica, la de la transacción; una puerta que decide tras esperar un candado pasa clock_timestamp()); las demás situaciones se leen como están. Vacío si la postulación está eliminado (lo vaciado y lo olvidado). No escribe nada: el vencimiento no necesita un trabajo que pueda fallar.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.postulacion_a_la_vista(p_situacion text, p_estado text, p_vence_aviso timestamp with time zone, p_corregir_hasta timestamp with time zone, p_ahora timestamp with time zone DEFAULT now())
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case
      -- Lo vaciado y lo olvidado queda eliminado desde R10: no se lee ni se cuenta.
      when p_estado = 'eliminado' then null
      when p_situacion <> 'enviada' then p_situacion
      -- El negocio cerró para corregir y no volvió dentro del plazo: lo cerró.
      when p_corregir_hasta is not null and p_corregir_hasta <= p_ahora then 'aviso_cerrado'
      when p_vence_aviso <= p_ahora then 'aviso_vencido'
      else 'enviada'
    end
  $function$
;

-- Las postulaciones de un aviso que ve el negocio (empleo.la_ve_el_negocio), cada una con cómo se lee hoy y su etapa (empleo.etapa_de_postulacion), de la más reciente a la más antigua (RF-TAL-21): todas o las de una etapa, desde la que se diga (su envío y su id) y hasta el límite, o sin él. De aquí salen la lista (empleo.postulaciones_del_aviso) y las cantidades (empleo.postulantes_por_etapa), así que no se contradicen. Sin datos de la persona. La llaman esas dos puertas, con la puerta de su negocio abierta; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.postulaciones_con_etapa(p_negocio uuid, p_aviso uuid, p_etapa text, p_desde timestamp with time zone, p_desde_id uuid, p_limite integer)
 RETURNS TABLE(id uuid, etapa text, a_la_vista text, enviada_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  return query
    -- Cómo se lee cada situación depende del aviso, no de la persona: se calcula una vez por situación y no por
    -- fila. Con 10,000 postulaciones, por fila pasaba de 200 ms.
    with lecturas as materialized (
      select s.situacion, v.a_la_vista, empleo.etapa_de_postulacion(v.a_la_vista, null) as etapa
      from (select distinct p.situacion from empleo.postulacion p where p.aviso_publicado_id = p_aviso) s
      join empleo.aviso_publicado a on a.id = p_aviso
      -- Lo eliminado no lo ve el negocio (empleo.la_ve_el_negocio, abajo): aquí todo se lee como activo.
      cross join lateral (select empleo.postulacion_a_la_vista(s.situacion, 'activo', a.vence_en, a.corregir_hasta)
                            as a_la_vista) v
    )
    select p.id, x.etapa, l.a_la_vista, p.enviada_en
    from empleo.postulacion p
    join lecturas l on l.situacion = p.situacion
    -- La última entrevista solo cambia la etapa de quien está en Me interesa: en las demás no se busca. Es la de
    -- empleo.ultima_entrevista, escrita aquí: llamarla por fila revisaba la puerta firmada en cada una, y un aviso
    -- con 10,000 y muchas entrevistas pasaba de un segundo. Una prueba compara las dos.
    cross join lateral (
      select case when l.a_la_vista = 'me_interesa'
                  then empleo.etapa_de_postulacion(l.a_la_vista, (
                         select e.situacion from empleo.entrevista e
                         where e.postulacion_id = p.id and e.estado = 'activo'
                         order by (e.situacion in ('propuesta', 'aceptada')) desc, e.propuesta_en desc, e.id desc
                         limit 1))
                  else l.etapa end as etapa) x
    where p.aviso_publicado_id = p_aviso
      and (p_desde is null or (p.enviada_en, p.id) < (p_desde, p_desde_id))
      -- Si el negocio la ve es lo que más cuesta: se pregunta solo por las de la etapa pedida. En un «and», la base
      -- lo preguntaba por todas al recorrer la tabla, antes de saber su etapa.
      and case when p_etapa is null or x.etapa = p_etapa then empleo.la_ve_el_negocio(p_negocio, p) else false end
    order by p.enviada_en desc, p.id desc
    limit p_limite;
end
$function$
;

-- Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local (CV044): todas o las de una etapa (empleo.etapa_de_postulacion; 22023 si no existe), las más recientes primero, hasta 50 por vez desde el cursor (el id de la última que vio; 22023 si no es de este aviso). Cada una con la situación guardada y cómo se lee hoy (empleo.postulacion_a_la_vista), su etapa, el momento de su última entrevista (realizada si era aceptada y su hora ya pasó) y si es de quien mira (es_suya: la que postuló antes de sumarse al negocio, que no puede leer ni tocar, CV093). De la persona entrega solo el nombre, y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10): ni el resto de su copia, ni el celular, ni la dirección, ni la cuenta. se_puede_responder dice si empleo.responder la aceptaría: su vista está anotada, no es de quien mira y le queda un toque (empleo.pasos_del_negocio). No gasta lecturas ni anota vistas. No muestra lo que el negocio no ve (empleo.la_ve_el_negocio): lo retirado, lo olvidado, lo de quien lo bloqueó y lo de un aviso que retiró el equipo.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer, p_etapa text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamp with time zone, vista_primera_en timestamp with time zone, respondida_en timestamp with time zone, version integer, entrevista_situacion text, entrevista_en timestamp with time zone, es_suya boolean, situacion_a_la_vista text, etapa text, nombre text, se_puede_responder boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
  v_desde timestamptz;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  -- Una etapa que no existe no se confunde con una sin nadie.
  if p_etapa not in ('nuevos', 'me_interesan', 'entrevista', 'para_la_proxima', 'esta_vez_no', 'cerradas') then
    raise exception 'Esa etapa no existe' using errcode = '22023';
  end if;
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  -- Se sigue desde su envío, que no cambia: sirve aunque ya haya pasado a otra etapa o se haya retirado.
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
    if not found then
      raise exception 'No se puede seguir desde una postulación que no es de este aviso' using errcode = '22023';
    end if;
  end if;
  -- De la persona, solo el nombre, y solo si el negocio ya la abrió por empleo.leer_postulaciones, que pone
  -- vista_primera_en (RF-TAL-10). No gasta lecturas. es_suya dice solo si es de quien mira: nunca de quién es otra.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           case when p.vista_primera_en is not null and not s.es_suya then p.copia ->> 'nombre' end,
           -- Lo mismo que exige empleo.responder: la vista anotada, no solo su primera fecha.
           not s.es_suya and pg_catalog.jsonb_array_length(empleo.pasos_del_negocio(x.a_la_vista)) > 0
             and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id)
    from empleo.postulaciones_con_etapa(v_tenant, p_aviso, p_etapa, v_desde, p_cursor,
           least(greatest(coalesce(p_limite, 50), 1), 50)) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- Quienes postulan a un aviso del negocio abierto (CV043 si no es suyo), agrupados por etapa (RF-TAL-49), para quien puede revisar en su local (CV044): las primeras de cada etapa, hasta 50, las más recientes primero (RF-TAL-21), y en cuantas, las que tiene esa etapa en total. Una etapa sin nadie no trae filas. Trae lo mismo de cada una que empleo.postulaciones_del_aviso, con las mismas reglas: de la persona, solo el nombre de lo que el negocio ya abrió (RF-TAL-10). Lo que sigue de una etapa se pide a esa función, desde la última que se vio. Las filas y las cantidades salen de una sola sentencia. No gasta lecturas ni anota vistas, y lo que el negocio no ve no se cuenta (empleo.la_ve_el_negocio): la cantidad de nuevos es la que dice Mis avisos (empleo.lo_que_espera_al_negocio).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.postulantes_por_etapa(p_aviso uuid, p_limite integer)
 RETURNS TABLE(id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamp with time zone, vista_primera_en timestamp with time zone, respondida_en timestamp with time zone, version integer, entrevista_situacion text, entrevista_en timestamp with time zone, es_suya boolean, situacion_a_la_vista text, etapa text, nombre text, se_puede_responder boolean, cuantas integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_local uuid;
begin
  perform empleo.revisar_contexto();
  select a.establecimiento_id into v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo público con ese id es de este negocio; si no, no tiene postulaciones suyas.
  if not exists (select 1 from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso and d.negocio_id = v_tenant) then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.postulantes_por_etapa');
  -- Las mismas columnas y las mismas reglas que empleo.postulaciones_del_aviso. De la persona, solo el nombre, y
  -- solo si el negocio ya la abrió por empleo.leer_postulaciones, que pone vista_primera_en (RF-TAL-10).
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version, empleo.situacion_a_la_vista(e.situacion, e.inicia_en), e.inicia_en,
           s.es_suya, x.a_la_vista, x.etapa,
           case when p.vista_primera_en is not null and not s.es_suya then p.copia ->> 'nombre' end,
           -- Lo mismo que exige empleo.responder: la vista anotada, no solo su primera fecha.
           not s.es_suya and pg_catalog.jsonb_array_length(empleo.pasos_del_negocio(x.a_la_vista)) > 0
             and exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p.id),
           x.cuantas
    from (
      select t.id, t.etapa, t.a_la_vista,
             pg_catalog.row_number() over (partition by t.etapa order by t.enviada_en desc, t.id desc) as lugar,
             (pg_catalog.count(*) over (partition by t.etapa))::integer as cuantas
      from empleo.postulaciones_con_etapa(v_tenant, p_aviso, null, null, null, null) t
    ) x
    join empleo.postulacion p on p.id = x.id
    cross join lateral (select coalesce(p.cuenta_id = v_cuenta, false) as es_suya) s
    left join lateral (select u.situacion, u.inicia_en from empleo.ultima_entrevista(p.id) u) e on true
    where x.lugar <= least(greatest(coalesce(p_limite, 50), 1), 50)
    order by x.etapa, p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- La persona abierta por el portero postula a una opción de un aviso visible (CV043) de un negocio que no bloqueó (CV176, RF-TAL-13), con la versión del aviso y la del consentimiento vigentes (CV062) y su perfil completo (CV063). El detalle de CV062 dice las vigentes: versión del aviso y consentimiento. Revisa la edad mínima a la fecha del local (CV059), que no sea integrante activo o suspendido del negocio (CV071; quien fue integrante, de baja, sí postula), que no haya postulado antes al aviso (CV060) y su cupo en el país del aviso, con la política de hoy (CV061, con cuándo se libera). Guarda la copia sin la fecha de nacimiento, sus versiones y el evento, con el candado de la persona y su cuenta activa (CV058). El mismo op_id repetido devuelve la misma postulación; con otros datos, CV051. Devuelve el id de la postulación.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.postular(p_op_id uuid, p_opcion uuid, p_numero_de_version integer, p_consentimiento integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_id uuid;
  v_aviso empleo.aviso_publicado;
  v_negocio uuid;
  v_perfil empleo.perfil_postulante;
  v_fecha date;
  v_edad integer;
  v_cupo integer;
  v_ocupadas integer;
  v_libera timestamptz;
  v_dias integer;
  v_huella text;
  v_hecha jsonb;
  v_consentimiento integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('opcion', p_opcion, 'numeroDeVersion', p_numero_de_version,
    'consentimiento', p_consentimiento));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'postular', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  -- Con la persona trabada: nadie la suma a un negocio mientras tanto.
  perform empleo.exigir_lado_de_la_persona(v_cuenta);

  -- El aviso es visible y no venció. Se lee trabando solo su fila pública
  -- (for share of p), nunca la opción: exponer_aviso escribe el aviso y después
  -- las opciones. Si el negocio lo cierra a la vez, esta postulación entra a
  -- ese cierre o recibe que el aviso ya no se muestra (R8, decisión 9).
  select p.* into v_aviso from empleo.opcion_publicada o
    join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where o.id = p_opcion and o.estado = 'activo'
      and p.estado = 'activo' and p.situacion = 'visible' and p.vence_en > pg_catalog.now()
    for share of p;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  select d.negocio_id into v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso.id;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  -- Bloqueó a este negocio (RF-TAL-13). Se dice antes que lo demás: no tiene
  -- que completar su perfil ni liberar su cupo para saberlo. Bloquear toma el
  -- mismo candado de la persona: a la vez, una espera a la otra.
  if empleo.negocio_bloqueado(v_cuenta, v_negocio) then
    raise exception 'La persona bloqueó a este negocio' using errcode = 'CV176';
  end if;
  -- Lo que acepta es lo que se muestra hoy.
  -- El detalle dice las vigentes (versión del aviso, consentimiento): la
  -- pantalla vuelve a pedir que acepte esas, sin esperar a su caché.
  v_consentimiento := empleo.consentimiento_vigente();
  if p_numero_de_version is distinct from v_aviso.numero_de_version
     or p_consentimiento is distinct from v_consentimiento then
    raise exception 'El aviso o el consentimiento cambiaron desde que se abrieron' using errcode = 'CV062',
      detail = v_aviso.numero_de_version::text || ',' || v_consentimiento::text;
  end if;
  select * into v_perfil from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found or v_perfil.nombre is null or v_perfil.fecha_nacimiento is null or v_perfil.distrito is null
     or v_perfil.celular is null then
    raise exception 'El perfil no está completo' using errcode = 'CV063';
  end if;
  -- La edad mínima es la mayor entre la de la ley del país y la de la política, al día del local.
  v_fecha := (pg_catalog.now() at time zone empleo.zona_del_aviso(v_negocio, v_aviso.id, v_cuenta, v_tenant))::date;
  v_edad := greatest(
    (nucleo.parametro_vigente(v_aviso.pais_codigo, 'laboral.edad_minima_para_postular', v_fecha)).valor::integer,
    empleo.politica_vigente(v_aviso.pais_codigo, 'talento.edad_minima', v_fecha));
  if v_perfil.fecha_nacimiento + pg_catalog.make_interval(years => v_edad) > v_fecha then
    raise exception 'La persona no cumple la edad mínima para postular' using errcode = 'CV059';
  end if;
  if exists (select 1 from control.membresia_de_cuenta m
             where m.negocio_id = v_negocio and m.cuenta_id = v_cuenta
               and m.estado_de_la_membresia = 'activo' and m.situacion_de_la_membresia in ('activa', 'suspendida')) then
    raise exception 'Un integrante del negocio no postula a sus avisos' using errcode = 'CV071';
  end if;
  if exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.aviso_publicado_id = v_aviso.id) then
    raise exception 'La persona ya postuló a este aviso' using errcode = 'CV060';
  end if;
  -- RF-TAL-15: ocupa cupo lo enviado y no vencido a avisos del mismo país,
  -- con la política de hoy: lo mismo que muestra empleo.mi_cupo.
  v_cupo := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.cupo_de_postulaciones');
  select c.ocupadas, c.se_libera_en into v_ocupadas, v_libera from empleo.cupo_ocupado(v_cuenta, v_aviso.pais_codigo) c;
  if v_ocupadas >= v_cupo then
    raise exception 'La persona tiene su cupo de postulaciones lleno' using errcode = 'CV061',
      detail = coalesce(pg_catalog.to_char(v_libera at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  end if;
  v_dias := empleo.politica_de_hoy(v_aviso.pais_codigo, 'talento.dias_sin_respuesta');

  v_id := nucleo.uuid_nuevo();
  insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
      consentimiento_version, copia, celular_enviado, tiene_la_edad_minima, situacion, enviada_en, vence_en)
    values (v_id, v_cuenta, v_aviso.id, p_opcion, p_numero_de_version, p_consentimiento,
            empleo.copia_del_perfil(v_perfil, p_consentimiento),
            v_perfil.celular, true, 'enviada', pg_catalog.now(),
            pg_catalog.now() + pg_catalog.make_interval(days => v_dias));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), v_id, v_cuenta, 'enviada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'postular', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$
;

-- El negocio abierto propone una entrevista en_local (el local del aviso) o por_llamada (22023 si es otra), el día y la hora dados en el huso del local. Pide el permiso de revisar en el local (CV044), una postulación a un aviso suyo a la vista (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) cuyo proceso sigue, aunque el aviso esté cerrado o vencido (empleo.el_proceso_sigue; si no, CV043), en Me interesa (CV074), sin otra entrevista vigente (CV075; una aceptada cuya hora ya pasó queda realizada y no cuenta). En un local olvidado no se propone (CV197); por llamada, sí. La primera entrevista (todavía no hubo una realizada) es en el local solo si el negocio es persona jurídica según la última consulta de su RUC (CV170) y el equipo verificó la dirección de ese local tal como está hoy (CV171). El momento no puede haber pasado ni quedar más allá de los días de talento.dias_maximos_para_entrevista (CV077, con los días en el detalle; sin política, CV070). Anota los pasos en la línea de tiempo. El mismo op_id repetido devuelve la misma entrevista; con otros datos, CV051. Guarda el local, que no cambia aunque el aviso pase a otro. Devuelve su id.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.proponer_entrevista(p_op_id uuid, p_postulacion uuid, p_fecha date, p_hora time without time zone, p_modalidad text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_postulacion empleo.postulacion;
  v_local record;
  v_vigente empleo.entrevista;
  v_inicia timestamptz;
  v_dias integer;
  v_motivo text;
  v_id uuid;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  if p_fecha is null or p_hora is null or p_modalidad is null then
    raise exception 'La entrevista pide un día, una hora y una modalidad' using errcode = '22004';
  end if;
  if p_modalidad not in ('en_local', 'por_llamada') then
    raise exception 'La modalidad es en_local o por_llamada' using errcode = '22023';
  end if;
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'fecha', p_fecha, 'hora', p_hora,
    'modalidad', p_modalidad));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'proponer_entrevista', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'id')::uuid;
  end if;
  -- El candado del negocio, antes de trabar la postulación: el mismo del local
  -- que se olvida. Una cita que nace a la vez queda antes, y se cancela, o
  -- después, y se rechaza: nunca pendiente en un local vacío (RF-TAL-16).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  perform nucleo.abrir_puerta('empleo.proponer_entrevista');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Cerrado o vencido, el proceso de Me interesa sigue; detenido por el RUC,
  -- por un retiro del equipo o en revisión, no se cita a nadie (R8, decisión 6).
  if not empleo.el_proceso_sigue(v_tenant, v_postulacion.aviso_publicado_id) then
    raise exception 'El proceso de este aviso está detenido' using errcode = 'CV043';
  end if;
  if v_postulacion.situacion <> 'me_interesa' then
    raise exception 'La postulación no está en Me interesa' using errcode = 'CV074';
  end if;
  -- Con la postulación trabada. Una aceptada cuya hora ya pasó se hizo: queda
  -- realizada (con la hora de la entrevista en la línea de tiempo) y no impide la siguiente.
  v_vigente := empleo.entrevista_vigente(p_postulacion);
  if v_vigente.situacion = 'aceptada' and v_vigente.inicia_en <= pg_catalog.now() then
    update empleo.entrevista set situacion = 'realizada' where id = v_vigente.id;
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
              v_vigente.inicia_en, v_vigente.id);
    v_vigente.id := null;
  end if;
  if v_vigente.id is not null then
    raise exception 'La postulación ya tiene una entrevista vigente' using errcode = 'CV075';
  end if;
  -- En un local olvidado no se cita a nadie, sea o no la primera; por llamada, sí.
  if p_modalidad = 'en_local'
     and exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = v_tenant and l.id = v_local.establecimiento_id and l.olvidado_en is not null) then
    raise exception 'El local de este aviso ya no está' using errcode = 'CV197';
  end if;
  -- La primera entrevista es por llamada; en el local, solo persona jurídica con
  -- la dirección de ese local verificada (decisión del 12-dic-2026).
  if p_modalidad = 'en_local' and empleo.es_primera_entrevista(p_postulacion) then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
    if v_motivo = 'persona_natural' then
      raise exception 'La primera entrevista es por llamada: el negocio no es persona jurídica' using errcode = 'CV170';
    elsif v_motivo is not null then
      raise exception 'La primera entrevista es por llamada: la dirección del local no está verificada' using errcode = 'CV171';
    end if;
  end if;
  -- El día y la hora son los del local del aviso, también por llamada.
  v_dias := empleo.politica_de_hoy(v_local.pais_codigo, 'talento.dias_maximos_para_entrevista');
  v_inicia := (p_fecha + p_hora) at time zone v_local.zona_horaria;
  if v_inicia <= pg_catalog.now() or v_inicia > pg_catalog.now() + pg_catalog.make_interval(days => v_dias) then
    raise exception 'El día y la hora quedan fuera del plazo' using errcode = 'CV077', detail = v_dias::text;
  end if;

  v_id := nucleo.uuid_nuevo();
  insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en,
      establecimiento_id)
    values (v_id, p_postulacion, v_postulacion.cuenta_id, v_inicia, p_modalidad, 'propuesta', pg_catalog.now(),
            v_local.establecimiento_id);
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, 'entrevista_propuesta', 'negocio',
            pg_catalog.clock_timestamp(), v_id);
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'proponer_entrevista', v_id, v_huella,
    pg_catalog.jsonb_build_object('id', v_id));
  return v_id;
end
$function$
;

-- Lo que dice el Inicio del negocio (RF-TAL-58) de sus entrevistas: en cuántos días se cuentan (la política talento.dias_de_entrevistas_en_inicio), cuántas aceptadas hay desde ahora hasta ese día, por el calendario del local de cada una, y de la más cercana su momento, su huso y el primer nombre de la persona. Solo de los avisos de los locales donde la cuenta revisa postulantes (RF-TAL-18), también los que ya no están, porque una por llamada sigue en pie: sin ninguno, no trae fila; sin entrevistas, trae cero. Cuenta solo lo que ve el negocio (empleo.la_ve_el_negocio): retirarse, bloquear, olvidarse y el retiro del equipo la sacan. De la persona entrega solo la primera palabra de su nombre, y solo si el negocio ya abrió esa postulación por empleo.leer_postulaciones y no es de quien mira (RF-TAL-10). No abre, no anota y no gasta lecturas.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.proxima_entrevista_del_negocio()
 RETURNS TABLE(dias integer, cuantas integer, inicia_en timestamp with time zone, zona_horaria text, primer_nombre text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_cuenta uuid := nucleo.cuenta_actual();
  v_locales uuid[];
  v_dias integer;
begin
  perform empleo.revisar_contexto();
  -- También los locales que ya no están: una entrevista por llamada sigue en pie, y la persona la espera (RF-TAL-16).
  v_locales := array(
    select l.id from nucleo.establecimiento l
    where l.tenant_id = v_tenant and identidad.tiene_permiso('talento.revisar_postulantes', l.id));
  -- Con locales en países con distinto valor, el menor: el rótulo dice un solo número y vale para todos.
  select min(empleo.politica_de_hoy(m.pais_codigo, 'talento.dias_de_entrevistas_en_inicio')) into v_dias
    from nucleo.establecimiento l join nucleo.empresa m on m.tenant_id = l.tenant_id and m.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = any (v_locales);
  -- Sin un local donde revise, ninguna fila: no es cero, es que no lo ve (RF-TAL-18).
  if v_dias is null then
    return;
  end if;
  perform nucleo.abrir_puerta('empleo.proxima_entrevista_del_negocio');
  return query
    with proximas as materialized (
      select e.inicia_en, e.id, l.zona_horaria,
             -- Solo la primera palabra (también si la separa un espacio de los que se pegan de otro lado), y solo de lo que el negocio ya abrió y no es de quien mira (RF-TAL-10).
             case when p.vista_primera_en is not null and p.cuenta_id is distinct from v_cuenta
                  then (pg_catalog.regexp_match(p.copia ->> 'nombre',
                         '[^\s\u00a0\u2007\u202f\u200b\u2060\ufeff]+'))[1]
             end as primer_nombre
      from empleo.entrevista e
      -- El permiso va por el local de hoy del aviso, como en las listas; el huso, por el local de la entrevista.
      join empleo.postulacion p on p.id = e.postulacion_id
      join empleo.aviso a on a.tenant_id = v_tenant and a.id = p.aviso_publicado_id and a.estado = 'activo'
                         and a.establecimiento_id = any (v_locales)
      join nucleo.establecimiento l on l.tenant_id = v_tenant and l.id = e.establecimiento_id
      where e.negocio_id = v_tenant and e.situacion = 'aceptada' and e.estado = 'activo'
        and e.inicia_en > pg_catalog.now()
        -- Un tope holgado para el índice; el que vale es el de abajo, por el calendario del local.
        and e.inicia_en < pg_catalog.now() + pg_catalog.make_interval(days => v_dias + 2)
        and (e.inicia_en at time zone l.zona_horaria)::date
              - (pg_catalog.now() at time zone l.zona_horaria)::date <= v_dias
        and empleo.la_ve_el_negocio(v_tenant, p)
    ), primera as (
      select x.* from proximas x order by x.inicia_en, x.id limit 1
    )
    select v_dias, (select pg_catalog.count(*)::integer from proximas),
           f.inicia_en, f.zona_horaria, f.primer_nombre
    from (select 1) uno left join primera f on true;
  perform nucleo.cerrar_puerta();
end
$function$
;

-- Publica, vuelve a mostrar o renueva un aviso del negocio abierto, solo si sigue en la situación en que lo vio la persona (p_desde, RF-TAL-04); si ya cambió, no hace nada, no gasta ni anota la operación y devuelve la situación de ahora, y una situación vacía es 22004. En una sola transacción: revisa el permiso en su local, el RUC activo y habido, que su local siga activo (CV198, RF-TAL-32), cada opción entera (con sus días por semana) y sobre el mínimo vigente a la fecha del local, por unidad y, cuando el promedio de horas al día sobre la semana laboral llega al umbral (los dos, del país), también en el total del mes con el descanso pagado en proporción, y una publicación del mes con el negocio trabado. Anexa la publicación usada y la versión. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola; un aviso que el equipo retiró por un reporte (RF-TAL-17) también, como aviso_retirado, hasta que el equipo apruebe su vuelta; y uno que nunca salió pero que el equipo ya había retirado antes de restaurar una copia (control.acceso_retirado, R21, RF-TAL-16), como primer_aviso, aunque el negocio ya esté aprobado. El mismo op_id no publica dos veces. Devuelve la situación del aviso.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid, p_desde text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_ruc text;
  v_persona_natural boolean;
  v_pais text;
  v_zona text;
  v_estado_del_local text;
  v_fecha date;
  v_cuantas integer;
  v_tope integer;
  v_faltan text;
  v_bajo text;
  v_minimo nucleo.parametro_legal;
  v_semana text;
  v_umbral integer;
  v_dias_desde integer;
  v_dias_hasta integer;
  v_descanso integer;
  v_mes date;
  v_numero integer;
  v_retirado boolean;
  v_al_restaurar boolean := false;
begin
  perform empleo.revisar_contexto();
  -- Un candado por negocio ordena publicar, anotar el RUC y contar las del mes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El permiso, antes de responder un op_id ya hecho (como guardar_aviso).
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return v_aviso.situacion;
  end if;
  -- RF-TAL-04: se publica desde la situación en que la persona vio el aviso.
  -- Sin ella no hay con qué comparar: nunca se publica a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio el aviso' using errcode = '22004';
  end if;
  -- Ya no está como lo vio (otro lo volvió a mostrar, lo publicó o lo cerró, o
  -- el RUC lo pausó): no se hace nada, no se anota la operación y se responde
  -- cómo está. Así un segundo «Publicar otra vez» no renueva el aviso.
  if v_aviso.situacion <> p_desde then
    return v_aviso.situacion;
  end if;
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.es_persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
      and v.consultado_en > empleo.ultima_correccion_del_identificador(v_tenant)
    order by v.consultado_en desc, v.id desc limit 1;
  if v_ruc is distinct from 'activo_y_habido' then
    raise exception 'El RUC del negocio no está activo y habido' using errcode = 'CV046',
      detail = coalesce(v_ruc, 'sin_consulta');
  end if;

  select e.pais_codigo, l.zona_horaria, l.estado into strict v_pais, v_zona, v_estado_del_local
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  -- Ningún aviso se publica, se renueva ni vuelve de la pausa en un local que
  -- ya no está (RF-TAL-32).
  if v_estado_del_local <> 'activo' then
    raise exception 'El local del aviso ya no está: el aviso pide otro' using errcode = 'CV198';
  end if;
  v_fecha := (pg_catalog.now() at time zone v_zona)::date;

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra publicación.
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', tiene_ruc_activo_y_habido = true,
        nombre_publico = case when v_persona_natural then null
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end,
        razon_social = case when v_persona_natural then null
                            else (select e.razon_social from nucleo.establecimiento l
                                    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
                                   where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id) end
      where p.id = p_aviso_id
        and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
    return 'publicado';
  end if;

  -- RF-TAL-03: las opciones, enteras, dentro del tope del plan y nunca bajo el mínimo.
  select count(*) into v_cuantas from empleo.aviso_opcion o
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';
  v_tope := configuracion.derecho_del_negocio('talento.opciones_por_aviso');
  if v_cuantas = 0 or v_cuantas > v_tope then
    raise exception 'El aviso tiene % opciones y su plan permite de 1 a %', v_cuantas, v_tope
      using errcode = 'CV048', detail = v_tope::text;
  end if;
  select pg_catalog.string_agg(o.orden::text || ':' || f.campo, ',' order by o.orden, f.campo) into v_faltan
    from empleo.aviso_opcion o
    cross join lateral (values ('sueldo', o.sueldo is null), ('unidad', o.unidad_codigo is null),
                               ('horasPorSemana', o.horas_por_semana is null), ('diasPorSemana', o.dias_por_semana is null),
                               ('personas', o.personas is null)) f(campo, falta)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo' and f.falta;
  if v_faltan is not null then
    raise exception 'A una opción le falta un dato' using errcode = 'CV047', detail = v_faltan;
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', v_fecha);
  -- Cuando el promedio de horas al día llega al umbral del país (4 en el
  -- Perú), lo que se gana en la semana, llevado al mes, no baja del mínimo del
  -- mes. El promedio divide entre la semana laboral D: los días de la opción,
  -- sin bajar de dias_minimos ni pasar de dias_maximos (5 y 6 en el Perú). La
  -- semana paga lo trabajado más el descanso en proporción, (D + descanso) / D;
  -- al mes o por semana no hay nada nuevo, porque ese sueldo ya paga el
  -- descanso. La semana se lleva al mes con la misma fracción del pago por
  -- semana: si fueran dos datos, la misma paga de la semana podría pasar
  -- cobrada por semana y no cobrada por hora. Los parámetros se leen solo si
  -- una opción cobra por hora o por día.
  if exists (select 1 from empleo.aviso_opcion o join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
             where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
               and u.escala_con <> 'ninguna') then
    v_semana := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.semana', v_fecha)).valor;
    v_umbral := (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.completo_desde_horas_al_dia', v_fecha)).valor::integer;
    v_dias_desde := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_minimos', v_fecha)).valor::integer;
    v_dias_hasta := (nucleo.parametro_vigente(v_pais, 'laboral.semana_laboral.dias_maximos', v_fecha)).valor::integer;
    v_descanso := (nucleo.parametro_vigente(v_pais, 'laboral.descanso_semanal.jornadas_pagadas', v_fecha)).valor::integer;
  end if;
  -- Las dos reglas, exactas, sin dividir ni redondear:
  --   por unidad: sueldo × denominador ≥ mínimo × numerador;
  --   por semana: sueldo × cantidad × (D + descanso) × b ≥ mínimo × a × D,
  --   con a/b la fracción de la semana y cantidad las horas o los días.
  select pg_catalog.string_agg(o.orden::text, ',' order by o.orden) into v_bajo
    from empleo.aviso_opcion o
    join empleo.unidad_de_pago u on u.codigo = o.unidad_codigo
    cross join lateral (select (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.' || o.unidad_codigo, v_fecha)).valor) f(fraccion)
    cross join lateral (select case u.escala_con when 'horas' then o.horas_por_semana when 'dias' then o.dias_por_semana end,
                               least(greatest(o.dias_por_semana, v_dias_desde), v_dias_hasta)) s(cantidad, d)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
      and (o.moneda_codigo <> v_minimo.moneda_codigo
           or o.sueldo::numeric * pg_catalog.split_part(f.fraccion, '/', 2)::numeric
              < v_minimo.valor::numeric * pg_catalog.split_part(f.fraccion, '/', 1)::numeric
           or (u.escala_con <> 'ninguna'
               and o.horas_por_semana >= v_umbral * s.d
               and o.sueldo::numeric * s.cantidad * (s.d + v_descanso) * pg_catalog.split_part(v_semana, '/', 2)::numeric
                   < v_minimo.valor::numeric * pg_catalog.split_part(v_semana, '/', 1)::numeric * s.d));
  if v_bajo is not null then
    raise exception 'El sueldo de una opción queda bajo el mínimo vigente' using errcode = 'CV049', detail = v_bajo;
  end if;

  -- RF-TAL-05: una publicación del mes, contada con el negocio trabado desde el principio.
  v_mes := pg_catalog.date_trunc('month', v_fecha)::date;
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.fecha_del_mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, fecha_del_mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.requiere_experiencia,
        'opciones', pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', o.id, 'orden', o.orden,
          'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'diasPorSemana', o.dias_por_semana,
          'personas', o.personas) order by o.orden))
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';

  -- RF-TAL-06: mientras el equipo no apruebe un primer aviso del negocio, va a
  -- su cola. Solo cuenta un caso de primer aviso: uno de cancelaciones aprobado no aprueba al negocio.
  -- RF-TAL-17: un aviso que el equipo retiró por un reporte vuelve a su cola,
  -- aunque el negocio ya esté aprobado, hasta que el equipo apruebe esa vuelta.
  -- Cada retiro pide su propia vuelta aprobada (un aviso retirado no vuelve a
  -- la vista sin una, así que no hay dos retiros sin una vuelta entre ellos):
  -- desestimar otro reporte después no cuenta como vuelta aprobada (revisión
  -- adversaria de R5).
  v_retirado := (select count(*) from control.revision_del_equipo r
                  where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'reporte'
                    and r.situacion = 'retirada_por_el_equipo' and r.estado = 'activo')
                > (select count(*) from control.revision_del_equipo r
                    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'aviso_retirado'
                      and r.situacion = 'aprobada' and r.estado = 'activo');
  -- RF-TAL-16: al restaurar la base, un aviso que el equipo había retirado
  -- puede haber vuelto a ser un borrador que nunca salió. Nadie lo pudo retirar
  -- otra vez: la huella no dice de qué negocio es. Va a la cola, y sigue yendo
  -- hasta que el equipo lo apruebe y salga. Entra como primer aviso y no como
  -- retirado: la cuenta de arriba compara vueltas con retiros, y una vuelta sin
  -- su retiro dejaría pasar el siguiente.
  -- Solo cuenta un retiro de después de que nació este aviso. El id lo elige quien
  -- lo guarda: otro negocio que usara el de uno ajeno sabría si se retiró.
  if not exists (select 1 from control.aviso_publicado_de d
                  where d.negocio_id = v_tenant and d.aviso_publicado_id = p_aviso_id) then
    v_al_restaurar := control.acceso_ya_retirado('aviso', p_aviso_id, v_aviso.creado_en);
  end if;
  if not v_retirado and not v_al_restaurar
     and empleo.equipo_ya_aprobo(v_tenant) then
    perform empleo.exponer_aviso(p_aviso_id);
  else
    update empleo.aviso set situacion = 'en_revision', motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), v_tenant, p_aviso_id,
              case when v_retirado then 'aviso_retirado' else 'primer_aviso' end);
  end if;

  perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
  return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
end
$function$
;

-- Si «Puedo empezar ya» sigue en su plazo (talento.dias_de_empezar_ya). Se apaga al leerlo, sin un trabajo de fondo (RF-TAL-53).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.puede_empezar_ya(p_desde timestamp with time zone, p_pais_codigo text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select p_desde is not null
     and p_desde > pg_catalog.now() - pg_catalog.make_interval(days => empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_empezar_ya'))
$function$
;

-- Si un texto escrito por un negocio puede salir de Talento en un enlace o un cartel (RF-TAL-31): no, si está vacío o trae un celular o un documento (7 cifras o más), un correo, una cuenta o un enlace.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.puede_viajar(p_texto text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  -- Sin formas raras de escribir lo mismo (cifras de ancho completo, espacios duros).
  select coalesce(
    pg_catalog.btrim(t.v) <> ''
    -- 7 cifras o más, aunque las separen los espacios o signos que sean: se juntan antes de contar,
    -- porque así se juntan después en la dirección y en la cabecera. Una hora (8:00) corta.
    and pg_catalog.regexp_replace(
          pg_catalog.regexp_replace(t.v, '(?<![0-9])([01]?[0-9]|2[0-3]):[0-5][0-9](?![0-9])', ' h ', 'g'),
          '[^[:alnum:]]+', ' ', 'g') !~ '([0-9] ?){6}[0-9]'
    -- Un correo o una cuenta de una red.
    and t.v !~ '@'
    -- Cualquier dominio con camino (forms.gle/…), y sin él, las terminaciones conocidas.
    and t.v !~* '(https?:|www\.|wa\.me|[a-z0-9]\.[a-z]{2,}/|[a-z0-9]\.(com|pe|net|org|me|ly|io|app|info|biz|gl|co|link|site|online|store|xyz|ee|gle|be|gy|tv)($|[^a-z]))',
    false)
  from (select normalize(p_texto, nfkc) as v) t
$function$
;

-- Si algo de Talento guardado antes que ese id todavía nombra a esa cuenta (RF-TAL-16): su perfil, sus postulaciones con lo que cuelga de ellas, sus bloqueos, sus operaciones, los términos que aceptó, sus reportes y lo que le escribió a Coddvisor. No mira control.cuenta: quien es integrante de un negocio la conserva al olvidarse. Lo que guardó después de olvidarse no cuenta, porque puede volver a usar Talento. Se mide por el id, un UUIDv7 que nace al guardar, y no por creado_en, que es cuando empezó la transacción: una que empezó antes de olvidarla y guardó después, con su turno, parecería anterior para siempre. Pide la puerta sin negocio abierta: sin ella no ve nada. Una tabla nueva con la cuenta de una persona se suma aquí: lo exige volver-a-olvidar.test.ts. También mira hasta qué novedad vio (RF-TAL-63). Mira también Mi gente y sus llamados (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.queda_algo_de(p_cuenta uuid, p_antes_de uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select exists (select 1 from empleo.perfil_postulante x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.postulacion_evento x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.entrevista x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mensaje x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.celular_visto x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.silencio x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.bloqueo x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.mi_gente x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.llamado x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.operacion_de_persona x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.terminos_aceptados x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from empleo.novedades_vistas x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_de_aviso x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.reporte_contado_de_cuenta x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
      or exists (select 1 from control.mensaje_a_coddvisor x where x.cuenta_id = p_cuenta and x.id < p_antes_de)
$function$
;

-- Las personas con un rol vigente en Talento, para el panel del equipo (RF-TAL-25): su cuenta, su nombre (vacío si se olvidó), su rol, desde cuándo lo tiene y su última vez (lo más reciente entre su último código y su última entrada desde que tiene ese rol; vacía si todavía no entró). Las de otro sistema no salen. Solo una persona del equipo abierta en Talento con la parte «quienes», que pide el código de la app (CV052). No anota nada: no nombra a nadie de fuera del equipo.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.quienes_ven_el_panel()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_resultado jsonb;
begin
  if nucleo.equipo_actual() is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('quienes') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que administra en Talento, ve quién ve el panel' using errcode = 'CV052';
  end if;
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'cuentaId', v.cuenta_id, 'nombre', v.nombre, 'rol', v.rol_del_equipo, 'desde', v.vigente_desde,
           'ultimaVez', v.ultima_vez)
           order by v.vigente_desde, v.cuenta_id), '[]'::jsonb)
    into v_resultado
    from identidad.vigentes_del_equipo() v;
  return v_resultado;
end
$function$
;

-- Vuelve a quitar la marca de la dirección de un local después de restaurar una copia (RF-TAL-14, RF-TAL-16): si la última dice que está verificada, anexa otra que dice que no, con la misma huella, la fuente al_restaurar y la hora del reloj. Con el candado empleo.direccion del local, el de empleo.verificar_direccion_del_local. Devuelve si anexó: si la última ya decía que no, o ese negocio no tiene una marca activa de ese local, no hace nada. Sin una entrada direccion de ese local en control.acceso_retirado, la base la rechaza (23502). No cancela entrevistas: se mira la marca cada vez. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.quitar_la_verificacion_de(p_negocio uuid, p_local uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ultima record;
begin
  if p_negocio is null or p_local is null then
    raise exception 'Quitar la verificación pide el negocio y el local' using errcode = '22004';
  end if;
  -- El candado de verificar_direccion_del_local: una marca a la vez por local.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || p_negocio::text || '|' || p_local::text, 0));
  select d.esta_verificada, d.huella_de_la_direccion into v_ultima from control.direccion_verificada d
    where d.negocio_id = p_negocio and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if not found or not v_ultima.esta_verificada then
    return false;
  end if;
  -- Con la hora del reloj y no el día en que se quitó: manda la más reciente, y
  -- con el día ganaría la buena que se puso ese mismo día.
  insert into control.direccion_verificada
      (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada, fuente, verificada_en)
    values (nucleo.uuid_nuevo(), p_negocio, p_local, v_ultima.huella_de_la_direccion, false, 'al_restaurar',
            pg_catalog.clock_timestamp());
  return true;
end
$function$
;

-- Cualquiera, con su cuenta abierta por el portero o sin ninguna, reporta un aviso a la vista y sin vencer (CV043 si no) con un motivo de empleo.motivo_de_reporte (22023 si no). Con cuenta, toma su candado y cuenta su tope del día (CV082). Responde recibido sin decir si se sumó a un caso. El mismo op_id con lo mismo responde lo mismo; con otros datos, CV051. De lo que solo se contó no se guardan los datos: con la misma cuenta responde recibido sin compararlos ni sumar otro, y sin cuenta suma otra vez. Si esa cuenta postuló al aviso, el caso anota también la versión que aceptó, sin decir quién. Nunca guarda la IP (RF-TAL-17).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.reportar_aviso(p_op_id uuid, p_aviso uuid, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
  v_aceptada integer;
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  -- Con cuenta, su candado y su tope; sin cuenta, solo el freno del servidor.
  if v_cuenta is not null then
    perform empleo.trabar_persona_viva(v_cuenta);
    -- Si postuló, la versión que aceptó: el equipo también la lee (R34).
    select p.numero_de_version_del_aviso into v_aceptada from empleo.postulacion p
      where p.aviso_publicado_id = p_aviso and p.cuenta_id = v_cuenta and p.estado = 'activo';
  end if;
  return empleo.anotar_reporte(p_op_id, p_aviso, p_motivo, v_cuenta, 'ficha', true, v_aceptada);
end
$function$
;

-- La persona abierta por el portero reporta el aviso de una postulación suya (CV043 si no lo es), aunque el aviso ya no esté a la vista (decisión D5): por ejemplo, después de bloquear al negocio. El caso anota también la versión que aceptó al postular (R34). Lo demás, como empleo.reportar_aviso.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.reportar_desde_postulacion(p_op_id uuid, p_postulacion uuid, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_aviso uuid;
  v_aceptada integer;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  select p.aviso_publicado_id, p.numero_de_version_del_aviso into v_aviso, v_aceptada from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return empleo.anotar_reporte(p_op_id, v_aviso, p_motivo, v_cuenta, 'postulacion', false, v_aceptada);
end
$function$
;

-- Frena todo cambio de control.reporte_contado_de_cuenta que no sea vaciar su cuenta (al olvidar a la persona, o pasado el día que cuenta para su tope).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.reporte_contado_solo_vacia_la_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.op_id, new.reportado_en, new.estado)
         is not distinct from (old.id, old.op_id, old.reportado_en, old.estado) then
    return new;
  end if;
  raise exception 'Un reporte contado solo se anexa: lo único que cambia es su cuenta, que se vacía' using errcode = 'CV002';
end
$function$
;

-- Frena todo cambio de control.reporte_de_aviso que no sea vaciar su cuenta (al olvidar a la persona).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.reporte_solo_vacia_la_cuenta()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.op_id, new.aviso_publicado_id, new.negocio_id, new.revision_id, new.motivo_codigo, new.origen,
          new.numero_de_version, new.reportado_en, new.estado)
         is not distinct from
         (old.id, old.op_id, old.aviso_publicado_id, old.negocio_id, old.revision_id, old.motivo_codigo, old.origen,
          old.numero_de_version, old.reportado_en, old.estado) then
    return new;
  end if;
  raise exception 'Un reporte solo se anexa: lo único que cambia es su cuenta, que se vacía' using errcode = 'CV002';
end
$function$
;

-- Los reportes de un caso de la cola: cuántos por motivo (el más grave primero, contando también los que llegaron pasado el tope), cuándo el primero y el último guardados, y cuántos llegaron pasado el tope del día. Nunca quién reportó ni de dónde. La llaman solo las puertas del equipo.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.reportes_del_caso(p_revision uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.jsonb_build_object(
      'motivos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('motivo', x.motivo, 'veces', x.veces)
                             order by x.gravedad desc, x.veces desc, x.motivo)
                           from (select y.motivo, m.gravedad, sum(y.veces)::integer as veces
                                   from (select r.motivo_codigo as motivo, 1 as veces from control.reporte_de_aviso r
                                          where r.revision_id = p_revision and r.estado = 'activo'
                                         union all
                                         select d.motivo_codigo, d.de_mas from control.reportes_del_dia d
                                          where d.revision_id = p_revision and d.estado = 'activo') y
                                   join empleo.motivo_de_reporte m on m.codigo = y.motivo
                                  group by y.motivo, m.gravedad) x), '[]'::jsonb),
      'primeroEn', (select min(r.reportado_en) from control.reporte_de_aviso r where r.revision_id = p_revision),
      'ultimoEn', (select max(r.reportado_en) from control.reporte_de_aviso r where r.revision_id = p_revision),
      'deMas', coalesce((select sum(d.de_mas)::integer from control.reportes_del_dia d where d.revision_id = p_revision), 0))
  $function$
;

-- Aprueba, o no aprueba con un motivo de empleo.motivo_de_la_ficha, el nombre o la frase nuevos de un negocio (RF-TAL-54), en la versión que se leyó: si el negocio lo cambió mientras tanto, CV401. Aprobado, pasa a lo vigente y a todos sus avisos a la vista o pausados; si no, sigue lo anterior. Anota quién con la puerta «ficha_resuelta». Repetirlo la misma persona da lo mismo; uno cancelado o ya resuelto, CV054; uno que no existe, CV043. Solo el equipo que revisa la cola (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.resolver_cambio_de_ficha(p_cambio uuid, p_version integer, p_aprobar boolean, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_decision text := case when p_aprobar then 'aprobado' else 'no_aprobado' end;
  v_negocio uuid;
  v_cambio control.cambio_de_ficha;
begin
  if p_aprobar is null then
    raise exception 'Resolver dice si se aprueba' using errcode = '22004';
  end if;
  select c.negocio_id into v_negocio from control.cambio_de_ficha c where c.id = p_cambio;
  if not found then
    raise exception 'El cambio no existe' using errcode = 'CV043';
  end if;
  -- Primero el candado del negocio, el de guardar su ficha y publicar; después el cambio.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo();
  select * into strict v_cambio from control.cambio_de_ficha c where c.id = p_cambio for update;
  if v_cambio.situacion <> 'pendiente' then
    -- Repetirlo la misma persona da lo mismo; otra ve que ya se resolvió.
    if v_cambio.situacion = v_decision
       and v_cambio.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end)
       and exists (select 1 from control.lectura_del_equipo l
                    where l.cambio_de_ficha_id = p_cambio and l.puerta = 'ficha_resuelta' and l.cuenta_id = v_cuenta) then
      return v_decision;
    end if;
    raise exception 'El cambio ya no espera' using errcode = 'CV054';
  end if;
  -- Se resuelve lo que se leyó, también al no aprobar: el motivo habla de ese texto.
  if v_cambio.version is distinct from p_version then
    raise exception 'El negocio cambió lo que se leyó' using errcode = 'CV401';
  end if;
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_de_la_ficha m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'No aprobar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en lo del negocio se firma sin cuenta, como el sistema: quién
  -- decidió queda solo en lo anotado (R13, RF-TAL-25).
  perform nucleo.firmar_contexto(v_negocio, null);
  update control.cambio_de_ficha
     set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
         -- La hora de ahora, no la de cuando empezó: pudo esperar a un guardado.
         resuelto_en = pg_catalog.clock_timestamp()
   where id = p_cambio;
  if p_aprobar and v_cambio.nombre is not null then
    perform identidad.cambiar_nombre_del_negocio(v_cambio.nombre);
  end if;
  -- También sin aprobar: la versión es una para toda la ficha.
  update empleo.ficha_del_negocio f
     set frase = case when empleo.es_negocio_de_persona(v_negocio) then null
                      when p_aprobar then coalesce(v_cambio.frase, f.frase) else f.frase end
   where f.tenant_id = v_negocio;
  if p_aprobar then
    perform empleo.poner_ficha_en_avisos();
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  insert into control.lectura_del_equipo (id, cuenta_id, cambio_de_ficha_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_cambio, 'ficha_resuelta');
  return v_decision;
end
$function$
;

-- Resolver un caso de la cola, al crearlo o al cambiarlo, dice quién; un caso resuelto no cambia de persona, y la pierde solo pasados los años de talento.anios_con_nombre_en_lo_anotado, sin recuperarla (R13). Una excepción (R21, RF-TAL-17): al restaurar una copia, un caso por decidir de un aviso que ya se había retirado se resuelve sin quién con el motivo retirado_al_restaurar, si control.acceso_retirado tiene una entrada de ese aviso; un caso ya resuelto ni toma ni deja ese motivo, ni vuelve a quedar por decidir.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.resolver_dice_quien()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
       and new.resuelto_por is null then
      raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Resolver, o cambiar lo resuelto, dice quién. Una sola excepción: lo que se
  -- vuelve a quitar al restaurar una copia, que estaba por decidir y ya se había
  -- retirado. Lo dice la entrada de ese aviso, no quien lo pide.
  if new.situacion in ('aprobada', 'rechazada', 'desestimada', 'retirada_por_el_equipo', 'revisada')
     and new.resuelto_por is null
     and old.situacion is distinct from new.situacion
     and not (old.situacion = 'pendiente' and new.situacion in ('rechazada', 'retirada_por_el_equipo')
              and new.motivo_codigo is not distinct from 'retirado_al_restaurar'
              and control.acceso_ya_retirado('aviso', new.aviso_id)) then
    raise exception 'Resolver un caso dice quién lo resolvió' using errcode = '23514';
  end if;
  if old.situacion <> 'pendiente' then
    -- Un caso resuelto no vuelve a quedar por decidir: desde ahí podría resolverse
    -- otra vez como vuelto a quitar. Lo nuevo de un aviso entra en otro caso.
    if new.situacion = 'pendiente' then
      raise exception 'Un caso ya resuelto no vuelve a quedar por decidir' using errcode = 'CV002';
    end if;
    -- Un caso resuelto no cambia de persona ni recupera la que perdió.
    if new.resuelto_por is not null and new.resuelto_por is distinct from old.resuelto_por then
      raise exception 'Un caso ya resuelto no cambia quién lo resolvió' using errcode = 'CV002';
    end if;
    -- Tampoco toma ni deja el motivo de restaurar: uno al que los años le
    -- vaciaron quién parecería vuelto a quitar, y uno vuelto a quitar parecería
    -- decidido por alguien.
    if (new.motivo_codigo is not distinct from 'retirado_al_restaurar')
       <> (old.motivo_codigo is not distinct from 'retirado_al_restaurar') then
      raise exception 'Un caso ya resuelto no toma ni deja el motivo de restaurar una copia' using errcode = 'CV002';
    end if;
    -- Y la pierde solo pasados los años de la política, sin cambiar qué ni cuándo.
    if old.resuelto_por is not null and new.resuelto_por is null
       and ((new.situacion, new.resuelto_en, new.motivo_codigo)
              is distinct from (old.situacion, old.resuelto_en, old.motivo_codigo)
            or old.resuelto_en >= pg_catalog.now() - pg_catalog.make_interval(
                 years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'))) then
      raise exception 'Un caso resuelto pierde quién solo pasados los años de la política' using errcode = 'CV002';
    end if;
  end if;
  return new;
end
$function$
;

-- Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue como estaba) o retira el aviso esté como esté: a la vista, pausado, vencido, cerrado por el negocio, en corrección o esperando al equipo (rechazar: queda rechazado con su motivo, su cara pública cerrada y sus entrevistas vigentes canceladas por Coddvisor, con su paso en la línea de tiempo; el caso guarda la versión de la cara pública, y el negocio ya no abre lo enviado a ella o a una anterior; si esperaba por otro caso, ese termina rechazado con el mismo motivo y anotado; si corría el plazo para corregir, termina, y uno que ya pasó se queda; RF-TAL-17 y RF-TAL-23). CV054: el caso ya se resolvió. El primer aviso de una empresa no se aprueba antes de que la carga del padrón mire su razón social (CV115). Aprobar un primer aviso dice qué nombre y qué frase se leyeron (p_huella_de_la_ficha, de empleo.leer_caso), si el negocio ya guardó su ficha: si cambiaron, CV401 (RF-TAL-54). Solo con el equipo abierto y un rol que ve la cola, mirado otra vez con el candado del negocio tomado (CV052). Cuando de verdad resuelve, anota la decisión con quién en control.lectura_del_equipo; lo que escribe en las tablas del negocio se firma sin cuenta, para que sus sellos no digan quién del equipo decidió (R13, RF-TAL-25). Repetir la misma resolución da lo mismo y no anota otra vez.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text, p_huella_de_la_ficha text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text;
  v_negocio uuid;
  v_motivo_de_entrada text;
begin
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  -- Cada motivo de entrada termina con sus palabras (R10, decisión 12): un
  -- reporte se desestima o el equipo retira el aviso; un caso de cancelaciones
  -- solo se revisa; un aviso que espera se aprueba o se rechaza.
  v_decision := case
    when v_motivo_de_entrada = 'reporte' then
      case when p_aprobar then 'desestimada' else 'retirada_por_el_equipo' end
    when v_motivo_de_entrada = 'cancelaciones' then
      case when p_aprobar then 'revisada' end
    else case when p_aprobar then 'aprobada' else 'rechazada' end
  end;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
  -- Con el candado tomado, el rol se mira otra vez: si mientras esperaba le
  -- quitaron la cola, no decide.
  v_cuenta := empleo.revisar_equipo();
  select * into strict v_caso from control.revision_del_equipo r where r.id = p_revision for update;
  -- Repetir la misma resolución da lo mismo; otra, no.
  if v_caso.situacion <> 'pendiente' then
    if v_caso.situacion = v_decision and v_caso.motivo_codigo is not distinct from (case when p_aprobar then null else p_motivo end) then
      return v_caso.situacion;
    end if;
    raise exception 'El caso ya se resolvió' using errcode = 'CV054';
  end if;
  -- Un caso de cancelaciones solo se marca como revisado: no hay aviso que no publicar.
  if v_caso.motivo_de_entrada = 'cancelaciones' and not p_aprobar then
    raise exception 'Un caso de cancelaciones solo se marca como revisado' using errcode = '22023';
  end if;
  -- Rechazar pide un motivo de la lista cerrada; aprobar, ninguno.
  if p_aprobar and p_motivo is not null then
    raise exception 'Aprobar no lleva motivo' using errcode = '22023';
  end if;
  if not p_aprobar and not exists (select 1 from empleo.motivo_del_equipo m
                                   where m.codigo = p_motivo and m.estado = 'activo') then
    raise exception 'Rechazar pide un motivo de la lista' using errcode = '22023';
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  -- Quién decidió queda en el caso y en lo anotado, que lo olvidan pasados los
  -- años de la política (R13, RF-TAL-25).
  -- Retirar (D1 y D6) tiene su núcleo, que resuelve también este caso y lo anota.
  -- El caso está pendiente y trabado: si el núcleo no encontró nada, no es este.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    if not empleo.retirar_aviso_de(v_caso.negocio_id, v_caso.aviso_id, v_cuenta, p_motivo) then
      raise exception 'El caso ya se resolvió' using errcode = 'CV054';
    end if;
    return v_decision;
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Una
  -- resolución repetida volvió arriba sin anotar otra vez; si algo de abajo
  -- falla, la anotación se deshace con el caso.
  insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_revision, 'decision');
  -- Un caso de cancelaciones no tiene aviso. Desestimar un reporte deja el aviso
  -- como estaba, y los reportes que lleguen se suman (D4).
  if v_caso.motivo_de_entrada in ('cancelaciones', 'reporte') then
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, null);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
  end if;
  -- RF-TAL-06: nadie aprueba a una empresa sin haber podido comparar su nombre
  -- con su razón social. Basta que la carga la haya mirado: si no la pudo leer,
  -- el caso lo dice y el equipo la busca en la consulta del país.
  if p_aprobar and v_caso.motivo_de_entrada = 'primer_aviso' and empleo.es_negocio_de_empresa(v_caso.negocio_id)
     and exists (select 1 from empleo.aviso a
                 join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
                 join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and e.razon_social_mirada_en is null) then
    raise exception 'La razón social de la empresa todavía no se miró' using errcode = 'CV115';
  end if;
  -- RF-TAL-06 y RF-TAL-54: el nombre y la frase que se leyeron con el primer aviso.
  -- El candado de arriba es el de guardar la ficha: ya no cambian hasta confirmar.
  -- Si el negocio nunca la guardó, no hay huella que pedir.
  if p_aprobar and v_caso.motivo_de_entrada = 'primer_aviso'
     and empleo.huella_de_la_ficha(v_caso.negocio_id) is distinct from p_huella_de_la_ficha
     and empleo.huella_de_la_ficha(v_caso.negocio_id) is not null then
    raise exception 'El negocio cambió su nombre o su frase desde que se leyó' using errcode = 'CV401';
  end if;
  if p_aprobar then
    perform empleo.exponer_aviso(v_caso.aviso_id);
  else
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
  end if;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_decision;
end
$function$
;

-- El negocio abierto responde una postulación a un aviso suyo (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) con un toque: me_interesa, para_la_proxima o esta_vez_no; desde Me interesa, Para la próxima o Esta vez no (RF-TAL-12). Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Lo que la persona ya lee cerrado (empleo.postulacion_a_la_vista: aviso_cerrado o aviso_vencido) no recibe respuesta (CV094, RF-TAL-23; se dice antes que CV067, porque el cierre también cambia la versión), leído con la hora de después de trabar la postulación. Desde Me interesa, pide además la entrevista vigente que vio quien responde y su versión, vacías si no vio ninguna: si cambió desde entonces (otra persona del equipo la propuso, o la persona la aceptó o la canceló), CV076 y no se cancela nada; quien no la dice no cancela ninguna (RF-TAL-14). Después cancela en la misma operación su entrevista vigente con empleo.cancelar_entrevista_por_el_negocio (una aceptada que todavía no ocurre cuenta como cancelación del negocio, RF-TAL-14; una aceptada cuya hora ya pasó queda realizada). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer, p_entrevista uuid DEFAULT NULL::uuid, p_entrevista_version integer DEFAULT NULL::integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_huella text;
  v_hecha jsonb;
  v_entrevista empleo.entrevista;
  v_lugar record;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida, responde el toque que dio la primera vez: nunca la situación de
  -- hoy, que diría si la persona se retiró o pidió que la olviden. La versión
  -- y la entrevista que vio no entran en la huella: un reenvío manda las mismas.
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('id', p_id, 'toque', p_toque, 'motivo', p_motivo));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'responder', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_id);
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo que la persona ya leyó cerrado queda cerrado: el negocio no le responde
  -- después (RF-TAL-23). El aviso se lee sin trabarlo: trabarlo después de la
  -- postulación chocaría con cerrar_aviso, que traba primero la cara pública.
  -- Va antes de comparar la versión: el cierre la sube, y decir «otra persona
  -- de su equipo ya respondió» sería falso. Se lee con la hora de después de trabar la fila (clock_timestamp), no con
  -- la de inicio de la transacción: si la espera cruzó el vencimiento, la
  -- persona ya pudo leer «terminó su plazo» y no se le responde.
  if (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta,
                                           pg_catalog.clock_timestamp())
        from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id)
     in ('aviso_cerrado', 'aviso_vencido') then
    raise exception 'La postulación ya terminó' using errcode = 'CV094';
  end if;
  -- Se responde sobre lo que se leyó: si otra persona del equipo respondió antes, no lo pisa.
  if p_version is distinct from v_postulacion.version then
    raise exception 'Otra persona de su equipo ya respondió' using errcode = 'CV067';
  end if;
  select * into v_transicion from empleo.transicion t
    where t.desde = v_postulacion.situacion and t.hacia = p_toque and t.quien = 'negocio' and t.estado = 'activo';
  if not found then
    raise exception 'Ese paso no está en el catálogo' using errcode = 'CV065';
  end if;
  if v_transicion.requiere_motivo then
    -- El motivo vale si está en la lista y lo respalda la versión del aviso que
    -- aceptó la persona: la misma lista que entrega leer_postulaciones.
    if p_motivo is null or not empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                 v_postulacion.numero_de_version_del_aviso)
                             @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('codigo', p_motivo)) then
      raise exception 'Ese paso pide un motivo de la lista que el aviso respalde' using errcode = 'CV066';
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  -- Responder a quien está en Me interesa cierra su proceso: la entrevista
  -- vigente se cancela en la misma operación, con el mismo núcleo que
  -- cancelarla, y con ella deja de entregarse el celular (RF-TAL-11). Una
  -- aceptada cuya hora ya pasó se hizo: queda realizada, como al proponer la
  -- siguiente. Primero la postulación, después la entrevista: el orden de toda
  -- puerta.
  if v_postulacion.situacion = 'me_interesa' then
    select e.* into v_entrevista from empleo.entrevista e
      where e.postulacion_id = p_id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
      for update;
    -- Se cancela solo lo que vio quien responde (RF-TAL-14): proponer, aceptar
    -- o cancelar una entrevista no cambia la versión de la postulación. Sin una
    -- vigente, v_entrevista queda vacía y solo vale no haber visto ninguna.
    if v_entrevista.id is distinct from p_entrevista
       or v_entrevista.version is distinct from p_entrevista_version then
      raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
    end if;
    if v_entrevista.id is not null then
      -- Con la hora de después de esperar: si la espera cruzó la de la entrevista, se hizo.
      if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.clock_timestamp() then
        update empleo.entrevista set situacion = 'realizada' where id = v_entrevista.id;
        insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
          values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
                  v_entrevista.inicia_en, v_entrevista.id);
      else
        select * into strict v_lugar from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
        perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
          v_lugar.establecimiento_id, v_lugar.pais_codigo);
      end if;
    end if;
  end if;
  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'responder', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', p_toque));
  return p_toque;
end
$function$
;

-- Marca un mensaje a Coddvisor como respondido y lo saca de la cola (RF-TAL-47); no se deshace. La respuesta va por correo, fuera de Talento. Anota quién con la puerta «mensaje_respondido». Repetirlo la misma persona da lo mismo; si ya lo marcó otra, CV054. Uno que no existe o ya se vació, CV043. Pide la parte «mensajes», que se abre con el código de la app (CV052).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.responder_mensaje_a_coddvisor(p_mensaje uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_mensajes();
  v_mensaje control.mensaje_a_coddvisor;
begin
  select * into v_mensaje from control.mensaje_a_coddvisor m where m.id = p_mensaje for update;
  -- Con la fila tomada, el rol se mira otra vez: si mientras esperaba le quitaron los mensajes, no marca.
  v_cuenta := empleo.revisar_mensajes();
  if v_mensaje.id is null or v_mensaje.vaciado_en is not null then
    raise exception 'El mensaje no existe' using errcode = 'CV043';
  end if;
  if v_mensaje.situacion = 'respondido' then
    -- Repetirlo la misma persona da lo mismo; otra ve que ya se respondió.
    if exists (select 1 from control.lectura_del_equipo l
                where l.mensaje_id = p_mensaje and l.puerta = 'mensaje_respondido' and l.cuenta_id = v_cuenta) then
      return 'respondido';
    end if;
    raise exception 'El mensaje ya se respondió' using errcode = 'CV054';
  end if;
  -- Quién lo marcó queda solo en lo anotado: la fila se sella como el sistema.
  perform nucleo.firmar_contexto(null, null);
  update control.mensaje_a_coddvisor set situacion = 'respondido', respondido_en = pg_catalog.now() where id = p_mensaje;
  perform nucleo.firmar_contexto(null, v_cuenta);
  insert into control.lectura_del_equipo (id, cuenta_id, mensaje_id, puerta)
    values (nucleo.uuid_nuevo(), v_cuenta, p_mensaje, 'mensaje_respondido');
  return 'respondido';
end
$function$
;

-- Si el equipo retiró ese aviso de ese negocio en esa versión o en una posterior (RF-TAL-17): lo enviado a ella queda cerrado para el negocio, aunque el aviso vuelva a publicarse. Una puerta que traba la postulación la llama en una sentencia aparte, después de trabarla, para ver el retiro que la hizo esperar. La usan las puertas; la aplicación no la ejecuta. empleo.cuentas_de_avisos copia esta condición, por velocidad: si cambia aquí, cambia allá.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.retirada_por_el_equipo(p_negocio uuid, p_aviso uuid, p_numero_de_version integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select exists (select 1 from control.revision_del_equipo r
                   where r.negocio_id = p_negocio and r.aviso_id = p_aviso
                     and r.situacion = 'retirada_por_el_equipo' and r.numero_de_version_retirada >= p_numero_de_version)
  $function$
;

-- Rechaza (23514) que la cara pública de un aviso retirado, en la versión que se retiró, vuelva a la vista, quede pausada o tenga un plazo para corregir por venir (RF-TAL-17 y RF-TAL-23): solo vuelve con una versión nueva, que pone empleo.exponer_aviso cuando el equipo la aprueba. No toma ningún candado. La usa el disparador retirado_no_vuelve.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.retirado_no_vuelve()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Sin candados: el trabajo que vacía escribe esta fila con postulaciones ya
  -- trabadas. Quien cambia estas columnas ya tiene el del negocio.
  if (new.situacion <> 'cerrado' or coalesce(new.corregir_hasta > pg_catalog.clock_timestamp(), false))
     and exists (select 1 from control.aviso_publicado_de d
                 where d.aviso_publicado_id = new.id
                   and empleo.retirada_por_el_equipo(d.negocio_id, new.id, new.numero_de_version)) then
    raise exception 'Un aviso retirado solo vuelve con una versión nueva que apruebe el equipo' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- El núcleo de retirar un aviso (RF-TAL-17): resuelve su reporte pendiente como retirada_por_el_equipo, con esa cuenta y ese motivo, y vuelve al contexto de quien llamó. El aviso queda rechazado con el motivo; lo que además esperaba al equipo, rechazado con el mismo; su cara pública, cerrada y sin el plazo para corregir que no haya llegado; el caso, con la versión retirada; y sus entrevistas vigentes, canceladas por Coddvisor. Anota cada decisión en control.lectura_del_equipo. Toma el candado empleo.publicaciones del negocio y después el caso, la cara pública y las postulaciones por id. Devuelve si retiró algo: sin un reporte pendiente de ese aviso, no cambia nada. Sin cuenta, solo con el motivo retirado_al_restaurar, vuelve a retirar un aviso después de restaurar una copia (R21, RF-TAL-16): no anota la decisión, que nadie tomó otra vez; rechaza lo que esperaba aunque no haya más que retirar; y si no hay un reporte pendiente abre uno, solo si el aviso tiene cara pública y su versión no está ya retirada. Ahí responde que no solo si no había nada que retirar ni que rechazar. No revisa quién lo pide ni que el motivo esté en la lista: eso lo hacen empleo.resolver_revision y, al restaurar, empleo.volver_a_olvidar. La aplicación no la ejecuta. Saca además de Mi gente a quien llegó por ese aviso, si su postulación no se vació ya por su plazo (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.retirar_aviso_de(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_motivo text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_caso control.revision_del_equipo;
  v_espera uuid;
  v_esperaba boolean := false;
  v_publico empleo.aviso_publicado;
  v_ids uuid[];
  v_entrevista empleo.entrevista;
  v_postulacion empleo.postulacion;
begin
  -- Sin quién, solo al restaurar una copia: ya se había retirado, y quién lo hizo
  -- se perdió con ella. Lo respalda la entrada de ese aviso, que mira
  -- empleo.resolver_dice_quien.
  if p_negocio is null or p_aviso is null or p_motivo is null
     or (p_cuenta is null and p_motivo <> 'retirado_al_restaurar') then
    raise exception 'Retirar un aviso pide el negocio, el aviso, quién lo retira y el motivo' using errcode = '22004';
  end if;
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: quien viene de resolver_revision ya los tiene.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  select r.* into v_caso from control.revision_del_equipo r
    where r.negocio_id = p_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo' for update;
  if not found and p_cuenta is not null then
    return false;
  end if;
  -- Retirar (D1 y D6) no mira cómo está el aviso (R34): a la vista, pausado,
  -- vencido, cerrado por el negocio, en corrección o esperando al equipo, se
  -- retira igual. Un reporte solo existe si tuvo cara pública. El orden: los
  -- casos, el aviso, su cara pública, las postulaciones, el caso que lo retira
  -- y sus entrevistas; así cada paso encuentra cumplido el anterior.
  -- Si además esperaba al equipo por otro caso, esa espera termina aquí, con
  -- el mismo motivo y anotada como la decisión que es: aprobarla después
  -- volvería a mostrar lo retirado. Al restaurar, también si no hay nada más que
  -- retirar: otra persona del equipo lo aprobaría sin saber que ya se retiró.
  for v_espera in
    update control.revision_del_equipo r
      set situacion = 'rechazada', motivo_codigo = p_motivo, resuelto_por = p_cuenta, resuelto_en = pg_catalog.now()
      where r.negocio_id = p_negocio and r.aviso_id = p_aviso
        and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
        and r.situacion = 'pendiente' and r.estado = 'activo'
      returning r.id
  loop
    v_esperaba := true;
    if p_cuenta is not null then
      insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
        values (nucleo.uuid_nuevo(), p_cuenta, v_espera, 'decision');
    end if;
  end loop;
  -- Al restaurar, la copia puede no traer el reporte por el que se retiró. Se abre
  -- uno, que se resuelve abajo por el mismo camino, solo si hay algo que retirar:
  -- una cara pública cuya versión no está ya retirada.
  if v_caso.id is null then
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      select nucleo.uuid_nuevo(), p_negocio, p_aviso, 'reporte'
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id and d.negocio_id = p_negocio
       where p.id = p_aviso and not empleo.retirada_por_el_equipo(p_negocio, p_aviso, p.numero_de_version)
      returning * into v_caso;
  end if;
  if v_caso.id is null and not v_esperaba then
    return false;
  end if;
  -- Lo que se escribe en las tablas del negocio se firma con el negocio y sin
  -- cuenta, como el sistema: sus sellos no dicen quién del equipo decidió.
  perform nucleo.firmar_contexto(p_negocio, null);
  update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
    where tenant_id = p_negocio and id = p_aviso;
  -- Solo esperaba: nunca salió, o lo que salió ya estaba retirado.
  if v_caso.id is null then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return true;
  end if;
  -- La versión que se retira: lo enviado a ella o a una anterior queda
  -- cerrado para el negocio. Con el candado de publicar tomado, no cambia
  -- hasta que esto confirme. No «for update», como al cerrar: se trabaría con
  -- quien quita su postulación de la lista.
  select p.* into strict v_publico from empleo.aviso_publicado p
    where p.id = p_aviso
      and p.id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_negocio)
    for no key update;
  -- Sus postulaciones, trabadas en orden de id: una propuesta o una aceptación
  -- a la vez espera o ya terminó. Antes de decidir nada por la hora: lo que se
  -- cumpla mientras esto espera ya pasó para quien lo está leyendo.
  perform nucleo.abrir_puerta('empleo.retirar_aviso_de');
  v_ids := array(select p.id from empleo.postulacion p
                  where p.aviso_publicado_id = p_aviso order by p.id for update);
  perform nucleo.cerrar_puerta();
  -- El plazo para corregir termina, si todavía no llegó. Uno que ya pasó se
  -- queda: borrarlo volvería a mostrar como enviado lo que la persona ya leyó
  -- cerrado. La hora es la de ahora, con todo trabado: con la del inicio se
  -- borraría un plazo que se cumplió mientras esto esperaba.
  update empleo.aviso_publicado set situacion = 'cerrado',
      corregir_hasta = case when corregir_hasta <= pg_catalog.clock_timestamp() then corregir_hasta end
    where id = v_publico.id;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  update control.revision_del_equipo
    set situacion = 'retirada_por_el_equipo', motivo_codigo = p_motivo, resuelto_por = p_cuenta,
        numero_de_version_retirada = v_publico.numero_de_version, resuelto_en = pg_catalog.now()
    where id = v_caso.id;
  -- La decisión queda anotada con quién, cuándo y qué caso (RF-TAL-25). Si algo
  -- de abajo falla, la anotación se deshace con el caso.
  if p_cuenta is not null then
    insert into control.lectura_del_equipo (id, cuenta_id, revision_id, puerta)
      values (nucleo.uuid_nuevo(), p_cuenta, v_caso.id, 'decision');
  end if;
  perform nucleo.firmar_contexto(p_negocio, null);
  -- Retirado, sus entrevistas vigentes se cancelan por Coddvisor, con sus
  -- postulaciones ya trabadas arriba. Una aceptada cuya hora ya pasó ya se hizo
  -- y no se toca, también si llegó mientras esto esperaba: por eso la hora de
  -- ahora y no la del inicio. El celular deja de entregarse porque el aviso ya
  -- no está publicado.
  perform nucleo.abrir_puerta('empleo.retirar_aviso_de');
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = any(v_ids) and e.estado = 'activo'
        and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.clock_timestamp()))
      order by e.postulacion_id
      for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    perform empleo.cancelar_entrevista_trabada(p_negocio, v_postulacion, v_entrevista, null, 'coddvisor');
  end loop;
  -- El negocio no se queda con la gente que le llegó por un aviso retirado (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = any (v_ids)));
  perform nucleo.cerrar_puerta();
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return true;
end
$function$
;

-- La persona abierta por el portero retira una postulación suya (otra, o una que ya quitó de su lista, no existe para ella: CV043) desde lo que vio (p_desde, como la lee empleo.postulacion_a_la_vista; vacío, 22004): si ya no está así, no hace nada y responde cómo está. Lo que ya se lee cerrado (aviso_cerrado o aviso_vencido) conserva su situación (si estaba enviada, la escribe primero con su paso dado por el aviso): retirarlo vacía la copia y el celular, anota quitada_en y devuelve esa situación; puede volver a postular si el aviso vuelve (RF-TAL-08, RF-TAL-23). Lo demás se retira si el catálogo lo permite (CV065). Cancela su entrevista vigente, por la persona (una aceptada cuya hora ya pasó queda realizada), vacía la copia, el celular y los mensajes de los dos lados (sin texto ni cuenta), y la huella del texto que cada lado guardó para repetir sus mensajes, y anota los pasos. El negocio deja de verla y la conversación se cierra. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otra postulación, CV051.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.retirar_postulacion(p_op_id uuid, p_id uuid, p_desde text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_postulacion empleo.postulacion;
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('id', p_id));
  v_hecha jsonb;
  v_quedo record;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  -- Se retira desde lo que la persona vio: sin eso no hay con qué comparar, y
  -- nunca se retira a ciegas.
  if nullif(p_desde, '') is null then
    raise exception 'Falta la situación en que se vio la postulación' using errcode = '22004';
  end if;
  -- Lo que ya quitó de su lista no existe para ella.
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- El aviso se lee sin trabarlo: del lado de la persona solo se traba su
  -- candado y su postulación (decisión 9). Si ya no está como la vio, no se
  -- anota la operación.
  v_quedo := empleo.retirar_postulacion_de(v_cuenta, p_id, p_desde);
  if v_quedo.como_quedo is null then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  if not v_quedo.hecha then
    return v_quedo.como_quedo;
  end if;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', v_quedo.como_quedo));
  return v_quedo.como_quedo;
end
$function$
;

-- El núcleo de retirar una postulación (RF-TAL-08, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Si ya no se lee como en p_desde, no hace nada y dice cómo está; con p_desde vacío, como al restaurar, no compara. La que ya se lee cerrada conserva su situación y sale de su lista (quitada_en); lo demás queda retirada, con su entrevista vigente cancelada por la persona (una aceptada cuya hora ya pasó queda realizada). Las dos vacían la copia y el celular; retirarla vacía también la conversación y la huella de sus mensajes. Devuelve si la retiró y cómo está, vacío si no hay nada que retirar: no es suya, ya la quitó de su lista o el catálogo no lo permite. No revisa quién lo pide: eso lo hace empleo.retirar_postulacion. La aplicación no la ejecuta. Saca además de Mi gente a quien se guardó por esa postulación (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.retirar_postulacion_de(p_cuenta uuid, p_id uuid, p_desde text, OUT hecha boolean, OUT como_quedo text)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_pasada record;
  v_negocio uuid;
  v_lectura text;
  v_termino_en timestamptz;
begin
  if p_cuenta is null or p_id is null then
    raise exception 'Retirar pide la persona y su postulación' using errcode = '22004';
  end if;
  hecha := false;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Cómo se lee hoy, y cuándo terminó el aviso si ya terminó.
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta),
         case when a.corregir_hasta is not null and a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta
              else a.vence_en end
    into strict v_lectura, v_termino_en
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Ya no está como la vio (el negocio respondió, el aviso terminó, o se
  -- retiró en otra pestaña): no se hace nada y se responde cómo está. Si el
  -- negocio cerró en el mismo instante, vale lo que llegó primero. Se compara y
  -- se retira con la misma lectura: entre dos, el negocio podría publicarlo otra vez.
  if p_desde is not null and v_lectura <> p_desde then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    como_quedo := v_lectura;
    return;
  end if;
  -- Lo que ya se lee cerrado conserva su situación (decisión 5): cómo terminó
  -- el proceso y si la persona lo guarda en su lista son dos hechos. Retirarlo
  -- vacía la copia y el celular y lo quita de su lista; puede volver a
  -- postular si el aviso vuelve (RF-TAL-08). Lo que se lee cerrado por la hora,
  -- todavía enviada, se escribe primero como terminó, con su paso dado por el
  -- aviso cuando terminó.
  if v_lectura in ('aviso_cerrado', 'aviso_vencido') then
    if v_postulacion.situacion = 'enviada' then
      update empleo.postulacion set situacion = v_lectura where id = p_id and cuenta_id = p_cuenta;
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
        values (nucleo.uuid_nuevo(), p_id, p_cuenta, v_lectura, 'aviso', v_termino_en);
    end if;
    update empleo.postulacion set copia = null, celular_enviado = null, quitada_en = pg_catalog.now()
      where id = p_id and cuenta_id = p_cuenta;
    perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id = p_cuenta));
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    hecha := true;
    como_quedo := v_lectura;
    return;
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = p_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = p_id and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada') for update
  loop
    perform empleo.cancelar_entrevista_trabada(v_entrevista.negocio_id, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = p_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion_de');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = p_cuenta;
  -- Y el permiso que nació de ella: deja de estar en la lista de ese negocio (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id = p_cuenta));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  hecha := true;
  como_quedo := 'retirada';
end
$function$
;

-- Rechaza (23514) lo que un retiro no puede dejar (RF-TAL-17): un reporte pendiente y activo de un aviso que sigue retirado, y un caso que pasa a retirado con otro caso del aviso por decidir, con su cara pública todavía a la vista o con plazo para corregir, o con una versión que no es la suya. Antes de mirar toma el candado del negocio, que las puertas ya tienen. La usan los disparadores retiro_sin_pendientes y retiro_sin_pendientes_al_nacer. Los casos de cancelaciones quedan fuera: nacen con una postulación ya trabada, y pedir ahí el candado se cruzaría con un retiro.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.retiro_sin_pendientes()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_publico empleo.aviso_publicado;
begin
  if new.motivo_de_entrada = 'reporte' and new.situacion = 'pendiente' and new.estado = 'activo' then
    -- El candado de publicar, cerrar, reportar y resolver: con él tomado, nadie
    -- retira ni abre otro caso mientras esto mira. Las puertas ya lo tienen.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.negocio_id::text, 0));
    if empleo.retirada_por_el_equipo(new.negocio_id, new.aviso_id,
         (select p.numero_de_version from empleo.aviso_publicado p where p.id = new.aviso_id)) then
      raise exception 'Un aviso retirado no tiene un reporte por decidir: se suma al caso que lo retiró' using errcode = '23514';
    end if;
  elsif new.situacion = 'retirada_por_el_equipo'
        and (tg_op = 'INSERT' or old.situacion is distinct from new.situacion) then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || new.negocio_id::text, 0));
    if exists (select 1 from control.revision_del_equipo r
               where r.negocio_id = new.negocio_id and r.aviso_id = new.aviso_id and r.id <> new.id
                 and r.motivo_de_entrada in ('reporte', 'primer_aviso', 'aviso_retirado')
                 and r.situacion = 'pendiente' and r.estado = 'activo') then
      raise exception 'Un aviso no se retira mientras le queda otro caso por decidir' using errcode = '23514';
    end if;
    select p.* into v_publico from empleo.aviso_publicado p where p.id = new.aviso_id;
    if not found or v_publico.situacion <> 'cerrado'
       or coalesce(v_publico.corregir_hasta > pg_catalog.clock_timestamp(), false)
       or v_publico.numero_de_version <> new.numero_de_version_retirada then
      raise exception 'Un caso se retira cuando la cara pública del aviso ya está cerrada, sin plazo y en esa versión' using errcode = '23514';
    end if;
  end if;
  return new;
end
$function$
;

-- Rechaza (23514) un bloqueo nuevo hecho desde una postulación con otra cuenta que la de esa postulación, o desde una postulación que quien inserta no ve.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.revisar_bloqueo_de_su_postulacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid;
begin
  if new.postulacion_id is null then
    return new;
  end if;
  select p.cuenta_id into v_cuenta from empleo.postulacion p where p.id = new.postulacion_id for share;
  if not found or new.cuenta_id is distinct from v_cuenta then
    raise exception 'Un bloqueo hecho desde una postulación es de la persona de esa postulación'
      using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Con el candado empleo.cancelaciones del negocio: si canceló talento.cancelaciones_para_revisar entrevistas aceptadas en los últimos talento.dias_de_cancelaciones días (desde la última revisión de cancelaciones resuelta), deja un caso cancelaciones en la cola del equipo, con el aviso de la última, si no tiene uno pendiente. La llama solo empleo.cancelar_entrevista_trabada, el núcleo de toda cancelación del negocio: cancelar, responder desde Me interesa y borrar la dirección del local (RF-TAL-16).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_cancelaciones(p_tenant uuid, p_aviso uuid, p_pais_codigo text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tope integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.cancelaciones_para_revisar');
  v_dias integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.dias_de_cancelaciones');
  v_desde timestamptz;
begin
  -- Dos cancelaciones a la vez del mismo negocio se cuentan una después de otra.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || p_tenant::text, 0));
  select greatest(pg_catalog.now() - pg_catalog.make_interval(days => v_dias),
                  coalesce(max(r.resuelto_en), '-infinity'::timestamptz))
    into v_desde
    from control.revision_del_equipo r
    where r.negocio_id = p_tenant and r.motivo_de_entrada = 'cancelaciones' and r.situacion <> 'pendiente'
      and r.estado = 'activo';
  if (select count(*) from control.cancelacion_del_negocio x
      where x.negocio_id = p_tenant and x.cancelada_en >= v_desde) >= v_tope then
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), p_tenant, p_aviso, 'cancelaciones')
      on conflict (negocio_id) where motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente' and estado = 'activo'
      do nothing;
  end if;
end
$function$
;

-- Frena (CV042) una puerta de empleo sin una cuenta y un negocio abiertos por el portero, y (CV055) fuera de read committed, donde sus candados no protegen.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_contexto()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if nucleo.tenant_actual() is null or nucleo.cuenta_actual() is null then
    raise exception 'Empleo pide una cuenta y un negocio abiertos por el portero' using errcode = 'CV042';
  end if;
  -- Los candados por negocio cuentan después de esperar solo en read committed.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
end
$function$
;

-- La persona del equipo abierta por el portero en el sistema Talento que puede usar la parte «cola», con el código de su app o con una entrada reciente con Google (control.entrada_sin_codigo), o CV052. Un rol de otro sistema no cuenta. Lo que no es revisar pide su propia parte.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_equipo()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('cola') then
    raise exception 'Solo el equipo de Coddvisor, con su segundo paso y el rol que revisa en Talento, lee la cola' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$function$
;

-- Frena con 22023 un lote de trabajo vacío, menor que 1 o mayor que 1000.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_lote(p_lote integer)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if p_lote is null or p_lote < 1 or p_lote > 1000 then
    raise exception 'El lote de un trabajo va de 1 a 1000' using errcode = '22023';
  end if;
end
$function$
;

-- La persona del equipo abierta por el portero en el sistema Talento cuyo rol ve la parte «mensajes», o CV052. Esa parte pide el código de la app.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_mensajes()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.equipo_actual();
begin
  if v_cuenta is null
     or nucleo.equipo_sistema_actual() is distinct from 'talento'
     or not identidad.equipo_puede('mensajes') then
    raise exception 'Solo el equipo de Coddvisor, con el código de su app y el rol que revisa en Talento, abre un mensaje' using errcode = 'CV052';
  end if;
  return v_cuenta;
end
$function$
;

-- Se niega (22023) si algo de lo elegido no está activo en la lista del país, salvo lo que la persona ya tenía: lo que Coddvisor retiró después no le impide guardar lo demás (RF-TAL-53).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_opciones_del_perfil(p_pais_codigo text, p_lista text, p_nuevos text[], p_antes text[])
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if exists (select 1 from pg_catalog.unnest(p_nuevos) n(codigo)
              -- is not true: con un vacío entre lo de antes, «<> all» daría nulo y dejaría pasar todo.
              where (n.codigo = any (p_antes)) is not true
                and not exists (select 1 from empleo.opcion_de_perfil o
                                 where o.pais_codigo = p_pais_codigo and o.lista = p_lista and o.codigo = n.codigo
                                   and o.estado = 'activo')) then
    raise exception 'Una opción no está en la lista %', p_lista using errcode = '22023';
  end if;
end
$function$
;

-- Al cargar una versión de los términos: es la que sigue en su serie (su parte y su país, desde la 1 y sin saltos) y rige después de todas las anteriores, estén o no activas (23514 si no). Con un candado por serie, para que dos cargas a la vez no tomen el mismo lugar. Es el disparador en_orden de empleo.terminos_version.
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.revisar_orden_de_los_terminos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_numero integer;
  v_desde timestamptz;
begin
  -- Dos cargas de la misma serie, en fila: la segunda ve lo que dejó la primera.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.terminos|' || new.parte || '|' || new.pais_codigo, 0));
  -- Cuentan todas, también las que ya no están activas.
  select max(v.numero), max(v.vigente_desde) into v_numero, v_desde from empleo.terminos_version v
    where v.parte = new.parte and v.pais_codigo = new.pais_codigo;
  if new.numero <> coalesce(v_numero, 0) + 1 then
    raise exception 'La versión que sigue es la %, no la %', coalesce(v_numero, 0) + 1, new.numero using errcode = '23514';
  end if;
  if new.vigente_desde <= v_desde then
    raise exception 'Una versión nueva rige después de todas las anteriores de su serie' using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- La regla que hace cumplir el ciclo de la postulación (RF-TAL-12; decisión 12 de R8 y T3 de R28). Rechaza (23514): nacer en otra situación que enviada o con motivo; todo cambio de situación cuyo par (desde, hacia) no esté activo en empleo.transicion; el paso que pide motivo sin motivo; y cambiar el motivo sin un paso que lo pida. Quedarse en la misma situación no es un paso. Retirarse y olvidar conservan el motivo. La usan los disparadores pasos_del_catalogo (al cambiar) y nace_enviada (al nacer).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_paso_de_postulacion()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_requiere_motivo boolean;
begin
  if tg_op = 'INSERT' then
    if new.situacion is distinct from 'enviada' or new.motivo_codigo is not null then
      raise exception 'Una postulación nace enviada y sin motivo' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Quedarse en la misma situación no es un paso (el vaciado vuelve a escribir
  -- olvidada sobre lo ya olvidado), y sin paso el motivo no cambia.
  if new.situacion = old.situacion then
    if new.motivo_codigo is distinct from old.motivo_codigo then
      raise exception 'El motivo no cambia sin un paso' using errcode = '23514';
    end if;
    return new;
  end if;
  -- Cualquiera de quienes pueden darlo: el catálogo dice qué pasos existen; quién los da lo revisa cada puerta.
  select pg_catalog.bool_or(t.requiere_motivo) into v_requiere_motivo
    from empleo.transicion t
   where t.desde = old.situacion and t.hacia = new.situacion and t.estado = 'activo';
  if v_requiere_motivo is null then
    raise exception 'La postulación no puede pasar de % a %', old.situacion, new.situacion
      using errcode = '23514';
  end if;
  if v_requiere_motivo and new.motivo_codigo is null then
    raise exception 'El paso a % lleva su motivo', new.situacion using errcode = '23514';
  end if;
  if not v_requiere_motivo and new.motivo_codigo is distinct from old.motivo_codigo then
    raise exception 'El paso a % no cambia el motivo', new.situacion using errcode = '23514';
  end if;
  return new;
end
$function$
;

-- Frena a una membresía que ya no está vigente como a un negocio ajeno (CV042, 404), sin el permiso (CV044), y con el permiso solo en otro local como si el aviso no existiera (CV043, 404). Sin local, basta el permiso en algún local. Cada puerta la llama después de su última espera.
-- dueño: migrador; la ejecutan: coddvisor_app, coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_permiso(p_permiso text, p_establecimiento uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if identidad.membresia_vigente() is null then
    raise exception 'La cuenta ya no tiene una membresía vigente en el negocio' using errcode = 'CV042';
  end if;
  if not identidad.tiene_permiso(p_permiso, null) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  -- Con el permiso solo en otro local, el aviso de este local no existe para ella.
  if p_establecimiento is not null and not identidad.tiene_permiso(p_permiso, p_establecimiento) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
end
$function$
;

-- La cuenta abierta por el portero, o CV058. Fuera de read committed, CV055: el candado de la persona no protegería.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_persona()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'Esta puerta pide una cuenta abierta por el portero' using errcode = 'CV058';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  if nucleo.hay_puerta() then
    raise exception 'Una puerta de la persona empieza sin nada escrito en la puerta' using errcode = 'CV099';
  end if;
  return v_cuenta;
end
$function$
;

-- La cuenta abierta por el portero como persona, o CV058: también si hay un negocio abierto, para que lo de un lado no salga en el otro (RF-TAL-59, RF-TAL-63).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_persona_sin_negocio()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  if nucleo.tenant_actual() is not null then
    raise exception 'Lo de la persona se pide sin un negocio abierto' using errcode = 'CV058';
  end if;
  return v_cuenta;
end
$function$
;

-- Frena (CV078, con el tope en el detalle) cuando ese lado (persona o negocio) ya escribió en la conversación los mensajes de hoy, en el día del local, que permite la política talento.mensajes_por_dia. Se llama con la postulación trabada.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_tope_de_mensajes(p_postulacion uuid, p_quien text, p_pais_codigo text, p_zona text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tope integer := empleo.politica_de_hoy(p_pais_codigo, 'talento.mensajes_por_dia');
begin
  if (select count(*) from empleo.mensaje m
      where m.postulacion_id = p_postulacion and m.quien = p_quien and m.estado = 'activo'
        and m.escrito_en >= empleo.inicio_de_hoy(p_zona)) >= v_tope then
    raise exception 'Ese lado ya escribió los mensajes del día' using errcode = 'CV078', detail = v_tope::text;
  end if;
end
$function$
;

-- Se niega (CV390, con el campo y el máximo en el detalle) si lo elegido pasa del tope y trae algo que la persona no tenía guardado (RF-TAL-53).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_tope_del_perfil(p_campo text, p_nuevos text[], p_antes text[], p_tope integer)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- Quien ya tenía más que el tope guarda lo suyo y puede quitar; lo que no puede es sumar.
  if pg_catalog.cardinality(p_nuevos) > p_tope and not (p_nuevos <@ coalesce(p_antes, '{}'::text[])) then
    raise exception 'Se pasa del máximo de %', p_campo using errcode = 'CV390',
      detail = p_campo || ',' || p_tope::text;
  end if;
end
$function$
;

-- Frena con CV083 una función de los trabajos llamada con otro rol que coddvisor_trabajos o con un negocio o una persona abiertos por el portero, y con CV055 fuera de read committed.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.revisar_trabajo()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  -- El rol con que se llamó (set role), que una función security definer no cambia.
  if pg_catalog.current_setting('role') is distinct from 'coddvisor_trabajos'
     or nucleo.tenant_actual() is not null or nucleo.cuenta_actual() is not null then
    raise exception 'Una función de los trabajos corre solo con coddvisor_trabajos y sin contexto abierto'
      using errcode = 'CV083';
  end if;
  -- Los candados cuentan después de esperar solo en read committed.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
end
$function$
;

-- Saca de Mi gente las filas dadas (RF-TAL-64): quedan fuera, sin nombre ni puesto y con sus llamados sin valor. No dice por qué: es el único camino de quien dice que no, sale, se retira o bloquea, y de quien quitan. Las que ya no estaban no cambian. Devuelve cuántas sacó. Ve lo que le deja ver quien la llama: lo de la persona, o lo del negocio con su puerta abierta. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.sacar_de_mi_gente(p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuantas integer;
begin
  -- Trabadas en orden de id: dos que sacan a la vez se esperan, y quien la está
  -- invitando termina antes o ya no la encuentra.
  perform 1 from empleo.mi_gente g where g.id = any (p_ids) and g.estado = 'activo' order by g.id for update;
  update empleo.llamado l set situacion = 'fuera', respondida_en = null, estado = 'eliminado'
    where l.mi_gente_id = any (p_ids) and l.estado = 'activo';
  update empleo.mi_gente g set situacion = 'fuera', nombre = null, puesto = null, terminada_en = pg_catalog.now(), estado = 'eliminado'
    where g.id = any (p_ids) and g.estado = 'activo';
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$function$
;

-- El núcleo de salir de Mi gente, como la persona y sin permiso ni op_id (RF-TAL-64): firma su cuenta, toma su candado y la saca de ese lugar. Verdadero si estaba. La usa volver a olvidar (RF-TAL-16). La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.sacar_de_mi_gente_a(p_cuenta uuid, p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_cuantas integer;
begin
  if p_cuenta is null or p_id is null then
    raise exception 'Sacar de Mi gente pide la persona y su lugar en la lista' using errcode = '22004';
  end if;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  v_cuantas := empleo.sacar_de_mi_gente(array[p_id]);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_cuantas > 0;
end
$function$
;

-- Para el negocio abierto, con el permiso de revisar en el local (CV044): en qué va una postulación a un aviso suyo a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio, mirado antes que el retiro del equipo y otra vez al terminar: CV064; ni de un aviso que el equipo retiró en esa versión o en una posterior: CV174, RF-TAL-17), con cómo se lee hoy (empleo.postulacion_a_la_vista, RF-TAL-23), que no es de quien mira (CV093), si la entrevista que se propondría es la primera y si puede ser en el local (enLocal: permitido y su motivo, persona_natural o direccion_sin_verificar), su entrevista vigente con su modalidad (realizada si era aceptada y su hora ya pasó) y si es una primera en el local cuyo local, el de la entrevista, ya no la permite (direccionPorRevisar: la persona no la acepta ni recibe la dirección), su línea de tiempo, con los pasos de la entrevista y quién los dio, y, si el negocio ya la abrió (abierta), los toques que puede dar (empleo.pasos_del_negocio) y los motivos que respalda el aviso, los mismos de empleo.leer_postulaciones, para responderla desde la lista sin gastar otra lectura (RF-TAL-49); vacíos si nadie la abrió o si ya no le queda ninguno. Sin datos personales (ni la copia, ni el celular, ni la cuenta, ni el silencio de la persona), sin la dirección del local y sin gastar lecturas.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.seguimiento_de_postulacion(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local record;
  v_primera boolean;
  v_motivo text;
  v_a_la_vista text;
  v_abierta boolean;
  v_pasos jsonb := '[]'::jsonb;
  v_motivos jsonb := '[]'::jsonb;
  v_resultado jsonb;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.seguimiento_de_postulacion');
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera
  -- retirado (RF-TAL-13). Se mira en la misma sentencia que busca la fila, que
  -- no se traba: en otra, si la persona pide el olvido en medio, su bloqueo ya
  -- no se vería y saldría CV174.
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte: ve un retiro que confirmó después de leer la fila.
  if empleo.retirada_por_el_equipo(v_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    -- Si la persona se fue después de leer la fila, manda eso: retirarse y
    -- bloquear al negocio responden lo mismo, también en este cruce.
    if not exists (select 1 from empleo.postulacion p
                   where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
                     and p.quitada_en is null and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)) then
      raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
    end if;
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  -- Si la que se propondría es la primera y, si lo es, por qué no puede ser en el local.
  v_primera := empleo.es_primera_entrevista(v_postulacion.id);
  if v_primera then
    v_motivo := empleo.motivo_sin_en_local(v_tenant, v_local.establecimiento_id);
  end if;
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta)
    into v_a_la_vista
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Con qué se responde, para responder desde la lista sin abrirla otra vez (RF-TAL-49): lo mismo que entrega
  -- empleo.leer_postulaciones. Una que nadie abrió no se responde (CV069), así que no trae nada.
  v_abierta := exists (select 1 from control.postulacion_vista v
                       where v.negocio_id = v_tenant and v.postulacion_id = v_postulacion.id);
  if v_abierta then
    v_pasos := empleo.pasos_del_negocio(v_a_la_vista);
    if v_pasos <> '[]'::jsonb then
      v_motivos := empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                              v_postulacion.numero_de_version_del_aviso);
    end if;
  end if;
  -- Sin datos personales: ni la copia, ni el celular, ni la cuenta, ni si la
  -- persona silenció la conversación, ni la dirección del local. No gasta lecturas.
  select pg_catalog.jsonb_build_object(
      'id', v_postulacion.id, 'situacion', v_postulacion.situacion, 'motivo', v_postulacion.motivo_codigo,
      'situacionALaVista', v_a_la_vista,
      'abierta', v_abierta, 'pasos', v_pasos, 'motivos', v_motivos,
      'version', v_postulacion.version,
      'primeraEntrevista', v_primera,
      'enLocal', pg_catalog.jsonb_build_object('permitido', v_motivo is null, 'motivo', v_motivo),
      'entrevista', (select pg_catalog.jsonb_build_object('id', e.id,
                       'situacion', empleo.situacion_a_la_vista(e.situacion, e.inicia_en), 'modalidad', e.modalidad,
                       'iniciaEn', e.inicia_en, 'zonaHoraria', l.zona_horaria, 'version', e.version,
                       'propuestaEn', e.propuesta_en, 'aceptadaEn', e.aceptada_en,
                       'direccionPorRevisar', e.modalidad = 'en_local'
                         and empleo.fue_propuesta_como_primera(e.postulacion_id, e.id, e.propuesta_en)
                         and empleo.motivo_sin_en_local(v_tenant, e.establecimiento_id) is not null)
                     from empleo.entrevista e
                     -- El huso y la dirección son los del local de la entrevista (R8, decisión 13).
                     join nucleo.establecimiento l on l.tenant_id = v_tenant and l.id = e.establecimiento_id
                     where e.postulacion_id = v_postulacion.id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', x.hacia, 'quien', x.quien, 'motivo', x.motivo_codigo, 'entrevistaId', x.entrevista_id,
          'ocurridoEn', x.ocurrido_en)
          order by x.ocurrido_en, x.id)
        from empleo.postulacion_evento x
        where x.postulacion_id = v_postulacion.id and x.estado = 'activo'), '[]'::jsonb))
    into v_resultado;
  -- Si la persona se retiró, pidió el olvido o bloqueó al negocio mientras se armaba, sus pasos ya dirían cuál de
  -- las tres fue: se responde como si no estuviera. En una sentencia aparte, que ve todo lo que vio la anterior.
  if not exists (select 1 from empleo.postulacion p
                 where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
                   and p.quitada_en is null and not empleo.negocio_bloqueado(p.cuenta_id, v_tenant)) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  perform nucleo.cerrar_puerta();
  return v_resultado;
end
$function$
;

-- Los sellos de control.lectura_del_equipo (BD-09), sin repetir quién: la persona vive solo en cuenta_id, que se vacía pasados los años de la política (R13).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.sellar_lo_anotado()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.now();
    new.creado_por := null;
    new.actualizado_en := new.creado_en;
    new.actualizado_por := null;
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.creado_por := null;
    new.actualizado_en := pg_catalog.now();
    new.actualizado_por := null;
    new.version := old.version + 1;
  end if;
  return new;
end
$function$
;

-- Los sellos de control.version_del_caso (BD-09), sin la hora ni quién: con ellos se podría saber quién reportó (RF-TAL-17).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.sellar_version_del_caso()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  new.creado_en := pg_catalog.date_trunc('day', pg_catalog.now(), 'UTC');
  new.creado_por := null;
  return new;
end
$function$
;

-- Los sellos de control.visita_por_hora (BD-09), sin minutos ni quién: el instante de una visita no se guarda (RF-TAL-24, decisión 1).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.sellar_visita()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if tg_op = 'INSERT' then
    new.creado_en := pg_catalog.date_trunc('hour', pg_catalog.now());
    new.version := 1;
  else
    new.creado_en := old.creado_en;
    new.version := old.version + 1;
  end if;
  new.creado_por := null;
  new.actualizado_en := pg_catalog.date_trunc('hour', pg_catalog.now());
  new.actualizado_por := null;
  return new;
end
$function$
;

-- La persona abierta por el portero silencia (o vuelve a oír) las notificaciones de la conversación de una postulación suya (CV043 si no lo es). El negocio nunca lo sabe. Con el candado tomado, la cuenta tiene que seguir activa (CV058). El mismo op_id repetido devuelve lo mismo; con otros datos, CV051. Devuelve si quedó silenciada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.silenciar_conversacion(p_op_id uuid, p_postulacion uuid, p_silenciada boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_huella text;
  v_hecha jsonb;
begin
  if p_silenciada is null then
    raise exception 'Silenciar pide sí o no' using errcode = '22004';
  end if;
  perform empleo.trabar_persona_viva(v_cuenta);
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion, 'silenciada', p_silenciada));
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'silenciar_conversacion', v_huella);
  if v_hecha is not null then
    return (v_hecha ->> 'silenciada')::boolean;
  end if;
  perform 1 from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  insert into empleo.silencio (id, postulacion_id, cuenta_id, esta_silenciada)
    values (nucleo.uuid_nuevo(), p_postulacion, v_cuenta, p_silenciada)
    on conflict (postulacion_id) do update set esta_silenciada = excluded.esta_silenciada
      where empleo.silencio.cuenta_id = v_cuenta;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'silenciar_conversacion', p_postulacion, v_huella,
    pg_catalog.jsonb_build_object('silenciada', p_silenciada));
  return p_silenciada;
end
$function$
;

-- La situación de una entrevista como la ven la persona y el negocio: una aceptada cuya hora ya pasó se ve realizada, aunque se anote así recién al proponer la siguiente.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.situacion_a_la_vista(p_situacion text, p_inicia_en timestamp with time zone)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select case when p_situacion = 'aceptada' and p_inicia_en <= pg_catalog.now() then 'realizada' else p_situacion end
  $function$
;

-- Si la persona abierta por el portero (parte persona) o el negocio abierto (parte negocio) ya aceptó los términos de su parte en ese país: una versión desde el último cambio de fondo que trae la que rige, por la fecha desde la que rige cada una, hasta la que rige. Una corrección no se vuelve a pedir, una versión futura todavía no cuenta y desactivar una versión ya corregida no deshace su cambio de fondo. Sin una versión que rija, CV070. La usan el freno (empleo.exigir_terminos) y las lecturas de la pantalla; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.terminos_al_dia(p_parte text, p_pais_codigo text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_hasta timestamptz := (empleo.version_de_los_terminos(p_parte, p_pais_codigo)).vigente_desde;
  v_desde timestamptz;
begin
  -- El último cambio de fondo que trae la versión que rige: la suya o una
  -- anterior, esté o no activa. Desactivar la 2 porque la 3 le corrige una
  -- errata no deshace el cambio de fondo de la 2. Siempre hay uno: la 1 lo es.
  select max(v.vigente_desde) into strict v_desde from empleo.terminos_version v
    where v.parte = p_parte and v.pais_codigo = p_pais_codigo and v.es_de_fondo and v.vigente_desde <= v_hasta;
  -- Vale haber aceptado desde ese cambio hasta la que rige. Una posterior a la
  -- que rige se retiró: haberla aceptado no dice nada de esta.
  if p_parte = 'persona' then
    return exists (select 1 from empleo.terminos_aceptados a
                   join empleo.terminos_version v on v.id = a.terminos_version_id
                   where a.cuenta_id = nucleo.cuenta_actual() and a.estado = 'activo'
                     and v.pais_codigo = p_pais_codigo and v.vigente_desde between v_desde and v_hasta);
  end if;
  return exists (select 1 from empleo.terminos_aceptados_por_negocio a
                 join empleo.terminos_version v on v.id = a.terminos_version_id
                 where a.tenant_id = nucleo.tenant_actual() and a.estado = 'activo'
                   and v.pais_codigo = p_pais_codigo and v.vigente_desde between v_desde and v_hasta);
end
$function$
;

-- Para quien puede publicar por el negocio abierto por el portero (CV044 si no): qué versión de los términos rige en la parte del negocio y ese país, y si el negocio ya la tiene aceptada, por quien sea (empleo.estado_de_los_terminos). No dice quién aceptó. Solo lee.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.terminos_de_mi_negocio(p_pais_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.revisar_contexto();
  perform empleo.revisar_permiso('talento.publicar_avisos', null);
  return empleo.estado_de_los_terminos('negocio', p_pais_codigo);
end
$function$
;

-- Lo que se lee de un aviso, para saber si dos textos son el mismo (RF-TAL-17): el puesto, las tareas, el oficio, si pide experiencia y cada opción en su orden, con el sueldo como importe (1300 y 1300.00 son iguales). Deja fuera los ids de las opciones, que guardar cambia, y todo lo demás, como el local. Recibe el contenido de empleo.aviso_version o lo mismo con sus nombres. La llama solo empleo.textos_del_caso.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.texto_comparable(p_contenido jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select pg_catalog.jsonb_build_object(
      'puesto', p_contenido ->> 'puesto', 'tareas', p_contenido ->> 'tareas', 'oficio', p_contenido ->> 'oficio',
      'pideExperiencia', p_contenido -> 'pideExperiencia',
      'opciones', (select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'sueldo', (o ->> 'sueldo')::numeric, 'moneda', o ->> 'moneda', 'unidad', o ->> 'unidad',
          'horasPorSemana', o -> 'horasPorSemana', 'diasPorSemana', o -> 'diasPorSemana',
          'personas', o -> 'personas') order by (o ->> 'orden')::integer)
        from pg_catalog.jsonb_array_elements(p_contenido -> 'opciones') o))
  $function$
;

-- El texto de un mensaje sin espacios a los lados, o 22023 si queda vacío o pasa de 1000 caracteres.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.texto_de_mensaje(p_texto text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_texto text := pg_catalog.btrim(p_texto);
begin
  if v_texto is null or v_texto = '' or pg_catalog.char_length(v_texto) > 1000 then
    raise exception 'Un mensaje lleva de 1 a 1000 caracteres' using errcode = '22023';
  end if;
  return v_texto;
end
$function$
;

-- Los textos del aviso que tocaron los reportes de un caso (RF-TAL-17), tal como salieron: primero los publicados, del más nuevo al más viejo, y después el que aceptó quien postuló y reportó, si es otro. De cada uno, su papel, si es igual al de hoy (p_hoy, como lo arma empleo.leer_caso), el puesto, las tareas, el oficio, si pide experiencia y las opciones, sin sus ids. Nunca el local, el distrito, quién reportó, cuántos ni cuándo. Pide el negocio firmado. La llama solo empleo.leer_caso.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.textos_del_caso(p_negocio uuid, p_aviso uuid, p_revision uuid, p_hoy jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    -- Un mismo texto sale una vez, como publicado si lo estuvo, aunque haya
    -- salido con dos números. La versión de cada reporte guardado sale también de
    -- su fila: uno que llegó mientras se aplicaba esta migración no la anotó.
    with textos as (
      select distinct on (c.comparable) x.papel, v.numero, v.contenido, c.comparable
        from (select y.numero_de_version, y.papel from control.version_del_caso y where y.revision_id = p_revision
              union
              select r.numero_de_version, 'publicada' from control.reporte_de_aviso r where r.revision_id = p_revision) x
        join empleo.aviso_version v
          on v.tenant_id = p_negocio and v.aviso_id = p_aviso and v.numero = x.numero_de_version
        cross join lateral (select empleo.texto_comparable(v.contenido) as comparable) c
       order by c.comparable, (x.papel = 'publicada') desc, v.numero desc
    )
    -- Campo por campo: lo que se sume a la versión, como cuál local, no sale solo.
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'papel', t.papel, 'igualAlDeHoy', t.comparable = empleo.texto_comparable(p_hoy),
        'puesto', t.contenido ->> 'puesto', 'tareas', t.contenido ->> 'tareas',
        'oficio', t.contenido ->> 'oficio', 'pideExperiencia', t.contenido -> 'pideExperiencia',
        'opciones', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
            'orden', o -> 'orden', 'sueldo', o ->> 'sueldo', 'moneda', o ->> 'moneda', 'unidad', o ->> 'unidad',
            'horasPorSemana', o -> 'horasPorSemana', 'diasPorSemana', o -> 'diasPorSemana',
            'personas', o -> 'personas') order by (o ->> 'orden')::integer), '[]'::jsonb)
          from pg_catalog.jsonb_array_elements(t.contenido -> 'opciones') o))
        order by (t.papel = 'publicada') desc, t.numero desc), '[]'::jsonb)
      from textos t
  $function$
;

-- Un tipo de página no tiene dos vigencias activas que se cruzan, y a lo sumo uno vigente es el resto (23P01).
-- dueño: migrador; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.tipo_de_pagina_sin_cruces()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('empleo.tipo_de_pagina'));
  if new.estado = 'activo' and exists (
       select 1 from empleo.tipo_de_pagina t
       where t.estado = 'activo' and (t.codigo, t.vigente_desde) <> (new.codigo, new.vigente_desde)
         and pg_catalog.tstzrange(t.vigente_desde, t.vigente_hasta) && pg_catalog.tstzrange(new.vigente_desde, new.vigente_hasta)
         and (t.codigo = new.codigo or (t.es_el_resto and new.es_el_resto))) then
    raise exception 'El tipo de página % se cruza con otra vigencia: el mismo código, o dos que son el resto', new.codigo
      using errcode = '23P01';
  end if;
  return new;
end
$function$
;

-- Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion), leyendo solo los avisos sin vaciado_en, y marca vaciado_en en el aviso terminado que ya no tiene nada por vaciar, mirando otra vez su fila (R10); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes (contado desde el reporte, si llegó con el caso ya resuelto) y la de lo que solo se contó hace más de dos días (el tope es del día del local, y un día puede durar 25 horas); y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13); y vacía lo que la gente le escribió a Coddvisor (control.mensaje_a_coddvisor), el respondido pasado talento.dias_de_mensajes_respondidos y el que nadie respondió pasado talento.dias_de_mensajes_sin_responder (RF-TAL-47); y vacía el texto de los cambios de nombre o de frase de un negocio resueltos hace más de talento.dias_de_cambios_de_la_ficha, con la huella de haberlos pedido (RF-TAL-54). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos; y vence en Mi gente la pregunta que nadie respondió y el permiso que nadie renovó, vacía la cuenta de quien ya no está y cuya postulación se vació, y a quién se invitó a un aviso que se vacía (RF-TAL-64). Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta; mensajes, las de la séptima; fichas, las de la octava; gente, las de la novena y los llamados a un aviso vaciado) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION empleo.trabajo_anonimizar_vencidos(p_lote integer, p_cursor uuid, p_perfiles boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_ahora timestamptz := pg_catalog.now();
  v_fila record;
  v_cuenta uuid;
  v_postulaciones integer := 0;
  v_vistas integer := 0;
  v_perfiles integer := 0;
  v_reportes integer := 0;
  v_invitaciones integer := 0;
  v_equipo integer := 0;
  v_casos_del_equipo integer;
  v_marcas_del_equipo integer;
  v_mensajes integer := 0;
  v_mensajes_sin_responder integer;
  v_fichas integer := 0;
  v_gente integer := 0;
  v_ids uuid[];
  v_vencidas integer;
  v_leidas integer := 0;
  v_cursor uuid;
  v_hasta timestamptz;
  v_sin_uso_desde timestamptz;
  v_leidas_reportes integer;
  v_cuentas uuid[];
  v_espera text;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  -- Sella como el sistema; la puerta de la clase persona deja ver y vaciar lo de cualquiera.
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');

  -- 1. Las postulaciones de avisos que terminaron (vencieron, o se cerraron
  -- antes) hace más que el plazo de su país vigente hoy, solo de los avisos
  -- que todavía no se vaciaron (vaciado_en vacío, R10 decisión 9). Cuándo se
  -- cerró lo dice cerrado_en, que no cambia mientras siga cerrado: ni retirarlo
  -- ni cerrarlo otra vez alargan lo que se guarda (R34). Vacía si no está
  -- cerrado, y least() no la cuenta.
  -- El plazo más corto de hoy da el rango que sirve con los índices
  -- (aviso_publicado_por_vaciar y aviso_publicado_cerrado, los dos solo con
  -- lo pendiente); después rige el de cada país. Cada rama busca con su
  -- índice: con un «o», PostgreSQL puede recorrer entero el de lo pendiente,
  -- que también tiene todo aviso a la vista.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion'));
  for v_fila in
    select p.id, p.cuenta_id from empleo.aviso_publicado a
      join empleo.postulacion p on p.aviso_publicado_id = a.id and p.situacion <> 'olvidada'
      where a.id in (select v.id from empleo.aviso_publicado v
                      where v.vaciado_en is null and v.vence_en < v_hasta
                     union
                     select c.id from empleo.aviso_publicado c
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
        and least(a.vence_en, a.cerrado_en)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      order by p.id
      limit p_lote
  loop
    -- Primero el candado de la persona, sin esperar; después la fila, sin
    -- esperar. Si la persona hace algo ahora (postular, retirar, olvidarse),
    -- queda para la próxima vuelta y su fila no queda trabada por esta.
    if v_fila.cuenta_id is not null and not pg_catalog.pg_try_advisory_xact_lock(
         pg_catalog.hashtextextended('empleo.persona|' || v_fila.cuenta_id::text, 0)) then
      continue;
    end if;
    perform 1 from empleo.postulacion p where p.id = v_fila.id and p.situacion <> 'olvidada'
      for update skip locked;
    continue when not found;
    -- Y su lugar en Mi gente (RF-TAL-64), también sin esperar: quien borra un local
    -- traba toda su lista en otro orden.
    if exists (select 1 from empleo.mi_gente g where g.postulacion_id = v_fila.id) then
      perform 1 from empleo.mi_gente g where g.postulacion_id = v_fila.id for update skip locked;
      continue when not found;
    end if;
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

  -- 1a. A quién se invitó a esos avisos desde Mi gente (RF-TAL-64), sin esperar a
  -- quien lo tenga: el aviso no se marca vaciado mientras le quede uno, y la próxima
  -- vuelta lo vuelve a mirar.
  v_ids := array(
    select l.id from empleo.llamado l
      join empleo.aviso_publicado a on a.id = l.aviso_publicado_id
      where a.id in (select v.id from empleo.aviso_publicado v
                      where v.vaciado_en is null and v.vence_en < v_hasta
                     union
                     select c.id from empleo.aviso_publicado c
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
        and least(a.vence_en, a.cerrado_en)
            < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
        and l.cuenta_id is not null
      order by l.id
      limit p_lote
      for update of l skip locked);
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null and o.resultado_id = any (v_ids);
  update empleo.llamado l set cuenta_id = null, mi_gente_id = null, situacion = 'olvidada', respondida_en = null, olvidado_en = v_ahora, estado = 'eliminado'
    where l.id = any (v_ids);
  v_gente := pg_catalog.cardinality(v_ids);

  -- 1b. El aviso terminado que ya no tiene nada por vaciar queda marcado, y
  -- las vueltas siguientes no lo vuelven a leer. El plazo de su país y si
  -- le queda algo se miran antes de cortar el lote: lo que todavía no se
  -- puede marcar no lo llena. La condición se mira otra vez en la fila que se
  -- marca: si se volvió a publicar mientras corría la vuelta, ya no está
  -- terminado y no se marca. Lo que otro tiene trabado queda para la próxima
  -- vuelta. El candado es el más débil que deja cambiar la fila (como en la
  -- fase 6): no frena a quien inserta algo que apunta al aviso.
  update empleo.aviso_publicado a set vaciado_en = v_ahora
    where a.id in (
      select x.id from empleo.aviso_publicado x
        where x.id in (select v.id from empleo.aviso_publicado v
                        where v.vaciado_en is null and v.vence_en < v_hasta
                       union
                       select c.id from empleo.aviso_publicado c
                        where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < v_hasta)
          and least(x.vence_en, x.cerrado_en)
              < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
          and not exists (select 1 from empleo.postulacion p
                           where p.aviso_publicado_id = x.id and p.situacion <> 'olvidada')
          and not exists (select 1 from empleo.llamado l where l.aviso_publicado_id = x.id and l.cuenta_id is not null)
        order by x.id
        limit p_lote
        for no key update of x skip locked)
      and a.vaciado_en is null
      and (a.vence_en < v_hasta or a.cerrado_en < v_hasta)
      and least(a.vence_en, a.cerrado_en)
          < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      and not exists (select 1 from empleo.postulacion p
                       where p.aviso_publicado_id = a.id and p.situacion <> 'olvidada')
      and not exists (select 1 from empleo.llamado l where l.aviso_publicado_id = a.id and l.cuenta_id is not null);

  -- 2. Las vistas más viejas que el plazo pierden su postulación: la lectura sigue contada.
  update control.postulacion_vista v set postulacion_id = null
    where v.id in (
      select x.id from control.postulacion_vista x
        join empleo.postulacion p on p.id = x.postulacion_id
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where x.postulacion_id is not null
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          and x.leido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_vistas'))
        order by x.leido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_vistas = row_count;

  -- 3. El perfil sin uso: olvido completo, por el camino de olvidar_persona
  -- (D8), salvo si es integrante activo de un negocio o del equipo de
  -- Coddvisor (RF-TAL-20). Una persona no es de un país: rige el plazo de
  -- todo país. Recorre los perfiles (no todas las cuentas) en orden de
  -- cuenta, desde el cursor. No anota control.olvido: si una copia vieja
  -- vuelve, la próxima vuelta lo vence otra vez. Con p_perfiles en falso
  -- (la corrida ya recorrió todos), no la hace.
  if p_perfiles then
    v_sin_uso_desde := v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(null, 'talento.dias_perfil_sin_uso'));
    v_cuentas := array(select f.cuenta_id from empleo.perfil_postulante f
                         where f.cuenta_id is not null and (p_cursor is null or f.cuenta_id > p_cursor)
                         order by f.cuenta_id
                         limit p_lote);
    v_leidas := coalesce(pg_catalog.cardinality(v_cuentas), 0);
    v_cursor := v_cuentas[v_leidas];
    -- Olvidar a una persona no espera a nadie: si otra operación tiene una
    -- fila suya (una lectura, una sesión, un reporte en revisión), la espera
    -- se corta enseguida y la persona queda para la próxima vuelta. Sin esto,
    -- cada persona así esperaba el lock_timeout del proceso (5 s). Solo en
    -- esta fase; al terminarla vuelve el de antes.
    v_espera := pg_catalog.current_setting('lock_timeout');
    perform pg_catalog.set_config('lock_timeout', '50ms', true);
    for v_cuenta in select u from identidad.ultima_entrada_antes_de(v_sin_uso_desde, v_cuentas) u loop
      continue when not pg_catalog.pg_try_advisory_xact_lock(
        pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
      -- Con su candado (el que toma también la membresía que nace): si se
      -- volvió integrante de un negocio o entró mientras corría la vuelta, ya
      -- no se olvida.
      continue when identidad.es_integrante(v_cuenta);
      continue when not exists (select 1 from identidad.ultima_entrada_antes_de(v_sin_uso_desde, array[v_cuenta]));
      -- Una cuenta del equipo de Coddvisor con su rol vigente no se olvida (CV072): se salta.
      continue when exists (select 1 from control.equipo_coddvisor e
                            where e.cuenta_id = v_cuenta and e.estado = 'activo'
                              and (e.vigente_hasta is null or v_ahora < e.vigente_hasta));
      begin
        -- Sus postulaciones, sin esperar a nadie: si otra operación tiene una
        -- (retirar un aviso, una lectura), la persona queda para la próxima vuelta.
        perform 1 from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update nowait;
        perform empleo.olvidar_persona_de(v_cuenta, false);
        v_perfiles := v_perfiles + 1;
      exception when lock_not_available or deadlock_detected then
        -- El punto de guardado se deshizo: nada de esta persona cambió.
        null;
      end;
      -- Olvidar cierra la puerta al terminar: se vuelve a abrir para la siguiente.
      perform nucleo.abrir_puerta_sin_negocio('empleo.anonimizar_vencidos');
    end loop;
    perform pg_catalog.set_config('lock_timeout', v_espera, true);
  end if;

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió,
  -- o desde el reporte si llegó después: uno sumado a un retiro viejo (R34)
  -- perdería su cuenta el mismo día, y con ella el tope y el op_id repetido.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and greatest(c.resuelto_en, x.reportado_en) < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
        order by x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_reportes = row_count;
  -- Lo que solo se contó con una cuenta: pasados dos días ya no cuenta para su
  -- tope, que es del día del local, y un día de calendario puede durar 25 horas.
  update control.reporte_contado_de_cuenta k set cuenta_id = null
    where k.id in (
      select x.id from control.reporte_contado_de_cuenta x
        where x.cuenta_id is not null and x.reportado_en < v_ahora - interval '2 days'
        order by x.reportado_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_leidas_reportes = row_count;
  v_reportes := v_reportes + v_leidas_reportes;

  -- 5. Las invitaciones que vencieron sin aceptarse: identidad vacía su correo
  -- y el de su alta permitida, sin esperar a nadie (RF-TAL-20). Empleo no
  -- escribe las tablas de identidad: llama su puerta.
  v_invitaciones := identidad.vaciar_invitaciones_vencidas(p_lote);

  -- 6. Lo anotado por el equipo de Coddvisor y quién resolvió cada caso:
  -- pasados los años de la política, la fila sigue y deja de decir quién
  -- (R13, RF-TAL-25). El caso vuelve a sellarse como el sistema, así que su
  -- «actualizado_por» tampoco dice quién.
  v_hasta := v_ahora - pg_catalog.make_interval(years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado'));
  update control.lectura_del_equipo l set cuenta_id = null
    where l.id in (
      select x.id from control.lectura_del_equipo x
        where x.cuenta_id is not null and x.creado_en < v_hasta
        order by x.creado_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_equipo = row_count;
  update control.revision_del_equipo c set resuelto_por = null
    where c.id in (
      select x.id from control.revision_del_equipo x
        where x.resuelto_por is not null and x.resuelto_en < v_hasta
        order by x.resuelto_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_casos_del_equipo = row_count;
  v_equipo := v_equipo + v_casos_del_equipo;
  -- Y quién marcó la dirección de un local (R15): la marca sigue, sin quién.
  update control.direccion_verificada d set verificada_por = null
    where d.id in (
      select x.id from control.direccion_verificada x
        where x.verificada_por is not null and x.verificada_en < v_hasta
        order by x.verificada_en
        limit p_lote
        for no key update of x skip locked);
  get diagnostics v_marcas_del_equipo = row_count;
  v_equipo := v_equipo + v_marcas_del_equipo;

  -- 7. Lo que la gente le escribió a Coddvisor (RF-TAL-47): el respondido,
  -- desde que se respondió; el que nadie respondió, desde que llegó. Cada rama
  -- busca con su índice; el plazo más corto da el rango y después rige el de
  -- su país.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_mensajes_respondidos'));
  update control.mensaje_a_coddvisor m
     set cuenta_id = null, texto = null, vaciado_en = v_ahora, estado = 'eliminado'
   where m.id in (
      select x.id from control.mensaje_a_coddvisor x
        where x.situacion = 'respondido' and x.vaciado_en is null and x.respondido_en < v_hasta
          and x.respondido_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_mensajes_respondidos'))
        order by x.respondido_en
        limit p_lote
        for update of x skip locked);
  get diagnostics v_mensajes = row_count;
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_mensajes_sin_responder'));
  update control.mensaje_a_coddvisor m
     set cuenta_id = null, texto = null, vaciado_en = v_ahora, estado = 'eliminado', situacion = 'cerrado'
   where m.id in (
      select x.id from control.mensaje_a_coddvisor x
        where x.situacion = 'pendiente' and x.enviado_en < v_hasta
          and x.enviado_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_mensajes_sin_responder'))
        order by x.enviado_en, x.id
        limit p_lote
        for update of x skip locked);
  get diagnostics v_mensajes_sin_responder = row_count;
  v_mensajes := v_mensajes + v_mensajes_sin_responder;

  -- 8. El texto de los cambios de nombre o de frase ya resueltos, a su plazo
  -- (RF-TAL-54): queda qué se decidió y cuándo. Y la huella de haberlo pedido, que
  -- confirma ese texto. Las tablas del negocio se tocan con su negocio firmado.
  v_hasta := v_ahora - pg_catalog.make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_cambios_de_la_ficha'));
  for v_fila in
    update control.cambio_de_ficha c
       set nombre = null, frase = null, vaciado_en = v_ahora, estado = 'eliminado'
     where c.id in (
        select x.id from control.cambio_de_ficha x
          where x.situacion <> 'pendiente' and x.vaciado_en is null and x.resuelto_en < v_hasta
            and x.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_de_cambios_de_la_ficha'))
          order by x.resuelto_en
          limit p_lote
          for update of x skip locked)
    returning c.negocio_id, c.resuelto_en
  loop
    v_fichas := v_fichas + 1;
    perform nucleo.firmar_contexto(v_fila.negocio_id, null);
    perform empleo.vaciar_huellas_de_la_ficha(v_fila.resuelto_en);
    perform nucleo.firmar_contexto(null, null);
  end loop;

  -- 9. Mi gente (RF-TAL-64): la pregunta que nadie respondió y el permiso que nadie
  -- renovó pierden el nombre, y sus llamados dejan de valer. Ya no se veían: su fecha
  -- los sacó. A quien la persona está respondiendo o renovando ahora se la salta.
  v_ids := array(select x.id from empleo.mi_gente x
                  where x.situacion = 'preguntada' and x.responder_hasta <= v_ahora
                  order by x.responder_hasta limit p_lote for update skip locked)
        || array(select x.id from empleo.mi_gente x
                  where x.situacion = 'guardada' and x.vence_en <= v_ahora
                  order by x.vence_en limit p_lote for update skip locked);
  update empleo.llamado l set situacion = 'fuera', respondida_en = null, estado = 'eliminado'
    where l.mi_gente_id = any (v_ids) and l.estado = 'activo';
  update empleo.mi_gente g set situacion = 'vencida', nombre = null, puesto = null, terminada_en = v_ahora, estado = 'eliminado'
    where g.id = any (v_ids);
  get diagnostics v_vencidas = row_count;
  v_gente := v_gente + v_vencidas;
  -- Quien ya no está y cuya postulación se vació no tiene por qué seguir ligada a
  -- ese negocio. Mientras la postulación siga, la fila cuida que no se le pregunte otra vez.
  v_ids := array(select x.id from empleo.mi_gente x
                  where x.situacion in ('fuera', 'vencida') and x.postulacion_id is null
                  order by x.id limit p_lote for update skip locked);
  perform empleo.olvidar_de_mi_gente(v_ids);
  v_gente := v_gente + pg_catalog.cardinality(v_ids);

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    'mensajes', v_mensajes,
    'fichas', v_fichas,
    'gente', v_gente,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$
;

-- El trabajo revisar_ruc anota lo que dijo la consulta del RUC de un negocio (RF-TAL-04), sellando como el sistema: si no es más su RUC, otro_ruc y no anota; si el mismo trabajo ya la anotó (se reintentó), repetida; si no, anotada. Una respuesta vieja queda en el registro pero no manda. Si el RUC no está activo y habido, pausa sus avisos públicos en la misma transacción, con el candado del negocio; nunca los reanuda. Solo coddvisor_trabajos sin contexto (CV083).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION empleo.trabajo_anotar_verificacion(p_trabajo_id uuid, p_negocio uuid, p_ruc text, p_situacion text, p_persona_natural boolean, p_fuente text, p_consultado_en timestamp with time zone)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_anotada boolean;
begin
  perform empleo.revisar_trabajo();
  if p_trabajo_id is null or p_negocio is null or p_ruc is null or p_consultado_en is null then
    raise exception 'Anotar una consulta del RUC pide el trabajo, el negocio, el RUC y la hora' using errcode = '22004';
  end if;
  perform nucleo.firmar_contexto(p_negocio, null);
  -- Lo consultado es el RUC de este negocio: si cambió mientras se consultaba, no se anota.
  if not exists (select 1 from nucleo.empresa e
                 where e.tenant_id = p_negocio and e.identificador_tributario = p_ruc and e.estado = 'activo') then
    perform nucleo.firmar_contexto(null, null);
    return 'otro_ruc';
  end if;
  v_anotada := empleo.anotar_verificacion_de(p_negocio, p_situacion, p_persona_natural, p_fuente, p_consultado_en, p_trabajo_id);
  perform nucleo.firmar_contexto(null, null);
  return case when v_anotada then 'anotada' else 'repetida' end;
end
$function$
;

-- Borra el perfil de la dueña de un negocio cuando pasó la fecha que se le dijo (RF-TAL-60, RF-TAL-20), hasta el lote. Antes vuelve a mirar, con la persona trabada: si ya no es dueña principal, tiene una postulación en curso o se la respondieron después de leer el aviso, quita la fecha y no borra. Lo mira también antes de que la fecha llegue. Borra solo el perfil: su cuenta, su negocio y sus postulaciones siguen. A quien está haciendo algo lo deja para la próxima vuelta. Con la regla apagada no hace nada. Devuelve cuántos borró. Solo coddvisor_trabajos sin contexto (CV083).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION empleo.trabajo_borrar_perfiles(p_lote integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid;
  v_fecha timestamptz;
  v_borrados integer := 0;
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  if not empleo.una_cuenta_por_lado() then
    return 0;
  end if;
  perform nucleo.firmar_contexto(null, null);
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_borrar_perfiles');
  -- También las que todavía no llegan: si algo volvió a estar en curso, su fecha
  -- se quita en esta vuelta y no el día en que vencía.
  for v_cuenta, v_fecha in
    select p.cuenta_id, p.se_borra_en from empleo.perfil_postulante p
     where p.se_borra_en is not null and p.cuenta_id is not null
     order by p.se_borra_en
     limit p_lote
  loop
    continue when v_fecha > pg_catalog.now()
      and empleo.en_curso(v_cuenta) = 0 and empleo.borrado_que_vale(v_cuenta, v_fecha);
    -- Si la persona hace algo ahora, queda para la próxima vuelta.
    continue when not pg_catalog.pg_try_advisory_xact_lock(
      pg_catalog.hashtextextended('empleo.persona|' || v_cuenta::text, 0));
    -- Con su candado se vuelve a mirar: si ya no es dueña o tiene algo en curso,
    -- no se borra y el plazo empieza otra vez cuando vuelva a leer el aviso.
    -- La fecha se lee otra vez: pudo cambiar mientras tanto.
    select p.se_borra_en into v_fecha from empleo.perfil_postulante p where p.cuenta_id = v_cuenta;
    continue when v_fecha is null;
    if v_fecha <= pg_catalog.now() and empleo.borrado_que_vale(v_cuenta, v_fecha) and empleo.perfil_por_borrar(v_cuenta) then
      perform empleo.vaciar_perfil_de(v_cuenta);
      -- Repetir un guardado de antes no lo trae de vuelta (CV051).
      update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
        where cuenta_id = v_cuenta and tipo = 'guardar_perfil';
      v_borrados := v_borrados + 1;
    else
      update empleo.perfil_postulante set se_borra_en = null where cuenta_id = v_cuenta;
    end if;
  end loop;
  perform nucleo.cerrar_puerta();
  return v_borrados;
end
$function$
;

-- Los negocios con avisos a la vista y sin vencer, o con alguien en Me interesa que no lo bloqueó (RF-TAL-13), aunque su aviso ya no se vea (RF-TAL-23), cuya última consulta del RUC es más vieja que talento.horas_entre_revisiones_de_ruc de su país, vigente hoy (sin una, CV070): primero el que hace más que no se consulta ni se intenta, hasta el lote (de 1 a 1000). Anota el intento de cada uno en control.intento_de_revisar_ruc: uno que no se puede consultar no tapa a los demás. Solo coddvisor_trabajos sin contexto (CV083).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION empleo.trabajo_negocios_por_revisar(p_lote integer)
 RETURNS SETOF uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_negocios uuid[];
begin
  perform empleo.revisar_trabajo();
  perform empleo.revisar_lote(p_lote);
  perform nucleo.firmar_contexto(null, null);
  -- Quien sigue en Me interesa puede recibir una entrevista y entregar su
  -- celular aunque el aviso ya no se vea: el RUC de ese negocio se sigue
  -- mirando (R8, decisión 6). Una entrevista vigente siempre está en Me interesa.
  -- Quien bloqueó al negocio ya no recibe nada de él: no cuenta, como quien se
  -- retiró. Si contara, el RUC se seguiría mirando solo por un bloqueo, y el
  -- negocio lo notaría en lo que ese RUC le deja hacer (RF-TAL-13). Va escrito
  -- aquí y no con empleo.negocio_bloqueado, que se llamaría una vez por fila en
  -- una consulta de todos los negocios.
  perform nucleo.abrir_puerta_sin_negocio('empleo.trabajo_negocios_por_revisar');
  -- Primero el que hace más que no se consulta ni se intenta: uno que no se
  -- puede consultar queda al final de la fila hasta que le toque otra vez.
  v_negocios := array(
    with vistos as (
      select distinct d.negocio_id, p.pais_codigo
        from empleo.aviso_publicado p
        join control.aviso_publicado_de d on d.aviso_publicado_id = p.id
        where p.situacion = 'visible' and p.vence_en > pg_catalog.now() and p.estado = 'activo'
      union
      select p.negocio_id, a.pais_codigo
        from empleo.postulacion p
        join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
        where p.situacion = 'me_interesa' and p.estado = 'activo'
          and not exists (select 1 from empleo.bloqueo b
                          where b.cuenta_id = p.cuenta_id and b.negocio_id = p.negocio_id and b.estado = 'activo')
    )
    select v.negocio_id from vistos v
      cross join lateral (select max(r.consultado_en) as ultima from control.verificacion_negocio r
                          where r.negocio_id = v.negocio_id and r.estado = 'activo') u
      left join control.intento_de_revisar_ruc i on i.negocio_id = v.negocio_id
      where u.ultima is null
         or u.ultima < pg_catalog.now()
                       - pg_catalog.make_interval(hours => empleo.politica_de_hoy(v.pais_codigo, 'talento.horas_entre_revisiones_de_ruc'))
      order by greatest(u.ultima, i.intentado_en) nulls first, v.negocio_id
      limit p_lote);
  perform nucleo.cerrar_puerta();
  insert into control.intento_de_revisar_ruc (negocio_id, intentado_en)
    select n, pg_catalog.now() from pg_catalog.unnest(v_negocios) n
    on conflict (negocio_id) do update set intentado_en = excluded.intentado_en;
  return query select n from pg_catalog.unnest(v_negocios) with ordinality x(n, o) order by o;
end
$function$
;

-- El país y el RUC de un negocio (vacíos si no tiene empresa activa) y la hora de la base antes de consultarlo, para el trabajo revisar_ruc. Solo coddvisor_trabajos sin contexto (CV083).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_trabajos
CREATE OR REPLACE FUNCTION empleo.trabajo_ruc_de(p_negocio uuid, OUT pais_codigo text, OUT identificador text, OUT consultado_en timestamp with time zone)
 RETURNS record
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.revisar_trabajo();
  -- La empresa es del negocio: se abre solo para leerla, sin cuenta.
  perform nucleo.firmar_contexto(p_negocio, null);
  select e.pais_codigo, e.identificador_tributario into pais_codigo, identificador
    from nucleo.empresa e
    where e.tenant_id = p_negocio and e.estado = 'activo'
    order by e.creado_en, e.id
    limit 1;
  perform nucleo.firmar_contexto(null, null);
  -- La hora de la consulta la da el reloj de la base antes de consultar, el
  -- mismo que compara la anotación: manda la consulta más reciente.
  consultado_en := pg_catalog.clock_timestamp();
end
$function$
;

-- Los trabajos anteriores que se guardan, ya revisados: cada uno con su oficio, su tipo de negocio y su tiempo, de lo activo en sus listas, salvo el que la persona ya tenía tal cual (22023), y sin pasar del tope (CV390) (RF-TAL-53).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.trabajos_elegidos(p_pais_codigo text, p_trabajos jsonb, p_antes jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tope integer;
  -- Lo que no tenía: cada trabajo que ahora aparece más veces que antes.
  v_sumados jsonb;
begin
  if pg_catalog.jsonb_typeof(p_trabajos) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_trabajos) is distinct from 'array' then
    raise exception 'Los trabajos anteriores van en una lista' using errcode = '22023';
  end if;
  -- Solo sus tres códigos: nada más entra, tampoco el nombre del negocio.
  if exists (select 1 from pg_catalog.jsonb_array_elements(p_trabajos) t
              where pg_catalog.jsonb_typeof(t) <> 'object'
                 or t is distinct from pg_catalog.jsonb_build_object('oficio', t ->> 'oficio', 'negocio', t ->> 'negocio',
                      'tiempo', t ->> 'tiempo')
                 or t ->> 'oficio' is null or t ->> 'negocio' is null or t ->> 'tiempo' is null) then
    raise exception 'Un trabajo anterior lleva qué hizo, en qué tipo de negocio y cuánto tiempo' using errcode = '22023';
  end if;
  -- Dos trabajos iguales son dos trabajos: se cuentan, no solo se buscan.
  v_sumados := coalesce((
    select pg_catalog.jsonb_agg(n.trabajo) from (
      select t as trabajo, count(*) as veces from pg_catalog.jsonb_array_elements(p_trabajos) t group by t) n
     where n.veces > (select count(*) from pg_catalog.jsonb_array_elements(coalesce(p_antes, '[]'::jsonb)) a
                       where a = n.trabajo)), '[]'::jsonb);
  if exists (select 1 from pg_catalog.jsonb_array_elements(v_sumados) t
              where not exists (select 1 from empleo.oficio o where o.codigo = t ->> 'oficio' and o.estado = 'activo')) then
    raise exception 'Un oficio no está en el catálogo' using errcode = '22023';
  end if;
  perform empleo.revisar_opciones_del_perfil(p_pais_codigo, 'tipo_de_negocio',
    array(select t ->> 'negocio' from pg_catalog.jsonb_array_elements(v_sumados) t), null);
  perform empleo.revisar_opciones_del_perfil(p_pais_codigo, 'tiempo',
    array(select t ->> 'tiempo' from pg_catalog.jsonb_array_elements(v_sumados) t), null);
  v_tope := empleo.politica_de_hoy(p_pais_codigo, 'talento.trabajos_anteriores_del_perfil');
  if pg_catalog.jsonb_array_length(p_trabajos) > v_tope and v_sumados <> '[]'::jsonb then
    raise exception 'Se pasa del máximo de trabajos anteriores' using errcode = 'CV390',
      detail = 'trabajosAnteriores,' || v_tope::text;
  end if;
  return nullif(p_trabajos, '[]'::jsonb);
end
$function$
;

-- Traba la postulación y después la entrevista de la persona, o CV043 si la entrevista no es suya. Se llama con el candado de la persona tomado.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.trabar_mi_entrevista(p_cuenta uuid, p_entrevista uuid)
 RETURNS empleo.entrevista
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_postulacion_id uuid;
  v_entrevista empleo.entrevista;
begin
  select e.postulacion_id into v_postulacion_id from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = p_cuenta and e.estado = 'activo';
  if not found then
    raise exception 'La entrevista no existe para esta cuenta' using errcode = 'CV043';
  end if;
  -- Primero la postulación, después la entrevista: el orden de toda puerta.
  perform 1 from empleo.postulacion p where p.id = v_postulacion_id and p.cuenta_id = p_cuenta for update;
  select e.* into strict v_entrevista from empleo.entrevista e
    where e.id = p_entrevista and e.cuenta_id = p_cuenta for update;
  return v_entrevista;
end
$function$
;

-- El candado de la persona hasta el final de la transacción: postular, retirar, guardar el perfil y olvidarla van en fila.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.trabar_persona(p_cuenta uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || p_cuenta::text, 0)) $function$
;

-- Toma el candado de la persona y, con él tomado, revisa que su cuenta siga activa (CV058 si se olvidó mientras esperaba). La usan guardar el perfil, postular y retirar.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.trabar_persona_viva(p_cuenta uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  perform empleo.trabar_persona(p_cuenta);
  -- Con el candado tomado se vuelve a leer la cuenta: si olvidar pasó mientras
  -- se esperaba, el portero la abrió antes, pero ya no está viva.
  if not exists (select 1 from control.cuenta c where c.id = p_cuenta and c.estado = 'activo') then
    raise exception 'La cuenta ya no está activa' using errcode = 'CV058';
  end if;
end
$function$
;

-- Traba con «for update» una postulación a un aviso del negocio que sigue a la vista (ni retirada, ni olvidada, ni quitada por la persona de su lista, ni de quien bloqueó al negocio, RF-TAL-13), o CV064; si es de quien actúa (postuló y después se sumó al negocio), CV093; si el equipo retiró el aviso en esa versión o en una posterior, CV174 (RF-TAL-17). El bloqueo se mira antes que el retiro del equipo: si no, al retirar el aviso, quien bloqueó pasaría a CV174 y quien se retiró seguiría en CV064. Se llama con la puerta firmada abierta; la usan solo las puertas del negocio.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.trabar_postulacion_del_negocio(p_tenant uuid, p_postulacion uuid)
 RETURNS empleo.postulacion
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_postulacion empleo.postulacion;
begin
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_postulacion and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.quitada_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = p_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera
  -- retirado (RF-TAL-13): va antes que todo lo demás, para que ninguna puerta
  -- diga de ella algo distinto. En una sentencia aparte, ya con la fila trabada:
  -- si el bloqueo la hizo esperar, aquí ya se ve.
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, p_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  if v_postulacion.cuenta_id = nucleo.cuenta_actual() then
    raise exception 'Un integrante no toca su propia postulación' using errcode = 'CV093';
  end if;
  -- En una sentencia aparte, ya con la fila trabada: si el retiro la hizo
  -- esperar, aquí ya se ve.
  if empleo.retirada_por_el_equipo(p_tenant, v_postulacion.aviso_publicado_id, v_postulacion.numero_de_version_del_aviso) then
    raise exception 'El equipo de Coddvisor retiró este aviso' using errcode = 'CV174';
  end if;
  return v_postulacion;
end
$function$
;

-- Cuándo se corrigió por última vez el identificador del negocio, o -infinity. Una consulta anterior a esa hora era del identificador anterior.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.ultima_correccion_del_identificador(p_negocio uuid)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select coalesce(max(c.corregido_en), '-infinity'::timestamptz)
    from control.correccion_del_identificador c
   where c.negocio_id = p_negocio and c.estado = 'activo'
$function$
;

-- La última entrevista de una postulación, vigente o cancelada, o vacía: la que muestran las listas.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.ultima_entrevista(p_postulacion uuid)
 RETURNS empleo.entrevista
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
    select e.* from empleo.entrevista e
    where e.postulacion_id = p_postulacion and e.estado = 'activo'
    order by (e.situacion in ('propuesta', 'aceptada')) desc, e.propuesta_en desc, e.id desc
    limit 1
  $function$
;

-- Si ya rige que una cuenta sea de un solo lado (RF-TAL-60). Es el interruptor de la ronda R53: se retira cuando la regla lleve un tiempo encendida.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.una_cuenta_por_lado()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select empleo.politica_de_hoy(null, 'talento.una_cuenta_por_lado') = 1 $function$
;

-- Un texto de una línea, como lo va a leer una persona (RF-TAL-54): los saltos valen por un espacio, se quitan los de los lados y también lo que no se ve o da vuelta a las letras. Las uniones de un emoji se quedan.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.una_linea(p_texto text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select pg_catalog.btrim(pg_catalog.regexp_replace(
    pg_catalog.regexp_replace(coalesce(p_texto, ''), '[\t\n\v\f\r\u0085\u2028\u2029]+', ' ', 'g'),
    '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\U0001D173-\U0001D17A\U000E0000-\U000E01EF]+', '', 'g'))
$function$
;

-- Lo que cuelga de un local del negocio abierto, para decirlo antes de borrar su dirección (RF-TAL-16), quitarlo o corregirlo (RF-TAL-32): si el equipo revisó su dirección y sigue valiendo, cuántos avisos abiertos tiene (en revisión, o publicados o pausados sin vencer), cuántas citas en el local no pasaron (las de llamada no cuentan) y cuántas postulaciones en curso ve el negocio. Con identidad.administrar en ese local (CV044, CV043); uno de otro negocio o ya eliminado, CV043. Solo números: ni nombres ni ids. No abre, no anota y no gasta lecturas.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.uso_del_local(p_local uuid)
 RETURNS TABLE(esta_revisado boolean, avisos_abiertos integer, citas_pendientes integer, postulantes_en_curso integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  if p_local is null then
    raise exception 'El uso de un local pide su id' using errcode = '22004';
  end if;
  perform empleo.revisar_permiso('identidad.administrar', p_local);
  -- El de otro negocio y el olvidado: para quien pregunta, no existen.
  if not exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = v_tenant and l.id = p_local and l.estado <> 'eliminado') then
    raise exception 'El local no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform nucleo.abrir_puerta('empleo.uso_del_local');
  return query
    select empleo.motivo_sin_en_local(v_tenant, p_local) is null,
      -- En revisión, o publicado o pausado sin vencer: lo que RF-TAL-32 llama abierto.
      (select count(*)::integer from empleo.aviso a
        where a.tenant_id = v_tenant and a.establecimiento_id = p_local and a.estado = 'activo'
          and (a.situacion = 'en_revision'
               or (a.situacion in ('publicado', 'pausado') and a.vence_en > pg_catalog.now()))),
      -- Las citas en el local que no pasaron. Las de llamada no cuentan: siguen.
      (select count(*)::integer from empleo.entrevista e
        where e.negocio_id = v_tenant and e.establecimiento_id = p_local and e.modalidad = 'en_local'
          and e.estado = 'activo' and e.situacion in ('propuesta', 'aceptada') and e.inicia_en > pg_catalog.now()),
      -- Quien espera respuesta o está en Me interesa, solo lo que ve el negocio.
      (select count(*)::integer from empleo.aviso a
         join empleo.aviso_publicado x on x.id = a.id
         join empleo.postulacion p on p.aviso_publicado_id = a.id and p.negocio_id = v_tenant
        where a.tenant_id = v_tenant and a.establecimiento_id = p_local
          and (p.situacion = 'me_interesa'
               or empleo.postulacion_a_la_vista(p.situacion, p.estado, x.vence_en, x.corregir_hasta, pg_catalog.now()) = 'enviada')
          and empleo.la_ve_el_negocio(v_tenant, p));
  perform nucleo.cerrar_puerta();
end
$function$
;

-- Vacía lo que el negocio abierto escribió de sí mismo (RF-TAL-54): su frase, también en sus avisos, el texto de todo cambio, el que esperaba queda cancelado, y la huella de haberlo pedido. Quedan su nombre, a qué se dedica, el año y cuántas personas, que no son de una persona. La llama borrar la dirección de sus locales (RF-TAL-16), también al volver a olvidar, y anotar que su RUC es de una persona natural. Repetirla da lo mismo. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.vaciar_ficha()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  if v_tenant is null then
    raise exception 'Vaciar la ficha pide un negocio abierto' using errcode = 'CV042';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  update control.cambio_de_ficha
     set situacion = case when situacion = 'pendiente' then 'cancelado' else situacion end,
         resuelto_en = coalesce(resuelto_en, pg_catalog.now()),
         nombre = null, frase = null, vaciado_en = pg_catalog.now(), estado = 'eliminado'
   where negocio_id = v_tenant and vaciado_en is null;
  update empleo.ficha_del_negocio set frase = null where tenant_id = v_tenant;
  perform empleo.poner_ficha_en_avisos();
  perform empleo.vaciar_huellas_de_la_ficha('infinity');
end
$function$
;

-- Vacía la huella de cada vez que el negocio abierto guardó su ficha hasta esa hora (RF-TAL-54). Repetir después ese pedido es CV051. La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.vaciar_huellas_de_la_ficha(p_hasta timestamp with time zone)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  update empleo.operacion o set huella = null
   where o.tenant_id = nucleo.tenant_actual() and o.tipo = 'guardar_ficha' and o.huella is not null
     and o.resultado_id = (select f.id from empleo.ficha_del_negocio f where f.tenant_id = nucleo.tenant_actual())
     and o.creado_en <= p_hasta
$function$
;

-- Vacía el perfil de una cuenta, todas sus columnas, y lo deja eliminado y sin ella. Lo usan olvidar (empleo.olvidar_persona_de) y borrar el de la dueña (empleo.trabajo_borrar_perfiles): una columna nueva del perfil se vacía aquí. Pide la puerta sin negocio abierta (CV099). La aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.vaciar_perfil_de(p_cuenta uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
begin
  if not nucleo.puerta_sin_negocio() then
    raise exception 'Vaciar un perfil pide la puerta sin negocio' using errcode = 'CV099';
  end if;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, pais_codigo = null, division_territorial = null,
      estudios = null, anios_de_experiencia = null, trabajos_anteriores = null, horarios = null, jornadas = null,
      distritos_donde_puede = null, sabe_hacer = null, puede_empezar_desde = null, se_borra_en = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
  return found;
end
$function$
;

-- Vacía una postulación: su copia, su celular y su cuenta (queda olvidada y eliminado, como lo que cuelga de ella, y el aviso deja de contarla), su línea de tiempo, su conversación entera, sus entrevistas, las veces que el negocio vio el celular, su silencio, la postulación del bloqueo hecho desde ella (el bloqueo sigue valiendo para la persona y el negocio), las operaciones guardadas de la persona que apuntan a ella, a sus mensajes o a sus entrevistas (sin cuenta, huella ni resultado) y la huella de los mensajes del negocio en sus operaciones. No toca los libros, ni las lecturas del negocio, ni los reportes o el perfil de la persona. Pide la puerta de la clase persona abierta y la postulación trabada; vuelve al contexto de quien llamó. La llaman empleo.olvidar_persona_de y el trabajo anonimizar_vencidos; la aplicación no la ejecuta. Vacía además lo de Mi gente que nació de ella; quien sigue en la lista solo pierde la postulación (RF-TAL-64).
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.vaciar_postulacion(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_negocio uuid;
  v_gente uuid[];
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = p_id;
  -- Cuándo vio el negocio su celular y si silenció la conversación.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella del
  -- texto: se vacía abriendo el negocio solo para eso, y se vuelve al
  -- contexto de quien llamó. Repetir ese op_id después da CV051.
  select d.negocio_id into v_negocio from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    where p.id = p_id;
  if v_negocio is not null then
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- El bloqueo hecho desde esta postulación pierde la postulación y sigue
  -- valiendo para la persona y el negocio (RF-TAL-13): la cuenta queda en el
  -- bloqueo, no ligada a la postulación vaciada. Olvidar a la persona entera
  -- (olvidar_persona_de) vacía antes la cuenta de sus bloqueos, que ya no
  -- ligan a nadie y conservan su postulación. Las operaciones guardadas
  -- de la persona que apuntan a la postulación, a sus mensajes o a sus
  -- entrevistas se vacían: su cuenta y la huella de lo que escribió la
  -- volvían a ligar a la postulación vaciada (revisión adversaria de R5).
  update empleo.bloqueo set postulacion_id = null where postulacion_id = p_id and cuenta_id is not null;
  -- Mi gente (RF-TAL-64): quien sigue en la lista sigue, con su nombre y su permiso,
  -- y solo pierde la postulación. A quien se le preguntaba, o ya no está, se le
  -- vacía la cuenta: volvería a decir de quién era la postulación.
  update empleo.mi_gente set postulacion_id = null where postulacion_id = p_id and situacion = 'guardada';
  v_gente := array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id is not null order by g.id for update);
  perform empleo.olvidar_de_mi_gente(v_gente);
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      and o.resultado_id = any (array(
            select p_id
            union all
            select m.id from empleo.mensaje m where m.postulacion_id = p_id
            union all
            select e.id from empleo.entrevista e where e.postulacion_id = p_id));
  -- Vaciada u olvidada, la postulación queda eliminado, como lo que cuelga de
  -- ella: una sola forma para los dos caminos, y el aviso deja de contarla
  -- (R10, decisión 14).
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where id = p_id;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where postulacion_id = p_id;
end
$function$
;

-- El equipo de Coddvisor, con la parte «cola» abierta en Talento (CV052), verifica (verdadero) o revoca (falso) la dirección de un local activo de un negocio (CV042 si el local no es de ese negocio o no está activo), tal como está hoy: anexa una marca con la huella de la dirección, quién y cuándo. Verificar pide la huella que el equipo vio en el caso (leer_caso); si la dirección cambió desde entonces, CV173. Una marca que una consulta del RUC posterior dejó sin valor no cuenta como repetida. Nunca la de una persona natural ni la de un RUC sin una consulta que diga activo_y_habido de persona jurídica (CV172). Repetir lo mismo no anexa y devuelve cuándo quedó; revocar sin marca, tampoco (null). Revocar no cancela entrevistas ya propuestas. Devuelve cuándo quedó marcada.
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.verificar_direccion_del_local(p_negocio uuid, p_local uuid, p_verificada boolean, p_huella text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_lugar record;
  v_huella text;
  v_ultima record;
  v_en timestamptz;
begin
  if p_negocio is null or p_local is null or p_verificada is null or (p_verificada and p_huella is null) then
    raise exception 'Verificar pide el negocio, el local, si se verifica y la huella de la dirección vista' using errcode = '22004';
  end if;
  -- Una marca a la vez por local: dos a la vez no anexan lo mismo dos veces.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || p_negocio::text || '|' || p_local::text, 0));
  -- Con el candado tomado, el rol se mira otra vez.
  v_cuenta := empleo.revisar_equipo();
  -- El local, leído con el negocio firmado y sin cuenta, como resolver_revision.
  perform nucleo.firmar_contexto(p_negocio, null);
  select l.direccion, l.distrito, l.division_territorial into v_lugar from nucleo.establecimiento l
    where l.tenant_id = p_negocio and l.id = p_local and l.estado = 'activo';
  if not found then
    raise exception 'El local no existe para ese negocio' using errcode = 'CV042';
  end if;
  v_huella := empleo.huella_de_la_direccion(v_lugar.direccion, v_lugar.distrito, v_lugar.division_territorial);
  perform nucleo.firmar_contexto(null, v_cuenta);
  -- Nunca la dirección de una persona natural, ni la de un RUC sin una consulta
  -- válida (cerrado por defecto: empleo.es_persona_juridica).
  if not empleo.es_persona_juridica(p_negocio) then
    raise exception 'La dirección de una persona natural no se verifica' using errcode = 'CV172';
  end if;
  -- Se verifica la dirección que el equipo vio en el caso: si cambió desde
  -- entonces, no. Revocar no la pide: quitar la marca siempre es lo seguro.
  if p_verificada and p_huella is distinct from v_huella then
    raise exception 'La dirección del local cambió desde que se vio' using errcode = 'CV173';
  end if;
  -- Repetir lo mismo no anexa; revocar lo que nunca se verificó, tampoco. Una
  -- marca que una consulta posterior dejó sin valor (persona natural o sin
  -- situación válida) no es «lo mismo»: verificar de nuevo anexa otra.
  select d.esta_verificada, d.huella_de_la_direccion, d.verificada_en into v_ultima from control.direccion_verificada d
    where d.negocio_id = p_negocio and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if found and v_ultima.esta_verificada = p_verificada and v_ultima.huella_de_la_direccion = v_huella
     and not (p_verificada and exists (
       select 1 from control.verificacion_negocio v
       where v.negocio_id = p_negocio and v.estado = 'activo'
         and (v.es_persona_natural or v.situacion <> 'activo_y_habido')
         and v.consultado_en >= v_ultima.verificada_en)) then
    return v_ultima.verificada_en;
  end if;
  if not found and not p_verificada then
    return null;
  end if;
  v_en := pg_catalog.clock_timestamp();
  insert into control.direccion_verificada (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada,
                                            fuente, verificada_por, verificada_en)
    values (nucleo.uuid_nuevo(), p_negocio, p_local, v_huella, p_verificada, 'equipo', v_cuenta, v_en);
  return v_en;
end
$function$
;

-- La versión de los términos que rige hoy en una parte (persona o negocio) y un país: la activa de fecha más reciente que ya llegó. Sin una, CV070. La usan las puertas de aceptar y el freno; la aplicación no la ejecuta.
-- dueño: migrador; la ejecutan: coddvisor_puertas_empleo
CREATE OR REPLACE FUNCTION empleo.version_de_los_terminos(p_parte text, p_pais_codigo text)
 RETURNS empleo.terminos_version
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_version empleo.terminos_version;
begin
  select v.* into v_version from empleo.terminos_version v
    where v.parte = p_parte and v.pais_codigo = p_pais_codigo and v.estado = 'activo'
      and v.vigente_desde <= pg_catalog.now()
    order by v.vigente_desde desc
    limit 1;
  if not found then
    raise exception 'No hay unos términos vigentes para la parte % en %', p_parte, p_pais_codigo using errcode = 'CV070';
  end if;
  return v_version;
end
$function$
;

-- Lo que ve el negocio antes de cerrar un aviso suyo (CV043 si no lo es), con el permiso de publicar en su local (CV044): cómo está el aviso (situacion, lo que después manda como desde), a cuántas personas les llegaría el cierre si terminó (avisadas, las mismas que cuenta empleo.cerrar_aviso) y hasta cuándo tendría para corregirlo (corregirHasta; vacío si ya no se muestra o ya venció). Cuenta solo las que ve el negocio, para no delatar un bloqueo. No traba ni escribe nada, y no entrega ninguna postulación (RF-TAL-23).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_app
CREATE OR REPLACE FUNCTION empleo.vista_del_cierre(p_aviso_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_publico empleo.aviso_publicado;
  v_ahora timestamptz := pg_catalog.clock_timestamp();
  v_avisadas integer;
begin
  perform empleo.revisar_contexto();
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo';
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  -- Un aviso que nunca se mostró no tiene cara pública: nadie espera.
  select p.* into v_publico from empleo.aviso_publicado p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.id and d.negocio_id = v_tenant
    where p.id = p_aviso_id;
  perform nucleo.abrir_puerta('empleo.vista_del_cierre');
  select pg_catalog.count(*)::integer into v_avisadas
    from empleo.esperan_respuesta(v_tenant, p_aviso_id, v_ahora) e where e.la_ve;
  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object('situacion', v_aviso.situacion, 'avisadas', v_avisadas,
    'corregirHasta', empleo.plazo_para_corregir(v_publico, v_ahora));
end
$function$
;

-- Vuelve a quitar el acceso y a olvidar, después de restaurar una copia de la base, lo que se quitó y se olvidó después de tomarla (RF-TAL-16, RNF-SEG-04). Recibe la lista que vive fuera de la base y la rechaza entera si está mal (CV420). Primero, cada acceso que control.acceso_retirado no tiene, por tipo (entrevistas, postulaciones, bloqueos, avisos, direcciones, membresías y equipo): si la copia todavía lo da, lo quita con el núcleo de su tipo (identidad.quitar_acceso_de, identidad.cerrar_lugar_del_equipo_de, empleo.retirar_postulacion_de, empleo.cancelar_entrevista_de, empleo.bloquear_negocio_de, empleo.retirar_aviso_de o empleo.quitar_la_verificacion_de). Después, cada cuenta y cada local que control.olvido no tiene, con empleo.olvidar_persona_de, que antes cierra el lugar del equipo que la copia le devolvió, y con identidad.olvidar_local_de. Anota cada entrada con su mismo id y el día que trae la lista, la haya aplicado o no. Devuelve, por tipo, cuántas aplicó, cuántas ya estaban, cuántas no existían en la copia y cuántas son del dueño principal de un negocio, a quien no toca. Todo ocurre o nada ocurre, y repetirla no cambia nada. Cada entrada toma hasta cinco candados que duran hasta confirmar, y la tabla de candados tiene un tope para toda la base: una lista larga se pasa por partes de hasta 500 entradas, cada una en su transacción, en ese mismo orden de tipos, con las cuentas y después los locales al final, y dentro de cada tipo por su id. Así todo queda igual; a lo más, un acceso queda anotado dos veces. La ejecuta solo el rol del flujo de restaurar. Saca además de Mi gente a quien salió después de la copia (RF-TAL-64).
-- dueño: coddvisor_puertas_empleo; la ejecutan: coddvisor_olvidos
CREATE OR REPLACE FUNCTION empleo.volver_a_olvidar(p_lista jsonb)
 RETURNS TABLE(tipo text, aplicadas integer, ya_estaban integer, no_existian integer, del_principal integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_lista record;
  v_nuevas uuid[];
  v_entrada record;
  v_lugar uuid;
  v_caso text;
  v_local record;
  v_accesos jsonb := '[]';
  v_ids uuid[] := '{}';
  v_casos text[] := '{}';
begin
  v_lista := empleo.leer_la_lista_de_olvidados(p_lista);
  -- Se anota antes de quitar y de olvidar, con el id y el día de la lista: lo que
  -- quita u olvida ya no lo anota otra vez. Si algo de abajo falla, tampoco queda
  -- anotado. Una entrada que la copia ya tiene pasó antes de la copia: lo que la
  -- copia diga después (volver a invitarla) vale, y no se aplica.
  with anotadas as (
    insert into control.acceso_retirado (id, tipo, resumen, como_quedo, fecha_de_retiro)
      select l.id, l.tipo, l.resumen, l.como_quedo, l.dia
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes),
                        pg_catalog.unnest(v_lista.como_quedaron), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, como_quedo, dia)
       where l.tipo not in ('cuenta', 'local')
       order by l.id
      on conflict (id) do nothing
      returning control.acceso_retirado.id)
  select coalesce(pg_catalog.array_agg(a.id), '{}') into v_nuevas from anotadas a;

  -- Los accesos van antes que los olvidos: a quien se olvidó siendo del equipo,
  -- primero se le cierra el lugar. Con la puerta abierta solo se busca cada fila;
  -- cada núcleo abre después lo suyo.
  perform nucleo.abrir_puerta_sin_negocio('empleo.volver_a_olvidar');
  with
  -- Una vez por tipo, y no una por entrada: cada una mira su tabla entera.
  filas as materialized (
    select t.tipo, x.resumen, x.fila, x.negocio, x.cuenta
      from pg_catalog.unnest(array['membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) as t(tipo)
     cross join lateral empleo.filas_de_la_lista(t.tipo, array(
         select n.resumen
           from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as n(id, tipo, resumen)
          where n.id = any (v_nuevas) and n.tipo = t.tipo)) x)
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', l.id, 'tipo', l.tipo, 'como_quedo', l.como_quedo, 'dia', l.dia,
                    'fila', f.fila, 'negocio', f.negocio, 'cuenta', f.cuenta)
                  -- Por tipo, y no solo por su id, para que aplicarla por partes dé
                  -- lo mismo. Las entrevistas primero: retirar o bloquear da por
                  -- hecha una aceptada cuya hora ya pasó, y esta se había cancelado.
                  -- El aviso, después de lo de cada persona: cancela por Coddvisor
                  -- las que siguen, y la que ella canceló dice que fue ella.
                  order by pg_catalog.array_position(array['entrevista', 'postulacion', 'bloqueo', 'aviso', 'direccion', 'mi_gente', 'membresia', 'equipo'], l.tipo), l.id), '[]')
    into v_accesos
    from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes),
                    pg_catalog.unnest(v_lista.como_quedaron), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, como_quedo, dia)
    left join filas f on f.tipo = l.tipo and f.resumen = l.resumen
   where l.id = any (v_nuevas);
  perform nucleo.cerrar_puerta();
  for v_entrada in
    select a.* from pg_catalog.jsonb_array_elements(v_accesos) with ordinality as j(x, lugar)
      cross join lateral pg_catalog.jsonb_to_record(j.x) as a(id uuid, tipo text, como_quedo text, dia date, fila uuid, negocio uuid, cuenta uuid)
     order by j.lugar
  loop
    v_ids := v_ids || v_entrada.id;
    -- Si la copia todavía da más acceso que el que dice la entrada, se quita con
    -- el núcleo de su tipo. Una postulación sin cuenta ya se olvidó.
    v_casos := v_casos || case
      when v_entrada.fila is null then 'no_existia'
      when v_entrada.tipo = 'membresia' then
        case identidad.quitar_acceso_de(v_entrada.negocio, v_entrada.fila, v_entrada.como_quedo)
          when 'quitado' then 'aplicada' when 'principal' then 'del_principal' else 'ya_estaba' end
      when v_entrada.tipo = 'equipo' then
        case when identidad.cerrar_lugar_del_equipo_de(v_entrada.fila, v_entrada.dia) then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'entrevista' then
        case when empleo.cancelar_entrevista_de(v_entrada.negocio, v_entrada.fila,
                    pg_catalog.replace(v_entrada.como_quedo, 'cancelada_por_', '')) then 'aplicada' else 'ya_estaba' end
      -- Lo de un negocio, que nunca trae cuenta: va antes de la línea de abajo.
      when v_entrada.tipo = 'aviso' then
        case when empleo.retirar_aviso_de(v_entrada.negocio, v_entrada.fila, null, 'retirado_al_restaurar') then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'direccion' then
        case when empleo.quitar_la_verificacion_de(v_entrada.negocio, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      when v_entrada.cuenta is null then 'ya_estaba'
      when v_entrada.tipo = 'postulacion' then
        case when (empleo.retirar_postulacion_de(v_entrada.cuenta, v_entrada.fila, null)).hecha then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'bloqueo' then
        case when empleo.bloquear_negocio_de(v_entrada.cuenta, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      when v_entrada.tipo = 'mi_gente' then
        case when empleo.sacar_de_mi_gente_a(v_entrada.cuenta, v_entrada.fila) then 'aplicada' else 'ya_estaba' end
      end;
  end loop;

  with anotadas as (
    insert into control.olvido (id, tipo, resumen, olvidado_en)
      select l.id, l.tipo, l.resumen, l.dia::timestamp at time zone 'UTC'
        from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, dia)
       where l.tipo in ('cuenta', 'local')
       order by l.id
      on conflict (resumen) do nothing
      returning control.olvido.id)
  select coalesce(pg_catalog.array_agg(a.id), '{}') into v_nuevas from anotadas a;

  for v_entrada in
    select l.id, l.dia, c.id as cuenta
      from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes), pg_catalog.unnest(v_lista.dias)) as l(id, tipo, resumen, dia)
      left join (select x.id, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(x.id::text, 'UTF8')), 'hex') as resumen
                   from control.cuenta x) c on c.resumen = l.resumen
     where l.id = any (v_nuevas) and l.tipo = 'cuenta'
     order by l.id
  loop
    if v_entrada.cuenta is null then
      v_caso := 'no_existia';
    else
      -- Ya estaba, si no le queda nada en Talento y su cuenta está vacía o es de
      -- quien es o fue integrante de un negocio, que la conserva.
      perform nucleo.abrir_puerta_sin_negocio('empleo.volver_a_olvidar');
      v_caso := case
        when empleo.queda_algo_de(v_entrada.cuenta, 'ffffffff-ffff-ffff-ffff-ffffffffffff') then 'aplicada'
        when exists (select 1 from control.cuenta c where c.id = v_entrada.cuenta and c.estado <> 'eliminado')
             and not exists (select 1 from control.membresia_de_cuenta m where m.cuenta_id = v_entrada.cuenta
                               and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then 'aplicada'
        else 'ya_estaba' end;
      perform nucleo.cerrar_puerta();
      -- Un lugar del equipo vigente en la copia ya se había cerrado antes de
      -- olvidarla (CV072): se cierra el día en que lo pidió, o antes de hoy.
      for v_lugar in
        select e.id from control.equipo_coddvisor e
         where e.cuenta_id = v_entrada.cuenta and e.estado = 'activo'
           and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)
         order by e.id
      loop
        perform identidad.cerrar_lugar_del_equipo_de(v_lugar,
          least(v_entrada.dia, (pg_catalog.now() at time zone 'UTC')::date));
      end loop;
      perform empleo.olvidar_persona_de(v_entrada.cuenta, false);
    end if;
    v_ids := v_ids || v_entrada.id;
    v_casos := v_casos || v_caso;
  end loop;

  -- El local, con lo que Talento hace al olvidarlo: cierra sus avisos, cancela
  -- sus citas y vacía lo suyo (empleo.al_olvidar_un_local).
  -- No se traban todos antes, por id, como pide identidad.olvidar_local_de a
  -- quien olvida varios: Talento está cerrado. Si aun así se cruza con otro que
  -- traba los mismos avisos (la carga del padrón entra directo a la base), falla
  -- una de las dos y se repite: esto ocurre entero o no ocurre.
  for v_local in
    select n.id, x.negocio, x.local_id
      from (select l.id, l.resumen
              from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)
             where l.id = any (v_nuevas) and l.tipo = 'local') n
      left join empleo.locales_de_la_lista(array(
          select l.resumen
            from rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos), pg_catalog.unnest(v_lista.resumenes)) as l(id, tipo, resumen)
           where l.id = any (v_nuevas) and l.tipo = 'local')) x on x.resumen = n.resumen
     order by n.id
  loop
    v_ids := v_ids || v_local.id;
    v_casos := v_casos || case
      when v_local.local_id is null then 'no_existia'
      when identidad.olvidar_local_de(v_local.negocio, v_local.local_id) then 'aplicada'
      else 'ya_estaba' end;
  end loop;

  return query
    select t.tipo,
           pg_catalog.count(*) filter (where h.caso = 'aplicada')::integer,
           pg_catalog.count(*) filter (where l.id is not null and coalesce(h.caso, 'ya_estaba') = 'ya_estaba')::integer,
           pg_catalog.count(*) filter (where h.caso = 'no_existia')::integer,
           pg_catalog.count(*) filter (where h.caso = 'del_principal')::integer
      from pg_catalog.unnest(array['cuenta', 'local', 'membresia', 'equipo', 'postulacion', 'entrevista', 'bloqueo', 'aviso', 'direccion', 'mi_gente']) with ordinality as t(tipo, orden)
      left join rows from (pg_catalog.unnest(v_lista.ids), pg_catalog.unnest(v_lista.tipos)) as l(id, tipo) on l.tipo = t.tipo
      left join rows from (pg_catalog.unnest(v_ids), pg_catalog.unnest(v_casos)) as h(id, caso) on h.id = l.id
     group by t.tipo, t.orden
     order by t.orden;
end
$function$
;

-- La zona horaria del local de un aviso, leída abriendo su negocio solo dentro de la llamada. De ella sale la fecha de la edad y de la política. La llama solo empleo.postular; la aplicación no la ejecuta.
-- dueño: coddvisor_puertas_empleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION empleo.zona_del_aviso(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_tenant_previo uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_zona text;
begin
  perform nucleo.firmar_contexto(p_negocio, p_cuenta);
  select l.zona_horaria into v_zona
    from empleo.aviso a join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where a.tenant_id = p_negocio and a.id = p_aviso;
  perform nucleo.firmar_contexto(p_tenant_previo, p_cuenta);
  if v_zona is null then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  return v_zona;
end
$function$
;
