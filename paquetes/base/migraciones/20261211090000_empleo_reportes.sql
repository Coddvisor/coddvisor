-- El módulo empleo (ola 5, rebanada R5, primera parte): reportar un aviso
-- (RF-TAL-17), con las decisiones de la fundadora del 7-dic-2026
-- (arquitectura/propuestas/talento.md y el plan de R5). Solo agrega, salvo lo
-- que se contrae abajo con su motivo. Lo que hace:
--   D1. Un reporte solo anota: llega a la cola del equipo, que lo desestima
--       (el aviso sigue a la vista) o retira el aviso. Sin pausa automática.
--       «Posible trata» va primero en la cola (la gravedad del motivo).
--   D2. Los motivos son una lista cerrada, sin texto libre (empleo.motivo_de_reporte).
--   D3. Sin guardar la IP: un caso pendiente por aviso, un tope por aviso y
--       día (talento.reportes_por_aviso_al_dia; pasado el tope solo se cuenta,
--       sin fila) y un tope por cuenta (talento.reportes_por_cuenta_al_dia,
--       CV082). El freno por IP vive en la memoria del servidor.
--   D4. Los reportes después de desestimar se suman al caso resuelto; uno
--       nuevo se abre pasados talento.dias_tras_desestimar días, si el aviso
--       cambió de versión o si llega un motivo más grave que los del caso
--       desestimado (revisión de base: si no, un reporte leve desestimado
--       tapaba un «posible trata» por días).
--   D5. Desde Mis postulaciones reporta la persona con una postulación suya
--       a ese aviso, aunque ya no sea público.
--   D6. Retirar el aviso cancela sus entrevistas vigentes (cancelada_por
--       coddvisor) y desde ese momento el celular no se entrega.
--   Un aviso retirado que el negocio vuelve a publicar pasa otra vez por el
--   equipo: entra a la cola como aviso_retirado (revisión de base de R5).
-- Hallazgo que se corrige: el índice de un caso pendiente era por negocio y
-- aviso sin mirar el motivo de entrada, así que un caso de cancelaciones y
-- uno de primer aviso (o un reporte) del mismo aviso chocaban. Ahora es por
-- negocio, aviso y motivo de entrada.
-- La cola guarda la gravedad en el caso (la sube cada reporte) y corta en su
-- límite con un índice, sin leer los reportes de cada caso pendiente.
-- Error propio nuevo:
--   CV082  la cuenta llegó al tope de reportes del día (el detalle dice cuándo se libera)
-- Usa también CV043, CV051, CV054, CV055, CV058 y CV070.
-- El orden de los candados: el de la persona (si reporta con su cuenta),
-- después el del negocio (empleo.publicaciones|<negocio>), como publicar,
-- cerrar y la resolución del equipo. Retirar toma después las postulaciones
-- del aviso con «for update», en orden de id, y al final sus entrevistas.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- El catálogo de motivos (D2), con su gravedad para ordenar la cola (D1)
-- ---------------------------------------------------------------------------
create table empleo.motivo_de_reporte (
  codigo text not null constraint motivo_de_reporte_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  gravedad smallint not null constraint motivo_de_reporte_gravedad_valida check (gravedad >= 0),
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint motivo_de_reporte_pkey primary key (codigo)
);
comment on table empleo.motivo_de_reporte is 'La lista cerrada de motivos para reportar un aviso (RF-TAL-17, decisión D2 de la fundadora y el abogado). Sin texto libre. Se cambia cambiando el requerimiento.';
comment on column empleo.motivo_de_reporte.codigo is 'El código estable del motivo.';
comment on column empleo.motivo_de_reporte.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo lee quien reporta y el equipo.';
comment on column empleo.motivo_de_reporte.gravedad is 'Cuán grave es: la cola del equipo muestra primero el caso con el motivo más grave (decisión D1: «posible trata» primero). Un caso sin reportes pesa cero.';
comment on column empleo.motivo_de_reporte.orden is 'En qué orden se muestran.';
comment on column empleo.motivo_de_reporte.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.motivo_de_reporte', 'catalogo');
select nucleo.prohibir_borrado('empleo.motivo_de_reporte');

insert into empleo.motivo_de_reporte (codigo, clave_de_texto, gravedad, orden) values
  ('cobra_a_quien_postula', 'talento.reportes.motivos.cobra_a_quien_postula', 2, 1),
  ('discrimina', 'talento.reportes.motivos.discrimina', 1, 2),
  ('no_es_un_trabajo', 'talento.reportes.motivos.no_es_un_trabajo', 0, 3),
  ('sueldo_o_datos_distintos', 'talento.reportes.motivos.sueldo_o_datos_distintos', 0, 4),
  ('pide_datos_sensibles', 'talento.reportes.motivos.pide_datos_sensibles', 2, 5),
  ('posible_trata', 'talento.reportes.motivos.posible_trata', 3, 6);

-- ---------------------------------------------------------------------------
-- La cola del equipo: entra el reporte, y un caso pendiente por motivo de entrada
-- ---------------------------------------------------------------------------
alter table control.revision_del_equipo drop constraint revision_del_equipo_entrada_valida;
alter table control.revision_del_equipo add constraint revision_del_equipo_entrada_valida
  check (motivo_de_entrada in ('primer_aviso', 'cancelaciones', 'reporte', 'aviso_retirado'));
