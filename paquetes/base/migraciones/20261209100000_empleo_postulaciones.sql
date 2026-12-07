-- El módulo empleo, segunda parte (ola 5, rebanada R3): el perfil de quien
-- busca trabajo, postular, mis postulaciones y retirar, lo que el negocio lee
-- y responde, y olvidarme. Solo agrega. Lo explica arquitectura/modulos/empleo.md;
-- lo que pide, RF-TAL-08, 09, 10, 12, 15 y 16.
-- Errores propios nuevos:
--   CV058  una puerta de la persona sin una cuenta abierta por el portero
--   CV059  la persona no cumple la edad mínima para postular
--   CV060  la persona ya postuló a ese aviso (también si se retiró)
--   CV061  la persona tiene su cupo de postulaciones lleno (el detalle dice cuándo se libera)
--   CV062  la versión del aviso o la del consentimiento no es la vigente
--   CV063  el perfil de la persona no está completo
--   CV064  la postulación no existe para este negocio
--   CV065  el paso no está en el catálogo de transiciones
--   CV066  el motivo falta, no está en la lista o el aviso no lo respalda
--   CV067  la postulación cambió desde que se leyó: otra persona del equipo ya respondió
--   CV068  el negocio no tiene lecturas del día para todas las que pide
--   CV069  el negocio responde una postulación que no leyó
--   CV070  la política de Talento no tiene un valor vigente
--   CV071  un integrante activo del negocio postula a un aviso de ese negocio
--   CV072  una cuenta del equipo de Coddvisor vigente pide olvidarse: primero se cierra su rol
-- Usa también CV043, CV044, CV051, CV055 y CV057 (20261208100000_empleo_avisos.sql).
-- Las puertas definer filtran por la cuenta o por el negocio en cada consulta,
-- además de la seguridad por fila. Las que leen lo de una persona por un
-- negocio, u olvidan a la persona, abren la puerta firmada mientras corren
-- (20261209090000_clase_persona.sql) y la cierran antes de devolver.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- Los catálogos. Iguales en todo negocio; sus textos, en el catálogo de textos.
-- ---------------------------------------------------------------------------
create table empleo.politica (
  id uuid not null,
  pais_codigo text constraint politica_pais_valido check (pais_codigo is null or pais_codigo ~ '^[A-Z]{2}$'),
  clave text not null constraint politica_clave_valida check (clave ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$'),
  vigente_desde date not null,
  valor integer not null constraint politica_valor_no_negativo check (valor >= 0),
  fuente text not null constraint politica_fuente_presente check (pg_catalog.btrim(fuente) <> ''),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint politica_pkey primary key (id)
);
comment on table empleo.politica is 'La política de Coddvisor Talento, con fecha: el cupo de la persona, los días que una postulación espera respuesta y la edad mínima propia. No es una ley: la cambia una migración que aprueba un administrador del repositorio. Una fila de un país manda sobre la de todo país.';
comment on column empleo.politica.id is 'UUIDv7.';
comment on column empleo.politica.pais_codigo is 'El país donde rige, en ISO 3166-1 de dos letras. Vacío: rige en todo país que no tenga la suya.';
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta o talento.edad_minima.';
comment on column empleo.politica.vigente_desde is 'Primer día en que rige. Rige hasta el día anterior a la fila siguiente de la misma clave y país.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días o cuántos años.';
comment on column empleo.politica.fuente is 'De dónde sale: la decisión o el documento que lo fija.';
comment on column empleo.politica.creado_en is 'Cuándo se cargó la fila.';

create table empleo.transicion (
  desde text not null,
  hacia text not null,
  quien text not null constraint transicion_quien_valido check (quien in ('persona', 'negocio')),
  requiere_motivo boolean not null default false,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint transicion_pkey primary key (desde, hacia, quien)
);
comment on table empleo.transicion is 'Los pasos permitidos de una postulación, y quién puede darlos (RF-TAL-12). Se cambia cambiando el requerimiento.';
comment on column empleo.transicion.desde is 'La situación de la postulación antes del paso.';
comment on column empleo.transicion.hacia is 'La situación después del paso.';
comment on column empleo.transicion.quien is 'Quién lo da: persona o negocio.';
comment on column empleo.transicion.requiere_motivo is 'Si el paso lleva un motivo de la lista cerrada (Esta vez no). Sin él, no lleva ninguno.';
comment on column empleo.transicion.creado_en is 'Cuándo entró al catálogo.';

create table empleo.motivo_de_respuesta (
  codigo text not null constraint motivo_de_respuesta_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  requiere_del_aviso text constraint motivo_de_respuesta_requiere_valido check (requiere_del_aviso in ('pide_experiencia')),
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint motivo_de_respuesta_pkey primary key (codigo)
);
comment on table empleo.motivo_de_respuesta is 'La lista cerrada de motivos de Esta vez no (RF-TAL-12). Los ven solo la persona y ese negocio.';
comment on column empleo.motivo_de_respuesta.codigo is 'El código estable del motivo.';
comment on column empleo.motivo_de_respuesta.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo lee la persona, con un paso que puede dar.';
comment on column empleo.motivo_de_respuesta.requiere_del_aviso is 'Lo que la versión del aviso que aceptó la persona debe decir para que el motivo valga: pide_experiencia. Vacío: vale siempre.';
comment on column empleo.motivo_de_respuesta.orden is 'En qué orden se muestran.';
comment on column empleo.motivo_de_respuesta.creado_en is 'Cuándo entró al catálogo.';

create table empleo.consentimiento_version (
  numero integer not null constraint consentimiento_version_numero_valido check (numero >= 1),
  clave_de_texto text not null,
  vigente_desde timestamptz not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint consentimiento_version_pkey primary key (numero)
);
comment on table empleo.consentimiento_version is 'Cada versión del texto de consentimiento que acepta la persona al postular. Rige la de número más alto ya vigente.';
comment on column empleo.consentimiento_version.numero is 'El número de la versión, desde 1.';
comment on column empleo.consentimiento_version.clave_de_texto is 'La clave del texto en el catálogo de textos.';
comment on column empleo.consentimiento_version.vigente_desde is 'Desde cuándo se pide.';
comment on column empleo.consentimiento_version.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- Lo de la persona (clase persona)
-- ---------------------------------------------------------------------------
create table empleo.perfil_postulante (
  id uuid not null,
  cuenta_id uuid,
  nombre text constraint perfil_postulante_nombre_valido check (nombre is null or (pg_catalog.btrim(nombre) <> '' and pg_catalog.char_length(nombre) <= 120)),
  fecha_nacimiento date constraint perfil_postulante_fecha_nacimiento_valida check (fecha_nacimiento is null or fecha_nacimiento > '1900-01-01'),
  distrito text constraint perfil_postulante_distrito_valido check (distrito is null or (pg_catalog.btrim(distrito) <> '' and pg_catalog.char_length(distrito) <= 120)),
  celular text constraint perfil_postulante_celular_valido check (celular is null or celular ~ '^\+?[0-9]{6,15}$'),
  presentacion text constraint perfil_postulante_presentacion_largo check (presentacion is null or pg_catalog.char_length(presentacion) <= 500),
  oficios text[] constraint perfil_postulante_oficios_largo check (oficios is null or pg_catalog.cardinality(oficios) <= 10),
  experiencia text constraint perfil_postulante_experiencia_largo check (experiencia is null or pg_catalog.char_length(experiencia) <= 500),
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint perfil_postulante_pkey primary key (id),
  constraint perfil_postulante_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint perfil_postulante_olvido check (olvidado_en is null or (cuenta_id is null and nombre is null and fecha_nacimiento is null
    and distrito is null and celular is null and presentacion is null and oficios is null and experiencia is null))
);
comment on table empleo.perfil_postulante is 'El perfil rápido de quien busca trabajo: uno por cuenta. Ningún negocio lo lee: ve solo la copia que la persona envió al postular (RF-TAL-10).';
comment on column empleo.perfil_postulante.id is 'UUIDv7.';
comment on column empleo.perfil_postulante.cuenta_id is 'La cuenta de la persona. Vacía al olvidarla.';
comment on column empleo.perfil_postulante.nombre is '[personal] El nombre con que se presenta.';
comment on column empleo.perfil_postulante.fecha_nacimiento is '[personal] Su fecha de nacimiento: de ella sale si cumple la edad mínima. Nunca se copia ni la ve un negocio.';
comment on column empleo.perfil_postulante.distrito is '[personal] El distrito donde vive, por nombre.';
comment on column empleo.perfil_postulante.celular is '[personal] Su celular. Un negocio lo ve solo con la entrevista aceptada (RF-TAL-11).';
comment on column empleo.perfil_postulante.presentacion is '[personal] Lo que cuenta de sí, hasta 500 caracteres.';
comment on column empleo.perfil_postulante.oficios is 'Los oficios que busca, del catálogo empleo.oficio.';
comment on column empleo.perfil_postulante.experiencia is '[personal] Su experiencia, como la escribe, hasta 500 caracteres.';
comment on column empleo.perfil_postulante.olvidado_en is 'Cuándo se olvidó a la persona. Desde entonces el perfil queda vacío.';
comment on column empleo.perfil_postulante.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.perfil_postulante.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.perfil_postulante.version is 'Sube en cada cambio. La pone la base: guardar pide la que se vio.';
alter table empleo.perfil_postulante alter column nombre set statistics 0;
alter table empleo.perfil_postulante alter column fecha_nacimiento set statistics 0;
alter table empleo.perfil_postulante alter column distrito set statistics 0;
alter table empleo.perfil_postulante alter column celular set statistics 0;
alter table empleo.perfil_postulante alter column presentacion set statistics 0;
alter table empleo.perfil_postulante alter column experiencia set statistics 0;

create table empleo.postulacion (
  id uuid not null,
  cuenta_id uuid,
  aviso_publicado_id uuid not null,
  opcion_publicada_id uuid not null,
  numero_de_version_del_aviso integer not null,
  consentimiento_version integer not null,
  copia jsonb,
  celular_enviado text,
  cumple_la_edad boolean not null,
  situacion text not null default 'enviada'
    constraint postulacion_situacion_valida
    check (situacion in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada')),
  motivo_codigo text,
  vista_primera_en timestamptz,
  respondida_en timestamptz,
  enviada_en timestamptz not null,
  vence_en timestamptz not null,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint postulacion_pkey primary key (id),
  constraint postulacion_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint postulacion_aviso_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict,
  constraint postulacion_opcion_fkey foreign key (opcion_publicada_id) references empleo.opcion_publicada (id) on delete restrict,
  constraint postulacion_consentimiento_fkey foreign key (consentimiento_version) references empleo.consentimiento_version (numero) on delete restrict,
  constraint postulacion_motivo_fkey foreign key (motivo_codigo) references empleo.motivo_de_respuesta (codigo) on delete restrict,
  constraint postulacion_vencimiento check (vence_en > enviada_en),
  constraint postulacion_vacia_al_salir check (situacion not in ('retirada', 'olvidada') or (copia is null and celular_enviado is null)),
  constraint postulacion_olvido check ((situacion = 'olvidada') = (olvidado_en is not null) and (olvidado_en is null or cuenta_id is null))
);
comment on table empleo.postulacion is 'Una por aviso público y cuenta: la copia de lo que la persona envió, la versión del aviso y la del consentimiento que aceptó, en qué va y hasta cuándo ocupa cupo. Apunta al aviso público, no al del negocio. El negocio la lee solo por empleo.leer_postulaciones.';
comment on column empleo.postulacion.id is 'UUIDv7. Es el número que ve el negocio, nunca el de la cuenta.';
comment on column empleo.postulacion.cuenta_id is 'La cuenta de quien postuló. Vacía al olvidarla.';
comment on column empleo.postulacion.aviso_publicado_id is 'El aviso público al que postuló.';
comment on column empleo.postulacion.opcion_publicada_id is 'La opción del aviso que eligió.';
comment on column empleo.postulacion.numero_de_version_del_aviso is 'La versión publicada del aviso que aceptó (empleo.aviso_version.numero).';
comment on column empleo.postulacion.consentimiento_version is 'La versión del texto de consentimiento que aceptó.';
comment on column empleo.postulacion.copia is '[personal] La copia de lo que envió: nombre, distrito, oficios, experiencia y presentación. Nunca la fecha de nacimiento. Se vacía al retirarse o al olvidarla.';
comment on column empleo.postulacion.celular_enviado is '[personal] El celular que envió. Ninguna puerta lo entrega antes de una entrevista aceptada (RF-TAL-11). Se vacía al retirarse o al olvidarla.';
comment on column empleo.postulacion.cumple_la_edad is 'Si cumplía la edad mínima al postular. Lo que ve el negocio, en lugar de la fecha de nacimiento.';
comment on column empleo.postulacion.situacion is 'enviada, me_interesa, para_la_proxima, esta_vez_no, retirada u olvidada. Cambia solo por empleo.transicion. Su ciclo de vida, aparte de estado.';
comment on column empleo.postulacion.motivo_codigo is 'El motivo de Esta vez no, de la lista cerrada. Lo ven solo la persona y ese negocio.';
comment on column empleo.postulacion.vista_primera_en is 'Cuándo la leyó el negocio por primera vez.';
comment on column empleo.postulacion.respondida_en is 'Cuándo respondió el negocio por última vez.';
comment on column empleo.postulacion.enviada_en is 'Cuándo postuló.';
comment on column empleo.postulacion.vence_en is 'Hasta cuándo ocupa cupo sin respuesta: enviada_en más los días de la política vigente al postular. Lo vencido deja de contar al leer, sin un trabajo que pueda fallar (RF-TAL-15).';
comment on column empleo.postulacion.olvidado_en is 'Cuándo se olvidó a la persona.';
comment on column empleo.postulacion.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.postulacion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.postulacion.version is 'Sube en cada cambio. La pone la base: responder pide la que se leyó.';
alter table empleo.postulacion alter column copia set statistics 0;
alter table empleo.postulacion alter column celular_enviado set statistics 0;

create table empleo.postulacion_evento (
  id uuid not null,
  postulacion_id uuid not null,
  cuenta_id uuid,
  hacia text not null,
  motivo_codigo text,
  quien text not null constraint postulacion_evento_quien_valido check (quien in ('persona', 'negocio')),
  ocurrido_en timestamptz not null,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint postulacion_evento_pkey primary key (id),
  constraint postulacion_evento_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint postulacion_evento_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint postulacion_evento_motivo_fkey foreign key (motivo_codigo) references empleo.motivo_de_respuesta (codigo) on delete restrict
);
comment on table empleo.postulacion_evento is 'La línea de tiempo de cada postulación: cada paso, quién lo dio y cuándo. No es un libro: se vacía al olvidar a la persona.';
comment on column empleo.postulacion_evento.id is 'UUIDv7.';
comment on column empleo.postulacion_evento.postulacion_id is 'La postulación.';
comment on column empleo.postulacion_evento.cuenta_id is 'La cuenta de quien postuló (no la de quien dio el paso): así la persona ve su línea de tiempo. Vacía al olvidarla.';
comment on column empleo.postulacion_evento.hacia is 'La situación a la que llegó.';
comment on column empleo.postulacion_evento.motivo_codigo is 'El motivo, si el paso lo lleva.';
comment on column empleo.postulacion_evento.quien is 'Quién dio el paso: persona o negocio. Nunca qué integrante.';
comment on column empleo.postulacion_evento.ocurrido_en is 'Cuándo se dio el paso.';
comment on column empleo.postulacion_evento.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.postulacion_evento.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.postulacion_evento.version is 'Sube en cada cambio. La pone la base.';

create table empleo.operacion_de_persona (
  id uuid not null,
  cuenta_id uuid,
  op_id uuid not null,
  tipo text not null constraint operacion_de_persona_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  resultado_id uuid not null,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  version integer not null,
  constraint operacion_de_persona_pkey primary key (id),
  constraint operacion_de_persona_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict
);
comment on table empleo.operacion_de_persona is 'Las operaciones ya hechas por la persona, por su op_id: repetir una devuelve lo mismo. Guarda solo el identificador del resultado. Se vacía al olvidarla.';
comment on column empleo.operacion_de_persona.id is 'UUIDv7.';
comment on column empleo.operacion_de_persona.cuenta_id is 'La cuenta. Vacía al olvidarla.';
comment on column empleo.operacion_de_persona.op_id is 'El número de la operación, que manda el cliente.';
comment on column empleo.operacion_de_persona.tipo is 'Qué operación fue: guardar_perfil, postular o retirar_postulacion.';
comment on column empleo.operacion_de_persona.resultado_id is 'El identificador de lo que resultó (el perfil o la postulación).';
comment on column empleo.operacion_de_persona.creado_en is 'Cuándo se hizo. Lo pone la base.';
comment on column empleo.operacion_de_persona.actualizado_en is 'Cuándo cambió. Lo pone la base.';
comment on column empleo.operacion_de_persona.version is 'Sube en cada cambio. La pone la base.';

-- ---------------------------------------------------------------------------
-- El plano de control: las vistas del negocio, la lista de olvidados y el
-- índice de membresías de cada cuenta. La aplicación no las lee.
-- ---------------------------------------------------------------------------
create table control.postulacion_vista (
  id uuid not null,
  negocio_id uuid not null,
  postulacion_id uuid,
  membresia_id uuid not null,
  leido_en timestamptz not null,
  fecha_local date not null,
  gasta_cupo boolean not null,
  puerta text not null constraint postulacion_vista_puerta_valida check (puerta in ('leer_postulaciones')),
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint postulacion_vista_pkey primary key (id),
  constraint postulacion_vista_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint postulacion_vista_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint postulacion_vista_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint postulacion_vista_postulacion_fkey foreign key (postulacion_id) references empleo.postulacion (id) on delete restrict,
  constraint postulacion_vista_membresia_fkey foreign key (negocio_id, membresia_id) references identidad.membresia (tenant_id, id) on delete restrict
);
comment on table control.postulacion_vista is 'Cada lectura de una postulación por un negocio: quién, cuándo, por qué puerta y si gastó una lectura del día (RF-TAL-10). La escribe la puerta antes de entregar. Se anexa, y lo único que se edita es vaciar la postulación al olvidar a la persona: la lectura sigue contada. Lleva sus sellos (BD-09).';
comment on column control.postulacion_vista.id is 'UUIDv7.';
comment on column control.postulacion_vista.negocio_id is 'El negocio que leyó. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.postulacion_vista.postulacion_id is 'La postulación leída. Vacía al olvidar a la persona.';
comment on column control.postulacion_vista.membresia_id is 'La membresía del integrante que leyó.';
comment on column control.postulacion_vista.leido_en is 'Cuándo leyó.';
comment on column control.postulacion_vista.fecha_local is 'El día de la lectura en el huso horario del local del aviso: el de las lecturas del día.';
comment on column control.postulacion_vista.gasta_cupo is 'Si gastó una lectura del día. Releer la misma postulación el mismo día no gasta otra.';
comment on column control.postulacion_vista.puerta is 'Por qué puerta leyó: leer_postulaciones.';
comment on column control.postulacion_vista.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.postulacion_vista.creado_por is 'Quién la anotó: la cuenta abierta por el portero. Lo pone la base.';
comment on column control.postulacion_vista.actualizado_en is 'Cuándo cambió por última vez (al olvidar a la persona). Lo pone la base.';
comment on column control.postulacion_vista.actualizado_por is 'Quién la cambió por última vez: la cuenta abierta por el portero. Lo pone la base.';
comment on column control.postulacion_vista.version is 'Sube en cada cambio. La pone la base.';

create table control.olvido (
  id uuid not null,
  resumen text not null constraint olvido_es_resumen check (resumen ~ '^[0-9a-f]{64}$'),
  olvidado_en timestamptz not null default pg_catalog.now(),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint olvido_pkey primary key (id),
  constraint olvido_resumen_key unique (resumen)
);
comment on table control.olvido is 'Cada persona olvidada, solo por el resumen (SHA-256) del id de su cuenta, para volver a olvidarla después de restaurar una copia (RF-TAL-16). Se guarda también fuera de la base. Solo se anexa.';
comment on column control.olvido.id is 'UUIDv7.';
comment on column control.olvido.resumen is 'SHA-256 en hexadecimal del id de la cuenta olvidada.';
comment on column control.olvido.olvidado_en is 'Cuándo se olvidó por primera vez.';
comment on column control.olvido.creado_en is 'Cuándo se anotó.';

create table control.membresia_de_cuenta (
  negocio_id uuid not null,
  membresia_id uuid not null,
  cuenta_id uuid not null,
  situacion_de_la_membresia text not null,
  estado_de_la_membresia text not null,
  creado_en timestamptz not null default pg_catalog.now(),
  creado_por uuid,
  actualizado_en timestamptz not null default pg_catalog.now(),
  actualizado_por uuid,
  version integer not null default 1,
  constraint membresia_de_cuenta_pkey primary key (negocio_id, membresia_id),
  constraint membresia_de_cuenta_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint membresia_de_cuenta_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint membresia_de_cuenta_membresia_fkey foreign key (negocio_id, membresia_id) references identidad.membresia (tenant_id, id) on delete restrict,
  constraint membresia_de_cuenta_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict
);
comment on table control.membresia_de_cuenta is 'El índice de en qué negocios tiene membresía cada cuenta, copia de identidad.membresia que escribe su disparador en la misma transacción. Existe porque identidad.membresia esconde, por la seguridad por fila, las membresías de otros negocios: así una puerta sabe si una cuenta es integrante sin abrir cada negocio.';
comment on column control.membresia_de_cuenta.negocio_id is 'El negocio. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.membresia_de_cuenta.membresia_id is 'La membresía.';
comment on column control.membresia_de_cuenta.cuenta_id is 'La cuenta.';
comment on column control.membresia_de_cuenta.situacion_de_la_membresia is 'Copia de identidad.membresia.situacion.';
comment on column control.membresia_de_cuenta.estado_de_la_membresia is 'Copia de identidad.membresia.estado.';
comment on column control.membresia_de_cuenta.creado_en is 'Cuándo se copió por primera vez. Lo pone la base.';
comment on column control.membresia_de_cuenta.creado_por is 'Quién creó la membresía, si actuó una cuenta abierta por el portero. Lo pone la base.';
comment on column control.membresia_de_cuenta.actualizado_en is 'Cuándo se copió por última vez. Lo pone la base.';
comment on column control.membresia_de_cuenta.actualizado_por is 'Quién cambió la membresía por última vez, si actuó una cuenta abierta por el portero. Lo pone la base.';
comment on column control.membresia_de_cuenta.version is 'Sube en cada cambio. La pone la base.';

select nucleo.preparar_tabla('empleo.politica', 'catalogo');
select nucleo.preparar_tabla('empleo.transicion', 'catalogo');
select nucleo.preparar_tabla('empleo.motivo_de_respuesta', 'catalogo');
select nucleo.preparar_tabla('empleo.consentimiento_version', 'catalogo');
select nucleo.preparar_tabla('empleo.perfil_postulante', 'persona');
select nucleo.preparar_tabla('empleo.postulacion', 'persona');
select nucleo.preparar_tabla('empleo.postulacion_evento', 'persona');
select nucleo.preparar_tabla('empleo.operacion_de_persona', 'persona');
select nucleo.preparar_tabla('control.postulacion_vista', 'control');
select nucleo.preparar_tabla('control.olvido', 'control');
select nucleo.preparar_tabla('control.membresia_de_cuenta', 'control');

select nucleo.prohibir_borrado('empleo.politica');
select nucleo.prohibir_borrado('empleo.transicion');
select nucleo.prohibir_borrado('empleo.motivo_de_respuesta');
select nucleo.prohibir_borrado('empleo.consentimiento_version');
select nucleo.prohibir_borrado('control.postulacion_vista');
select nucleo.prohibir_borrado('control.olvido');
select nucleo.prohibir_borrado('control.membresia_de_cuenta');

-- Las vistas solo se anexan: lo único que cambia es vaciar la postulación al olvidar.
create trigger inmutable before update on control.postulacion_vista
  for each row
  when (new.postulacion_id is not null
        or (new.id, new.negocio_id, new.membresia_id, new.leido_en, new.fecha_local, new.gasta_cupo, new.puerta,
            new.estado, new.creado_en)
           is distinct from (old.id, old.negocio_id, old.membresia_id, old.leido_en, old.fecha_local, old.gasta_cupo,
                             old.puerta, old.estado, old.creado_en))
  execute function nucleo.rechazar_cambio_en_libro();
alter table control.postulacion_vista enable always trigger inmutable;
create trigger inmutable before update on control.olvido
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.olvido enable always trigger inmutable;

-- Las dos tablas de control que se editan llevan sus sellos, y los pone la base (BD-09).
create trigger sello before insert or update on control.postulacion_vista
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.postulacion_vista enable always trigger sello;
create trigger sello before insert or update on control.membresia_de_cuenta
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.membresia_de_cuenta enable always trigger sello;

-- Los índices.
create unique index politica_unica on empleo.politica (pais_codigo, clave, vigente_desde) nulls not distinct
  where estado = 'activo';
create unique index perfil_postulante_una_por_cuenta on empleo.perfil_postulante (cuenta_id) where cuenta_id is not null;
create unique index postulacion_una_por_aviso on empleo.postulacion (aviso_publicado_id, cuenta_id) where cuenta_id is not null;
create index postulacion_cupo on empleo.postulacion (cuenta_id, situacion, vence_en);
create index postulacion_del_aviso on empleo.postulacion (aviso_publicado_id, enviada_en desc, id desc);
create index postulacion_opcion on empleo.postulacion (opcion_publicada_id);
-- Las claves hacia los catálogos también llevan su índice: sin él, retirar una
-- fila del catálogo recorre la tabla entera.
create index postulacion_consentimiento on empleo.postulacion (consentimiento_version);
create index postulacion_motivo on empleo.postulacion (motivo_codigo) where motivo_codigo is not null;
create index postulacion_evento_motivo on empleo.postulacion_evento (motivo_codigo) where motivo_codigo is not null;
create index postulacion_evento_postulacion on empleo.postulacion_evento (postulacion_id, ocurrido_en);
create index postulacion_evento_cuenta on empleo.postulacion_evento (cuenta_id);
create unique index operacion_de_persona_op_id_unico on empleo.operacion_de_persona (cuenta_id, op_id);
create unique index postulacion_vista_una_que_gasta on control.postulacion_vista (negocio_id, postulacion_id, fecha_local)
  where gasta_cupo;
create index postulacion_vista_del_dia on control.postulacion_vista (negocio_id, fecha_local) where gasta_cupo;
create index postulacion_vista_postulacion on control.postulacion_vista (postulacion_id);
create index postulacion_vista_membresia on control.postulacion_vista (negocio_id, membresia_id);
create index membresia_de_cuenta_cuenta on control.membresia_de_cuenta (cuenta_id);

-- ---------------------------------------------------------------------------
-- El índice de membresías: lo escribe la base, en la misma transacción que la membresía.
-- ---------------------------------------------------------------------------
create function identidad.copiar_membresia() returns trigger
  language plpgsql
  security definer
  set search_path = ''
  as $$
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
  insert into control.membresia_de_cuenta (negocio_id, membresia_id, cuenta_id, situacion_de_la_membresia, estado_de_la_membresia)
    values (new.tenant_id, new.id, new.cuenta_id, new.situacion, new.estado)
    on conflict (negocio_id, membresia_id) do update
      set cuenta_id = excluded.cuenta_id, situacion_de_la_membresia = excluded.situacion_de_la_membresia,
          estado_de_la_membresia = excluded.estado_de_la_membresia;
  return null;
end
$$;
comment on function identidad.copiar_membresia() is 'Copia cada membresía, al nacer y al cambiar, en control.membresia_de_cuenta, en la misma transacción y con el candado de la persona (empleo.persona|<cuenta>) que toman postular y olvidar.';
create trigger copia_en_el_indice after insert or update on identidad.membresia
  for each row execute function identidad.copiar_membresia();
alter table identidad.membresia enable always trigger copia_en_el_indice;
-- Las membresías que ya existen. Quien migra no salta la seguridad por fila
-- (no es superusuario ni tiene bypassrls), e identidad.membresia la tiene
-- forzada: sin un negocio abierto no vería ninguna. Como dueño de la tabla,
-- deja de forzarla solo para copiarlas y la vuelve a forzar antes de seguir,
-- todo en esta transacción: nadie más ve la tabla sin forzar, porque
-- alter table la traba entera hasta el final.
-- contraer: no force row level security en identidad.membresia, solo mientras
-- se copia; la línea siguiente al insert la vuelve a forzar y nada queda quitado.
alter table identidad.membresia no force row level security;
insert into control.membresia_de_cuenta (negocio_id, membresia_id, cuenta_id, situacion_de_la_membresia, estado_de_la_membresia)
  select m.tenant_id, m.id, m.cuenta_id, m.situacion, m.estado from identidad.membresia m
  on conflict do nothing;
alter table identidad.membresia force row level security;

-- ---------------------------------------------------------------------------
-- Lo que comparten las puertas
-- ---------------------------------------------------------------------------
create function empleo.revisar_persona() returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'Esta puerta pide una cuenta abierta por el portero' using errcode = 'CV058';
  end if;
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  return v_cuenta;
end
$$;
comment on function empleo.revisar_persona() is 'La cuenta abierta por el portero, o CV058. Fuera de read committed, CV055: el candado de la persona no protegería.';

create function empleo.trabar_persona(p_cuenta uuid) returns void
  language sql volatile
  set search_path = ''
  as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || p_cuenta::text, 0)) $$;
