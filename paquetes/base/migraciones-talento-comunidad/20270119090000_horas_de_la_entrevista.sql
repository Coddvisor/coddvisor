-- R48 de Talento: la persona elige la hora de su entrevista (RF-TAL-56), en
-- arquitectura/talento/rondas/r48-la-persona-elige-la-hora. Primera parte: qué
-- horas ofrece una invitación, cuándo termina una entrevista y que dos no se
-- crucen en el mismo local. Las puertas que lo usan van en las que siguen.
--
-- Las entrevistas que ya existen no se tocan: sus columnas nuevas quedan vacías,
-- y vacías se leen como una sola hora (plan, decisiones 1 y 3).
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table empleo.entrevista
  add column ofrece_desde timestamptz,
  add column ofrece_hasta timestamptz,
  add column minutos integer,
  add column termina_en timestamptz,
  add column cierre_sin_hora text;
comment on column empleo.entrevista.inicia_en is 'El día y la hora de la entrevista, en el huso de su local (establecimiento_id). Mientras está propuesta es la primera hora que se ofrece; al aceptarla, la que eligió la persona (RF-TAL-56).';
comment on column empleo.entrevista.ofrece_desde is 'La primera hora que ofreció el negocio (RF-TAL-56). No cambia cuando la persona elige otra. Vacía en las propuestas de antes de R48, que ofrecían solo inicia_en.';
comment on column empleo.entrevista.ofrece_hasta is 'Hasta cuándo ofreció: la última hora termina a más tardar aquí. Con una sola hora, ofrece_desde más sus minutos. Quien mira si una propuesta ya pasó mira esta, no inicia_en (RF-TAL-32). Vacía en las de antes de R48.';
comment on column empleo.entrevista.minutos is 'Cada cuántos minutos se ofrecen las horas, y cuánto ocupa cada entrevista. Queda con el valor con que se ofreció, aunque después cambie empleo.minutos_de_entrevista. Vacío en las de antes de R48.';
comment on column empleo.entrevista.termina_en is 'Cuándo termina una entrevista aceptada: inicia_en más sus minutos. Con ella, entrevista_sin_cruces impide que dos se crucen en el mismo local. Vacía mientras nadie elige, y en las que se aceptaron antes de R48: no toda aceptada la tiene.';
comment on column empleo.entrevista.cierre_sin_hora is 'Cómo terminó una invitación en la que nadie eligió una hora: ninguna_acomoda (la persona dijo que no podía en ninguna) o sin_horas (se acabaron las horas y el negocio ofreció otras). Vacío si se aceptó, si sigue vigente o si alguien la canceló. Se mira antes que lado_que_cancelo: ninguna de las dos es una cancelación ni cuenta como tal.';

-- Las cuentas van en segundos entre dos instantes, que no dependen del huso de
-- la sesión: así valen en una regla de la tabla.
alter table empleo.entrevista
  add constraint entrevista_ofrece_completa
    check ((ofrece_desde is null) = (ofrece_hasta is null) and (ofrece_desde is null) = (minutos is null)),
  add constraint entrevista_minutos_validos check (minutos between 1 and 1440),
  add constraint entrevista_hora_ofrecida check (
    ofrece_desde is null
    or (inicia_en >= ofrece_desde
        and pg_catalog.mod(extract(epoch from inicia_en - ofrece_desde), minutos * 60) = 0
        and extract(epoch from ofrece_hasta - inicia_en) >= minutos * 60)),
  add constraint entrevista_termina_con_sus_minutos check (
    termina_en is null
    or (minutos is not null and extract(epoch from termina_en - inicia_en) = minutos * 60)),
  add constraint entrevista_cierre_sin_hora_valido check (
    cierre_sin_hora is null
    -- También olvidada: olvidar a la persona pasa por aquí con lo que ya terminó (RF-TAL-16).
    or (situacion in ('cancelada', 'olvidada') and aceptada_en is null
        and ((cierre_sin_hora = 'ninguna_acomoda' and lado_que_cancelo = 'persona')
             or (cierre_sin_hora = 'sin_horas' and lado_que_cancelo = 'negocio'))));
comment on constraint entrevista_ofrece_completa on empleo.entrevista is 'Lo que se ofrece va entero, desde cuándo, hasta cuándo y cada cuánto, o no va (las de antes de R48).';
comment on constraint entrevista_minutos_validos on empleo.entrevista is 'De un minuto a un día. Cuáles se pueden ofrecer hoy lo dice empleo.minutos_de_entrevista.';
comment on constraint entrevista_hora_ofrecida on empleo.entrevista is 'La hora de la entrevista es una de las que se ofrecieron, y cabe entera antes de ofrece_hasta: nadie acepta una hora que el negocio no ofreció (RF-TAL-56).';
comment on constraint entrevista_termina_con_sus_minutos on empleo.entrevista is 'Una entrevista termina los minutos que ocupa después de empezar.';
comment on constraint entrevista_cierre_sin_hora_valido on empleo.entrevista is 'Solo cierra sin hora una invitación que nadie aceptó. Que ninguna le acomode lo dice la persona; de quedarse sin horas se encarga el negocio, al ofrecer otras.';

-- not valid: las aceptadas de antes no dicen cuándo terminan, y dos ya podrían
-- cruzarse. Toda aceptada nueva sí, o entrevista_sin_cruces no la vería.
alter table empleo.entrevista
  add constraint entrevista_aceptada_termina check (situacion <> 'aceptada' or termina_en is not null) not valid;
comment on constraint entrevista_aceptada_termina on empleo.entrevista is 'Una entrevista que se acepta desde R48 dice cuándo termina: sin eso, otra podría cruzársele sin que nada lo impida. No mira las aceptadas de antes (not valid) y no se valida mientras quede una: por eso ninguna de esas se rellena.';