comment on column control.revision_del_equipo.motivo_de_entrada is 'Por qué entró a la cola: primer_aviso (espera su lectura), cancelaciones (el negocio canceló demasiadas entrevistas aceptadas; el aviso es el de la última) reporte (alguien reportó el aviso, RF-TAL-17; sus reportes están en control.reporte_de_aviso) o aviso_retirado (el negocio vuelve a publicar un aviso que el equipo retiró por un reporte: espera su lectura como un primer aviso).';
comment on column control.revision_del_equipo.aviso_id is 'El aviso que espera (primer_aviso o aviso_retirado), el de la última entrevista cancelada (cancelaciones) o el reportado (reporte).';
comment on column control.revision_del_equipo.situacion is 'pendiente, aprobada, rechazada o retirada (el negocio cerró el aviso mientras esperaba). En un reporte, aprobada es desestimado (el aviso sigue a la vista) y rechazada es el aviso retirado. Su ciclo de vida, aparte de estado.';
comment on column control.revision_del_equipo.creado_por is 'Quién publicó el aviso. Vacío en un caso de reporte: nunca dice quién reportó. Lo pone la base.';
comment on table control.revision_del_equipo is 'La cola del equipo de Coddvisor: el primer aviso de cada negocio espera aquí su lectura (RF-TAL-06, decisión D4), entra el negocio que cancela demasiadas entrevistas aceptadas (RF-TAL-14, decisión 2 del 7-dic-2026) y el aviso reportado (RF-TAL-17). Rechazar lleva un motivo de la lista cerrada. Un caso pendiente por negocio, aviso y motivo de entrada.';

-- contraer: el índice de un caso pendiente miraba solo el negocio y el aviso;
-- un caso de cancelaciones y otro de primer aviso o de reporte del mismo aviso
-- chocaban (hallazgo de R5). Se crea el nuevo, más angosto en lo que frena,
-- antes de quitar el viejo, en la misma transacción.
create unique index revision_del_equipo_una_pendiente_por_motivo
  on control.revision_del_equipo (negocio_id, aviso_id, motivo_de_entrada)
  where situacion = 'pendiente' and estado = 'activo';
drop index control.revision_del_equipo_una_pendiente;

-- La gravedad del caso, para ordenar la cola sin leer sus reportes: la sube
-- cada reporte que llega (D1). Con valor fijo, agregarla no reescribe la tabla.
alter table control.revision_del_equipo add column gravedad smallint not null default 0
  constraint revision_del_equipo_gravedad_valida check (gravedad >= 0);
comment on column control.revision_del_equipo.gravedad is 'La gravedad del motivo más grave de sus reportes (empleo.motivo_de_reporte.gravedad), que sube con cada reporte; cero en un caso sin reportes. La cola muestra primero el más grave (D1).';

-- contraer: la cola se ordena por gravedad y después por antigüedad; el
-- índice viejo (solo antigüedad) ya no le sirve. Se crea el nuevo antes de
-- quitar el viejo, en la misma transacción.
create index revision_del_equipo_cola_por_gravedad
  on control.revision_del_equipo (gravedad desc, creado_en, id)
  where situacion = 'pendiente' and estado = 'activo';
drop index control.revision_del_equipo_cola;

-- ---------------------------------------------------------------------------
-- Los reportes (plano de control): sin IP, sin texto libre, y la cuenta solo
-- se vacía. La aplicación no los lee; los escriben solo las puertas.
-- ---------------------------------------------------------------------------
create table control.reporte_de_aviso (
  id uuid not null,
  op_id uuid not null,
  aviso_publicado_id uuid not null,
  negocio_id uuid not null,
  revision_id uuid not null,
  motivo_codigo text not null,
  origen text not null constraint reporte_de_aviso_origen_valido check (origen in ('ficha', 'postulacion')),
  numero_de_version integer not null constraint reporte_de_aviso_version_valida check (numero_de_version >= 1),
  cuenta_id uuid,
  reportado_en timestamptz not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint reporte_de_aviso_pkey primary key (id),
  constraint reporte_de_aviso_aviso_fkey foreign key (negocio_id, aviso_publicado_id) references empleo.aviso (tenant_id, id) on delete restrict,
  constraint reporte_de_aviso_publicado_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict,
  constraint reporte_de_aviso_revision_fkey foreign key (revision_id) references control.revision_del_equipo (id) on delete restrict,
  constraint reporte_de_aviso_motivo_fkey foreign key (motivo_codigo) references empleo.motivo_de_reporte (codigo) on delete restrict,
  constraint reporte_de_aviso_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict
);
comment on table control.reporte_de_aviso is 'Cada reporte de un aviso (RF-TAL-17): el motivo de la lista cerrada, de dónde vino y el caso de la cola al que se sumó. Nunca la IP ni un texto libre. Solo se anexa; lo único que cambia es la cuenta, que se vacía al olvidar a la persona. El equipo ve cuántos hubo por motivo, nunca quién reportó.';
comment on column control.reporte_de_aviso.id is 'UUIDv7.';
comment on column control.reporte_de_aviso.op_id is 'El número de la operación, que manda quien reporta: repetirlo con lo mismo responde lo mismo y no suma otro reporte; con otros datos, CV051.';
comment on column control.reporte_de_aviso.aviso_publicado_id is 'El aviso público reportado.';
comment on column control.reporte_de_aviso.negocio_id is 'El negocio del aviso. No se llama tenant_id: esta tabla es del plano de control.';
comment on column control.reporte_de_aviso.revision_id is 'El caso de la cola del equipo al que se sumó.';
comment on column control.reporte_de_aviso.motivo_codigo is 'El motivo, de empleo.motivo_de_reporte.';
comment on column control.reporte_de_aviso.origen is 'De dónde vino: ficha (la ficha pública, con cuenta o sin ella) o postulacion (Mis postulaciones, decisión D5).';
comment on column control.reporte_de_aviso.numero_de_version is 'La versión publicada del aviso que se reportó: si el aviso cambia de versión, un reporte después de desestimar abre un caso nuevo (D4).';
comment on column control.reporte_de_aviso.cuenta_id is 'La cuenta de quien reportó, si entró. Vacía si reportó sin entrar o si se olvidó a la persona. Cuenta el tope por cuenta (talento.reportes_por_cuenta_al_dia); el equipo nunca la ve.';
comment on column control.reporte_de_aviso.reportado_en is 'Cuándo reportó.';
comment on column control.reporte_de_aviso.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.reporte_de_aviso.creado_por is 'Siempre vacío: la puerta lo escribe sin cuenta, para que nunca diga quién reportó. Lo pone la base.';
comment on column control.reporte_de_aviso.actualizado_en is 'Cuándo cambió (solo al vaciar la cuenta). Lo pone la base.';
comment on column control.reporte_de_aviso.actualizado_por is 'Siempre vacío: olvidar sella como el sistema. Lo pone la base.';
comment on column control.reporte_de_aviso.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.reporte_de_aviso', 'control');
select nucleo.prohibir_borrado('control.reporte_de_aviso');

