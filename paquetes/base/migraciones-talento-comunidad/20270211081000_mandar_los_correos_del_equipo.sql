-- Mandar los correos que esperan en la bandeja (RF-TAL-52; R44 de Talento, T23).
--
-- El trabajo enviar_correos toma uno, lo manda fuera de toda transacción y anota cómo
-- le fue. La base decide qué sale:
--
--   * Solo el envío vigente de una invitación de ese sistema que espera y no venció. Lo
--     cancelado y lo reemplazado ya quedó sin efecto al cambiar la invitación.
--   * Dos trabajadores no toman el mismo: quien lo toma lo esconde unos segundos. Si se
--     cae a la mitad, vuelve a salir con el mismo id, que es la llave con que el servicio
--     de correo reconoce que ya lo mandó.
--   * Ese servicio olvida la llave a las horas. Por eso la bandeja anota desde cuándo pudo
--     haber salido sin que se sepa, y pasado ese tiempo no se repite: queda fallido, y quien
--     administra lo envía otra vez con otro enlace.
--   * Una invitación que hoy no da acceso (su rol dejó de ofrecerse, o quien la mandó ya
--     no puede sumar gente) no sale: su enlace no serviría. Se mira otra vez en una hora.
--
-- La bandeja no guarda el correo ni el enlace: se leen de la invitación al tomarla.
-- Tomar no traba la invitación, solo su correo, y al final: quien quita a la persona que
-- invitó salta las invitaciones trabadas, y dejaría esa sin cancelar.
-- Errores propios: ninguno (usa 22023).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

alter table control.envio_de_correo add column pudo_salir_en timestamptz;
comment on column control.envio_de_correo.pudo_salir_en is 'Desde cuándo pudo haber salido sin que se sepa: el primer intento que no dijo cómo le fue. Vacío si se sabe que todavía no salió.';

grant select (id, motivo, intentos, proximo_intento_en, pudo_salir_en), update (intentos, proximo_intento_en, enviado_en, pudo_salir_en)
  on control.envio_de_correo to coddvisor_puertas_identidad;

create function identidad.tomar_correo_al_equipo(p_sistema text, p_segundos integer, p_recuerda integer, p_pais text)
  returns table (id uuid, intento integer, quiza_salio boolean, invitacion_id uuid, correo text, nombre text,
                 clave_del_rol text, invita text, vence_en timestamptz, zona text, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_aplazados uuid[] := '{}';
  v_zona text;
  v_por_mandar record;
  v_tomado record;
  v_ahora timestamptz;
begin
  if p_sistema is null or p_segundos is null or p_segundos < 1 or p_segundos > 3600
     or p_recuerda is null or p_recuerda < p_segundos then
    raise exception 'Tomar un correo pide de qué sistema, de 1 a 3600 segundos mientras sale, y cuánto recuerda su llave quien lo manda' using errcode = '22023';
  end if;
  -- Sin la zona del país no se puede escribir la carta: va vacía, y quien la arma lo dice.
  begin
    v_zona := (nucleo.parametro_vigente(p_pais, 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date)).valor;
  exception when sqlstate 'CV040' then
    v_zona := null;
  end;
  loop
    select e.id as envio, e.pudo_salir_en, i.id, i.numero_de_envio, i.correo, i.nombre, i.rol_del_equipo, i.vence_en into v_por_mandar
      from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
      where e.situacion = 'pendiente' and e.motivo = 'invitacion_al_equipo'
        and e.proximo_intento_en <= pg_catalog.clock_timestamp()
        and i.sistema = p_sistema and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp()
        and e.id <> all (v_aplazados)
      order by e.proximo_intento_en, e.id
      limit 1;
    exit when not found;
    if v_por_mandar.pudo_salir_en < pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => p_recuerda) then
      update control.envio_de_correo e set situacion = 'fallido' where e.id = v_por_mandar.envio and e.situacion = 'pendiente';
      continue;
    end if;
    -- Espera el candado de la app de quien la mandó: todavía no se trabó ningún correo.
    if not identidad.invitacion_al_equipo_da_acceso(v_por_mandar.id) then
      v_aplazados := v_aplazados || v_por_mandar.envio;
      continue;
    end if;
    -- Se mira otra vez al tomarlo: otro pudo llevárselo, o cerrarse la invitación, mientras tanto.
    v_ahora := pg_catalog.clock_timestamp();
    update control.envio_de_correo e
       set intentos = e.intentos + 1,
           proximo_intento_en = v_ahora + pg_catalog.make_interval(secs => p_segundos),
           pudo_salir_en = coalesce(e.pudo_salir_en, v_ahora)
      where e.id = v_por_mandar.envio and e.situacion = 'pendiente' and e.proximo_intento_en <= v_ahora
      returning e.id, e.intentos into v_tomado;
    if not found then
      continue;
    end if;
    return query select v_tomado.id, v_tomado.intentos, v_por_mandar.pudo_salir_en is not null,
      v_por_mandar.id, v_por_mandar.correo, v_por_mandar.nombre,
      (select r.clave_de_texto from control.rol_del_equipo r where r.codigo = v_por_mandar.rol_del_equipo),
      identidad.nombre_que_se_muestra((select c.actor_id from control.cambio_del_equipo c
        where c.invitacion_id = v_por_mandar.id and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
        order by c.creado_en desc, c.id desc limit 1)),
      v_por_mandar.vence_en, v_zona,
      identidad.enlace_al_equipo(v_por_mandar.id, v_por_mandar.numero_de_envio);
    exit;
  end loop;
  -- Al final, cuando ya no se espera nada más, y siempre en el mismo orden.
  if pg_catalog.cardinality(v_aplazados) > 0 then
    update control.envio_de_correo e set proximo_intento_en = pg_catalog.clock_timestamp() + interval '1 hour'
      where e.id in (select x.id from control.envio_de_correo x
                      where x.id = any (v_aplazados) and x.situacion = 'pendiente' order by x.id for update);
  end if;
