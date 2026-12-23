-- Escribirle a Coddvisor desde «Mi cuenta» (RF-TAL-47; R39 de Talento, T1 a T5).
--
-- Quien entró elige un asunto de una lista cerrada y escribe. El mensaje llega a
-- la cola del equipo, que lo lee, responde desde el correo de Coddvisor y lo
-- marca. Va en una tabla propia y no como un caso de control.revision_del_equipo,
-- que exige un aviso y un negocio (plan de R39, decisión 1).
--
-- Lo personal es la cuenta y el texto. Se vacían al olvidar a la persona
-- (RF-TAL-16) y a su plazo (RF-TAL-20). Los sellos no repiten la cuenta: la fila
-- se escribe firmada sin ella. Quién respondió queda solo en lo anotado, que ya
-- se vacía a los años de su política (decisión 3).
--
-- Error propio: CV340, la cuenta llegó al tope de mensajes del día (el detalle
-- dice cuándo se libera). Usa también CV040, CV043, CV051, CV052, CV054 y CV058.
-- El orden de los candados: el de la persona y después su mensaje, como olvidar.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- En el orden en que las toma empleo.leer_caso (anota y después lee la política):
-- al revés, una lectura del equipo y esta migración se esperarían la una a la otra.
lock table control.lectura_del_equipo in access exclusive mode;
lock table empleo.politica in access exclusive mode;

-- ---------------------------------------------------------------------------
-- Los asuntos y la política
-- ---------------------------------------------------------------------------
create table empleo.asunto_de_mensaje (
  codigo text not null constraint asunto_de_mensaje_codigo_valido check (codigo ~ '^[a-z][a-z_]*$'),
  clave_de_texto text not null,
  orden smallint not null,
  creado_en timestamptz not null default pg_catalog.now(),
  constraint asunto_de_mensaje_pkey primary key (codigo)
);
comment on table empleo.asunto_de_mensaje is 'La lista cerrada de asuntos para escribirle a Coddvisor (RF-TAL-47). Se cambia cambiando el requerimiento.';
comment on column empleo.asunto_de_mensaje.codigo is 'El código estable del asunto.';
comment on column empleo.asunto_de_mensaje.clave_de_texto is 'La clave de su texto en el catálogo de textos: lo leen quien escribe y el equipo.';
comment on column empleo.asunto_de_mensaje.orden is 'En qué orden se muestran.';
comment on column empleo.asunto_de_mensaje.creado_en is 'Cuándo entró al catálogo.';
select nucleo.preparar_tabla('empleo.asunto_de_mensaje', 'catalogo');
select nucleo.prohibir_borrado('empleo.asunto_de_mensaje');
grant select on empleo.asunto_de_mensaje to coddvisor_puertas_empleo;

insert into empleo.asunto_de_mensaje (codigo, clave_de_texto, orden) values
  ('una_consulta', 'talento.escribanos.asuntos.una_consulta', 1),
  ('algo_no_funciona', 'talento.escribanos.asuntos.algo_no_funciona', 2),
  ('una_sugerencia', 'talento.escribanos.asuntos.una_sugerencia', 3),
  ('algo_sospechoso', 'talento.escribanos.asuntos.algo_sospechoso', 4),
  ('cerrar_mi_negocio', 'talento.escribanos.asuntos.cerrar_mi_negocio', 5);

alter table empleo.politica add constraint politica_mensajes_a_coddvisor_desde_uno check (
  clave not in ('talento.mensajes_a_coddvisor_al_dia', 'talento.dias_de_mensajes_respondidos',
                'talento.dias_de_mensajes_sin_responder', 'talento.letras_minimas_del_mensaje',
                'talento.letras_maximas_del_mensaje')
  or valor >= 1);
-- Un largo mayor no entra en la tabla, y un plazo sin límite tumbaría la vuelta de la noche entera.
alter table empleo.politica add constraint politica_mensajes_a_coddvisor_con_techo check (
  clave not in ('talento.dias_de_mensajes_respondidos', 'talento.dias_de_mensajes_sin_responder',
                'talento.letras_minimas_del_mensaje', 'talento.letras_maximas_del_mensaje')
  or valor <= 10000);