-- Pasado el tope por aviso y día, el reporte solo se cuenta, sin fila (D3).
create table control.reportes_del_dia (
  revision_id uuid not null,
  dia date not null,
  aviso_publicado_id uuid not null,
  motivo_codigo text not null,
  de_mas integer not null constraint reportes_del_dia_de_mas_valido check (de_mas >= 1),
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint reportes_del_dia_pkey primary key (revision_id, dia, motivo_codigo),
  constraint reportes_del_dia_revision_fkey foreign key (revision_id) references control.revision_del_equipo (id) on delete restrict,
  constraint reportes_del_dia_motivo_fkey foreign key (motivo_codigo) references empleo.motivo_de_reporte (codigo) on delete restrict,
  constraint reportes_del_dia_aviso_fkey foreign key (aviso_publicado_id) references empleo.aviso_publicado (id) on delete restrict
);
comment on table control.reportes_del_dia is 'Los reportes de un aviso que llegaron pasado el tope del día (talento.reportes_por_aviso_al_dia, decisión D3): solo se cuentan por motivo, sin cuenta y sin fila propia, para que una avalancha no llene la base. Su motivo sigue subiendo la gravedad del caso. El equipo ve cuántos fueron. El op_id de lo que solo se cuenta no se guarda: repetirlo suma otra vez (desvío anotado en RF-TAL-17).';
comment on column control.reportes_del_dia.revision_id is 'El caso al que se sumaron.';
comment on column control.reportes_del_dia.dia is 'El día (UTC) en que llegaron.';
comment on column control.reportes_del_dia.aviso_publicado_id is 'El aviso reportado.';
comment on column control.reportes_del_dia.motivo_codigo is 'El motivo, de empleo.motivo_de_reporte.';
comment on column control.reportes_del_dia.de_mas is 'Cuántos llegaron pasado el tope ese día.';
comment on column control.reportes_del_dia.creado_en is 'Cuándo llegó el primero de más. Lo pone la base.';
comment on column control.reportes_del_dia.creado_por is 'Siempre vacío: se escribe sin cuenta. Lo pone la base.';
comment on column control.reportes_del_dia.actualizado_en is 'Cuándo llegó el último de más. Lo pone la base.';
comment on column control.reportes_del_dia.actualizado_por is 'Siempre vacío: se escribe sin cuenta. Lo pone la base.';
comment on column control.reportes_del_dia.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.reportes_del_dia', 'control');
select nucleo.prohibir_borrado('control.reportes_del_dia');

-- Lo que solo se cuenta, si vino de una cuenta, deja la cuenta y la hora: sin
-- eso, pasado el tope del aviso, la cuenta reportaba sin su propio tope
-- (revisión adversaria de R5). Sin el aviso ni el motivo: eso va en
-- reportes_del_dia. Son pocas filas: cada cuenta llega a su tope del día.
create table control.reporte_contado_de_cuenta (
  id uuid not null,
  cuenta_id uuid,
  reportado_en timestamptz not null,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint reporte_contado_de_cuenta_pkey primary key (id),
  constraint reporte_contado_de_cuenta_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict
);
comment on table control.reporte_contado_de_cuenta is 'Cada reporte con cuenta que llegó pasado el tope del aviso (RF-TAL-17): solo se contó en control.reportes_del_dia, y aquí queda su cuenta y su hora para que cuente en el tope de la cuenta (talento.reportes_por_cuenta_al_dia). Sin el aviso, sin el motivo y nunca la IP. Solo se anexa; lo único que cambia es la cuenta, que se vacía al olvidar a la persona o cuando ya pasó el día que cuenta.';
comment on column control.reporte_contado_de_cuenta.id is 'UUIDv7.';
comment on column control.reporte_contado_de_cuenta.cuenta_id is 'La cuenta que reportó. Vacía si se olvidó a la persona o si ya pasó el día que cuenta para su tope. El equipo nunca la ve.';
comment on column control.reporte_contado_de_cuenta.reportado_en is 'Cuándo reportó.';
comment on column control.reporte_contado_de_cuenta.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.reporte_contado_de_cuenta.creado_por is 'Siempre vacío: la puerta lo escribe sin cuenta. Lo pone la base.';
comment on column control.reporte_contado_de_cuenta.actualizado_en is 'Cuándo cambió (solo al vaciar la cuenta). Lo pone la base.';
comment on column control.reporte_contado_de_cuenta.actualizado_por is 'Siempre vacío: se vacía como el sistema. Lo pone la base.';
comment on column control.reporte_contado_de_cuenta.version is 'Sube en cada cambio. La pone la base.';
select nucleo.preparar_tabla('control.reporte_contado_de_cuenta', 'control');
select nucleo.prohibir_borrado('control.reporte_contado_de_cuenta');

-- Un reporte solo se anexa: lo único que cambia es su cuenta, que se vacía.
create function empleo.reporte_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = ''
  as $$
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
$$;
comment on function empleo.reporte_solo_vacia_la_cuenta() is 'Frena todo cambio de control.reporte_de_aviso que no sea vaciar su cuenta (al olvidar a la persona).';
create trigger solo_vacia_la_cuenta before update on control.reporte_de_aviso
  for each row execute function empleo.reporte_solo_vacia_la_cuenta();
