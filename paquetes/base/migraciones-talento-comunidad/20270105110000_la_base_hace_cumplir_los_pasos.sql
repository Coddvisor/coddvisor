-- R8 de Talento, solicitud 2, T12 (RF-TAL-12, RF-TAL-23). Plan:
-- arquitectura/talento/rondas/r8-cerrar-un-aviso, decisión 12.
--
-- La base hace cumplir los pasos de la postulación. Hasta hoy, solo
-- responder y retirar_postulacion comparaban el paso con el catálogo
-- empleo.transicion; las demás sentencias que cambian la situación confiaban en
-- quien las escribió. R8 suma cuatro puertas que la escriben: cada una sería
-- otro lugar donde puede nacer un estado imposible, como volver de Esta vez no
-- a Esperando respuesta, y ninguna prueba de la tabla lo vería.
--
-- Desde aquí, un disparador antes de cambiar la situación rechaza todo paso
-- cuyo par (desde, hacia) no esté en el catálogo, y el paso que pide motivo
-- sin motivo. Está encendido siempre (enable always): tampoco una carga con
-- session_replication_role = replica se lo salta. Lee una fila de un catálogo
-- de unas veinte, por cada cambio: no se nota ni al cerrar un aviso de 5 000
-- postulaciones.
--
-- Pasar a olvidada sigue siendo de la puerta de olvidar (y del vaciado de
-- RF-TAL-20), y el catálogo suma esos pasos para que también pasen por la
-- regla. desde y hacia del catálogo se revisan contra la lista de situaciones.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

lock table empleo.transicion, empleo.postulacion in access exclusive mode;

alter table empleo.transicion
  add constraint transicion_desde_valido
    check (desde in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada',
                     'aviso_cerrado', 'aviso_vencido')),
  add constraint transicion_hacia_valido
    check (hacia in ('enviada', 'me_interesa', 'para_la_proxima', 'esta_vez_no', 'retirada', 'olvidada',
                     'aviso_cerrado', 'aviso_vencido')),
  add constraint transicion_a_otra_situacion check (desde <> hacia);
comment on constraint transicion_desde_valido on empleo.transicion is 'desde es una situación de empleo.postulacion (postulacion_situacion_valida): un paso desde algo que no existe nunca se daría.';
comment on constraint transicion_hacia_valido on empleo.transicion is 'hacia es una situación de empleo.postulacion (postulacion_situacion_valida).';
comment on constraint transicion_a_otra_situacion on empleo.transicion is 'Un paso cambia la situación: quedarse donde está no es un paso, y el disparador pasos_del_catalogo ya lo deja pasar.';

-- Olvidar a la persona (y el vaciado de RF-TAL-20) lleva cualquier
-- postulación a olvidada. Lo da la persona: es su derecho, y el vaciado lo
-- hace por ella cuando la ley lo pide.
insert into empleo.transicion (desde, hacia, quien, requiere_motivo) values
  ('enviada', 'olvidada', 'persona', false),
  ('me_interesa', 'olvidada', 'persona', false),
  ('para_la_proxima', 'olvidada', 'persona', false),
  ('esta_vez_no', 'olvidada', 'persona', false),
  ('retirada', 'olvidada', 'persona', false),
  ('aviso_cerrado', 'olvidada', 'persona', false),
  ('aviso_vencido', 'olvidada', 'persona', false);

create function empleo.revisar_paso_de_postulacion() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_requiere_motivo boolean;
begin
  -- Quedarse en la misma situación no es un paso: el vaciado vuelve a
  -- escribir olvidada sobre lo ya olvidado.
  if new.situacion = old.situacion then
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
  return new;
end
$$;
comment on function empleo.revisar_paso_de_postulacion() is 'El disparador que hace cumplir los pasos de la postulación (RF-TAL-12, decisión 12 de R8): rechaza (23514) todo cambio de situación cuyo par (desde, hacia) no esté activo en empleo.transicion, y el paso que pide motivo sin motivo. Quedarse en la misma situación no es un paso.';
grant execute on function empleo.revisar_paso_de_postulacion() to coddvisor_puertas_empleo;

create trigger pasos_del_catalogo before update of situacion on empleo.postulacion
  for each row execute function empleo.revisar_paso_de_postulacion();
alter table empleo.postulacion enable always trigger pasos_del_catalogo;
comment on trigger pasos_del_catalogo on empleo.postulacion is 'Encendido siempre: ningún cambio de situación entra a la tabla sin estar en empleo.transicion (RF-TAL-12).';