comment on column empleo.politica.clave is 'El nombre del valor: talento.cupo_de_postulaciones, talento.dias_sin_respuesta, talento.edad_minima, talento.dias_maximos_para_entrevista, talento.mensajes_por_dia, talento.horas_celular_despues, talento.cancelaciones_para_revisar, talento.dias_de_cancelaciones, talento.reportes_por_aviso_al_dia, talento.reportes_por_cuenta_al_dia, talento.dias_tras_desestimar, talento.horas_entre_revisiones_de_ruc, talento.dias_para_anonimizar_postulacion, talento.dias_de_vistas, talento.dias_perfil_sin_uso, talento.dias_de_reportes, talento.anios_con_nombre_en_lo_anotado, talento.dias_para_corregir, talento.mensajes_a_coddvisor_al_dia, talento.dias_de_mensajes_respondidos, talento.dias_de_mensajes_sin_responder, talento.letras_minimas_del_mensaje o talento.letras_maximas_del_mensaje.';
comment on column empleo.politica.valor is 'El valor, un entero: cuántas postulaciones, cuántos días (sin respuesta, de plazo para la entrevista, de la ventana de cancelaciones, tras desestimar un reporte, para corregir un aviso cerrado, o hasta anonimizar una postulación, una vista, un perfil sin uso o la cuenta de un reporte resuelto), cuántos años, cuántos mensajes por día, cuántas horas (después de la entrevista se ve el celular, o entre dos revisiones del RUC), cuántas cancelaciones llevan a la cola del equipo o cuántos reportes por aviso y por cuenta en un día, o cuántos mensajes a Coddvisor en un día, cuántos días se guardan y cuántas letras llevan (RF-TAL-47).';
insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values
  (nucleo.uuid_nuevo(), null, 'talento.mensajes_a_coddvisor_al_dia', '2026-12-01', 5, 'RF-TAL-47, decidido por FA el 23-dic-2026'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_mensajes_respondidos', '2026-12-01', 180, 'RF-TAL-47, decidido por FA el 23-dic-2026; pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.dias_de_mensajes_sin_responder', '2026-12-01', 365, 'RF-TAL-47, decidido por FA el 23-dic-2026; pendiente de confirmar con el abogado'),
  (nucleo.uuid_nuevo(), null, 'talento.letras_minimas_del_mensaje', '2026-12-01', 5, 'RF-TAL-47'),
  (nucleo.uuid_nuevo(), null, 'talento.letras_maximas_del_mensaje', '2026-12-01', 1000, 'RF-TAL-47');

-- ---------------------------------------------------------------------------
-- Los mensajes (plano de control): la aplicación no los lee ni los escribe
-- ---------------------------------------------------------------------------
create table control.mensaje_a_coddvisor (
  id uuid not null,
  op_id uuid not null,
  cuenta_id uuid,
  pais_codigo text not null constraint mensaje_a_coddvisor_pais_valido check (pais_codigo ~ '^[A-Z]{2}$'),
  asunto_codigo text not null,
  texto text constraint mensaje_a_coddvisor_texto_corto check (pg_catalog.char_length(texto) <= 10000),
  situacion text not null default 'pendiente'
    constraint mensaje_a_coddvisor_situacion_valida check (situacion in ('pendiente', 'respondido', 'cerrado')),
  enviado_en timestamptz not null,
  respondido_en timestamptz,
  vaciado_en timestamptz,
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  constraint mensaje_a_coddvisor_pkey primary key (id),
  constraint mensaje_a_coddvisor_cuenta_fkey foreign key (cuenta_id) references control.cuenta (id) on delete restrict,
  constraint mensaje_a_coddvisor_respondido_con_fecha check ((situacion = 'respondido') = (respondido_en is not null)),
  constraint mensaje_a_coddvisor_vacio_entero check (
    case when vaciado_en is null then cuenta_id is not null and texto is not null and situacion <> 'cerrado'
         else cuenta_id is null and texto is null and situacion <> 'pendiente' end)
);
comment on table control.mensaje_a_coddvisor is 'Lo que alguien con cuenta le escribió a Coddvisor desde «Mi cuenta» (RF-TAL-47). Lo lee solo el equipo que revisa la cola, por su puerta, que anota la lectura. El texto no cambia: solo se responde o se vacía, al olvidar a la persona o a su plazo. Ningún negocio sabe que alguien escribió.';
comment on column control.mensaje_a_coddvisor.id is 'UUIDv7.';
comment on column control.mensaje_a_coddvisor.op_id is 'El número de la operación, que manda quien escribe: repetirlo con lo mismo no guarda otro; con otros datos, CV051. Es único por cuenta. Queda al vaciar, para que un reintento tardío no reviva el texto: es un número al azar, sin nombre.';
comment on column control.mensaje_a_coddvisor.cuenta_id is '[personal] La cuenta de quien escribió. Vacía al vaciar el mensaje.';
comment on column control.mensaje_a_coddvisor.pais_codigo is 'El país de Talento desde donde escribió, en ISO 3166-1 de dos letras: dice qué política y qué día le tocan.';
comment on column control.mensaje_a_coddvisor.asunto_codigo is 'Sobre qué escribió, de empleo.asunto_de_mensaje. Sin clave foránea: una tabla de control no apunta al catálogo de un módulo (BD-03); lo revisa la puerta.';
comment on column control.mensaje_a_coddvisor.texto is '[personal] Lo que escribió, tal cual. Vacío al vaciar el mensaje.';
comment on column control.mensaje_a_coddvisor.situacion is 'pendiente: espera al equipo. respondido: el equipo lo marcó. cerrado: se vació sin que nadie lo respondiera. Su ciclo de vida, aparte de estado.';
comment on column control.mensaje_a_coddvisor.enviado_en is 'Cuándo lo envió. De aquí corre el plazo del que nadie respondió.';
comment on column control.mensaje_a_coddvisor.respondido_en is 'Cuándo el equipo lo marcó como respondido. Quién lo marcó está en control.lectura_del_equipo.';
comment on column control.mensaje_a_coddvisor.vaciado_en is 'Cuándo se vaciaron la cuenta y el texto. Vacío mientras los guarda. Al olvidar es la misma hora de control.olvido, que solo se lee con acceso directo a la base.';
comment on column control.mensaje_a_coddvisor.creado_en is 'Cuándo se anotó. Lo pone la base.';
comment on column control.mensaje_a_coddvisor.creado_por is 'Siempre vacío: la puerta lo escribe sin cuenta, para que quién escribió esté en un solo lugar. Lo pone la base.';
comment on column control.mensaje_a_coddvisor.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.mensaje_a_coddvisor.actualizado_por is 'Siempre vacío: quién lo marcó está en control.lectura_del_equipo. Lo pone la base.';
comment on column control.mensaje_a_coddvisor.version is 'Sube en cada cambio. La pone la base.';
alter table control.mensaje_a_coddvisor
  alter column cuenta_id set statistics 0,
  alter column texto set statistics 0;
select nucleo.preparar_tabla('control.mensaje_a_coddvisor', 'control');
select nucleo.prohibir_borrado('control.mensaje_a_coddvisor');
create trigger sello before insert or update on control.mensaje_a_coddvisor
  for each row execute function nucleo.sellar_fila_de_control();
-- Repetir un envío, el tope del día y olvidar buscan por la cuenta.
create unique index mensaje_a_coddvisor_op_id_unico on control.mensaje_a_coddvisor (cuenta_id, op_id);
-- Repetir un envío que ya se vació se reconoce por su número, sin la cuenta.
create index mensaje_a_coddvisor_op_id_vaciado on control.mensaje_a_coddvisor (op_id) where vaciado_en is not null;
create index mensaje_a_coddvisor_de_la_cuenta on control.mensaje_a_coddvisor (cuenta_id, enviado_en) where cuenta_id is not null;
-- La cola y el plazo del que nadie respondió; y el plazo del respondido.
create index mensaje_a_coddvisor_pendiente on control.mensaje_a_coddvisor (enviado_en, id) where situacion = 'pendiente';
create index mensaje_a_coddvisor_por_vaciar on control.mensaje_a_coddvisor (respondido_en) where situacion = 'respondido' and vaciado_en is null;
grant select, insert, update on control.mensaje_a_coddvisor to coddvisor_puertas_empleo;

create function empleo.mensaje_solo_responde_o_vacia() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function empleo.mensaje_solo_responde_o_vacia() is 'Frena todo cambio de control.mensaje_a_coddvisor que no sea marcarlo como respondido o vaciarlo entero (RF-TAL-47).';
revoke execute on function empleo.mensaje_solo_responde_o_vacia() from public;
create trigger solo_responde_o_vacia before update on control.mensaje_a_coddvisor
  for each row execute function empleo.mensaje_solo_responde_o_vacia();
alter table control.mensaje_a_coddvisor enable always trigger solo_responde_o_vacia;

-- ---------------------------------------------------------------------------
-- Lo anotado por el equipo nombra el mensaje (RF-TAL-25)
-- ---------------------------------------------------------------------------
alter table control.lectura_del_equipo add column mensaje_id uuid;
comment on column control.lectura_del_equipo.mensaje_id is 'El mensaje a Coddvisor que leyó o marcó como respondido (RF-TAL-47). Vacío en lo demás.';
comment on column control.lectura_del_equipo.puerta is 'Por qué puerta: cola (la lista), caso (un aviso con su negocio), negocios (la lista de negocios del panel), decision (resolvió el caso), mensaje (leyó un mensaje a Coddvisor) o mensaje_respondido (lo marcó).';
-- contraer: la lista de puertas suma dos. Lo ya anotado cumple la nueva.
alter table control.lectura_del_equipo drop constraint lectura_del_equipo_puerta_valida;
alter table control.lectura_del_equipo add constraint lectura_del_equipo_puerta_valida
  check (puerta in ('cola', 'caso', 'negocios', 'decision', 'mensaje', 'mensaje_respondido'));
alter table control.lectura_del_equipo add constraint lectura_del_equipo_mensaje_con_id
  check ((puerta in ('mensaje', 'mensaje_respondido')) = (mensaje_id is not null));
alter table control.lectura_del_equipo add constraint lectura_del_equipo_mensaje_fkey
  foreign key (mensaje_id) references control.mensaje_a_coddvisor (id) on delete restrict;
-- Un mensaje se marca una sola vez.
create unique index lectura_del_equipo_mensaje_respondido_unico on control.lectura_del_equipo (mensaje_id) where puerta = 'mensaje_respondido';
create index lectura_del_equipo_mensaje on control.lectura_del_equipo (mensaje_id) where mensaje_id is not null;
grant select (mensaje_id) on control.lectura_del_equipo to coddvisor_puertas_empleo;

-- reemplaza: empleo.lectura_solo_vacia_la_cuenta(). Mismo cuerpo; el mensaje anotado tampoco cambia al vaciar la cuenta.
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
     and (new.id, new.revision_id, new.mensaje_id, new.puerta, new.creado_en, new.estado)
         is not distinct from (old.id, old.revision_id, old.mensaje_id, old.puerta, old.creado_en, old.estado)
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  raise exception 'Lo anotado por el equipo solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de la política' using errcode = 'CV002';
end
$function$;

-- reemplaza: empleo.lo_anotado(text, integer). Mismo cuerpo; cada fila dice también su mensaje.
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
    select l.id, l.cuenta_id, l.puerta, l.revision_id, l.mensaje_id, l.creado_en
      from control.lectura_del_equipo l
     where v_despues is null or l.id < v_despues
     order by l.id desc
     limit v_limite + 1
  ), estas as (
    select * from pagina order by id desc limit v_limite
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', e.id, 'cuentaId', e.cuenta_id, 'nombre', n.nombre, 'puerta', e.puerta,
           'revisionId', e.revision_id, 'mensajeId', e.mensaje_id, 'cuando', e.creado_en) order by e.id desc), '[]'::jsonb),
         (select x.id from estas x order by x.id limit 1),
         (select count(*) > v_limite from pagina)
    into v_filas, v_ultimo, v_hay_mas
    from estas e
    left join identidad.nombres_del_equipo((select pg_catalog.array_agg(distinct x.cuenta_id) from estas x)) n
      on n.cuenta_id = e.cuenta_id;
  return pg_catalog.jsonb_build_object('filas', v_filas,
    'cursor', case when v_hay_mas then v_ultimo end);
