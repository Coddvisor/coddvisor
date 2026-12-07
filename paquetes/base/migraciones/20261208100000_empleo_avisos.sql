-- El módulo empleo, primera parte (ola 5, rebanada R2): el aviso con sus
-- opciones, publicar en una sola transacción, la verificación del RUC, la cola
-- del equipo de Coddvisor y la cara pública. Solo agrega. Lo explica
-- arquitectura/modulos/empleo.md; lo que pide, RF-TAL-02 a RF-TAL-07.
-- Errores propios nuevos:
--   CV042  una puerta de empleo sin una cuenta y un negocio abiertos por el portero
--   CV043  el aviso no existe para quien lo pide (otro negocio u otro local)
--   CV044  la cuenta no tiene el permiso en este negocio
--   CV045  el aviso no se puede cambiar ni publicar en su situación
--   CV046  el RUC del negocio no está activo y habido
--   CV047  a una opción del aviso le falta un dato (el detalle dice cuál)
--   CV048  el aviso tiene más opciones que las de su plan, o ninguna
--   CV049  el sueldo de una opción queda bajo el mínimo vigente (el detalle dice cuál)
--   CV050  el negocio ya usó las publicaciones de su plan en el mes
--   CV051  el mismo op_id con otra operación
--   CV055  una puerta de empleo fuera de «read committed»: sus candados no protegen
--   CV057  el aviso cambió desde que se abrió: otra persona lo guardó antes
-- Las puertas definer filtran por el negocio en cada consulta, además de la
-- seguridad por fila: si quien migra salta la seguridad por fila (el postgres
-- de Supabase), siguen sin ver otro negocio (revisión de base de R2).
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create schema empleo;
revoke all on schema empleo from public;
grant usage on schema empleo to coddvisor_app, coddvisor_libros;
comment on schema empleo is 'El módulo empleo: los avisos de trabajo de Coddvisor Talento, sus postulaciones y la cola del equipo de Coddvisor. Usa nucleo, identidad y configuracion; nadie lo usa a él.';

-- ---------------------------------------------------------------------------
-- El permiso, por su código (RF-NEG-05). El código pregunta por el permiso,
-- nunca por el rol. Es de identidad: no sabe de empleo.
-- ---------------------------------------------------------------------------
create function identidad.tiene_permiso(p_permiso text, p_establecimiento uuid) returns boolean
  language sql stable
  set search_path = ''
  as $$
    select exists (
      select 1 from identidad.membresia m
      join identidad.asignacion a on a.tenant_id = m.tenant_id and a.membresia_id = m.id and a.estado = 'activo'
      join identidad.permiso_de_rol pr on pr.rol_codigo = a.rol_codigo and pr.permiso_codigo = p_permiso
        and pr.estado = 'activo'
      where m.tenant_id = nucleo.tenant_actual() and m.cuenta_id = nucleo.cuenta_actual()
        and m.situacion = 'activa' and m.estado = 'activo'
        and (p_establecimiento is null or not pr.solo_su_local or a.establecimiento_id is null
             or a.establecimiento_id = p_establecimiento))
  $$;
