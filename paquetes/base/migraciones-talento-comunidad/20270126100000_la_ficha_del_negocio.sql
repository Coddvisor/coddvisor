-- La ficha del negocio y el cambio que espera al equipo (RF-TAL-54; R46 de
-- Talento, T3).
--
-- La ficha guarda lo vigente. El nombre no está aquí: es nucleo.tenant.nombre, uno
-- solo para todo Coddvisor. Un nombre o una frase nuevos de un negocio ya aprobado
-- viven en control.cambio_de_ficha hasta que el equipo los lee (plan de R46,
-- decisiones 1 y 2): así nada de lo que espera se puede mostrar por error.
-- Errores propios: ninguno. Usa CV002.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La ficha vigente
-- ---------------------------------------------------------------------------
create table empleo.ficha_del_negocio (
  tenant_id uuid not null,
  id uuid not null,
  giro_codigo text,
  desde_anio smallint constraint ficha_del_negocio_desde_anio_valido check (desde_anio between 1500 and 9999),
  tamano_codigo text,
  frase text constraint ficha_del_negocio_frase_valida check (pg_catalog.btrim(frase) <> '' and pg_catalog.char_length(frase) <= 10000),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint ficha_del_negocio_pkey primary key (tenant_id, id),
  constraint ficha_del_negocio_una_por_negocio unique (tenant_id),
  constraint ficha_del_negocio_tenant_fkey foreign key (tenant_id) references nucleo.tenant (id) on delete restrict,
  constraint ficha_del_negocio_giro_fkey foreign key (giro_codigo) references empleo.giro_del_negocio (codigo) on delete restrict,
  constraint ficha_del_negocio_tamano_fkey foreign key (tamano_codigo) references empleo.tamano_del_negocio (codigo) on delete restrict
);
comment on table empleo.ficha_del_negocio is 'Lo que el negocio cuenta de sí mismo en sus avisos, además de su nombre (RF-TAL-54): una fila por negocio, desde que la guarda por primera vez. La escriben solo las puertas de la ficha. Lo que espera al equipo no está aquí: está en control.cambio_de_ficha.';
comment on column empleo.ficha_del_negocio.tenant_id is 'El negocio.';
comment on column empleo.ficha_del_negocio.id is 'UUIDv7.';
comment on column empleo.ficha_del_negocio.giro_codigo is 'A qué se dedica, de empleo.giro_del_negocio. Vacío si no lo dijo.';
comment on column empleo.ficha_del_negocio.desde_anio is 'Desde qué año trabaja. Vacío si no lo dijo.';
comment on column empleo.ficha_del_negocio.tamano_codigo is 'Cuántas personas trabajan, en rangos, de empleo.tamano_del_negocio. Vacío si prefirió no decirlo.';
comment on column empleo.ficha_del_negocio.frase is '[personal] La frase vigente que cuenta cómo es el negocio: la escribe a mano su dueña. Vacía si no la escribió, si el RUC es de una persona natural o si se olvidó.';
comment on column empleo.ficha_del_negocio.creado_en is 'Cuándo se guardó por primera vez. Lo pone la base.';
comment on column empleo.ficha_del_negocio.creado_por is 'Quién la guardó por primera vez. Lo pone la base.';
comment on column empleo.ficha_del_negocio.actualizado_en is 'Cuándo cambió por última vez, ella o el cambio que espera. Lo pone la base.';
comment on column empleo.ficha_del_negocio.actualizado_por is 'Quién la cambió por última vez. Vacío si lo hizo el equipo de Coddvisor al resolver: quién fue está en control.lectura_del_equipo. Lo pone la base.';
comment on column empleo.ficha_del_negocio.version is 'Sube al guardar, al cancelar y al resolver: una sola para toda la ficha, también para lo que espera. La pone la base.';
alter table empleo.ficha_del_negocio alter column frase set statistics 0;
select nucleo.preparar_tabla('empleo.ficha_del_negocio', 'custodia');
select nucleo.prohibir_borrado('empleo.ficha_del_negocio');
grant select, insert, update on empleo.ficha_del_negocio to coddvisor_puertas_empleo;