-- El respaldo de la traba que toma empleo.aceptar_entrevista. Las realizadas
-- cuentan: una que ya empezó sigue ocupando sus minutos.
alter table empleo.entrevista
  add constraint entrevista_sin_cruces
    exclude using gist (negocio_id with =, establecimiento_id with =, tstzrange(inicia_en, termina_en, '[)') with &&)
    where (situacion in ('aceptada', 'realizada') and termina_en is not null);
comment on constraint entrevista_sin_cruces on empleo.entrevista is 'Un local tiene una sola entrevista a la vez, en el local o por llamada (RF-TAL-56, decidido por FA el 23-dic-2026). Dos locales del mismo negocio van aparte. El detalle de este error trae la otra entrevista: la puerta lo atrapa y responde CV360 sin él.';

-- Lo ocupado de un local cerca de un día, también lo de antes, que la regla de arriba no tiene.
create index entrevista_ocupadas on empleo.entrevista (negocio_id, establecimiento_id, inicia_en)
  where situacion in ('aceptada', 'realizada');

-- ---------------------------------------------------------------------------
-- Cada cuántos minutos se puede ofrecer: un dato por país y con fecha
-- ---------------------------------------------------------------------------
create table empleo.minutos_de_entrevista (
  id uuid not null,
  pais_codigo text constraint minutos_de_entrevista_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  minutos integer not null constraint minutos_de_entrevista_minutos_validos check (minutos between 1 and 1440),
  vigente_desde date not null,
  vigente_hasta date,
  fuente text not null constraint minutos_de_entrevista_fuente_presente check (pg_catalog.btrim(fuente) <> ''),
  creado_en timestamptz not null default pg_catalog.now(),
  constraint minutos_de_entrevista_pkey primary key (id),
  constraint minutos_de_entrevista_vigencia check (vigente_hasta is null or vigente_hasta > vigente_desde),
  constraint minutos_de_entrevista_unica unique nulls not distinct (pais_codigo, minutos, vigente_desde)
);
comment on table empleo.minutos_de_entrevista is 'Cada cuántos minutos puede ofrecer horas de entrevista un negocio, que es también cuánto ocupa cada una (RF-TAL-56). Si un país tiene los suyos, mandan sobre los de todo país. Cambiarlos es agregar o cerrar filas con fecha: lo ya ofrecido conserva los suyos. Con cuál abre la pantalla lo dice empleo.politica, talento.minutos_de_entrevista.';
comment on column empleo.minutos_de_entrevista.id is 'UUIDv7.';
comment on column empleo.minutos_de_entrevista.pais_codigo is 'El país donde rige, en ISO 3166-1 de dos letras. Vacío: rige en todo país que no tenga los suyos.';
comment on column empleo.minutos_de_entrevista.minutos is 'Los minutos.';
comment on column empleo.minutos_de_entrevista.vigente_desde is 'Primer día en que se pueden ofrecer, en UTC.';
comment on column empleo.minutos_de_entrevista.vigente_hasta is 'Primer día en que ya no. Vacío mientras rige.';
comment on column empleo.minutos_de_entrevista.fuente is 'De dónde sale: la decisión que lo fija.';
comment on column empleo.minutos_de_entrevista.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.minutos_de_entrevista', 'catalogo');
select nucleo.prohibir_borrado('empleo.minutos_de_entrevista');
grant select on empleo.minutos_de_entrevista to coddvisor_puertas_empleo;

insert into empleo.minutos_de_entrevista (id, pais_codigo, minutos, vigente_desde, fuente)
  select nucleo.uuid_nuevo(), null, m, date '2026-12-01', 'RF-TAL-56, decidido por FA el 23-dic-2026'
    from pg_catalog.unnest(array[15, 20, 30, 60]) as x(m);

alter table empleo.politica
  add constraint politica_minutos_de_entrevista_validos
    check (clave <> 'talento.minutos_de_entrevista' or valor between 1 and 1440);
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.minutos_de_entrevista', '2026-12-01', 20, 'RF-TAL-56, decidido por FA el 23-dic-2026');
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.minutos_de_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje o talento.letras_maximas_del_mensaje.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántos minutos (con que abre la pantalla de invitar a una entrevista y que se cuentan a una sin los suyos, RF-TAL-56), cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47).';

create function empleo.minutos_para_ofrecer(p_pais_codigo text) returns integer[]
  language sql
  stable
  set search_path = pg_catalog, pg_temp
  as $$
    with vigentes as (
      select m.pais_codigo, m.minutos from empleo.minutos_de_entrevista m,
             (select (pg_catalog.now() at time zone 'UTC')::date as dia) h
      where m.estado = 'activo' and m.vigente_desde <= h.dia and (m.vigente_hasta is null or m.vigente_hasta > h.dia)
        and (m.pais_codigo = p_pais_codigo or m.pais_codigo is null)
    )
    select coalesce(pg_catalog.array_agg(distinct v.minutos order by v.minutos), '{}')
      from vigentes v
      where v.pais_codigo is not null or not exists (select 1 from vigentes x where x.pais_codigo is not null)
  $$;
comment on function empleo.minutos_para_ofrecer(text) is 'Cada cuántos minutos se pueden ofrecer hoy (día de UTC) horas de entrevista en un país, de menor a mayor: los del país si tiene los suyos; si no, los de todo país (RF-TAL-56).';
revoke execute on function empleo.minutos_para_ofrecer(text) from public;
grant execute on function empleo.minutos_para_ofrecer(text) to coddvisor_puertas_empleo;