comment on function empleo.trabar_persona(uuid) is 'El candado de la persona hasta el final de la transacción: postular, retirar, guardar el perfil y olvidarla van en fila.';

create function empleo.politica_vigente(p_pais_codigo text, p_clave text, p_fecha date) returns integer
  language plpgsql stable
  set search_path = ''
  as $$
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
$$;
comment on function empleo.politica_vigente(text, text, date) is 'El valor de la política de Talento que rige en un país a una fecha: el del país si lo tiene, si no el de todo país. Sin uno vigente, CV070.';

create function empleo.consentimiento_vigente() returns integer
  language plpgsql stable
  set search_path = ''
  as $$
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
$$;
comment on function empleo.consentimiento_vigente() is 'El número del texto de consentimiento que se pide hoy. Sin uno vigente, CV070.';

create function empleo.operacion_de_persona_hecha(p_cuenta uuid, p_op_id uuid, p_tipo text, p_resultado uuid) returns uuid
  language plpgsql stable
  set search_path = ''
  as $$
declare
  v_tipo text;
  v_resultado uuid;
begin
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  select o.tipo, o.resultado_id into v_tipo, v_resultado from empleo.operacion_de_persona o
    where o.cuenta_id = p_cuenta and o.op_id = p_op_id and o.estado = 'activo';
  if not found then
    return null;
  end if;
  if v_tipo <> p_tipo or (p_resultado is not null and v_resultado <> p_resultado) then
    raise exception 'El op_id % ya se usó en otra operación', p_op_id using errcode = 'CV051';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.operacion_de_persona_hecha(uuid, uuid, text, uuid) is 'Lo que resultó de la operación de la persona con ese op_id, o vacío si no se hizo. Con otro tipo u otro resultado, CV051. Se llama con el candado de la persona tomado.';