end
$function$;
comment on function empleo.lo_anotado(text, integer) is 'Lo que leyó y decidió el equipo de Talento, de lo más nuevo a lo más viejo (RF-TAL-25): cada lectura o decisión con su puerta (cola, caso, negocios, decision, mensaje o mensaje_respondido), su caso o su mensaje si lo tiene, cuándo, y quién con su nombre mientras la fila guarde su cuenta (talento.anios_con_nombre_en_lo_anotado). Hasta 100 por página (50 si no se dice), con el id de la última como cursor de la siguiente, o vacío al final; un cursor ajeno, 22023. Una anotación que confirma mientras se recorre sale al volver a la primera página. Solo una persona del equipo abierta en Talento cuyo rol ve la parte «quienes» (CV052). No anota nada.';

-- ---------------------------------------------------------------------------
-- La puerta de quien escribe
-- ---------------------------------------------------------------------------
create function empleo.escribir_a_coddvisor(p_op_id uuid, p_pais text, p_asunto text, p_texto text) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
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
$$;
comment on function empleo.escribir_a_coddvisor(uuid, text, text, text) is 'La persona abierta por el portero le escribe a Coddvisor (RF-TAL-47): un asunto de empleo.asunto_de_mensaje y un texto, sin los espacios de los lados, del largo que dice la política; para el mínimo no cuentan los espacios ni lo que no se ve (22023). Repetir el op_id con lo mismo no guarda otro ni gasta el tope; con otros datos, CV051; uno que ya se vació no se guarda de nuevo. Pasado talento.mensajes_a_coddvisor_al_dia en el día del país, CV340 con cuándo se libera. Un país sin zona horaria, CV040. Sin cuenta, CV058. Devuelve «recibido».';
select nucleo.preparar_puerta('empleo.escribir_a_coddvisor(uuid, text, text, text)');
grant execute on function empleo.escribir_a_coddvisor(uuid, text, text, text) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Las puertas del equipo
-- ---------------------------------------------------------------------------
create function empleo.mensajes_del_equipo(p_limite integer)
  returns table (mensaje_id uuid, asunto text, enviado_en timestamptz)
  language plpgsql stable security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  perform empleo.revisar_equipo();
  return query
    select m.id, m.asunto_codigo, m.enviado_en from control.mensaje_a_coddvisor m
     where m.situacion = 'pendiente'
     order by m.enviado_en, m.id
     limit least(greatest(coalesce(p_limite, 50), 1), 100);
