-- Mandar los correos que esperan en la bandeja (RF-TAL-52; R44 de Talento, T23).
--
-- El trabajo enviar_correos toma uno, lo manda fuera de toda transacción y anota cómo
-- le fue. La base decide qué sale:
--
--   * Solo el envío vigente de una invitación que espera y no venció. Lo cancelado y lo
--     reemplazado ya quedó sin efecto al cambiar la invitación.
--   * Dos trabajadores no toman el mismo: quien lo toma lo esconde unos segundos. Si se
--     cae a la mitad, vuelve a salir con el mismo id, que es la llave con que el servicio
--     de correo reconoce que ya lo mandó.
--   * Una invitación que hoy no da acceso (su rol dejó de ofrecerse, o quien la mandó ya
--     no puede sumar gente) no sale: su enlace no serviría. Se mira otra vez en una hora.
--
-- La bandeja no guarda el correo ni el enlace: se leen de la invitación al tomarla. Primero
-- se toma la invitación y después su correo, como al cancelarla: así no se traban.
-- Errores propios: ninguno (usa 22023 y CV040).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

grant select (id, motivo, intentos, proximo_intento_en), update (intentos, proximo_intento_en, enviado_en)
  on control.envio_de_correo to coddvisor_puertas_identidad;

create function identidad.tomar_correo_al_equipo(p_segundos integer, p_pais text)
  returns table (id uuid, intento integer, invitacion_id uuid, correo text, nombre text, clave_del_rol text,
                 invita text, vence_en timestamptz, zona text, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_invitacion record;
  v_correo record;
begin
  if p_segundos is null or p_segundos < 1 or p_segundos > 3600 then
    raise exception 'Un correo se esconde de 1 a 3600 segundos mientras sale' using errcode = '22023';
  end if;
  loop
    select i.id, i.numero_de_envio, i.correo, i.nombre, i.rol_del_equipo, i.vence_en into v_invitacion
      from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
      where e.situacion = 'pendiente' and e.motivo = 'invitacion_al_equipo'
        and e.proximo_intento_en <= pg_catalog.clock_timestamp()
        and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp()
      order by e.proximo_intento_en, e.id
      limit 1 for update of i skip locked;
    if not found then
      return;
    end if;
    if not identidad.invitacion_al_equipo_da_acceso(v_invitacion.id) then
      update control.envio_de_correo e
         set proximo_intento_en = pg_catalog.clock_timestamp() + interval '1 hour'
        where e.invitacion_id = v_invitacion.id and e.numero_de_envio = v_invitacion.numero_de_envio
          and e.situacion = 'pendiente';
      continue;
    end if;
    -- Se mira otra vez con la invitación tomada: otro pudo llevárselo mientras tanto.
    update control.envio_de_correo e
       set intentos = e.intentos + 1,
           proximo_intento_en = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_segundos)
      where e.invitacion_id = v_invitacion.id and e.numero_de_envio = v_invitacion.numero_de_envio
        and e.situacion = 'pendiente' and e.proximo_intento_en <= pg_catalog.clock_timestamp()
      returning e.id, e.intentos into v_correo;
    if not found then
      continue;
    end if;
    return query select v_correo.id, v_correo.intentos, v_invitacion.id, v_invitacion.correo, v_invitacion.nombre,
      (select r.clave_de_texto from control.rol_del_equipo r where r.codigo = v_invitacion.rol_del_equipo),
      identidad.nombre_que_se_muestra((select c.actor_id from control.cambio_del_equipo c
        where c.invitacion_id = v_invitacion.id and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
        order by c.creado_en desc, c.id desc limit 1)),
      v_invitacion.vence_en,
      (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor,
      identidad.enlace_al_equipo(v_invitacion.id, v_invitacion.numero_de_envio);
    return;
  end loop;
end
$$;
comment on function identidad.tomar_correo_al_equipo(integer, text) is 'El trabajo toma el correo que espera hace más, y lo esconde p_segundos (de 1 a 3600) para que otro no lo mande a la vez (RF-TAL-52). Da su id, que es la llave para no mandarlo dos veces, qué intento es, a quién va y con qué nombre, la clave de texto de su rol, quién invita, hasta cuándo vale, la zona horaria del país (sin ella, CV040) y la parte secreta del enlace. Solo el envío vigente de una invitación que espera y todavía da acceso; si hoy no lo da, espera una hora. Nada, si no hay ninguno. La ejecuta solo el trabajo; la aplicación no.';
select nucleo.preparar_puerta('identidad.tomar_correo_al_equipo(integer, text)');
grant execute on function identidad.tomar_correo_al_equipo(integer, text) to coddvisor_trabajos;

create function identidad.anotar_correo_al_equipo(p_correo uuid, p_intento integer, p_como text, p_espera integer) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if p_como is null or p_como not in ('enviado', 'fallido', 'pendiente')
     or (p_como = 'pendiente') is distinct from (p_espera is not null)
     -- Doce horas: menos que lo que el servicio de correo recuerda una llave, para que
     -- repetir uno que sí había salido no mande otro.
     or p_espera < 1 or p_espera > 43200 then
    raise exception 'Un correo queda enviado, fallido o pendiente con su espera, de 1 segundo a 12 horas' using errcode = '22023';
  end if;
  update control.envio_de_correo e
     set situacion = p_como,
         enviado_en = case when p_como = 'enviado' then pg_catalog.clock_timestamp() end,
         proximo_intento_en = case when p_como = 'pendiente'
           then pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_espera) else e.proximo_intento_en end
    where e.id = p_correo and e.situacion = 'pendiente'
      and (e.intentos = p_intento or (p_como = 'enviado' and e.intentos > p_intento));
  return found;
end
$$;
comment on function identidad.anotar_correo_al_equipo(uuid, integer, text, integer) is 'El trabajo anota cómo le fue a un correo que tomó: enviado, fallido (no se intenta más) o pendiente, con cuántos segundos espera el próximo intento (de 1 a 43200). Verdadero si lo anotó. Falso si ya no espera, porque salió, falló o la invitación se cerró, o si otro lo tomó después: quien llega tarde solo puede decir que sí salió (RF-TAL-52). Otra cosa, 22023. La ejecuta solo el trabajo; la aplicación no.';
select nucleo.preparar_puerta('identidad.anotar_correo_al_equipo(uuid, integer, text, integer)');
grant execute on function identidad.anotar_correo_al_equipo(uuid, integer, text, integer) to coddvisor_trabajos;

create function identidad.hay_correos_por_mandar() returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select exists (
    select 1 from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
     where e.situacion = 'pendiente' and e.proximo_intento_en <= pg_catalog.clock_timestamp()
       and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp())
$$;
comment on function identidad.hay_correos_por_mandar() is 'Si hay un correo de la bandeja que ya se puede mandar. La pregunta el reloj de la base a cada minuto, con quien migra: así no despierta a nadie sin motivo (RF-TAL-52). Nadie más la ejecuta.';
revoke execute on function identidad.hay_correos_por_mandar() from public;