create function empleo.anotar_operacion_de_persona(p_cuenta uuid, p_op_id uuid, p_tipo text, p_resultado uuid) returns void
  language sql volatile
  set search_path = ''
  as $$
    insert into empleo.operacion_de_persona (id, cuenta_id, op_id, tipo, resultado_id)
    values (nucleo.uuid_nuevo(), p_cuenta, p_op_id, p_tipo, p_resultado)
  $$;
comment on function empleo.anotar_operacion_de_persona(uuid, uuid, text, uuid) is 'Anota que la operación de la persona con ese op_id ya se hizo, con lo que resultó.';

-- La zona horaria del local de un aviso público, para la persona: abre el
-- negocio del aviso solo dentro de la llamada, como empleo.aviso_del_caso, y
-- deja el contexto como estaba.
create function empleo.zona_del_aviso(p_negocio uuid, p_aviso uuid, p_cuenta uuid, p_tenant_previo uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
$$;
comment on function empleo.zona_del_aviso(uuid, uuid, uuid, uuid) is 'La zona horaria del local de un aviso, leída abriendo su negocio solo dentro de la llamada. De ella sale la fecha de la edad y de la política. La llama solo empleo.postular; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- La persona: su perfil (RF-TAL-08)
-- ---------------------------------------------------------------------------
create function empleo.guardar_perfil(p_op_id uuid, p_datos jsonb, p_version integer) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_hecha uuid;
  v_perfil empleo.perfil_postulante;
  v_oficios text[];
  v_id uuid;
begin
  if pg_catalog.jsonb_typeof(p_datos) is distinct from 'object' then
    raise exception 'El perfil va en un objeto' using errcode = '22023';
  end if;
  perform empleo.trabar_persona(v_cuenta);
  v_hecha := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'guardar_perfil', null);
  if v_hecha is not null then
    return v_hecha;
  end if;
  if p_datos ? 'oficios' and pg_catalog.jsonb_typeof(p_datos -> 'oficios') not in ('array', 'null') then
    raise exception 'Los oficios van en una lista' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_typeof(p_datos -> 'oficios') = 'array' then
    v_oficios := array(select pg_catalog.jsonb_array_elements_text(p_datos -> 'oficios'));
    if exists (select 1 from pg_catalog.unnest(v_oficios) o(codigo)
               where not exists (select 1 from empleo.oficio x where x.codigo = o.codigo and x.estado = 'activo')) then
      raise exception 'Un oficio no está en el catálogo' using errcode = '22023';
    end if;
  end if;

  select * into v_perfil from empleo.perfil_postulante p
    where p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if found then
    -- Se cambia sobre lo que vio la persona: si lo guardó en otra pestaña, no lo pisa.
    if p_version is distinct from v_perfil.version then
      raise exception 'El perfil cambió desde que se abrió' using errcode = 'CV057';
    end if;
    v_id := v_perfil.id;
    update empleo.perfil_postulante set
        nombre = nullif(pg_catalog.btrim(p_datos ->> 'nombre'), ''),
        fecha_nacimiento = nullif(p_datos ->> 'fechaNacimiento', '')::date,
        distrito = nullif(pg_catalog.btrim(p_datos ->> 'distrito'), ''),
        celular = nullif(pg_catalog.btrim(p_datos ->> 'celular'), ''),
        presentacion = nullif(pg_catalog.btrim(p_datos ->> 'presentacion'), ''),
        oficios = v_oficios,
        experiencia = nullif(pg_catalog.btrim(p_datos ->> 'experiencia'), '')
      where id = v_id and cuenta_id = v_cuenta;
  else
    if p_version is not null then
      raise exception 'El perfil cambió desde que se abrió' using errcode = 'CV057';
    end if;
    v_id := nucleo.uuid_nuevo();
    insert into empleo.perfil_postulante (id, cuenta_id, nombre, fecha_nacimiento, distrito, celular, presentacion, oficios, experiencia)
      values (v_id, v_cuenta, nullif(pg_catalog.btrim(p_datos ->> 'nombre'), ''),
              nullif(p_datos ->> 'fechaNacimiento', '')::date, nullif(pg_catalog.btrim(p_datos ->> 'distrito'), ''),
              nullif(pg_catalog.btrim(p_datos ->> 'celular'), ''), nullif(pg_catalog.btrim(p_datos ->> 'presentacion'), ''),
              v_oficios, nullif(pg_catalog.btrim(p_datos ->> 'experiencia'), ''));
  end if;
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'guardar_perfil', v_id);
  return v_id;