end
$$;
comment on function empleo.mensajes_del_equipo(integer) is 'Los mensajes a Coddvisor que esperan respuesta, el más antiguo primero, hasta 100 (50 si no se dice): solo su asunto y cuándo llegaron. No dice quién escribió ni qué, así que no anota; para eso está empleo.leer_mensaje_a_coddvisor. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.mensajes_del_equipo(integer)');
grant execute on function empleo.mensajes_del_equipo(integer) to coddvisor_app;

grant execute on function identidad.contacto_para_responder(uuid) to coddvisor_puertas_empleo;

create function empleo.leer_mensaje_a_coddvisor(p_mensaje uuid) returns jsonb
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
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
$$;
comment on function empleo.leer_mensaje_a_coddvisor(uuid) is 'Un mensaje a Coddvisor entero, con el nombre y el correo de quien escribió y el nombre de los negocios donde trabaja (hasta 10), para responderle (RF-TAL-47). Anota la lectura en control.lectura_del_equipo con la puerta «mensaje». Uno que no existe o ya se vació, CV043. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.leer_mensaje_a_coddvisor(uuid)');
grant execute on function empleo.leer_mensaje_a_coddvisor(uuid) to coddvisor_app;

create function empleo.responder_mensaje_a_coddvisor(p_mensaje uuid) returns text
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuenta uuid := empleo.revisar_equipo();
  v_mensaje control.mensaje_a_coddvisor;
