-- Cómo responde cada negocio: dónde queda la cifra (RF-TAL-65; R58 de Talento, T2 y T3).
--
-- Una fila por negocio: la cifra la pone el trabajo de cada día. Es del plano de
-- control porque la aplicación no debe poder leerla, ni por error: el porcentaje de un
-- negocio con RUC de persona no sale al público (plan de R58, decisión 1). No guarda
-- cuántas personas: nadie lo necesita y es lo que no debe salir.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create table control.respuesta_del_negocio (
  negocio_id uuid not null,
  fecha_de_la_medida date not null,
  porcentaje smallint constraint respuesta_del_negocio_porcentaje_valido check (porcentaje between 0 and 100),
  dias smallint constraint respuesta_del_negocio_dias_validos check (dias >= 1),
  es_rapida boolean not null default false,
  olvidado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint respuesta_del_negocio_pkey primary key (negocio_id),
  constraint respuesta_del_negocio_negocio_fkey foreign key (negocio_id) references nucleo.tenant (id) on delete restrict,
  -- Sin porcentaje no hay nada más; y los días faltan solo si nadie recibió respuesta.
  constraint respuesta_del_negocio_entera check (
    case when porcentaje is null then dias is null and not es_rapida
         else dias is not null or (porcentaje = 0 and not es_rapida) end)
);
comment on table control.respuesta_del_negocio is 'Cómo responde cada negocio a quienes postulan (RF-TAL-65): una fila por negocio, desde la primera vez que llega al mínimo de personas o que borra la dirección de sus locales. La cifra la pone solo el trabajo medir_respuestas, una vez al día, con fechas que Talento ya guarda; borrar la dirección la vacía. La leen el público y el negocio, cada uno por su puerta: la del público quita los números si el RUC no es de una empresa.';
comment on column control.respuesta_del_negocio.negocio_id is 'El negocio.';
comment on column control.respuesta_del_negocio.fecha_de_la_medida is 'De qué día es la cifra, en UTC: cuenta lo que cumplió sus días antes de que empezara. El trabajo no vuelve a escribir la de un día que ya midió.';
comment on column control.respuesta_del_negocio.porcentaje is '[personal] De cada cien postulaciones, cuántas recibieron su primera respuesta a tiempo, hacia abajo. Vacío si no llega al mínimo de personas. De un negocio con RUC de persona natural es un dato de su dueño, y no sale al público.';
comment on column control.respuesta_del_negocio.dias is '[personal] En cuántos días respondió, en promedio, desde 1. Vacío si no hay cifra o si nadie recibió respuesta. De un negocio con RUC de persona natural, no sale al público.';
comment on column control.respuesta_del_negocio.es_rapida is '[personal] Si gana «Responde rápido» (talento.respuesta_rapida_porcentaje y talento.respuesta_rapida_dias). Es lo único que el público lee de un negocio con RUC de persona natural.';
comment on column control.respuesta_del_negocio.olvidado_en is 'Cuándo se borró la dirección de sus locales (RF-TAL-16): lo que se postuló hasta entonces ya no cuenta. Vacío si no se borró.';
comment on column control.respuesta_del_negocio.creado_en is 'Cuándo se guardó por primera vez. Lo pone la base.';
comment on column control.respuesta_del_negocio.creado_por is 'Vacío: la escriben el trabajo y borrar la dirección, los dos sin cuenta. Lo pone la base.';
comment on column control.respuesta_del_negocio.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.respuesta_del_negocio.actualizado_por is 'Vacío: la escriben el trabajo y borrar la dirección, los dos sin cuenta. Lo pone la base.';
comment on column control.respuesta_del_negocio.version is 'Sube en cada cambio. La pone la base.';
alter table control.respuesta_del_negocio
  alter column porcentaje set statistics 0,
  alter column dias set statistics 0,
  alter column es_rapida set statistics 0;
select nucleo.preparar_tabla('control.respuesta_del_negocio', 'control');
select nucleo.prohibir_borrado('control.respuesta_del_negocio');
create trigger sello before insert or update on control.respuesta_del_negocio
  for each row execute function nucleo.sellar_fila_de_control();
grant select, insert on control.respuesta_del_negocio to coddvisor_puertas_empleo;
grant update (fecha_de_la_medida, porcentaje, dias, es_rapida, olvidado_en) on control.respuesta_del_negocio to coddvisor_puertas_empleo;

-- El trabajo lee, negocio por negocio, lo que cumplió sus días dentro de la ventana.
create index postulacion_del_negocio_por_vencer on empleo.postulacion (negocio_id, vence_en) where estado = 'activo';