end
$$;
comment on function empleo.guardar_perfil(uuid, jsonb, integer) is 'Crea o cambia el perfil de la persona abierta por el portero (nombre, fechaNacimiento, distrito, celular, presentacion, oficios y experiencia). Cambiarlo pide la versión que se vio (vacía al crear): si cambió, CV057. Los oficios, del catálogo. El mismo op_id no lo guarda dos veces. Devuelve el id del perfil.';
grant execute on function empleo.guardar_perfil(uuid, jsonb, integer) to coddvisor_app;

create function empleo.mi_perfil() returns jsonb
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  return (select pg_catalog.jsonb_build_object('id', p.id, 'nombre', p.nombre,
            'fechaNacimiento', p.fecha_nacimiento::text, 'distrito', p.distrito, 'celular', p.celular,
            'presentacion', p.presentacion, 'oficios', pg_catalog.to_jsonb(coalesce(p.oficios, '{}'::text[])),
            'experiencia', p.experiencia, 'version', p.version)
          from empleo.perfil_postulante p where p.cuenta_id = v_cuenta and p.estado = 'activo');
end
$$;
comment on function empleo.mi_perfil() is 'El perfil de la persona abierta por el portero, con su versión para guardarlo; vacío si no tiene.';
grant execute on function empleo.mi_perfil() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Postular (RF-TAL-08 y RF-TAL-15)
-- ---------------------------------------------------------------------------
create function empleo.postular(p_op_id uuid, p_opcion uuid, p_numero_de_version integer, p_consentimiento integer)
  returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