begin
  select * into v_mensaje from control.mensaje_a_coddvisor m where m.id = p_mensaje for update;
  -- Con la fila tomada, el rol se mira otra vez: si mientras esperaba le quitaron la cola, no marca.
  v_cuenta := empleo.revisar_equipo();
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
$$;
comment on function empleo.responder_mensaje_a_coddvisor(uuid) is 'Marca un mensaje a Coddvisor como respondido y lo saca de la cola (RF-TAL-47); no se deshace. La respuesta va por correo, fuera de Talento. Anota quién con la puerta «mensaje_respondido». Repetirlo la misma persona da lo mismo; si ya lo marcó otra, CV054. Uno que no existe o ya se vació, CV043. Solo el equipo que revisa la cola (CV052).';
select nucleo.preparar_puerta('empleo.responder_mensaje_a_coddvisor(uuid)');
grant execute on function empleo.responder_mensaje_a_coddvisor(uuid) to coddvisor_app;

-- ---------------------------------------------------------------------------
-- Olvidar y vaciar a su plazo
-- ---------------------------------------------------------------------------
-- reemplaza: empleo.olvidar_persona_de(uuid, boolean). Mismo cuerpo; vacía también lo que la persona le escribió a Coddvisor.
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
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = p_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = p_cuenta;
  -- Lo que le escribió a Coddvisor, respondido o no: sale de la cola y queda vacío (RF-TAL-47).
  update control.mensaje_a_coddvisor
     set cuenta_id = null, texto = null, vaciado_en = pg_catalog.now(), estado = 'eliminado',
         situacion = case when situacion = 'pendiente' then 'cerrado' else situacion end
   where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  perform nucleo.cerrar_puerta();
  if p_anotar_olvido then
    insert into control.olvido (id, resumen)
      values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$function$;
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, lo que le escribió a Coddvisor, su perfil y sus operaciones guardadas, sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido. Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona y el trabajo anonimizar_vencidos; la aplicación no la ejecuta.';

