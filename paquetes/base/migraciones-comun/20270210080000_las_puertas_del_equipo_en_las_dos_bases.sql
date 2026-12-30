-- Lo que las puertas de la lista del equipo de Coddvisor necesitan de las tablas
-- que existen en las dos bases (RF-TAL-52, RF-TAL-25; R44 de Talento, T3, T11 y
-- T13). Agrega permisos por columna, los sellos de una tabla, un índice y comentarios.
--
--   * El catálogo de partes nombra sumar_al_equipo: invitar, enviar otra vez,
--     cambiar un rol y devolver el acceso. Nace sin ningún rol, así que nadie lo
--     hace todavía: se enciende con una fila, en su propia solicitud.
--   * Cambiar el rol de una persona o devolverle el acceso abre otra fila, y lo
--     que la anterior le pedía a su segundo paso no se afloja: se copia.
--   * Olvidar a una persona deja eliminados sus lugares ya cerrados (BD-18): el panel no
--     la muestra más, tampoco si conserva su cuenta por un negocio. El permiso para
--     cambiar el estado ya lo dio 20270201212000_desactivar_un_lugar_del_equipo.sql.
--   * El número de cada operación guarda quién la hizo. Pasados los años de
--     identidad.anos_de_retencion_del_equipo se vacía, y para eso las puertas
--     necesitan cambiar esa columna. Su disparador no deja cambiar nada más. Como desde
--     ahora se edita, lleva sus sellos (BD-09), sin quién: ahí quedaría para siempre.
--
-- Va en una común porque las tres tablas están en las dos bases. Las puertas que
-- lo usan llenan tablas de las cuentas y viven solo en la pública (BD-15, regla 6).
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

comment on table control.parte_del_rol_del_equipo is 'Qué parte del panel del equipo ve cada rol, con fecha: cifras, cola, mensajes, quienes, accesos o sumar_al_equipo. El código pregunta por la parte, nunca por el nombre del rol.';
comment on column control.parte_del_rol_del_equipo.parte is 'La parte del panel: cifras, cola, mensajes (abrir y marcar lo que alguien le escribió a Coddvisor), quienes, accesos o sumar_al_equipo (invitar, cambiar un rol y devolver el acceso; mientras ningún rol la tiene, nadie puede).';

grant insert (horas_del_segundo_paso, intentos_del_segundo_paso, minutos_de_bloqueo)
  on control.equipo_coddvisor to coddvisor_puertas_identidad;

comment on table control.operacion_del_equipo is 'Cada operación ya hecha sobre los accesos del equipo de Coddvisor, por el número de operación (op_id) de la cuenta: repetirla devuelve lo mismo (RF-NEG-12, RF-TAL-52). Sin datos de personas.';
comment on column control.operacion_del_equipo.tipo is 'Qué operación fue, como pedir, decidir o invitar. No es una lista cerrada: cada puerta trae la suya.';
grant select (id, creado_en), update (cuenta_id) on control.operacion_del_equipo to coddvisor_puertas_identidad;

alter table control.operacion_del_equipo
  add column creado_por uuid,
  add column actualizado_en timestamptz not null default pg_catalog.now(),
  add column actualizado_por uuid,
  add column version integer not null default 1,
  add constraint operacion_del_equipo_sin_quien check (creado_por is null and actualizado_por is null);
comment on column control.operacion_del_equipo.creado_por is 'Siempre vacío: quién la hizo está en cuenta_id, que se vacía a los 2 años. Lo pone la base.';
comment on column control.operacion_del_equipo.actualizado_en is 'Cuándo cambió por última vez. Lo pone la base.';
comment on column control.operacion_del_equipo.actualizado_por is 'Siempre vacío: solo la cambia el trabajo que vacía su cuenta. Lo pone la base.';
comment on column control.operacion_del_equipo.version is 'Sube en cada cambio. La pone la base.';
create trigger sello before insert or update on control.operacion_del_equipo
  for each row execute function control.sellar_sin_quien();
alter table control.operacion_del_equipo enable always trigger sello;

-- reemplaza: identidad.operacion_solo_vacia_la_cuenta() (20261218100000_pedidos_de_acceso.sql). Misma firma; los sellos que pone la base no cuentan como un cambio.
create or replace function identidad.operacion_solo_vacia_la_cuenta() returns trigger
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  c_mueve constant text[] := array['cuenta_id', 'creado_por', 'actualizado_en', 'actualizado_por', 'version'];
begin
  if tg_op = 'INSERT' then
    if new.cuenta_id is null then
      raise exception 'Una operación dice de quién es' using errcode = '23502';
    end if;
    return new;
  end if;
  if (pg_catalog.to_jsonb(new) - c_mueve) = (pg_catalog.to_jsonb(old) - c_mueve)
     and new.cuenta_id is null and old.cuenta_id is not null
     and old.creado_en < pg_catalog.now() - pg_catalog.make_interval(years => identidad.regla_de('identidad.anos_de_retencion_del_equipo')) then
    return new;
  end if;
  raise exception 'Una operación solo se anexa: lo único que cambia es su cuenta, que se vacía pasados los años de retención' using errcode = 'CV002';
end
$$;

create index operacion_del_equipo_por_vaciar on control.operacion_del_equipo (creado_en, id) where cuenta_id is not null;