begin
  perform empleo.trabar_persona(v_cuenta);
  v_id := empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'postular', null);
  if v_id is not null then
    return v_id;
  end if;

  -- El aviso es visible y no venció.
  select p.* into v_aviso from empleo.opcion_publicada o
    join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where o.id = p_opcion and o.estado = 'activo'
      and p.estado = 'activo' and p.situacion = 'visible' and p.vence_en > pg_catalog.now();
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  select d.negocio_id into v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso.id;
  if not found then
    raise exception 'El aviso no existe o ya no se muestra' using errcode = 'CV043';
  end if;
  -- Lo que acepta es lo que se muestra hoy.
  if p_numero_de_version is distinct from v_aviso.numero_de_version
     or p_consentimiento is distinct from empleo.consentimiento_vigente() then
    raise exception 'El aviso o el consentimiento cambiaron desde que se abrieron' using errcode = 'CV062';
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
               and m.estado_de_la_membresia = 'activo' and m.situacion_de_la_membresia = 'activa') then
    raise exception 'Un integrante del negocio no postula a sus avisos' using errcode = 'CV071';
  end if;
  if exists (select 1 from empleo.postulacion p where p.cuenta_id = v_cuenta and p.aviso_publicado_id = v_aviso.id) then
    raise exception 'La persona ya postuló a este aviso' using errcode = 'CV060';
  end if;
  -- RF-TAL-15: ocupa cupo lo enviado y no vencido; lo vencido deja de contar al leer.
  v_cupo := empleo.politica_vigente(v_aviso.pais_codigo, 'talento.cupo_de_postulaciones', v_fecha);
  select count(*), min(p.vence_en) into v_ocupadas, v_libera from empleo.postulacion p
    where p.cuenta_id = v_cuenta and p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.estado = 'activo';
  if v_ocupadas >= v_cupo then
    raise exception 'La persona tiene su cupo de postulaciones lleno' using errcode = 'CV061',
      detail = coalesce(pg_catalog.to_char(v_libera at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '');
  end if;
  v_dias := empleo.politica_vigente(v_aviso.pais_codigo, 'talento.dias_sin_respuesta', v_fecha);

  v_id := nucleo.uuid_nuevo();
  insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
      consentimiento_version, copia, celular_enviado, cumple_la_edad, situacion, enviada_en, vence_en)
    values (v_id, v_cuenta, v_aviso.id, p_opcion, p_numero_de_version, p_consentimiento,
            pg_catalog.jsonb_build_object('nombre', v_perfil.nombre, 'distrito', v_perfil.distrito,
              'oficios', pg_catalog.to_jsonb(coalesce(v_perfil.oficios, '{}'::text[])),
              'experiencia', v_perfil.experiencia, 'presentacion', v_perfil.presentacion),
            v_perfil.celular, true, 'enviada', pg_catalog.now(),
            pg_catalog.now() + pg_catalog.make_interval(days => v_dias));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), v_id, v_cuenta, 'enviada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'postular', v_id);
  return v_id;