comment on function identidad.tiene_permiso(text, uuid) is 'Si la cuenta abierta por el portero tiene hoy el permiso en el negocio abierto. Con un local, el permiso que vale solo en su local (el encargado) cuenta solo en ese local. Sin local, cuenta el permiso en cualquier local.';
grant execute on function identidad.tiene_permiso(text, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Los catálogos de empleo. Su nombre visible va en el catálogo de textos.
-- ---------------------------------------------------------------------------
create table empleo.unidad_de_pago (
  codigo text not null constraint unidad_de_pago_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint unidad_de_pago_pkey primary key (codigo)
);
comment on table empleo.unidad_de_pago is 'Cómo se paga una opción: por hora, por día, por semana o al mes. Cómo se lleva el sueldo mínimo a cada unidad lo dice el país, en nucleo.parametro_legal (laboral.sueldo_minimo.por_unidad.<codigo>).';
comment on column empleo.unidad_de_pago.codigo is 'El código estable de la unidad.';
comment on column empleo.unidad_de_pago.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column empleo.unidad_de_pago.orden is 'En qué orden se muestran.';
comment on column empleo.unidad_de_pago.creado_en is 'Cuándo entró al catálogo.';

create table empleo.oficio (
  codigo text not null constraint oficio_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint oficio_pkey primary key (codigo)
);
comment on table empleo.oficio is 'Los oficios de un aviso. Su nombre no lleva sexo ni edad: la ley prohíbe discriminar en un aviso.';
comment on column empleo.oficio.codigo is 'El código estable del oficio.';
comment on column empleo.oficio.clave_de_texto is 'La clave de su nombre en el catálogo de textos.';
comment on column empleo.oficio.orden is 'En qué orden se muestran.';
comment on column empleo.oficio.creado_en is 'Cuándo entró al catálogo.';

create table empleo.motivo_del_equipo (
  codigo text not null constraint motivo_del_equipo_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint motivo_del_equipo_pkey primary key (codigo)
);
comment on table empleo.motivo_del_equipo is 'La lista cerrada de motivos con que el equipo de Coddvisor rechaza un aviso (RF-TAL-06). Se cambia cambiando el requerimiento.';
comment on column empleo.motivo_del_equipo.codigo is 'El código estable del motivo.';
comment on column empleo.motivo_del_equipo.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo lee el negocio.';
comment on column empleo.motivo_del_equipo.orden is 'En qué orden se muestran.';
comment on column empleo.motivo_del_equipo.creado_en is 'Cuándo entró al catálogo.';

-- ---------------------------------------------------------------------------
-- El aviso y sus opciones (del negocio)
-- ---------------------------------------------------------------------------
create table empleo.aviso (
  tenant_id uuid not null,
  id uuid not null,
  establecimiento_id uuid not null,
  oficio_codigo text not null,
  puesto text not null constraint aviso_puesto_presente
    check (pg_catalog.btrim(puesto) <> '' and pg_catalog.char_length(puesto) <= 120),
  tareas text not null default '' constraint aviso_tareas_largo check (pg_catalog.char_length(tareas) <= 2000),
  pide_experiencia boolean not null default false,
  situacion text not null default 'borrador'
    constraint aviso_situacion_valida
    check (situacion in ('borrador', 'en_revision', 'publicado', 'pausado', 'rechazado', 'cerrado')),
  motivo_del_equipo text,
  publicado_en timestamptz,
  vence_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint aviso_pkey primary key (tenant_id, id),
  constraint aviso_establecimiento_fkey foreign key (tenant_id, establecimiento_id)
    references nucleo.establecimiento (tenant_id, id) on delete restrict,
  constraint aviso_oficio_fkey foreign key (oficio_codigo) references empleo.oficio (codigo) on delete restrict,
  constraint aviso_motivo_fkey foreign key (motivo_del_equipo) references empleo.motivo_del_equipo (codigo) on delete restrict,
  constraint aviso_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint aviso_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint aviso_vigencia check (vence_en is null or publicado_en is not null and vence_en > publicado_en)
);
comment on table empleo.aviso is 'El aviso de trabajo del negocio, en su local. Su cara pública es empleo.aviso_publicado, que escribe solo la puerta de publicar.';
comment on column empleo.aviso.tenant_id is 'El negocio.';
comment on column empleo.aviso.id is 'UUIDv7 que crea el servidor.';
comment on column empleo.aviso.establecimiento_id is 'El local donde se trabaja. De él salen el distrito público y la dirección, que solo se libera con la entrevista.';
comment on column empleo.aviso.oficio_codigo is 'El oficio, del catálogo.';
comment on column empleo.aviso.puesto is 'El nombre del puesto, como lo escribe el negocio.';
comment on column empleo.aviso.tareas is 'Qué se hace en el puesto.';
comment on column empleo.aviso.pide_experiencia is 'Si el aviso pide experiencia. Sin eso, «le faltó experiencia» no es un motivo válido (RF-TAL-12).';
comment on column empleo.aviso.situacion is 'borrador, en_revision (espera al equipo de Coddvisor), publicado, pausado (el RUC dejó de estar activo y habido), rechazado (por el equipo) o cerrado. Su ciclo de vida, aparte de estado.';
comment on column empleo.aviso.motivo_del_equipo is 'El motivo con que el equipo lo rechazó, de la lista cerrada. Vacío si no lo rechazó.';
comment on column empleo.aviso.publicado_en is 'Cuándo se publicó o renovó por última vez.';
comment on column empleo.aviso.vence_en is 'Hasta cuándo se muestra en lo público. Lo vencido deja de mostrarse al leer, sin un trabajo que pueda fallar.';
comment on column empleo.aviso.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.aviso.creado_por is 'Quién lo creó. Lo pone la base.';
comment on column empleo.aviso.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.aviso.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column empleo.aviso.version is 'Sube en cada cambio. La pone la base.';

create table empleo.aviso_opcion (
  tenant_id uuid not null,
  id uuid not null,
  aviso_id uuid not null,
  orden smallint not null constraint aviso_opcion_orden_valido check (orden between 1 and 20),
  sueldo nucleo.importe constraint aviso_opcion_sueldo_positivo check (sueldo is null or sueldo > 0),
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  unidad_codigo text,
  horas_por_semana smallint constraint aviso_opcion_horas_validas check (horas_por_semana is null or horas_por_semana between 1 and 168),
  personas smallint constraint aviso_opcion_personas_validas check (personas is null or personas between 1 and 999),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint aviso_opcion_pkey primary key (tenant_id, id),
  constraint aviso_opcion_aviso_fkey foreign key (tenant_id, aviso_id) references empleo.aviso (tenant_id, id) on delete restrict,
  constraint aviso_opcion_unidad_fkey foreign key (unidad_codigo) references empleo.unidad_de_pago (codigo) on delete restrict,
  constraint aviso_opcion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint aviso_opcion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.aviso_opcion is 'Cada opción de un aviso: su sueldo bruto, su unidad de pago, sus horas por semana y cuántas personas busca. En un borrador puede faltar algo; publicar lo exige todo (RF-TAL-03).';
comment on column empleo.aviso_opcion.tenant_id is 'El negocio.';
comment on column empleo.aviso_opcion.id is 'UUIDv7 que crea el servidor.';
comment on column empleo.aviso_opcion.aviso_id is 'El aviso.';
comment on column empleo.aviso_opcion.orden is 'Su lugar en el aviso, desde 1.';
comment on column empleo.aviso_opcion.sueldo is 'El sueldo bruto por unidad de pago. Vacío en un borrador que no lo dice todavía.';
comment on column empleo.aviso_opcion.moneda_codigo is 'La moneda del sueldo: la del sueldo mínimo del país.';
comment on column empleo.aviso_opcion.moneda_decimales is 'Los decimales de esa moneda.';
comment on column empleo.aviso_opcion.unidad_codigo is 'Cómo se paga, del catálogo. Vacío en un borrador.';
comment on column empleo.aviso_opcion.horas_por_semana is 'Cuántas horas por semana. Vacío en un borrador.';
comment on column empleo.aviso_opcion.personas is 'Cuántas personas busca con esta opción. Vacío en un borrador.';
comment on column empleo.aviso_opcion.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.aviso_opcion.creado_por is 'Quién la creó. Lo pone la base.';
comment on column empleo.aviso_opcion.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.aviso_opcion.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column empleo.aviso_opcion.version is 'Sube en cada cambio. La pone la base.';

create table empleo.aviso_version (
  tenant_id uuid not null,
  id uuid not null,
  aviso_id uuid not null,
  numero integer not null constraint aviso_version_numero_valido check (numero >= 1),
  contenido jsonb not null,
  creado_en timestamptz not null,
  creado_por uuid,
  constraint aviso_version_pkey primary key (tenant_id, id),
  constraint aviso_version_aviso_fkey foreign key (tenant_id, aviso_id) references empleo.aviso (tenant_id, id) on delete restrict,
  constraint aviso_version_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.aviso_version is 'Cada versión publicada de un aviso, tal como salió: lo que acepta la persona al postular. Libro: solo se anexa.';
comment on column empleo.aviso_version.tenant_id is 'El negocio.';
comment on column empleo.aviso_version.id is 'UUIDv7.';
comment on column empleo.aviso_version.aviso_id is 'El aviso.';
comment on column empleo.aviso_version.numero is 'El número de la versión en ese aviso, desde 1.';
comment on column empleo.aviso_version.contenido is 'El puesto, las tareas y las opciones como se publicaron. Los sueldos van como texto exacto, nunca como número con coma flotante.';
comment on column empleo.aviso_version.creado_en is 'Cuándo se publicó. Lo pone la base.';
comment on column empleo.aviso_version.creado_por is 'Quién la publicó. Lo pone la base.';

create table empleo.publicacion_usada (
  tenant_id uuid not null,
  id uuid not null,
  aviso_id uuid not null,
  tipo text not null constraint publicacion_usada_tipo_valido check (tipo in ('publicacion', 'renovacion')),
  mes date not null constraint publicacion_usada_mes_es_primer_dia check (pg_catalog.date_part('day', mes) = 1),
  creado_en timestamptz not null,
  creado_por uuid,
  constraint publicacion_usada_pkey primary key (tenant_id, id),
  constraint publicacion_usada_aviso_fkey foreign key (tenant_id, aviso_id) references empleo.aviso (tenant_id, id) on delete restrict,
  constraint publicacion_usada_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.publicacion_usada is 'Cada publicación o renovación que gastó una publicación del mes (RF-TAL-05). Libro: lo disponible se cuenta, nada se reinicia.';
comment on column empleo.publicacion_usada.tenant_id is 'El negocio.';
comment on column empleo.publicacion_usada.id is 'UUIDv7.';
comment on column empleo.publicacion_usada.aviso_id is 'El aviso publicado o renovado.';
comment on column empleo.publicacion_usada.tipo is 'publicacion o renovacion.';
comment on column empleo.publicacion_usada.mes is 'El primer día del mes en que se gastó, en la fecha del local.';
comment on column empleo.publicacion_usada.creado_en is 'Cuándo se gastó. Lo pone la base.';
comment on column empleo.publicacion_usada.creado_por is 'Quién la gastó. Lo pone la base.';

create table empleo.operacion (
  tenant_id uuid not null,
  id uuid not null,
  op_id uuid not null,
  tipo text not null constraint operacion_tipo_valido check (tipo ~ '^[a-z][a-z_]*$'),
  resultado_id uuid not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint operacion_pkey primary key (tenant_id, id),
  constraint operacion_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint operacion_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.operacion is 'Las operaciones del negocio ya hechas, por su op_id: repetir una devuelve lo mismo y no la hace dos veces. Guarda solo el identificador del resultado.';
comment on column empleo.operacion.tenant_id is 'El negocio.';
comment on column empleo.operacion.id is 'UUIDv7.';
comment on column empleo.operacion.op_id is 'El número de la operación, que manda el cliente.';
comment on column empleo.operacion.tipo is 'Qué operación fue: guardar_aviso, publicar_aviso o cerrar_aviso.';
comment on column empleo.operacion.resultado_id is 'El identificador de lo que resultó (el aviso).';
comment on column empleo.operacion.creado_en is 'Cuándo se hizo. Lo pone la base.';
comment on column empleo.operacion.creado_por is 'Quién la hizo. Lo pone la base.';
comment on column empleo.operacion.actualizado_en is 'Cuándo cambió. Lo pone la base.';
comment on column empleo.operacion.actualizado_por is 'Quién la cambió. Lo pone la base.';
comment on column empleo.operacion.version is 'Sube en cada cambio. La pone la base.';

-- ---------------------------------------------------------------------------
-- La cara pública (comun): sin la dirección exacta y sin el negocio en la
-- lista. El nombre y la insignia salen de la ficha (RF-TAL-07). La escribe
-- solo la puerta de publicar.
-- ---------------------------------------------------------------------------
create table empleo.aviso_publicado (
  id uuid not null,
  pais_codigo text not null constraint aviso_publicado_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  distrito text not null,
  oficio_codigo text not null,
  puesto text not null,
  tareas text not null,
  pide_experiencia boolean not null,
  nombre_publico text,
  ruc_activo_y_habido boolean not null,
  numero_de_version integer not null,
  situacion text not null constraint aviso_publicado_situacion_valida check (situacion in ('visible', 'pausado', 'cerrado')),
  publicado_en timestamptz not null,
  vence_en timestamptz not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint aviso_publicado_pkey primary key (id),
  constraint aviso_publicado_oficio_fkey foreign key (oficio_codigo) references empleo.oficio (codigo) on delete restrict,
  constraint aviso_publicado_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint aviso_publicado_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.aviso_publicado is 'La cara pública de un aviso, que se ve sin entrar. No guarda la dirección exacta ni el negocio que lo publica: solo su nombre público, vacío en un RUC de persona natural. Su id es el del aviso.';
comment on column empleo.aviso_publicado.id is 'El id del aviso. A este id apunta la postulación.';
comment on column empleo.aviso_publicado.pais_codigo is 'El país del negocio.';
comment on column empleo.aviso_publicado.distrito is '[personal] El distrito del local, por nombre, copia del local. Nunca la dirección.';
comment on column empleo.aviso_publicado.oficio_codigo is 'El oficio.';
comment on column empleo.aviso_publicado.puesto is 'El nombre del puesto.';
comment on column empleo.aviso_publicado.tareas is 'Qué se hace en el puesto.';
comment on column empleo.aviso_publicado.pide_experiencia is 'Si el aviso pide experiencia.';
comment on column empleo.aviso_publicado.nombre_publico is '[personal] El nombre del negocio, copia de nucleo.tenant, solo para la ficha. Vacío si el RUC es de una persona natural: no se muestra su nombre (RF-TAL-04).';
comment on column empleo.aviso_publicado.ruc_activo_y_habido is 'La insignia «RUC activo y habido», sin el número.';
comment on column empleo.aviso_publicado.numero_de_version is 'La versión publicada del aviso (empleo.aviso_version.numero): la que acepta quien postula.';
comment on column empleo.aviso_publicado.situacion is 'visible, pausado (el RUC dejó de estar activo y habido) o cerrado. Solo lo visible y no vencido se muestra.';
comment on column empleo.aviso_publicado.publicado_en is 'Cuándo se publicó o renovó por última vez.';
comment on column empleo.aviso_publicado.vence_en is 'Hasta cuándo se muestra.';
comment on column empleo.aviso_publicado.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.aviso_publicado.creado_por is 'Quién lo publicó. Lo pone la base.';
comment on column empleo.aviso_publicado.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.aviso_publicado.actualizado_por is 'Quién lo cambió por última vez. Lo pone la base.';
comment on column empleo.aviso_publicado.version is 'Sube en cada cambio. La pone la base.';

create table empleo.opcion_publicada (
  id uuid not null,
  aviso_publicado_id uuid not null,
  orden smallint not null,
  sueldo nucleo.importe not null,
  moneda_codigo text not null,
  moneda_decimales smallint not null,
  unidad_codigo text not null,
  horas_por_semana smallint not null,
  personas smallint not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint opcion_publicada_pkey primary key (id),
  constraint opcion_publicada_aviso_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict,
  constraint opcion_publicada_unidad_fkey foreign key (unidad_codigo) references empleo.unidad_de_pago (codigo) on delete restrict,
  constraint opcion_publicada_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint opcion_publicada_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict
);
comment on table empleo.opcion_publicada is 'Las opciones de un aviso publicado, con su sueldo a la vista. Su id es el de la opción del aviso.';
comment on column empleo.opcion_publicada.id is 'El id de la opción del aviso.';
comment on column empleo.opcion_publicada.aviso_publicado_id is 'El aviso publicado.';
comment on column empleo.opcion_publicada.orden is 'Su lugar en el aviso.';
comment on column empleo.opcion_publicada.sueldo is 'El sueldo bruto por unidad de pago.';
comment on column empleo.opcion_publicada.moneda_codigo is 'La moneda del sueldo.';
comment on column empleo.opcion_publicada.moneda_decimales is 'Los decimales de esa moneda.';
comment on column empleo.opcion_publicada.unidad_codigo is 'Cómo se paga.';
comment on column empleo.opcion_publicada.horas_por_semana is 'Cuántas horas por semana.';
comment on column empleo.opcion_publicada.personas is 'Cuántas personas busca.';
comment on column empleo.opcion_publicada.creado_en is 'Cuándo nació. Lo pone la base.';
comment on column empleo.opcion_publicada.creado_por is 'Quién la publicó. Lo pone la base.';
comment on column empleo.opcion_publicada.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column empleo.opcion_publicada.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column empleo.opcion_publicada.version is 'Sube en cada cambio. La pone la base.';

-- ---------------------------------------------------------------------------
-- El plano de control: la verificación del RUC, la cola del equipo y cada
-- lectura del equipo. La aplicación no las lee: solo las puertas.
-- ---------------------------------------------------------------------------
create table control.verificacion_negocio (
  id uuid not null,
  negocio_id uuid not null,
  situacion text not null constraint verificacion_negocio_situacion_valida
    check (situacion in ('activo_y_habido', 'no_habido', 'de_baja', 'no_existe')),
  persona_natural boolean not null,
  fuente text not null constraint verificacion_negocio_fuente_presente check (pg_catalog.btrim(fuente) <> ''),
  consultado_en timestamptz not null default pg_catalog.now(),
  constraint verificacion_negocio_pkey primary key (id),
  constraint verificacion_negocio_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict
);
comment on table control.verificacion_negocio is 'Cada consulta del RUC de un negocio y lo que dijo. Sin DNI ni razón social: solo la situación y si es de una persona natural. La última manda. Solo se anexa.';
comment on column control.verificacion_negocio.id is 'UUIDv7.';
comment on column control.verificacion_negocio.negocio_id is 'El negocio. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.verificacion_negocio.situacion is 'activo_y_habido, no_habido, de_baja o no_existe, según la consulta del paquete del país.';
comment on column control.verificacion_negocio.persona_natural is 'Si el RUC es de una persona natural (RUC 10): lo público no muestra su nombre.';
comment on column control.verificacion_negocio.fuente is 'De dónde salió la respuesta (la consulta del padrón, o la de prueba).';
comment on column control.verificacion_negocio.consultado_en is 'Cuándo se hizo la consulta (lo dice el servidor, nunca en el futuro). Manda la más reciente, no la que llegó última.';
alter table empleo.aviso_publicado alter column distrito set statistics 0;
alter table empleo.aviso_publicado alter column nombre_publico set statistics 0;

create table control.revision_del_equipo (
  id uuid not null,
  negocio_id uuid not null,
  aviso_id uuid not null,
  motivo_de_entrada text not null constraint revision_del_equipo_entrada_valida check (motivo_de_entrada in ('primer_aviso')),
  situacion text not null default 'pendiente'
    constraint revision_del_equipo_situacion_valida check (situacion in ('pendiente', 'aprobada', 'rechazada', 'retirada')),
  motivo_codigo text,
  resuelto_por uuid,
  resuelto_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint revision_del_equipo_pkey primary key (id),
  constraint revision_del_equipo_aviso_fkey foreign key (negocio_id, aviso_id) references empleo.aviso (tenant_id, id) on delete restrict,
  constraint revision_del_equipo_resuelto_por_fkey foreign key (resuelto_por) references control.cuenta (id) on delete restrict,
  constraint revision_del_equipo_creado_por_fkey foreign key (creado_por) references control.cuenta (id) on delete restrict,
  constraint revision_del_equipo_actualizado_por_fkey foreign key (actualizado_por) references control.cuenta (id) on delete restrict,
  constraint revision_del_equipo_resolucion check (
    (situacion = 'pendiente' and resuelto_por is null and resuelto_en is null and motivo_codigo is null)
    or (situacion = 'aprobada' and resuelto_por is not null and resuelto_en is not null and motivo_codigo is null)
    or (situacion = 'rechazada' and resuelto_por is not null and resuelto_en is not null and motivo_codigo is not null)
    or (situacion = 'retirada' and resuelto_en is not null and motivo_codigo is null))
);
comment on table control.revision_del_equipo is 'La cola del equipo de Coddvisor: el primer aviso de cada negocio espera aquí su lectura (RF-TAL-06, decisión D4). Rechazar lleva un motivo de la lista cerrada.';
comment on column control.revision_del_equipo.id is 'UUIDv7.';
comment on column control.revision_del_equipo.negocio_id is 'El negocio del aviso.';
comment on column control.revision_del_equipo.aviso_id is 'El aviso que espera.';
comment on column control.revision_del_equipo.motivo_de_entrada is 'Por qué entró a la cola: primer_aviso. Los reportes llegan en R5.';
comment on column control.revision_del_equipo.situacion is 'pendiente, aprobada, rechazada o retirada (el negocio cerró el aviso mientras esperaba). Su ciclo de vida, aparte de estado.';
comment on column control.revision_del_equipo.motivo_codigo is 'El motivo del rechazo, de la lista cerrada. Vacío si no se rechazó.';
comment on column control.revision_del_equipo.resuelto_por is 'La cuenta del equipo que la resolvió.';
comment on column control.revision_del_equipo.resuelto_en is 'Cuándo se resolvió.';
comment on column control.revision_del_equipo.creado_en is 'Cuándo entró a la cola. Lo pone la base.';
comment on column control.revision_del_equipo.creado_por is 'Quién publicó el aviso. Lo pone la base.';
comment on column control.revision_del_equipo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.revision_del_equipo.actualizado_por is 'Quién la cambió por última vez. Lo pone la base.';
comment on column control.revision_del_equipo.version is 'Sube en cada cambio. La pone la base.';

-- De qué negocio es cada aviso público. Lo público no lo dice; las puertas lo
-- revisan antes de tocar una fila pública, para que el id de un aviso visible
-- (que es público) no sirva a otro negocio.
create table control.aviso_publicado_de (
  aviso_publicado_id uuid not null,
  negocio_id uuid not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint aviso_publicado_de_pkey primary key (aviso_publicado_id),
  constraint aviso_publicado_de_aviso_fkey foreign key (negocio_id, aviso_publicado_id) references empleo.aviso (tenant_id, id) on delete restrict
);
comment on table control.aviso_publicado_de is 'De qué negocio es cada aviso público. La escribe la primera vez que se expone y no cambia. Solo la leen las puertas de empleo.';
comment on column control.aviso_publicado_de.aviso_publicado_id is 'El id del aviso público, que es el del aviso.';
comment on column control.aviso_publicado_de.negocio_id is 'El negocio dueño del aviso. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.aviso_publicado_de.creado_en is 'Cuándo se expuso por primera vez.';

select nucleo.preparar_tabla('empleo.unidad_de_pago', 'catalogo');
select nucleo.preparar_tabla('empleo.oficio', 'catalogo');
select nucleo.preparar_tabla('empleo.motivo_del_equipo', 'catalogo');
select nucleo.preparar_tabla('empleo.aviso', 'custodia');
select nucleo.preparar_tabla('empleo.aviso_opcion', 'custodia');
select nucleo.preparar_tabla('empleo.aviso_version', 'libro');
select nucleo.preparar_tabla('empleo.publicacion_usada', 'libro');
select nucleo.preparar_tabla('empleo.operacion', 'custodia');
select nucleo.preparar_tabla('empleo.aviso_publicado', 'comun');
select nucleo.preparar_tabla('empleo.opcion_publicada', 'comun');
select nucleo.preparar_tabla('control.verificacion_negocio', 'control');
select nucleo.preparar_tabla('control.revision_del_equipo', 'control');
select nucleo.preparar_tabla('control.aviso_publicado_de', 'control');


select nucleo.prohibir_borrado('empleo.unidad_de_pago');
select nucleo.prohibir_borrado('empleo.oficio');
select nucleo.prohibir_borrado('empleo.motivo_del_equipo');
select nucleo.prohibir_borrado('empleo.aviso');
select nucleo.prohibir_borrado('empleo.aviso_opcion');
select nucleo.prohibir_borrado('empleo.operacion');
select nucleo.prohibir_borrado('empleo.aviso_publicado');
select nucleo.prohibir_borrado('empleo.opcion_publicada');
select nucleo.prohibir_borrado('control.verificacion_negocio');
select nucleo.prohibir_borrado('control.revision_del_equipo');
select nucleo.prohibir_borrado('control.aviso_publicado_de');
create trigger inmutable before update on control.aviso_publicado_de
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.aviso_publicado_de enable always trigger inmutable;

-- La verificación solo se anexa: la última manda.
create trigger inmutable before update on control.verificacion_negocio
  for each row execute function nucleo.rechazar_cambio_en_libro();
alter table control.verificacion_negocio enable always trigger inmutable;

-- Los sellos de la cola los pone la base (BD-09).
create trigger sello before insert or update on control.revision_del_equipo
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.revision_del_equipo enable always trigger sello;

-- Los índices (BD-11): los de un negocio empiezan por tenant_id.
create index aviso_establecimiento on empleo.aviso (tenant_id, establecimiento_id);
create index aviso_situacion on empleo.aviso (tenant_id, situacion) where estado = 'activo';
create index aviso_oficio on empleo.aviso (tenant_id, oficio_codigo);
create index aviso_opcion_aviso on empleo.aviso_opcion (tenant_id, aviso_id);
create unique index aviso_opcion_orden_unico on empleo.aviso_opcion (tenant_id, aviso_id, orden) where estado = 'activo';
create unique index aviso_version_numero_unico on empleo.aviso_version (tenant_id, aviso_id, numero);
create index publicacion_usada_mes on empleo.publicacion_usada (tenant_id, mes);
create index publicacion_usada_aviso on empleo.publicacion_usada (tenant_id, aviso_id);
create unique index operacion_op_id_unico on empleo.operacion (tenant_id, op_id);
create index aviso_publicado_lista on empleo.aviso_publicado (publicado_en desc, id desc)
  where situacion = 'visible' and estado = 'activo';
create index aviso_publicado_oficio on empleo.aviso_publicado (oficio_codigo);
create index opcion_publicada_aviso on empleo.opcion_publicada (aviso_publicado_id);
create index opcion_publicada_unidad on empleo.opcion_publicada (unidad_codigo);
create index verificacion_negocio_ultima on control.verificacion_negocio (negocio_id, consultado_en desc);
create index revision_del_equipo_aviso on control.revision_del_equipo (negocio_id, aviso_id);
create index aviso_publicado_de_negocio on control.aviso_publicado_de (negocio_id, aviso_publicado_id);
create index revision_del_equipo_cola on control.revision_del_equipo (creado_en, id) where situacion = 'pendiente';
create unique index revision_del_equipo_una_pendiente on control.revision_del_equipo (negocio_id, aviso_id)
  where situacion = 'pendiente' and estado = 'activo';

-- ---------------------------------------------------------------------------
-- La operación ya hecha (op_id). La llaman las puertas de empleo con el
-- negocio abierto: dos pedidos con el mismo op_id a la vez, el segundo espera.
-- ---------------------------------------------------------------------------
create function empleo.operacion_hecha(p_op_id uuid, p_tipo text, p_aviso_id uuid) returns boolean
  language plpgsql volatile
  set search_path = ''
  as $$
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
$$;
comment on function empleo.operacion_hecha(uuid, text, uuid) is 'Si la operación con ese op_id ya se hizo en el negocio abierto. Traba el op_id hasta el final de la transacción. El mismo op_id con otra operación o con otro aviso es CV051.';

create function empleo.anotar_operacion(p_op_id uuid, p_tipo text, p_aviso_id uuid) returns void
  language sql volatile
  set search_path = ''
  as $$
    insert into empleo.operacion (tenant_id, id, op_id, tipo, resultado_id)
    values (nucleo.tenant_actual(), nucleo.uuid_nuevo(), p_op_id, p_tipo, p_aviso_id)
  $$;
comment on function empleo.anotar_operacion(uuid, text, uuid) is 'Anota que la operación con ese op_id ya se hizo, con el aviso que resultó.';

create function empleo.revisar_contexto() returns void
  language plpgsql stable
  set search_path = ''
  as $$
begin
  if nucleo.tenant_actual() is null or nucleo.cuenta_actual() is null then
    raise exception 'Empleo pide una cuenta y un negocio abiertos por el portero' using errcode = 'CV042';
  end if;
  -- Los candados por negocio cuentan después de esperar solo en read committed.
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
end
$$;
comment on function empleo.revisar_contexto() is 'Frena (CV042) una puerta de empleo sin una cuenta y un negocio abiertos por el portero, y (CV055) fuera de read committed, donde sus candados no protegen.';

create function empleo.revisar_permiso(p_permiso text, p_establecimiento uuid) returns void
  language plpgsql stable
  set search_path = ''
  as $$
begin
  if not identidad.tiene_permiso(p_permiso, null) then
    raise exception 'La cuenta no tiene el permiso %', p_permiso using errcode = 'CV044';
  end if;
  -- Con el permiso solo en otro local, el aviso de este local no existe para ella.
  if not identidad.tiene_permiso(p_permiso, p_establecimiento) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
end
$$;
comment on function empleo.revisar_permiso(text, uuid) is 'Frena sin el permiso (CV044), y con el permiso solo en otro local como si el aviso no existiera (CV043, que responde 404).';

grant execute on function empleo.revisar_contexto(), empleo.revisar_permiso(text, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Guardar el aviso (un borrador): con la seguridad por fila del negocio, como
-- la aplicación. Puede quedar incompleto; publicar lo exige todo.
-- ---------------------------------------------------------------------------
create function empleo.guardar_aviso(
  p_op_id uuid,
  p_aviso_id uuid,
  p_establecimiento uuid,
  p_oficio text,
  p_puesto text,
  p_tareas text,
  p_pide_experiencia boolean,
  p_opciones jsonb,
  p_version integer
) returns uuid
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  if empleo.operacion_hecha(p_op_id, 'guardar_aviso', p_aviso_id) then
    return p_aviso_id;
  end if;
  if pg_catalog.jsonb_typeof(p_opciones) is distinct from 'array' then
    raise exception 'Las opciones van en una lista' using errcode = '22023';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', p_establecimiento);
  -- El id de un aviso público de otro negocio no se toma: es suyo.
  if exists (select 1 from control.aviso_publicado_de d
             where d.aviso_publicado_id = p_aviso_id and d.negocio_id <> v_tenant) then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;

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
        puesto = p_puesto, tareas = coalesce(p_tareas, ''), pide_experiencia = coalesce(p_pide_experiencia, false),
        situacion = case when situacion in ('rechazado', 'cerrado') then 'borrador' else situacion end,
        motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_opcion set estado = 'eliminado'
      where tenant_id = v_tenant and aviso_id = p_aviso_id and estado = 'activo';
  else
    insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, tareas, pide_experiencia)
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
        unidad_codigo, horas_por_semana, personas)
      values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_orden,
              nullif(v_opcion ->> 'sueldo', '')::nucleo.importe, v_minimo.moneda_codigo, v_decimales,
              nullif(v_opcion ->> 'unidad', ''), (v_opcion ->> 'horasPorSemana')::smallint,
              (v_opcion ->> 'personas')::smallint);
  end loop;

  perform empleo.anotar_operacion(p_op_id, 'guardar_aviso', p_aviso_id);
  return p_aviso_id;
end
$$;
comment on function empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer) is 'Crea o cambia un aviso que no está publicado, pausado ni en revisión, con sus opciones, para quien tiene permiso de publicar en ese local. Cambiarlo pide la versión que se vio (vacía al crear): si otro lo guardó antes, CV057. Es la única puerta que escribe el aviso vivo: la aplicación solo lo lee. El mismo op_id no lo guarda dos veces.';
grant execute on function empleo.guardar_aviso(uuid, uuid, uuid, text, text, text, boolean, jsonb, integer) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Mostrar el aviso en lo público: lo llaman solo las puertas de publicar y de
-- aprobar, dentro de su transacción. Nadie más la ejecuta.
-- ---------------------------------------------------------------------------
create function empleo.exponer_aviso(p_aviso_id uuid) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
  select v.situacion, v.persona_natural into strict v_ver from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  v_visible := v_ver.situacion = 'activo_y_habido';

  update empleo.aviso set situacion = case when v_visible then 'publicado' else 'pausado' end,
      motivo_del_equipo = null, publicado_en = pg_catalog.now(),
      vence_en = pg_catalog.now() + pg_catalog.make_interval(days => v_dias)
    where tenant_id = v_tenant and id = p_aviso_id and estado = 'activo'
    returning * into strict v_aviso;
  select e.pais_codigo, coalesce(l.distrito, l.division_territorial) as distrito, t.nombre
    into strict v_lugar
    from nucleo.establecimiento l
    join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    join nucleo.tenant t on t.id = l.tenant_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  select max(x.numero) into strict v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;

  insert into empleo.aviso_publicado (id, pais_codigo, distrito, oficio_codigo, puesto, tareas, pide_experiencia,
      nombre_publico, ruc_activo_y_habido, numero_de_version, situacion, publicado_en, vence_en)
    values (v_aviso.id, v_lugar.pais_codigo, v_lugar.distrito, v_aviso.oficio_codigo, v_aviso.puesto, v_aviso.tareas,
            v_aviso.pide_experiencia, case when v_ver.persona_natural then null else v_lugar.nombre end,
            v_visible, v_numero, case when v_visible then 'visible' else 'pausado' end,
            v_aviso.publicado_en, v_aviso.vence_en)
    on conflict (id) do update set pais_codigo = excluded.pais_codigo, distrito = excluded.distrito,
      oficio_codigo = excluded.oficio_codigo, puesto = excluded.puesto, tareas = excluded.tareas,
      pide_experiencia = excluded.pide_experiencia, nombre_publico = excluded.nombre_publico,
      ruc_activo_y_habido = excluded.ruc_activo_y_habido, numero_de_version = excluded.numero_de_version,
      situacion = excluded.situacion, publicado_en = excluded.publicado_en, vence_en = excluded.vence_en,
      estado = 'activo';

  update empleo.opcion_publicada p set estado = 'eliminado'
    where p.aviso_publicado_id = p_aviso_id and p.estado = 'activo'
      and not exists (select 1 from empleo.aviso_opcion o
                      where o.tenant_id = v_tenant and o.id = p.id and o.aviso_id = p_aviso_id and o.estado = 'activo');
  insert into empleo.opcion_publicada (id, aviso_publicado_id, orden, sueldo, moneda_codigo, moneda_decimales,
      unidad_codigo, horas_por_semana, personas)
    select o.id, p_aviso_id, o.orden, o.sueldo, o.moneda_codigo, o.moneda_decimales, o.unidad_codigo,
           o.horas_por_semana, o.personas
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
    on conflict (id) do update set orden = excluded.orden, sueldo = excluded.sueldo,
      moneda_codigo = excluded.moneda_codigo, moneda_decimales = excluded.moneda_decimales,
      unidad_codigo = excluded.unidad_codigo, horas_por_semana = excluded.horas_por_semana,
      personas = excluded.personas, estado = 'activo';
end
$$;
comment on function empleo.exponer_aviso(uuid) is 'Pone el aviso del negocio abierto en lo público, sin la dirección ni el negocio en la lista, con su vencimiento según el plan. Si el RUC ya no está activo y habido, lo deja pausado. Una fila pública de otro negocio con el mismo id es CV043. La llaman solo publicar_aviso y la aprobación del equipo; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- Publicar o renovar (RF-TAL-03 a 06): todo en la misma transacción.
-- ---------------------------------------------------------------------------
create function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
  v_ruc text;
  v_persona_natural boolean;
  v_pais text;
  v_zona text;
  v_fecha date;
  v_cuantas integer;
  v_tope integer;
  v_faltan text;
  v_bajo text;
  v_minimo nucleo.parametro_legal;
  v_mes date;
  v_numero integer;
begin
  perform empleo.revisar_contexto();
  -- Un candado por negocio ordena publicar, anotar el RUC y contar las del mes.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if empleo.operacion_hecha(p_op_id, 'publicar_aviso', p_aviso_id) then
    return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  if v_aviso.situacion = 'en_revision' then
    raise exception 'El aviso ya espera la revisión del equipo' using errcode = 'CV045';
  end if;

  -- RF-TAL-04: solo con el RUC activo y habido, según su última consulta.
  select v.situacion, v.persona_natural into v_ruc, v_persona_natural from control.verificacion_negocio v
    where v.negocio_id = v_tenant and v.estado = 'activo'
    order by v.consultado_en desc, v.id desc limit 1;
  if v_ruc is distinct from 'activo_y_habido' then
    raise exception 'El RUC del negocio no está activo y habido' using errcode = 'CV046',
      detail = coalesce(v_ruc, 'sin_consulta');
  end if;

  select e.pais_codigo, l.zona_horaria into strict v_pais, v_zona
    from nucleo.establecimiento l join nucleo.empresa e on e.tenant_id = l.tenant_id and e.id = l.empresa_id
    where l.tenant_id = v_tenant and l.id = v_aviso.establecimiento_id;
  v_fecha := (pg_catalog.now() at time zone v_zona)::date;

  -- Pausado por el RUC y todavía vigente: vuelve a mostrarse sin gastar otra publicación.
  -- No se pudo cambiar mientras estuvo pausado (guardar_aviso), así que lo
  -- público es lo publicado; vuelve con la insignia y el nombre de la última consulta.
  if v_aviso.situacion = 'pausado' and v_aviso.vence_en > pg_catalog.now() then
    update empleo.aviso set situacion = 'publicado' where tenant_id = v_tenant and id = p_aviso_id;
    update empleo.aviso_publicado p set situacion = 'visible', ruc_activo_y_habido = true,
        nombre_publico = case when v_persona_natural then null
                              else (select t.nombre from nucleo.tenant t where t.id = v_tenant) end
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
                               ('horasPorSemana', o.horas_por_semana is null), ('personas', o.personas is null)) f(campo, falta)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo' and f.falta;
  if v_faltan is not null then
    raise exception 'A una opción le falta un dato' using errcode = 'CV047', detail = v_faltan;
  end if;
  v_minimo := nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.mensual', v_fecha);
  -- sueldo × denominador ≥ mínimo × numerador: exacto, sin dividir ni redondear.
  select pg_catalog.string_agg(o.orden::text, ',' order by o.orden) into v_bajo
    from empleo.aviso_opcion o
    cross join lateral (select (nucleo.parametro_vigente(v_pais, 'laboral.sueldo_minimo.por_unidad.' || o.unidad_codigo, v_fecha)).valor) f(fraccion)
    where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo'
      and (o.moneda_codigo <> v_minimo.moneda_codigo
           or o.sueldo::numeric * pg_catalog.split_part(f.fraccion, '/', 2)::numeric
              < v_minimo.valor::numeric * pg_catalog.split_part(f.fraccion, '/', 1)::numeric);
  if v_bajo is not null then
    raise exception 'El sueldo de una opción queda bajo el mínimo vigente' using errcode = 'CV049', detail = v_bajo;
  end if;

  -- RF-TAL-05: una publicación del mes, contada con el negocio trabado desde el principio.
  v_mes := pg_catalog.date_trunc('month', v_fecha)::date;
  if (select count(*) from empleo.publicacion_usada p where p.tenant_id = v_tenant and p.mes = v_mes)
     >= configuracion.derecho_del_negocio('talento.publicaciones_al_mes') then
    raise exception 'El negocio ya usó las publicaciones de su plan en el mes' using errcode = 'CV050';
  end if;
  insert into empleo.publicacion_usada (tenant_id, id, aviso_id, tipo, mes)
    values (v_tenant, nucleo.uuid_nuevo(), p_aviso_id,
            case when v_aviso.publicado_en is null then 'publicacion' else 'renovacion' end, v_mes);

  select coalesce(max(x.numero), 0) + 1 into v_numero from empleo.aviso_version x
    where x.tenant_id = v_tenant and x.aviso_id = p_aviso_id;
  insert into empleo.aviso_version (tenant_id, id, aviso_id, numero, contenido)
    select v_tenant, nucleo.uuid_nuevo(), p_aviso_id, v_numero,
      pg_catalog.jsonb_build_object('puesto', v_aviso.puesto, 'tareas', v_aviso.tareas,
        'oficio', v_aviso.oficio_codigo, 'pideExperiencia', v_aviso.pide_experiencia,
        'opciones', pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', o.id, 'orden', o.orden,
          'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'personas', o.personas) order by o.orden))
    from empleo.aviso_opcion o where o.tenant_id = v_tenant and o.aviso_id = p_aviso_id and o.estado = 'activo';

  -- RF-TAL-06: mientras el equipo no apruebe un primer aviso del negocio, va a su cola.
  if exists (select 1 from control.revision_del_equipo r
             where r.negocio_id = v_tenant and r.situacion = 'aprobada' and r.estado = 'activo') then
    perform empleo.exponer_aviso(p_aviso_id);
  else
    update empleo.aviso set situacion = 'en_revision', motivo_del_equipo = null
      where tenant_id = v_tenant and id = p_aviso_id;
    insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
      values (nucleo.uuid_nuevo(), v_tenant, p_aviso_id, 'primer_aviso');
  end if;

  perform empleo.anotar_operacion(p_op_id, 'publicar_aviso', p_aviso_id);
  return (select a.situacion from empleo.aviso a where a.tenant_id = v_tenant and a.id = p_aviso_id);
end
$$;
comment on function empleo.publicar_aviso(uuid, uuid) is 'Publica o renueva un aviso del negocio abierto, en una sola transacción: revisa el permiso en su local, el RUC activo y habido, cada opción entera y sobre el mínimo vigente a la fecha del local, y una publicación del mes con el negocio trabado. Anexa la publicación usada y la versión. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola. El mismo op_id no publica dos veces. Devuelve la situación del aviso.';
grant execute on function empleo.publicar_aviso(uuid, uuid) to coddvisor_app;

create function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_aviso empleo.aviso;
begin
  perform empleo.revisar_contexto();
  -- El mismo candado que publicar y que la aprobación del equipo: cerrar y
  -- aprobar a la vez no sacan al público un aviso cerrado.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  if empleo.operacion_hecha(p_op_id, 'cerrar_aviso', p_aviso_id) then
    return 'cerrado';
  end if;
  select * into v_aviso from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = p_aviso_id and a.estado = 'activo' for update;
  if not found then
    raise exception 'El aviso no existe para esta cuenta' using errcode = 'CV043';
  end if;
  perform empleo.revisar_permiso('talento.publicar_avisos', v_aviso.establecimiento_id);
  update empleo.aviso set situacion = 'cerrado' where tenant_id = v_tenant and id = p_aviso_id;
  -- Si esperaba al equipo, su caso se retira: lo que el equipo lea después no aprueba nada.
  update control.revision_del_equipo r
    set situacion = 'retirada', resuelto_por = nucleo.cuenta_actual(), resuelto_en = pg_catalog.now()
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.situacion = 'pendiente' and r.estado = 'activo';
  update empleo.aviso_publicado set situacion = 'cerrado'
    where id = p_aviso_id
      and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  perform empleo.anotar_operacion(p_op_id, 'cerrar_aviso', p_aviso_id);
  return 'cerrado';
end
$$;
comment on function empleo.cerrar_aviso(uuid, uuid) is 'Cierra un aviso del negocio abierto: deja de mostrarse en lo público, y si esperaba al equipo su caso queda retirado. Toma el candado del negocio. El mismo op_id no lo hace dos veces.';
grant execute on function empleo.cerrar_aviso(uuid, uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- RF-TAL-04: lo que dijo la consulta del RUC. Si dejó de estar activo y
-- habido, los avisos públicos del negocio se pausan en la misma transacción.
-- ---------------------------------------------------------------------------
create function empleo.anotar_verificacion(
  p_identificador text,
  p_situacion text,
  p_persona_natural boolean,
  p_fuente text,
  p_consultado_en timestamptz
) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_consultado_en timestamptz := least(p_consultado_en, pg_catalog.now());
begin
  perform empleo.revisar_contexto();
  -- Anota quien puede publicar en algún local del negocio; un vendedor, no (CV044).
  if not identidad.tiene_permiso('talento.publicar_avisos', null) then
    raise exception 'La cuenta no tiene el permiso talento.publicar_avisos' using errcode = 'CV044';
  end if;
  -- Lo consultado es el RUC de este negocio: si la sesión cambió de negocio
  -- mientras se consultaba, lo de uno no se anota en otro.
  if p_consultado_en is null or not exists (
       select 1 from nucleo.empresa e
       where e.tenant_id = v_tenant and e.identificador_tributario = p_identificador and e.estado = 'activo') then
    raise exception 'La consulta no es del RUC de este negocio' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_tenant::text, 0));
  insert into control.verificacion_negocio (id, negocio_id, situacion, persona_natural, fuente, consultado_en)
    values (nucleo.uuid_nuevo(), v_tenant, p_situacion, p_persona_natural, p_fuente, v_consultado_en);
  -- Una respuesta vieja que llega tarde queda en el registro, pero no manda.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = v_tenant and v.estado = 'activo' and v.consultado_en > v_consultado_en) then
    return;
  end if;
  if p_situacion <> 'activo_y_habido' then
    update empleo.aviso_publicado p set situacion = 'pausado'
      from control.aviso_publicado_de d
      where d.aviso_publicado_id = p.id and d.negocio_id = v_tenant and p.situacion = 'visible';
    update empleo.aviso set situacion = 'pausado' where tenant_id = v_tenant and situacion = 'publicado';
  end if;
end
$$;
comment on function empleo.anotar_verificacion(text, text, boolean, text, timestamptz) is 'Anota en el negocio abierto lo que dijo la consulta de su RUC (CV043 si el RUC no es el suyo), que hace el servidor con el puerto del país, si la cuenta puede publicar (CV044). Manda la consulta más reciente por su hora, no la que llega última. Si no está activo y habido, pausa sus avisos públicos en la misma transacción, con el candado del negocio. No guarda el RUC ni la razón social.';
grant execute on function empleo.anotar_verificacion(text, text, boolean, text, timestamptz) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Los catálogos de fábrica. Iguales en todo país; sus nombres, en el catálogo
-- de textos.
-- ---------------------------------------------------------------------------
insert into empleo.unidad_de_pago (codigo, clave_de_texto, orden) values
  ('hora', 'talento.unidades.hora', 1),
  ('dia', 'talento.unidades.dia', 2),
  ('semana', 'talento.unidades.semana', 3),
  ('mes', 'talento.unidades.mes', 4);
insert into empleo.oficio (codigo, clave_de_texto, orden) values
  ('tienda', 'talento.oficios.tienda', 1),
  ('cocina', 'talento.oficios.cocina', 2),
  ('mesas', 'talento.oficios.mesas', 3),
  ('caja', 'talento.oficios.caja', 4),
  ('reparto', 'talento.oficios.reparto', 5),
  ('almacen', 'talento.oficios.almacen', 6),
  ('limpieza', 'talento.oficios.limpieza', 7),
  ('panaderia', 'talento.oficios.panaderia', 8),
  ('ventas', 'talento.oficios.ventas', 9),
  ('otro', 'talento.oficios.otro', 99);
insert into empleo.motivo_del_equipo (codigo, clave_de_texto, orden) values
  ('discrimina', 'talento.motivos_del_equipo.discrimina', 1),
  ('cobra_a_quien_postula', 'talento.motivos_del_equipo.cobra_a_quien_postula', 2),
  ('no_es_un_trabajo', 'talento.motivos_del_equipo.no_es_un_trabajo', 3),
  ('datos_que_no_cuadran', 'talento.motivos_del_equipo.datos_que_no_cuadran', 4);