-- reemplaza: empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean). Mismo cuerpo; suma la séptima fase, la de los mensajes a Coddvisor.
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
  -- que todavía no se vaciaron (vaciado_en vacío, R10 decisión 9).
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
                      where c.vaciado_en is null and c.situacion = 'cerrado' and c.actualizado_en < v_hasta)
        and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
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
    perform empleo.vaciar_postulacion(v_fila.id);
    v_postulaciones := v_postulaciones + 1;
  end loop;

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
                        where c.vaciado_en is null and c.situacion = 'cerrado' and c.actualizado_en < v_hasta)
          and least(x.vence_en, case when x.situacion = 'cerrado' then x.actualizado_en end)
              < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(x.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
          and not exists (select 1 from empleo.postulacion p
                           where p.aviso_publicado_id = x.id and p.situacion <> 'olvidada')
        order by x.id
        limit p_lote
        for no key update of x skip locked)
      and a.vaciado_en is null
      and (a.vence_en < v_hasta or (a.situacion = 'cerrado' and a.actualizado_en < v_hasta))
      and least(a.vence_en, case when a.situacion = 'cerrado' then a.actualizado_en end)
          < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_para_anonimizar_postulacion'))
      and not exists (select 1 from empleo.postulacion p
                       where p.aviso_publicado_id = a.id and p.situacion <> 'olvidada');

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

  -- 4. La cuenta de quien reportó, pasado el plazo desde que su caso se resolvió.
  update control.reporte_de_aviso r set cuenta_id = null
    where r.id in (
      select x.id from control.reporte_de_aviso x
        join control.revision_del_equipo c on c.id = x.revision_id
        join empleo.aviso_publicado a on a.id = x.aviso_publicado_id
        where x.cuenta_id is not null and c.situacion <> 'pendiente' and c.resuelto_en is not null
          and c.resuelto_en < v_ahora - pg_catalog.make_interval(days => empleo.politica_de_hoy(a.pais_codigo, 'talento.dias_de_reportes'))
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

  perform nucleo.cerrar_puerta();
  return pg_catalog.jsonb_build_object(
    'postulaciones', v_postulaciones,
    'vistas', v_vistas,
    'perfiles', v_perfiles,
    'reportes', v_reportes,
    'invitaciones', v_invitaciones,
    'equipo', v_equipo,
    'mensajes', v_mensajes,
    -- Si se leyó un lote entero de perfiles, la próxima llamada sigue desde aquí;
    -- vacío, ya se recorrieron todos.
    'cursor', case when v_leidas = p_lote then v_cursor end);
end
$function$;
comment on function empleo.trabajo_anonimizar_vencidos(integer, uuid, boolean) is 'Una vuelta del trabajo anonimizar_vencidos (RF-TAL-20), en este orden y hasta el lote (de 1 a 1000) en cada fase: vacía las postulaciones de avisos que terminaron (vencieron, o se cerraron antes) hace más de talento.dias_para_anonimizar_postulacion (empleo.vaciar_postulacion), leyendo solo los avisos sin vaciado_en, y marca vaciado_en en el aviso terminado que ya no tiene nada por vaciar, mirando otra vez su fila (R10); quita la postulación de las vistas más viejas que talento.dias_de_vistas (la lectura sigue contada); si p_perfiles, olvida por completo el perfil sin uso por talento.dias_perfil_sin_uso (empleo.olvidar_persona_de, sin anotar control.olvido), recorriendo los perfiles desde el cursor y saltando al integrante activo de un negocio, a quien es del equipo de Coddvisor y a quien volvió a entrar; y vacía la cuenta de los reportes cuyo caso se resolvió hace más de talento.dias_de_reportes y la de lo que solo se contó hace más de dos días (el tope es del día del local, y un día puede durar 25 horas); y vacía el correo de las invitaciones a un negocio que vencieron sin aceptarse y el de su alta permitida (identidad.vaciar_invitaciones_vencidas); y vacía quién leyó o decidió en lo anotado por el equipo, quién resolvió cada caso y quién marcó la dirección de un local (control.direccion_verificada) pasados los años de talento.anios_con_nombre_en_lo_anotado (R13); y vacía lo que la gente le escribió a Coddvisor (control.mensaje_a_coddvisor), el respondido pasado talento.dias_de_mensajes_respondidos y el que nadie respondió pasado talento.dias_de_mensajes_sin_responder (RF-TAL-47). Rige la política vigente hoy del país del aviso (sin una, CV070). Primero prueba el candado de la persona y después la fila, sin esperar; el perfil sin uso, con el candado de la persona tomado, vuelve a mirar si es integrante y su última entrada, y se olvida en un punto de guardado con un lock_timeout de 50 ms: si otra operación tiene algo suyo, la salta enseguida sin deshacer la vuelta. Sella como el sistema. De los libros, solo vacía la cuenta de lo anotado por el equipo, de las marcas de la dirección y de los reportes, que es lo único que cambia en ellos. Devuelve cuántas filas vació por fase (invitaciones, las de la quinta; equipo, las de la sexta; mensajes, las de la séptima) y el cursor de los perfiles (vacío si no quedan). Solo coddvisor_trabajos sin contexto (CV083).';