end
$$;
comment on function empleo.postular(uuid, uuid, integer, integer) is 'La persona abierta por el portero postula a una opción de un aviso visible (CV043), con la versión del aviso y la del consentimiento vigentes (CV062) y su perfil completo (CV063). Revisa la edad mínima a la fecha del local (CV059), que no sea integrante activo del negocio (CV071; quien fue integrante, de baja, sí postula), que no haya postulado antes al aviso (CV060) y su cupo (CV061, con cuándo se libera). Guarda la copia sin la fecha de nacimiento, sus versiones y el evento, con el candado de la persona. El mismo op_id no postula dos veces. Devuelve el id de la postulación.';
grant execute on function empleo.postular(uuid, uuid, integer, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Mis postulaciones y retirar (RF-TAL-09)
-- ---------------------------------------------------------------------------
create function empleo.retirar_postulacion(p_op_id uuid, p_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_postulacion empleo.postulacion;
begin
  perform empleo.trabar_persona(v_cuenta);
  if empleo.operacion_de_persona_hecha(v_cuenta, p_op_id, 'retirar_postulacion', p_id) is not null then
    return 'retirada';
  end if;
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo' for update;
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    raise exception 'La postulación no se puede retirar en su situación' using errcode = 'CV065';
  end if;
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = v_cuenta;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform empleo.anotar_operacion_de_persona(v_cuenta, p_op_id, 'retirar_postulacion', p_id);
  return 'retirada';
end
$$;
comment on function empleo.retirar_postulacion(uuid, uuid) is 'La persona abierta por el portero retira una postulación suya (otra no existe para ella: CV043), si el catálogo lo permite (CV065). Vacía la copia y el celular, y anota el paso. El negocio deja de verla. El mismo op_id no lo hace dos veces.';
grant execute on function empleo.retirar_postulacion(uuid, uuid) to coddvisor_app;

create function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text,
                 situacion text, motivo_codigo text, enviada_en timestamptz, vence_en timestamptz,
                 respondida_en timestamptz, ocupa_cupo boolean)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now()
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.cuenta_id = v_cuenta and p.estado = 'activo'
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una y si ocupa cupo.';
grant execute on function empleo.mis_postulaciones(uuid, integer) to coddvisor_app;

create function empleo.mi_postulacion(p_id uuid) returns jsonb
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_resultado jsonb;
begin
  select pg_catalog.jsonb_build_object(
      'id', p.id, 'avisoPublicadoId', p.aviso_publicado_id, 'opcionPublicadaId', p.opcion_publicada_id,
      'puesto', a.puesto, 'distrito', a.distrito, 'situacion', p.situacion, 'motivo', p.motivo_codigo,
      'copia', p.copia, 'enviadaEn', p.enviada_en, 'venceEn', p.vence_en, 'respondidaEn', p.respondida_en,
      'ocupaCupo', p.situacion = 'enviada' and p.vence_en > pg_catalog.now(),
      'eventos', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'hacia', e.hacia, 'quien', e.quien, 'motivo', e.motivo_codigo, 'ocurridoEn', e.ocurrido_en)
          order by e.ocurrido_en, e.id)
        from empleo.postulacion_evento e
        where e.postulacion_id = p.id and e.cuenta_id = v_cuenta and e.estado = 'activo'), '[]'::jsonb))
    into v_resultado
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    where p.id = p_id and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if v_resultado is null then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return v_resultado;
end
$$;
comment on function empleo.mi_postulacion(uuid) is 'Una postulación de la persona abierta por el portero, con su copia, su motivo y su línea de tiempo. La de otra persona no existe para ella (CV043). Nunca el número de la cuenta.';
grant execute on function empleo.mi_postulacion(uuid) to coddvisor_app;