-- ---------------------------------------------------------------------------
-- El cambio que espera (plano de control): la aplicación no lo lee ni lo escribe
-- ---------------------------------------------------------------------------
create table control.cambio_de_ficha (
  id uuid not null,
  negocio_id uuid not null,
  pais_codigo text not null constraint cambio_de_ficha_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  nombre text constraint cambio_de_ficha_nombre_valido check (pg_catalog.btrim(nombre) <> '' and pg_catalog.char_length(nombre) <= 10000),
  frase text constraint cambio_de_ficha_frase_valida check (pg_catalog.btrim(frase) <> '' and pg_catalog.char_length(frase) <= 10000),
  situacion text not null default 'pendiente'
    constraint cambio_de_ficha_situacion_valida check (situacion in ('pendiente', 'aprobado', 'no_aprobado', 'cancelado')),
  motivo_codigo text,
  resuelto_en timestamptz,
  vaciado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint cambio_de_ficha_pkey primary key (id),
  constraint cambio_de_ficha_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  constraint cambio_de_ficha_resuelto_con_fecha check ((situacion = 'pendiente') = (resuelto_en is null)),
  constraint cambio_de_ficha_no_aprobado_con_motivo check ((situacion = 'no_aprobado') = (motivo_codigo is not null)),
  -- Trae algo mientras no se vacía; vacío, ya no espera. Uno cancelado nace vacío.
  constraint cambio_de_ficha_vacio_entero check (
    case when vaciado_en is null then (nombre is not null or frase is not null) and situacion <> 'cancelado'
         else nombre is null and frase is null and situacion <> 'pendiente' end)
);
comment on table control.cambio_de_ficha is 'El nombre o la frase nuevos de un negocio que el equipo ya aprobó, mientras esperan a que el equipo los lea (RF-TAL-54), y cómo terminó cada uno. Uno solo pendiente por negocio: guardar otro cambia ese mismo. Lo leen el negocio y el equipo que revisa la cola, cada uno por su puerta; ninguna otra pantalla muestra lo que espera.';
comment on column control.cambio_de_ficha.id is 'UUIDv7.';
comment on column control.cambio_de_ficha.negocio_id is 'El negocio.';
comment on column control.cambio_de_ficha.pais_codigo is 'El país del negocio, en ISO 3166-1 de dos letras: dice qué plazo le toca.';
comment on column control.cambio_de_ficha.nombre is '[personal] El nombre propuesto, tal cual. Vacío si no cambia el nombre, o al vaciar el cambio.';
comment on column control.cambio_de_ficha.frase is '[personal] La frase propuesta, tal cual. Vacía si no cambia la frase, o al vaciar el cambio.';
comment on column control.cambio_de_ficha.situacion is 'pendiente: espera al equipo. aprobado: se ve en sus avisos. no_aprobado: sigue lo anterior, con su motivo. cancelado: el negocio lo canceló, o volvió a lo que ya se veía. Su ciclo de vida, aparte de estado.';
comment on column control.cambio_de_ficha.motivo_codigo is 'Por qué no se aprobó, de empleo.motivo_de_la_ficha. Sin clave foránea: una tabla de control no apunta al catálogo de un módulo (BD-03); lo revisa la puerta.';
comment on column control.cambio_de_ficha.resuelto_en is 'Cuándo terminó. Quién del equipo lo resolvió está en control.lectura_del_equipo. De aquí corre su plazo (talento.dias_de_cambios_de_la_ficha).';
comment on column control.cambio_de_ficha.vaciado_en is 'Cuándo se vació su texto. Vacío mientras lo guarda.';
comment on column control.cambio_de_ficha.creado_en is 'Cuándo entró a la cola. Lo pone la base.';
comment on column control.cambio_de_ficha.creado_por is 'La cuenta del negocio que lo pidió. Lo pone la base.';
comment on column control.cambio_de_ficha.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.cambio_de_ficha.actualizado_por is 'La cuenta del negocio que lo cambió por última vez. Vacío si lo resolvió el equipo. Lo pone la base.';
comment on column control.cambio_de_ficha.version is 'Sube en cada cambio: el equipo aprueba la que leyó. La pone la base.';
alter table control.cambio_de_ficha
  alter column nombre set statistics 0,
  alter column frase set statistics 0;
select nucleo.preparar_tabla('control.cambio_de_ficha', 'control');
select nucleo.prohibir_borrado('control.cambio_de_ficha');
create trigger sello before insert or update on control.cambio_de_ficha
  for each row execute function nucleo.sellar_fila_de_control();
-- Uno solo en espera por negocio, aunque dos guarden a la vez.
create unique index cambio_de_ficha_uno_pendiente on control.cambio_de_ficha (negocio_id) where situacion = 'pendiente';
-- El último del negocio, para decirle el motivo; y todos los suyos, al olvidar.
create index cambio_de_ficha_del_negocio on control.cambio_de_ficha (negocio_id, creado_en);
-- La cola, el más antiguo primero; y el plazo de lo resuelto.
create index cambio_de_ficha_en_espera on control.cambio_de_ficha (creado_en, id) where situacion = 'pendiente';
create index cambio_de_ficha_por_vaciar on control.cambio_de_ficha (resuelto_en) where vaciado_en is null and situacion <> 'pendiente';
grant select, insert, update on control.cambio_de_ficha to coddvisor_puertas_empleo;

create function empleo.cambio_de_ficha_solo_avanza() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function empleo.cambio_de_ficha_solo_avanza() is 'Frena todo cambio de control.cambio_de_ficha que no sea reemplazar, cancelar o resolver el que espera, o vaciar el texto de uno resuelto (RF-TAL-54).';
revoke execute on function empleo.cambio_de_ficha_solo_avanza() from public;
create trigger solo_avanza before update on control.cambio_de_ficha
  for each row execute function empleo.cambio_de_ficha_solo_avanza();
alter table control.cambio_de_ficha enable always trigger solo_avanza;

-- La huella de guardar la ficha lleva el nombre y la frase que se pidieron.
comment on column empleo.operacion.tipo is 'Qué operación fue: guardar_aviso, publicar_aviso, cerrar_aviso, leer_postulaciones, responder, proponer_entrevista, cancelar_entrevista, contacto, escribir_mensaje, aceptar_terminos, guardar_ficha o cancelar_cambio_de_ficha.';
comment on column empleo.operacion.huella is '[personal] SHA-256 de lo que pidió la operación (empleo.huella): el mismo op_id con otros datos es CV051. Vacía en las de R2, que comparan su aviso. No lleva secreto: la de un mensaje confirma el texto que el negocio le escribió a la persona a quien lo adivine, y la de guardar la ficha, el nombre y la frase que pidió. La de un mensaje se vacía con la postulación (empleo.vaciar_postulacion); la de la ficha, al guardar otra, al cancelar, al plazo del cambio y al olvidar.';