alter table control.reporte_de_aviso enable always trigger solo_vacia_la_cuenta;

create function empleo.reporte_contado_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = ''
  as $$
begin
  if new.cuenta_id is null and old.cuenta_id is not null
     and (new.id, new.reportado_en, new.estado) is not distinct from (old.id, old.reportado_en, old.estado) then
    return new;
  end if;
  raise exception 'Un reporte contado solo se anexa: lo único que cambia es su cuenta, que se vacía' using errcode = 'CV002';
end
$$;
comment on function empleo.reporte_contado_solo_vacia_la_cuenta() is 'Frena todo cambio de control.reporte_contado_de_cuenta que no sea vaciar su cuenta (al olvidar a la persona, o pasado el día que cuenta para su tope).';
create trigger solo_vacia_la_cuenta before update on control.reporte_contado_de_cuenta
  for each row execute function empleo.reporte_contado_solo_vacia_la_cuenta();
alter table control.reporte_contado_de_cuenta enable always trigger solo_vacia_la_cuenta;

-- Los sellos los pone la base (BD-09).
create trigger sello before insert or update on control.reporte_contado_de_cuenta
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.reporte_contado_de_cuenta enable always trigger sello;
create trigger sello before insert or update on control.reporte_de_aviso
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.reporte_de_aviso enable always trigger sello;
create trigger sello before insert or update on control.reportes_del_dia
  for each row execute function nucleo.sellar_fila_de_control();
alter table control.reportes_del_dia enable always trigger sello;

create unique index reporte_de_aviso_op_id_unico on control.reporte_de_aviso (op_id);
create index reporte_de_aviso_del_aviso on control.reporte_de_aviso (aviso_publicado_id, reportado_en);
create index reporte_de_aviso_de_la_cuenta on control.reporte_de_aviso (cuenta_id, reportado_en)
  where cuenta_id is not null;
create index reporte_de_aviso_del_caso on control.reporte_de_aviso (revision_id, motivo_codigo);
create index reporte_de_aviso_negocio on control.reporte_de_aviso (negocio_id, aviso_publicado_id);
-- Sin índice por motivo: el catálogo no se borra (prohibir_borrado), como nucleo.moneda (BD-07).
create index reportes_del_dia_aviso on control.reportes_del_dia (aviso_publicado_id, dia);
create index reporte_contado_de_la_cuenta on control.reporte_contado_de_cuenta (cuenta_id, reportado_en)
  where cuenta_id is not null;
-- El trabajo anonimizar_vencidos vacía la cuenta pasado el día (RF-TAL-20).
create index reporte_contado_con_cuenta on control.reporte_contado_de_cuenta (reportado_en)
  where cuenta_id is not null;

-- ---------------------------------------------------------------------------
-- La política de los reportes, con fecha (D3 y D4)
-- ---------------------------------------------------------------------------
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.reportes_por_aviso_al_dia', '2026-12-07', 50,
   'RF-TAL-17 y decisión D3 de la fundadora del 7-dic-2026 (plan de R5)'),
  (nucleo.uuid_nuevo(), null, 'talento.reportes_por_cuenta_al_dia', '2026-12-07', 10,
   'RF-TAL-17 y decisión D3 de la fundadora del 7-dic-2026 (plan de R5)'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_tras_desestimar', '2026-12-07', 7,
   'RF-TAL-17 y decisión D4 del plan de R5 (7-dic-2026)');
-- Con cero, ningún reporte llegaría a la cola o ninguno se sumaría.
alter table empleo.politica add constraint politica_reportes_desde_uno
  check (clave not in ('talento.reportes_por_aviso_al_dia', 'talento.reportes_por_cuenta_al_dia',
                       'talento.dias_tras_desestimar') or valor >= 1);
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia o talento.dias_tras_desestimar.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones o tras desestimar un reporte), cuántos años, cuántos mensajes por día, cuántas horas después de la entrevista se ve el celular, cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día.';