create function empleo.mi_cupo(p_pais_codigo text)
  returns table (cupo integer, ocupadas integer, se_libera_en timestamptz)
  language plpgsql stable
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  cupo := empleo.politica_vigente(p_pais_codigo, 'talento.cupo_de_postulaciones', (pg_catalog.now() at time zone 'UTC')::date);
  select count(*)::integer, min(p.vence_en) into ocupadas, se_libera_en from empleo.postulacion p
    where p.cuenta_id = v_cuenta and p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.estado = 'activo';
  return next;
end
$$;
comment on function empleo.mi_cupo(text) is 'El cupo de postulaciones de la persona abierta por el portero en un país, cuántas lo ocupan hoy y cuándo se libera el primero (RF-TAL-15).';
grant execute on function empleo.mi_cupo(text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- El negocio: la lista de un aviso, leer y responder (RF-TAL-10 y RF-TAL-12)
-- ---------------------------------------------------------------------------
create function empleo.postulaciones_del_aviso(p_aviso uuid, p_cursor uuid, p_limite integer)
  returns table (id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text, enviada_en timestamptz,
                 vista_primera_en timestamptz, respondida_en timestamptz, version integer)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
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
  perform nucleo.abrir_puerta('empleo.postulaciones_del_aviso');
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.aviso_publicado_id = p_aviso;
  end if;
  -- Sin datos personales: sin la copia, sin el celular y sin la cuenta. No gasta lecturas.
  return query
    select p.id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.enviada_en, p.vista_primera_en,
           p.respondida_en, p.version
    from empleo.postulacion p
    where p.aviso_publicado_id = p_aviso and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.postulaciones_del_aviso(uuid, uuid, integer) is 'Las postulaciones de un aviso del negocio abierto (CV043 si no es suyo), para quien puede revisar en su local: hasta 50 por vez desde el cursor, sin datos personales y sin gastar lecturas. No muestra las retiradas ni las olvidadas.';
grant execute on function empleo.postulaciones_del_aviso(uuid, uuid, integer) to coddvisor_app;

-- Las postulaciones pedidas con el día del local de su aviso. Se llama con la puerta abierta.
create function empleo.dia_de_cada_postulacion(p_tenant uuid, p_ids uuid[])
  returns table (postulacion_id uuid, fecha date, establecimiento_id uuid)
  language sql stable
  set search_path = ''
  as $$
    select p.id, (pg_catalog.now() at time zone l.zona_horaria)::date, l.id
    from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id and d.negocio_id = p_tenant
    join empleo.aviso a on a.tenant_id = p_tenant and a.id = p.aviso_publicado_id
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    where p.id = any(p_ids) and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
  $$;
comment on function empleo.dia_de_cada_postulacion(uuid, uuid[]) is 'Cada postulación pedida que es del negocio y sigue a la vista, con el día de hoy en el huso de su local y ese local. La usa solo empleo.leer_postulaciones, con la puerta abierta.';

create function empleo.leer_postulaciones(p_ids uuid[])
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, situacion text, motivo_codigo text,
                 copia jsonb, cumple_la_edad boolean, enviada_en timestamptz, respondida_en timestamptz, version integer)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_local uuid;
  v_tope integer;
  v_dia record;
  v_membresia uuid;
begin
  perform empleo.revisar_contexto();
  v_ids := array(select distinct x from pg_catalog.unnest(p_ids) x where x is not null);
  if pg_catalog.cardinality(v_ids) > 20 then
    raise exception 'Se leen hasta 20 postulaciones por vez' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(v_ids) = 0 then
    return;
  end if;
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.leer_postulaciones');
  -- Se traban las postulaciones que se van a entregar, en orden de id (el mismo
  -- de olvidar), antes de mirarlas: si la persona se está olvidando, se espera y
  -- se ve olvidada; ninguna vista queda apuntando a una persona ya olvidada.
  perform 1 from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.id
    for update;
  -- Todas son de un aviso de este negocio y siguen a la vista; si no, no se entrega ninguna.
  if (select count(*) from empleo.dia_de_cada_postulacion(v_tenant, v_ids)) <> pg_catalog.cardinality(v_ids) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  for v_local in select distinct x.establecimiento_id from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x loop
    perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  end loop;

  -- Las lecturas del día, contadas con el negocio trabado: dos integrantes a la vez van en fila.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.lecturas|' || v_tenant::text, 0));
  v_tope := configuracion.derecho_del_negocio('talento.lecturas_al_dia');
  for v_dia in
    select x.fecha, count(*) as nuevas from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x
    where not exists (select 1 from control.postulacion_vista v
                      where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                        and v.fecha_local = x.fecha and v.gasta_cupo)
    group by x.fecha
  loop
    if (select count(*) from control.postulacion_vista v
        where v.negocio_id = v_tenant and v.fecha_local = v_dia.fecha and v.gasta_cupo) + v_dia.nuevas > v_tope then
      raise exception 'El negocio no tiene lecturas del día para todas' using errcode = 'CV068', detail = v_tope::text;
    end if;
  end loop;

  -- Se anota cada vista antes de entregar; releer el mismo día no gasta otra.
  select m.id into strict v_membresia from identidad.membresia m
    where m.tenant_id = v_tenant and m.cuenta_id = nucleo.cuenta_actual() and m.situacion = 'activa' and m.estado = 'activo';
  insert into control.postulacion_vista (id, negocio_id, postulacion_id, membresia_id, leido_en, fecha_local, gasta_cupo, puerta)
    select nucleo.uuid_nuevo(), v_tenant, x.postulacion_id, v_membresia, pg_catalog.now(), x.fecha,
           not exists (select 1 from control.postulacion_vista v
                       where v.negocio_id = v_tenant and v.postulacion_id = x.postulacion_id
                         and v.fecha_local = x.fecha and v.gasta_cupo),
           'leer_postulaciones'
    from empleo.dia_de_cada_postulacion(v_tenant, v_ids) x;
  update empleo.postulacion p set vista_primera_en = pg_catalog.now()
    where p.id = any(v_ids) and p.vista_primera_en is null
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);

  -- La copia y «cumple la edad»: nunca la cuenta, el celular ni la fecha de nacimiento.
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.situacion, p.motivo_codigo, p.copia, p.cumple_la_edad,
           p.enviada_en, p.respondida_en, p.version
    from empleo.postulacion p
    where p.id = any(v_ids)
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    order by p.enviada_en desc, p.id desc;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.leer_postulaciones(uuid[]) is 'Entrega hasta 20 postulaciones a un negocio abierto, en una sola transacción: revisa el permiso de revisar en el local de cada aviso (CV044), que todas sean de sus avisos y sigan a la vista (CV064), traba y cuenta las lecturas del día de su plan (CV068, sin entregar ninguna), anota cada vista y recién entrega la copia y si cumple la edad. Releer la misma el mismo día no gasta otra lectura. Nunca la cuenta, el celular ni la fecha de nacimiento.';
grant execute on function empleo.leer_postulaciones(uuid[]) to coddvisor_app;