end
$$;
comment on function identidad.tomar_correo_al_equipo(text, integer, integer, text) is 'El trabajo toma el correo de ese sistema que espera hace más, y lo esconde p_segundos (de 1 a 3600) para que otro no lo mande a la vez (RF-TAL-52). Da su id, que es la llave para no mandarlo dos veces, qué intento es, si uno anterior quizá ya salió, a quién va y con qué nombre, la clave de texto de su rol, quién invita, hasta cuándo vale, la zona horaria del país (vacía si no la tiene) y la parte secreta del enlace. Solo el envío vigente de una invitación que espera y todavía da acceso; si hoy no lo da, espera una hora. Uno que quizá salió hace más de p_recuerda segundos queda fallido: quien lo manda ya olvidó su llave, y repetirlo podría mandar dos. Nada, si no hay ninguno. La ejecuta solo el trabajo; la aplicación no.';
select nucleo.preparar_puerta('identidad.tomar_correo_al_equipo(text, integer, integer, text)');
grant execute on function identidad.tomar_correo_al_equipo(text, integer, integer, text) to coddvisor_trabajos;

create function identidad.anotar_correo_al_equipo(p_correo uuid, p_intento integer, p_como text, p_espera integer, p_quiza_salio boolean) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  if p_como is null or p_como not in ('enviado', 'fallido', 'pendiente')
     or (p_como = 'pendiente') is distinct from (p_espera is not null)
     or (p_como = 'pendiente') is distinct from (p_quiza_salio is not null)
     or p_espera < 1 or p_espera > 43200 then
    raise exception 'Un correo queda enviado, fallido o pendiente: con su espera, de 1 segundo a 12 horas, y si quizá salió' using errcode = '22023';
  end if;
  update control.envio_de_correo e
     set situacion = p_como,
         enviado_en = case when p_como = 'enviado' then pg_catalog.clock_timestamp() end,
         pudo_salir_en = case when p_quiza_salio is false then null else e.pudo_salir_en end,
         proximo_intento_en = case when p_como = 'pendiente'
           then pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_espera) else e.proximo_intento_en end
    where e.id = p_correo and e.situacion = 'pendiente'
      and (e.intentos = p_intento or (p_como = 'enviado' and e.intentos > p_intento));
  return found;
end
$$;
comment on function identidad.anotar_correo_al_equipo(uuid, integer, text, integer, boolean) is 'El trabajo anota cómo le fue a un correo que tomó: enviado, fallido (no se intenta más) o pendiente, con cuántos segundos espera el próximo intento (de 1 a 43200) y si este intento o uno anterior quizá salió. Verdadero si lo anotó. Falso si ya no espera, porque salió, falló o la invitación se cerró, o si otro lo tomó después: quien llega tarde solo puede decir que sí salió (RF-TAL-52). Otra cosa, 22023. La ejecuta solo el trabajo; la aplicación no.';
select nucleo.preparar_puerta('identidad.anotar_correo_al_equipo(uuid, integer, text, integer, boolean)');
grant execute on function identidad.anotar_correo_al_equipo(uuid, integer, text, integer, boolean) to coddvisor_trabajos;

create function identidad.hay_correos_por_mandar(p_sistema text) returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
as $$
  select exists (
    select 1 from control.envio_de_correo e
      join control.invitacion_al_equipo i on i.id = e.invitacion_id and i.numero_de_envio = e.numero_de_envio
     where e.situacion = 'pendiente' and e.motivo = 'invitacion_al_equipo'
       and e.proximo_intento_en <= pg_catalog.clock_timestamp()
       and i.sistema = p_sistema and i.situacion = 'pendiente' and i.vence_en > pg_catalog.clock_timestamp())
$$;
comment on function identidad.hay_correos_por_mandar(text) is 'Si hay en la bandeja un correo de ese sistema que ya se puede mandar: los mismos que toma identidad.tomar_correo_al_equipo. La pregunta el reloj de la base a cada minuto, con quien migra: así no despierta a nadie sin motivo (RF-TAL-52). Nadie más la ejecuta.';
revoke execute on function identidad.hay_correos_por_mandar(text) from public;

comment on function identidad.cuidar_el_equipo(integer) is 'Una vuelta del trabajo que cuida la lista del equipo (RF-TAL-52, RNF-PRI-06), hasta p_lote filas (de 1 a 1000) en cada fase: vence y vacía las invitaciones que pasaron su plazo y, pasados los años de identidad.anos_de_retencion_del_equipo, vacía los nombres que ya no se muestran y el último de quien salió del equipo, las personas del historial, quién invitó y quién aceptó, y quién hizo cada operación guardada. Las filas siguen. Lo trabado queda para la próxima vuelta. Devuelve cuántas cambió: cero, cuando ya no queda nada. La llama solo el trabajo de cada hora; la aplicación no la ejecuta.';