-- ---------------------------------------------------------------------------
-- Reportar (D1 a D5)
-- ---------------------------------------------------------------------------
-- Lo que comparten las dos puertas: con la persona ya trabada (si hay cuenta).
create function empleo.anotar_reporte(p_op_id uuid, p_aviso uuid, p_motivo text, p_cuenta uuid, p_origen text,
    p_solo_visible boolean) returns text
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_tenant_previo uuid := nucleo.tenant_actual();
  v_cuenta_previa uuid := nucleo.cuenta_actual();
  v_hecho control.reporte_de_aviso;
  v_publicado empleo.aviso_publicado;
  v_negocio uuid;
  v_hoy date := (pg_catalog.now() at time zone 'UTC')::date;
  v_tope integer;
  v_primero timestamptz;
  v_caso control.revision_del_equipo;
  v_version_del_caso integer;
  v_dias integer;
  v_gravedad smallint;
  v_nuevo boolean := false;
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
    if v_hecho.aviso_publicado_id = p_aviso and v_hecho.motivo_codigo = p_motivo
       and v_hecho.cuenta_id is not distinct from p_cuenta and v_hecho.origen = p_origen then
      return 'recibido';
    end if;
    raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
  end if;

  -- El aviso: a la vista y sin vencer desde la ficha; desde una postulación, aunque ya no lo esté.
  select * into v_publicado from empleo.aviso_publicado p where p.id = p_aviso and p.estado = 'activo';
  if not found or (p_solo_visible and (v_publicado.situacion <> 'visible' or v_publicado.vence_en <= pg_catalog.now())) then
    raise exception 'El aviso no existe' using errcode = 'CV043';
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = p_aviso;

  -- El tope de la cuenta: en las últimas 24 horas, lo guardado y lo que solo
  -- se contó pasado el tope del aviso; el detalle dice cuándo se libera.
  if p_cuenta is not null then
    v_tope := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.reportes_por_cuenta_al_dia');
    select min(x.reportado_en) into v_primero from (
      select y.reportado_en from (
        select r.reportado_en from control.reporte_de_aviso r
          where r.cuenta_id = p_cuenta and r.reportado_en > pg_catalog.now() - interval '1 day'
        union all
        select k.reportado_en from control.reporte_contado_de_cuenta k
          where k.cuenta_id = p_cuenta and k.reportado_en > pg_catalog.now() - interval '1 day') y
        order by y.reportado_en desc limit v_tope) x
      having count(*) >= v_tope;
    if v_primero is not null then
      raise exception 'La cuenta llegó al tope de reportes del día' using errcode = 'CV082',
        detail = pg_catalog.to_char((v_primero + interval '1 day') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
    end if;
  end if;

  -- El candado del negocio: el mismo de publicar, cerrar y resolver la cola.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- El caso se escribe sin cuenta: nunca dice quién reportó.
  perform nucleo.firmar_contexto(null, null);

  -- El caso: el pendiente del aviso; si no, el último resuelto mientras siga
  -- valiendo (desestimado hace menos de talento.dias_tras_desestimar días y
  -- sin un motivo más grave que los suyos, o retirado, y con la misma versión
  -- del aviso); si no, uno nuevo.
  select * into v_caso from control.revision_del_equipo r
    where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
      and r.situacion = 'pendiente' and r.estado = 'activo';
  if not found then
    select * into v_caso from control.revision_del_equipo r
      where r.negocio_id = v_negocio and r.aviso_id = p_aviso and r.motivo_de_entrada = 'reporte'
        and r.situacion in ('aprobada', 'rechazada') and r.estado = 'activo'
      order by r.resuelto_en desc, r.id desc limit 1;
    if found then
      select max(r.numero_de_version) into v_version_del_caso from control.reporte_de_aviso r where r.revision_id = v_caso.id;
      v_dias := empleo.politica_de_hoy(v_publicado.pais_codigo, 'talento.dias_tras_desestimar');
      if v_version_del_caso is distinct from v_publicado.numero_de_version
         or (v_caso.situacion = 'aprobada'
             and (v_caso.resuelto_en <= pg_catalog.now() - pg_catalog.make_interval(days => v_dias)
                  or v_gravedad > v_caso.gravedad)) then
        v_caso := null;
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
            and r.reportado_en >= (v_hoy::timestamp at time zone 'UTC')) >= v_tope then
    insert into control.reportes_del_dia (revision_id, dia, aviso_publicado_id, motivo_codigo, de_mas)
      values (v_caso.id, v_hoy, p_aviso, p_motivo, 1)
      on conflict (revision_id, dia, motivo_codigo) do update
        set de_mas = control.reportes_del_dia.de_mas + 1;
    -- Con cuenta, su cuenta y su hora quedan para su tope del día.
    if p_cuenta is not null then
      insert into control.reporte_contado_de_cuenta (id, cuenta_id, reportado_en)
        values (nucleo.uuid_nuevo(), p_cuenta, pg_catalog.clock_timestamp());
    end if;
  else
    insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo, origen,
        numero_de_version, cuenta_id, reportado_en)
      values (nucleo.uuid_nuevo(), p_op_id, p_aviso, v_negocio, v_caso.id, p_motivo, p_origen,
        v_publicado.numero_de_version, p_cuenta, pg_catalog.clock_timestamp());
  end if;
  perform nucleo.firmar_contexto(v_tenant_previo, v_cuenta_previa);
  -- Nunca dice si se sumó a un caso ni a cuál.
  return 'recibido';
end
$$;
comment on function empleo.anotar_reporte(uuid, uuid, text, uuid, text, boolean) is 'Anota un reporte (RF-TAL-17) con el motivo de la lista (22023 si no), el op_id trabado (lo mismo: recibido sin sumar; otros datos: CV051), el aviso a la vista (o, desde una postulación, aunque ya no lo esté; si no, CV043), el tope de la cuenta en 24 horas, también con lo que solo se contó (CV082 con cuándo se libera), y el candado del negocio. Se suma al caso pendiente del aviso, o al último resuelto si sigue valiendo (D4; un motivo más grave que los del caso desestimado abre uno nuevo), o abre uno, y sube la gravedad del caso; pasado el tope del aviso en el día solo se cuenta por motivo (el primero de un caso nuevo siempre se guarda), y si vino de una cuenta deja su cuenta y su hora en control.reporte_contado_de_cuenta. Escribe el caso sin cuenta. Nunca la IP. La llaman solo empleo.reportar_aviso y empleo.reportar_desde_postulacion.';