create function empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_requiere text;
  v_respaldo boolean;
  v_situacion text;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  if empleo.operacion_hecha(p_op_id, 'responder', p_id) then
    select p.situacion into v_situacion from empleo.postulacion p
      where p.id = p_id
        and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
    perform nucleo.cerrar_puerta();
    return v_situacion;
  end if;
  select p.* into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.estado = 'activo' and p.situacion not in ('retirada', 'olvidada')
      and p.aviso_publicado_id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant)
    for update;
  if not found then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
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
    select m.requiere_del_aviso into v_requiere from empleo.motivo_de_respuesta m
      where m.codigo = p_motivo and m.estado = 'activo';
    if not found then
      raise exception 'Ese paso pide un motivo de la lista' using errcode = 'CV066';
    end if;
    -- El motivo vale si lo respalda la versión del aviso que aceptó la persona.
    if v_requiere is not null then
      select case v_requiere when 'pide_experiencia' then (v.contenido ->> 'pideExperiencia')::boolean end
        into v_respaldo
        from empleo.aviso_version v
        where v.tenant_id = v_tenant and v.aviso_id = v_postulacion.aviso_publicado_id
          and v.numero = v_postulacion.numero_de_version_del_aviso;
      if not coalesce(v_respaldo, false) then
        raise exception 'El aviso no respalda ese motivo' using errcode = 'CV066';
      end if;
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion(p_op_id, 'responder', p_id);
  return p_toque;
end
$$;
comment on function empleo.responder(uuid, uuid, text, text, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064) con un toque: me_interesa, para_la_proxima o esta_vez_no. Pide el permiso de revisar en el local (CV044), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id no responde dos veces. Devuelve la situación.';
grant execute on function empleo.responder(uuid, uuid, text, text, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Olvidarme (RF-TAL-16)
-- ---------------------------------------------------------------------------
create function identidad.olvidar_cuenta() returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if v_cuenta is null then
    raise exception 'Esta puerta pide una cuenta abierta por el portero' using errcode = 'CV058';
  end if;
  -- Sus sesiones no guardan el navegador ni el aparato, sea o no integrante.
  -- La IP ya nunca se guarda en la sesión (sesion_sin_ip).
  update control.sesion set agente = null where cuenta_id = v_cuenta and agente is not null;
  -- Quien es o fue integrante de un negocio (también de baja) sigue con su
  -- nombre y su correo: los libros del negocio lo nombran.
  if exists (select 1 from control.membresia_de_cuenta m where m.cuenta_id = v_cuenta) then
    return false;
  end if;
  update control.cuenta set nombre = '', correo = 'olvidado:' || id::text, imagen = null, estado = 'eliminado'
    where id = v_cuenta;
  update control.proveedor_cuenta set id_en_proveedor = 'olvidado:' || id::text, estado = 'eliminado'
    where cuenta_id = v_cuenta;
  update control.sesion set estado = 'eliminado' where cuenta_id = v_cuenta and estado <> 'eliminado';
  return true;
end
$$;
comment on function identidad.olvidar_cuenta() is 'Vacía el navegador de las sesiones de la cuenta abierta por el portero y, si nunca tuvo una membresía, olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor por olvidado:<id> y cierra sus sesiones. Con una membresía, también de baja, conserva su nombre y su correo, que los libros del negocio nombran. Devuelve si olvidó la identidad. La llama solo empleo.olvidar_persona; la aplicación no la ejecuta.';

create function empleo.olvidar_persona() returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_ids uuid[];
begin
  perform empleo.trabar_persona(v_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = v_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura a la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta('empleo.olvidar_persona');
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now()
    where id = any(v_ids) and cuenta_id = v_cuenta;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = v_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = v_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, estado = 'eliminado' where cuenta_id = v_cuenta;
  perform nucleo.cerrar_puerta();
  insert into control.olvido (id, resumen)
    values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  perform identidad.olvidar_cuenta();
end
$$;
comment on function empleo.olvidar_persona() is 'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad. Se puede repetir.';
grant execute on function empleo.olvidar_persona() to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Lo de fábrica. La edad, el cupo y los días son de la política de Talento,
-- para todo país; la edad de la ley la siembra el paquete de cada país. El
-- consentimiento es una versión de prueba: el texto lo confirma el abogado.
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.cupo_de_postulaciones', '2026-01-01', 12, 'RF-TAL-15 y plan de R3 de Talento (7-dic-2026)'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_sin_respuesta', '2026-01-01', 10, 'RF-TAL-15 y plan de R3 de Talento (7-dic-2026)'),
  (nucleo.uuid_nuevo(), null, 'talento.edad_minima', '2026-01-01', 18, 'RF-TAL-08: 18 al abrir; por confirmar con el abogado');
insert into empleo.transicion (desde, hacia, quien, requiere_motivo) values
  ('enviada', 'me_interesa', 'negocio', false),
  ('enviada', 'para_la_proxima', 'negocio', false),
  ('enviada', 'esta_vez_no', 'negocio', true),
  ('enviada', 'retirada', 'persona', false),
  ('me_interesa', 'retirada', 'persona', false),
  ('para_la_proxima', 'retirada', 'persona', false),
  ('esta_vez_no', 'retirada', 'persona', false);
insert into empleo.motivo_de_respuesta (codigo, clave_de_texto, requiere_del_aviso, orden) values
  ('experiencia', 'talento.motivos.experiencia', 'pide_experiencia', 1),
  ('otra_persona', 'talento.motivos.otra_persona', null, 2);
insert into empleo.consentimiento_version (numero, clave_de_texto, vigente_desde) values
  (1, 'talento.consentimiento.v1', '2026-01-01');
