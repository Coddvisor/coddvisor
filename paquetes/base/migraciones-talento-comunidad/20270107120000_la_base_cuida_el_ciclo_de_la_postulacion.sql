-- R28 de Talento, T3 (RF-TAL-12). Plan:
-- arquitectura/talento/rondas/r28-retirar-y-bloquear-cortan-el-acceso.
--
-- reemplaza: empleo.revisar_paso_de_postulacion() y el disparador
-- pasos_del_catalogo, de 20270105110000 (R8), que solo miraban el cambio de
-- situación. Quedaban tres huecos: una postulación podía nacer ya respondida;
-- alguien podía cambiar solo el motivo; y un paso que no pide motivo podía
-- traer uno, así que la persona leería en Me interesa una razón que el
-- negocio nunca dio.
--
-- Se extiende lo que ya había y se deja el código 23514 (decisión de la
-- fundadora, 22-dic-2026): dos reglas sobre lo mismo terminan diciendo cosas
-- distintas, y CV065 y CV066 son de las puertas, que le explican algo a la
-- persona. Si salta esta regla, el error es nuestro.
--
-- La regla sigue leyendo el catálogo, no una lista de situaciones: el motivo
-- solo se escribe en un paso que lo pide (hoy, a Esta vez no) y ningún otro
-- paso lo toca. Por eso se conserva al retirarse y al olvidar.
--
-- Al nacer la revisa un disparador aparte, con la misma función, encendido
-- solo en sesiones normales. Restaurar una copia de respaldo
-- (sistema/herramientas/copias/restaurar.mjs) mete las filas como estaban, ya
-- respondidas, en modo réplica: con enable always, la copia no se podría
-- restaurar. Los cambios siguen revisados siempre.
-- No revisa las filas que ya existen. Corre en una sola transacción, la del
-- aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create or replace function empleo.revisar_paso_de_postulacion() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
  as $$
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
$$;
comment on function empleo.revisar_paso_de_postulacion() is 'La regla que hace cumplir el ciclo de la postulación (RF-TAL-12; decisión 12 de R8 y T3 de R28). Rechaza (23514): nacer en otra situación que enviada o con motivo; todo cambio de situación cuyo par (desde, hacia) no esté activo en empleo.transicion; el paso que pide motivo sin motivo; y cambiar el motivo sin un paso que lo pida. Quedarse en la misma situación no es un paso. Retirarse y olvidar conservan el motivo. La usan los disparadores pasos_del_catalogo (al cambiar) y nace_enviada (al nacer).';

create or replace trigger pasos_del_catalogo before update of situacion, motivo_codigo on empleo.postulacion
  for each row execute function empleo.revisar_paso_de_postulacion();
-- Reemplazar un disparador lo deja como uno nuevo: se vuelve a encender siempre.
alter table empleo.postulacion enable always trigger pasos_del_catalogo;
comment on trigger pasos_del_catalogo on empleo.postulacion is 'Encendido siempre: ningún cambio de situación entra a la tabla sin estar en empleo.transicion, y el motivo solo cambia en un paso que lo pide (RF-TAL-12).';

create trigger nace_enviada before insert on empleo.postulacion
  for each row execute function empleo.revisar_paso_de_postulacion();
comment on trigger nace_enviada on empleo.postulacion is 'Una postulación nace enviada y sin motivo (RF-TAL-12). Encendido solo en sesiones normales, a propósito: restaurar una copia de respaldo mete las filas como estaban, ya respondidas.';

comment on column empleo.postulacion.motivo_codigo is 'El motivo de Esta vez no, de la lista cerrada. Lo ven solo la persona y ese negocio. Se escribe solo en ese paso y se conserva si después la persona se retira o la olvidan (lo hace cumplir el disparador pasos_del_catalogo).';