create function empleo.reportar_aviso(p_op_id uuid, p_aviso uuid, p_motivo text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := nucleo.cuenta_actual();
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Empleo corre en read committed' using errcode = 'CV055';
  end if;
  -- Con cuenta, su candado y su tope; sin cuenta, solo el freno del servidor.
  if v_cuenta is not null then
    perform empleo.trabar_persona_viva(v_cuenta);
  end if;
  return empleo.anotar_reporte(p_op_id, p_aviso, p_motivo, v_cuenta, 'ficha', true);
end
$$;
comment on function empleo.reportar_aviso(uuid, uuid, text) is 'Cualquiera, con su cuenta abierta por el portero o sin ninguna, reporta un aviso a la vista y sin vencer (CV043 si no) con un motivo de empleo.motivo_de_reporte (22023 si no). Con cuenta, toma su candado y cuenta su tope del día (CV082). Responde recibido sin decir si se sumó a un caso. El mismo op_id con lo mismo responde lo mismo; con otros datos, CV051. Nunca guarda la IP (RF-TAL-17).';
grant execute on function empleo.reportar_aviso(uuid, uuid, text) to coddvisor_app;

create function empleo.reportar_desde_postulacion(p_op_id uuid, p_postulacion uuid, p_motivo text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_aviso uuid;
begin
  perform empleo.trabar_persona_viva(v_cuenta);
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = v_cuenta and p.estado = 'activo';
  if not found then
    raise exception 'La postulación no existe para esta cuenta' using errcode = 'CV043';
  end if;
  return empleo.anotar_reporte(p_op_id, v_aviso, p_motivo, v_cuenta, 'postulacion', false);
end
$$;
comment on function empleo.reportar_desde_postulacion(uuid, uuid, text) is 'La persona abierta por el portero reporta el aviso de una postulación suya (CV043 si no lo es), aunque el aviso ya no esté a la vista (decisión D5): por ejemplo, después de bloquear al negocio. Lo demás, como empleo.reportar_aviso.';
grant execute on function empleo.reportar_desde_postulacion(uuid, uuid, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- La cola del equipo, con los reportes
-- ---------------------------------------------------------------------------
-- Los reportes de un caso: cuántos por motivo, el primero, el último y los de
-- más. Nunca quién reportó ni de dónde.
create function empleo.reportes_del_caso(p_revision uuid) returns jsonb
  language sql stable
  set search_path = ''
  as $$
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
  $$;
comment on function empleo.reportes_del_caso(uuid) is 'Los reportes de un caso de la cola: cuántos por motivo (el más grave primero, contando también los que llegaron pasado el tope), cuándo el primero y el último guardados, y cuántos llegaron pasado el tope del día. Nunca quién reportó ni de dónde. La llaman solo las puertas del equipo.';

-- contraer: empleo.cola_del_equipo cambia lo que devuelve (la gravedad, los
-- reportes y el motivo más grave): se elimina y se crea en la misma
-- transacción, con su permiso.
drop function empleo.cola_del_equipo(integer);
create function empleo.cola_del_equipo(p_limite integer)
  returns table (revision_id uuid, motivo_de_entrada text, puesto text, distrito text, entro_en timestamptz,
                 gravedad integer, reportes integer, motivo_mas_grave text)
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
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
$$;
comment on function empleo.cola_del_equipo(integer) is 'Los casos pendientes de la cola del equipo de Coddvisor, hasta 100: primero el de motivo más grave (un caso sin reportes pesa cero), después el más antiguo. De un caso de reporte, cuántos reportes tiene (también los de pasado el tope) y su motivo más grave; nunca quién reportó. Corta en el límite con el índice de la cola antes de leer avisos y reportes. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';
grant execute on function empleo.cola_del_equipo(integer) to coddvisor_app;

-- reemplaza: empleo.leer_caso (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; un caso de reporte dice cuántos reportes hubo por motivo y
-- cuándo, nunca quién reportó.
create or replace function empleo.leer_caso(p_revision uuid) returns jsonb
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_resultado jsonb;
  v_cancelaciones jsonb;
  v_reportes jsonb;
  v_dias integer;
  v_desde timestamptz;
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
  -- Lo que el equipo necesita para decidir: el aviso, sus opciones, el nombre
  -- del negocio y el distrito. Nunca postulaciones ni la dirección exacta.
  select pg_catalog.jsonb_build_object(
      'id', v_caso.id, 'situacion', v_caso.situacion, 'motivoDeEntrada', v_caso.motivo_de_entrada,
      'motivo', v_caso.motivo_codigo, 'entroEn', v_caso.creado_en,
      'negocio', t.nombre, 'distrito', coalesce(l.distrito, l.division_territorial),
      'puesto', a.puesto, 'tareas', a.tareas, 'oficio', a.oficio_codigo, 'pideExperiencia', a.pide_experiencia,
      'opciones', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'orden', o.orden, 'sueldo', o.sueldo::text, 'moneda', o.moneda_codigo, 'unidad', o.unidad_codigo,
          'horasPorSemana', o.horas_por_semana, 'personas', o.personas) order by o.orden)
        from empleo.aviso_opcion o
        where o.tenant_id = v_caso.negocio_id and o.aviso_id = a.id and o.estado = 'activo'), '[]'::jsonb),
      'cancelaciones', v_cancelaciones,
      'reportes', v_reportes)
    into v_resultado
    from empleo.aviso a
    join nucleo.establecimiento l on l.tenant_id = a.tenant_id and l.id = a.establecimiento_id
    join nucleo.tenant t on t.id = a.tenant_id
    where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id;
  perform nucleo.firmar_contexto(null, v_cuenta);
  return v_resultado;
end
$$;
comment on function empleo.leer_caso(uuid) is 'Un caso de la cola del equipo: el aviso, sus opciones, el nombre del negocio y el distrito, nunca postulaciones ni la dirección; un caso de cancelaciones dice además cuántas fueron y cuándo, sin la persona ni la entrevista; uno de reporte, cuántos reportes hubo por motivo, el primero, el último y los de más, nunca quién reportó ni de dónde. Solo con el equipo abierto (CV052). Anota la lectura antes de entregar.';

-- reemplaza: empleo.resolver_revision (20261210120000_correcciones_de_la_revision_r4.sql).
-- Misma firma; un caso de reporte se desestima (aprobar: el aviso sigue a la
-- vista) o retira el aviso (rechazar, con un motivo del equipo): el aviso
-- queda rechazado, deja de mostrarse y sus entrevistas vigentes se cancelan
-- por Coddvisor (D6).
create or replace function empleo.resolver_revision(p_revision uuid, p_aprobar boolean, p_motivo text) returns text
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_caso control.revision_del_equipo;
  v_decision text := case when p_aprobar then 'aprobada' else 'rechazada' end;
  v_negocio uuid;
  v_motivo_de_entrada text;
  v_ids uuid[];
  v_entrevista record;
