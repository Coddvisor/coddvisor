-- R21 de Talento, solicitud 11, T115 (RF-TAL-14, RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 41 y decisión 27.
--
-- Al restaurar una copia, la dirección que el equipo había dejado de dar por
-- verificada vuelve a quedar sin verificar: se anexa otra marca que dice que no.
-- Quién la quitó se perdió con la copia y no se inventa a nadie: lo dice su
-- fuente, la única con que una marca nace sin quién, solo para quitar y solo si
-- control.acceso_retirado tiene una entrada de ese local.
--
-- contraer: cambia la regla de la fuente, que solo suma al_restaurar, y agrega
-- otra que la ata. Toda marca de hoy las cumple: su fuente es equipo.
--
-- Errores propios: ninguno nuevo (22004, 23502 y 23514).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.direccion_verificada drop constraint direccion_verificada_fuente_valida;
alter table control.direccion_verificada
  add constraint direccion_verificada_fuente_valida check (fuente in ('equipo', 'al_restaurar')),
  add constraint direccion_verificada_al_restaurar_solo_quita
  check (fuente <> 'al_restaurar' or (not esta_verificada and verificada_por is null));

comment on table control.direccion_verificada is 'Cada marca del equipo de Coddvisor sobre la dirección de un local (RF-TAL-14, decisión del 12-dic-2026), y la que se vuelve a quitar al restaurar una copia (R21): sin una vigente, la primera entrevista no es en el local. Solo se anexa y manda la última. Nunca de una persona natural. Cambian solo dos cosas: quién la marcó, que se vacía pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25), y la huella de la dirección, que se vacía una vez, cuando el local se olvida (R21, RF-TAL-16).';
comment on column control.direccion_verificada.esta_verificada is 'Verdadero si el equipo la verificó; falso si la revocó, o si se volvió a quitar al restaurar una copia.';
comment on column control.direccion_verificada.fuente is 'De dónde sale la marca: equipo (la puso el equipo de Coddvisor) o al_restaurar (se volvió a quitar después de restaurar una copia, porque el equipo ya la había quitado; nunca verifica ni dice quién). Otra fuente llega con su lista.';
comment on column control.direccion_verificada.verificada_por is 'La cuenta del equipo que marcó. Vacía pasados los años de talento.anios_con_nombre_en_lo_anotado: la marca sigue, sin quién (R13, RF-TAL-25). Vacía desde que nace con la fuente al_restaurar: quién la quitó se perdió con la copia.';

-- reemplaza: empleo.direccion_solo_vacia_quien(), de 20270123150000_lo_de_talento_del_local_olvidado.sql. Mismo cuerpo; suma la excepción de restaurar una copia.
create or replace function empleo.direccion_solo_vacia_quien() returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    -- Una sola excepción: la que se vuelve a quitar al restaurar una copia. Quién
    -- la quitó se perdió con ella; que se quitó lo dice la entrada de ese local.
    if new.verificada_por is null
       and not (new.fuente is not distinct from 'al_restaurar'
                and control.acceso_ya_retirado('direccion', new.establecimiento_id)) then
      raise exception 'La marca de la dirección dice quién la puso' using errcode = '23502';
    end if;
    return new;
  end if;
  if new.verificada_por is null and old.verificada_por is not null
     and (new.id, new.negocio_id, new.establecimiento_id, new.huella_de_la_direccion, new.esta_verificada, new.fuente,
          new.verificada_en, new.estado, new.olvidado_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.huella_de_la_direccion, old.esta_verificada,
          old.fuente, old.verificada_en, old.estado, old.olvidado_en)
     and old.verificada_en < pg_catalog.now() - pg_catalog.make_interval(
           years => empleo.politica_de_hoy(null, 'talento.anios_con_nombre_en_lo_anotado')) then
    return new;
  end if;
  -- El local se olvidó: la huella se vacía una vez, y nada más cambia (R21).
  if old.olvidado_en is null and new.olvidado_en is not null and new.huella_de_la_direccion is null
     and new.estado = 'eliminado'
     and (new.id, new.negocio_id, new.establecimiento_id, new.esta_verificada, new.fuente, new.verificada_por,
          new.verificada_en)
         is not distinct from (old.id, old.negocio_id, old.establecimiento_id, old.esta_verificada, old.fuente,
          old.verificada_por, old.verificada_en)
     and exists (select 1 from nucleo.establecimiento l
                 where l.tenant_id = old.negocio_id and l.id = old.establecimiento_id and l.olvidado_en is not null) then
    return new;
  end if;
  raise exception 'La marca de la dirección solo se anexa: cambian solo quién la puso, pasados los años de la política, y la huella de un local olvidado' using errcode = 'CV002';
end
$function$;
comment on function empleo.direccion_solo_vacia_quien() is 'La marca de la dirección nace con quién, salvo la que se vuelve a quitar al restaurar una copia, con la fuente al_restaurar y una entrada de ese local en control.acceso_retirado (R21, RF-TAL-14). Frena todo cambio de control.direccion_verificada que no sea vaciar quién la puso pasados los años de talento.anios_con_nombre_en_lo_anotado (R13, RF-TAL-25) o vaciar una vez la huella de un local olvidado, con su fecha (R21, RF-TAL-16).';

create function empleo.quitar_la_verificacion_de(p_negocio uuid, p_local uuid) returns boolean
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_ultima record;
begin
  if p_negocio is null or p_local is null then
    raise exception 'Quitar la verificación pide el negocio y el local' using errcode = '22004';
  end if;
  -- El candado de verificar_direccion_del_local: una marca a la vez por local.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('empleo.direccion|' || p_negocio::text || '|' || p_local::text, 0));
  select d.esta_verificada, d.huella_de_la_direccion into v_ultima from control.direccion_verificada d
    where d.negocio_id = p_negocio and d.establecimiento_id = p_local and d.estado = 'activo'
    order by d.verificada_en desc, d.id desc limit 1;
  if not found or not v_ultima.esta_verificada then
    return false;
  end if;
  -- Con la hora del reloj y no el día en que se quitó: manda la más reciente, y
  -- con el día ganaría la buena que se puso ese mismo día.
  insert into control.direccion_verificada
      (id, negocio_id, establecimiento_id, huella_de_la_direccion, esta_verificada, fuente, verificada_en)
    values (nucleo.uuid_nuevo(), p_negocio, p_local, v_ultima.huella_de_la_direccion, false, 'al_restaurar',
            pg_catalog.clock_timestamp());
  return true;
end
$$;
comment on function empleo.quitar_la_verificacion_de(uuid, uuid) is 'Vuelve a quitar la marca de la dirección de un local después de restaurar una copia (RF-TAL-14, RF-TAL-16): si la última dice que está verificada, anexa otra que dice que no, con la misma huella, la fuente al_restaurar y la hora del reloj. Con el candado empleo.direccion del local, el de empleo.verificar_direccion_del_local. Devuelve si anexó: si la última ya decía que no, o ese negocio no tiene una marca activa de ese local, no hace nada. Sin una entrada direccion de ese local en control.acceso_retirado, la base la rechaza (23502). No cancela entrevistas: se mira la marca cada vez. La aplicación no la ejecuta.';
revoke execute on function empleo.quitar_la_verificacion_de(uuid, uuid) from public;
grant execute on function empleo.quitar_la_verificacion_de(uuid, uuid) to coddvisor_puertas_empleo;