begin
  -- Primero el candado del negocio (el de publicar, cerrar, reportar y anotar
  -- el RUC), después el caso: el mismo orden que las puertas del negocio.
  select r.negocio_id, r.motivo_de_entrada into v_negocio, v_motivo_de_entrada
    from control.revision_del_equipo r where r.id = p_revision and r.estado = 'activo';
  if not found then
    raise exception 'El caso no existe' using errcode = 'CV043';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || v_negocio::text, 0));
  -- Un caso de cancelaciones, además, con el candado que cuenta las
  -- cancelaciones: una a la vez no cuenta las que este caso ya revisó.
  if v_motivo_de_entrada = 'cancelaciones' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.cancelaciones|' || v_negocio::text, 0));
  end if;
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
  -- Retirar un aviso reportado pide que siga publicado o pausado: uno cerrado
  -- o rechazado ya no se muestra, y solo se desestima.
  if v_caso.motivo_de_entrada = 'reporte' and not p_aprobar then
    perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
    if not exists (select 1 from empleo.aviso a
                   where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                     and a.situacion in ('publicado', 'pausado') and a.estado = 'activo') then
      raise exception 'El aviso ya no está a la vista' using errcode = 'CV054';
    end if;
    perform nucleo.firmar_contexto(null, v_cuenta);
  end if;
  -- El caso de cancelaciones se sella con la hora del reloj, con el candado
  -- tomado: una cancelación anotada antes queda antes, una después, después.
  update control.revision_del_equipo
    set situacion = v_decision, motivo_codigo = case when p_aprobar then null else p_motivo end,
        resuelto_por = v_cuenta,
        resuelto_en = case when v_caso.motivo_de_entrada = 'cancelaciones' then pg_catalog.clock_timestamp()
                           else pg_catalog.now() end
    where id = p_revision;
  if v_caso.motivo_de_entrada = 'cancelaciones' then
    return v_decision;
  end if;

  if v_caso.motivo_de_entrada = 'reporte' then
    -- Desestimar: el aviso sigue a la vista; los reportes que lleguen se suman (D4).
    if p_aprobar then
      return v_decision;
    end if;
    -- Retirar (D1 y D6): el aviso queda rechazado con su motivo y deja de mostrarse.
    perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
    update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = p_motivo
      where tenant_id = v_caso.negocio_id and id = v_caso.aviso_id;
    update empleo.aviso_publicado set situacion = 'cerrado'
      where id = v_caso.aviso_id
        and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_caso.negocio_id);
    -- Sus entrevistas vigentes se cancelan por Coddvisor, con sus postulaciones
    -- trabadas en orden de id: una propuesta o una aceptación a la vez espera o
    -- ya terminó. Una aceptada cuya hora ya pasó ya se hizo y no se toca; el
    -- celular deja de entregarse porque el aviso ya no está publicado.
    perform nucleo.abrir_puerta('empleo.resolver_revision');
    v_ids := array(select p.id from empleo.postulacion p
                    where p.aviso_publicado_id = v_caso.aviso_id order by p.id for update);
    for v_entrevista in
      update empleo.entrevista e set situacion = 'cancelada', cancelada_por = 'coddvisor', cancelada_en = pg_catalog.now()
        where e.postulacion_id = any(v_ids) and e.estado = 'activo'
          and (e.situacion = 'propuesta' or (e.situacion = 'aceptada' and e.inicia_en > pg_catalog.now()))
        returning e.id, e.postulacion_id, e.cuenta_id
    loop
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
        values (nucleo.uuid_nuevo(), v_entrevista.postulacion_id, v_entrevista.cuenta_id, 'entrevista_cancelada',
                'coddvisor', pg_catalog.clock_timestamp(), v_entrevista.id);
    end loop;
    perform nucleo.cerrar_puerta();
    perform nucleo.firmar_contexto(null, v_cuenta);
    return v_decision;
  end if;

  perform nucleo.firmar_contexto(v_caso.negocio_id, v_cuenta);
  -- Un caso pendiente es de un aviso que espera: cerrarlo retira el caso, y
  -- mientras espera no se cambia. Si no, nada se aprueba (ni el negocio queda aprobado).
  if not exists (select 1 from empleo.aviso a
                 where a.tenant_id = v_caso.negocio_id and a.id = v_caso.aviso_id
                   and a.situacion = 'en_revision' and a.estado = 'activo') then
    raise exception 'El aviso ya no espera la revisión' using errcode = 'CV054';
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
$$;
comment on function empleo.resolver_revision(uuid, boolean, text) is 'Aprueba o rechaza un caso de la cola, con su motivo de la lista cerrada al rechazar. En un caso de primer aviso, aprobar saca el aviso al público y deja al negocio aprobado; rechazar lo devuelve con su motivo. Un caso de cancelaciones solo se marca como revisado (aprobar; rechazar, 22023), con el candado empleo.cancelaciones del negocio y la hora del reloj. Un caso de reporte se desestima (aprobar: el aviso sigue a la vista) o retira el aviso (rechazar: queda rechazado con su motivo, deja de mostrarse y sus entrevistas vigentes se cancelan por Coddvisor, con su paso en la línea de tiempo; si el aviso ya no está publicado ni pausado, CV054). Solo con el equipo abierto (CV052). Repetir la misma resolución da lo mismo.';

-- ---------------------------------------------------------------------------
-- Un aviso retirado vuelve a pasar por el equipo (revisión de base de R5)
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.publicar_aviso (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; un aviso que el equipo retiró por un reporte no vuelve a lo
-- público sin el equipo, aunque el negocio ya esté aprobado: entra a la cola
-- como aviso_retirado y espera su lectura, como un primer aviso.
create or replace function empleo.publicar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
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
  v_retirado boolean;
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
                    and r.situacion = 'rechazada' and r.estado = 'activo')
                > (select count(*) from control.revision_del_equipo r
                    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada = 'aviso_retirado'
                      and r.situacion = 'aprobada' and r.estado = 'activo');
  if not v_retirado
     and exists (select 1 from control.revision_del_equipo r
                 where r.negocio_id = v_tenant and r.motivo_de_entrada = 'primer_aviso' and r.situacion = 'aprobada'
                   and r.estado = 'activo') then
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
$$;
comment on function empleo.publicar_aviso(uuid, uuid) is 'Publica o renueva un aviso del negocio abierto, en una sola transacción: revisa el permiso en su local, el RUC activo y habido, cada opción entera y sobre el mínimo vigente a la fecha del local, y una publicación del mes con el negocio trabado. Anexa la publicación usada y la versión. Mientras el equipo no apruebe un primer aviso del negocio, el aviso espera en su cola; un aviso que el equipo retiró por un reporte (RF-TAL-17) también, como aviso_retirado, hasta que el equipo apruebe su vuelta. El mismo op_id no publica dos veces. Devuelve la situación del aviso.';

-- reemplaza: empleo.cerrar_aviso (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; cerrar retira también el caso de un aviso retirado que esperaba.
create or replace function empleo.cerrar_aviso(p_op_id uuid, p_aviso_id uuid) returns text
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
    where r.negocio_id = v_tenant and r.aviso_id = p_aviso_id and r.motivo_de_entrada in ('primer_aviso', 'aviso_retirado')
      and r.situacion = 'pendiente' and r.estado = 'activo';
  update empleo.aviso_publicado set situacion = 'cerrado'
    where id = p_aviso_id
      and id in (select d.aviso_publicado_id from control.aviso_publicado_de d where d.negocio_id = v_tenant);
  perform empleo.anotar_operacion(p_op_id, 'cerrar_aviso', p_aviso_id);
  return 'cerrado';
end
$$;
comment on function empleo.cerrar_aviso(uuid, uuid) is 'Cierra un aviso del negocio abierto: deja de mostrarse en lo público, y si esperaba al equipo su caso de primer aviso o de aviso retirado queda retirado (uno de cancelaciones sigue en la cola). Toma el candado del negocio. El mismo op_id no lo hace dos veces.';

-- ---------------------------------------------------------------------------
-- Olvidar a la persona vacía también la cuenta de sus reportes
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.olvidar_persona (20261210110000_decisiones_de_la_entrevista.sql).
-- Misma firma; además vacía la cuenta de sus reportes (los reportes quedan,
-- sin decir de quién: el caso los sigue contando).
create or replace function empleo.olvidar_persona(p_op_id uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_ids uuid[];
  v_negocio uuid;
  v_olvidada boolean;
begin
  -- Olvidar se puede repetir sin daño: el op_id no se guarda (lo que lo
  -- guardaría se vacía al olvidar), pero se pide como en toda escritura.
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  perform empleo.trabar_persona(v_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = v_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = v_cuenta order by p.id for update);
  perform nucleo.firmar_contexto(v_tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta('empleo.olvidar_persona');
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = any(v_ids);
  -- Cuándo vio el negocio su celular, si silenció y a quién bloqueó.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = any(v_ids);
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = v_cuenta;
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = v_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = v_cuenta;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo cada negocio solo para eso. Repetir ese
  -- op_id después da CV051.
  for v_negocio in
    select distinct d.negocio_id from empleo.postulacion p
      join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
      where p.id = any(v_ids) order by 1
  loop
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = any(v_ids) and m.quien = 'negocio');
  end loop;
  perform nucleo.firmar_contexto(v_tenant, null);
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now()
    where id = any(v_ids) and cuenta_id = v_cuenta;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = v_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = v_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = v_cuenta;
  perform nucleo.cerrar_puerta();
  insert into control.olvido (id, resumen)
    values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_cuenta::text, 'UTF8')), 'hex'))
    on conflict (resumen) do nothing;
  v_olvidada := identidad.olvidar_cuenta(v_cuenta);
  perform nucleo.firmar_contexto(v_tenant, v_cuenta);
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona(uuid) is 'Olvida a la persona abierta por el portero; si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía su perfil, la copia y el celular de sus postulaciones (que quedan olvidadas), sus eventos, sus entrevistas (olvidadas, sin su cuenta), sus conversaciones enteras (también lo que escribió el negocio, y la huella de su texto que el negocio guardó para repetirlo), las veces que se vio su celular, sus silencios y sus bloqueos (sin su cuenta y eliminados), la cuenta de sus reportes (que quedan en su caso), sus operaciones guardadas y las vistas de los negocios, sin tocar los libros ni las lecturas que los negocios gastaron. Sella como el sistema: su cuenta no queda en actualizado_por de nada. Vacía el navegador de sus sesiones. Anota el resumen de su cuenta en control.olvido y, si nunca fue integrante de un negocio, olvida su identidad y el alta de su correo. Devuelve si la cuenta quedó olvidada (y su sesión cerrada). Pide su op_id; se puede repetir.';

-- ---------------------------------------------------------------------------
-- D6: Coddvisor cancela las entrevistas de un aviso que retira
-- ---------------------------------------------------------------------------
-- contraer: las reglas de quién cancela se cambian por unas más anchas; toda
-- fila que ya existe las cumple. Al final del archivo, porque revisar la
-- regla traba la tabla entera: cuando tengan muchas filas, irá con «not
-- valid» y su «validate constraint» en una migración aparte.
alter table empleo.entrevista drop constraint entrevista_cancelada_por_valida;
alter table empleo.entrevista add constraint entrevista_cancelada_por_valida
  check (cancelada_por in ('persona', 'negocio', 'coddvisor'));
comment on column empleo.entrevista.cancelada_por is 'Quién la canceló: persona, negocio o coddvisor (el equipo retiró el aviso, RF-TAL-17). Vacío mientras está vigente.';
alter table empleo.postulacion_evento drop constraint postulacion_evento_quien_valido;
alter table empleo.postulacion_evento add constraint postulacion_evento_quien_valido
  check (quien in ('persona', 'negocio', 'coddvisor'));
comment on column empleo.postulacion_evento.quien is 'Quién dio el paso: persona, negocio o coddvisor (el equipo retiró el aviso y canceló la entrevista). Nunca qué integrante.';
