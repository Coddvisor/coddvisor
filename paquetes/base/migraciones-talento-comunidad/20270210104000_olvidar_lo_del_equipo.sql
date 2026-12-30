-- Olvidar a una persona vacía también lo del equipo de Coddvisor, y restaurar una
-- copia cancela las invitaciones que esperaban (RF-TAL-16, RF-TAL-52; R44 de Talento,
-- T14 y T15).
--
--   * identidad.olvidar_cuenta vence y vacía la invitación al equipo que esperaba a su
--     correo, y vacía cada nombre con que se la mostró. Lo hace también con quien es
--     integrante de un negocio y conserva su cuenta: eso es del negocio, y esto no.
--     Sus lugares ya cerrados quedan eliminados: el panel no la muestra ni la nombra más.
--     Mientras es del equipo no se la olvida (CV072): primero se le quita el acceso.
--   * identidad.cancelar_invitaciones_al_equipo cancela todas las que esperan, en todos
--     los sistemas. Es para el flujo «Restaurar la base de Talento» (R21), después de
--     migrar la copia y antes de abrir: una invitación al equipo no es de ningún negocio,
--     y recorrer los negocios no la ve. La ejecuta solo el rol de ese flujo,
--     coddvisor_olvidos. Hasta que el flujo exista (R21, solicitud 5), nadie la llama.
--
-- El orden de los candados es el de siempre: la persona, sus sesiones, su lugar en el
-- equipo (lo toma el disparador), las invitaciones a su correo y la fila.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: identidad.olvidar_cuenta(uuid) (20270119085800_la_sesion_de_la_app.sql). Mismo cuerpo; además vence la invitación al equipo que esperaba a su correo y vacía los nombres con que se la mostró.
create or replace function identidad.olvidar_cuenta(p_cuenta uuid) returns boolean
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_correo text;
  v_contexto record;
  v_alta record;
begin
  if p_cuenta is null then
    raise exception 'Olvidar pide la cuenta' using errcode = '22004';
  end if;
  -- Sus sesiones, en fila con entrar con la app y con lo que las acorta.
  perform identidad.trabar_sesiones_de(p_cuenta);
  -- Sus sesiones no guardan el navegador ni el aparato, sea o no integrante.
  -- La IP ya nunca se guarda en la sesión (sesion_sin_ip). Las de la app se
  -- cierran siempre, sea o no integrante: duran meses. En una sola pasada: con
  -- dos, «salir de todas» a la vez se trababa en círculo con esta (40P01) aunque
  -- las dos fueran en el mismo orden. Si la base las recorre en órdenes distintos
  -- todavía pasa, como antes: eso se cierra cuando «salir de todas» tome también
  -- el candado de las sesiones de la cuenta.
  update control.sesion
     set agente = null, estado = case when medio = 'app' then 'eliminado' else estado end
   where cuenta_id = p_cuenta
     and (agente is not null or (medio = 'app' and estado <> 'eliminado'));
  select c.correo into v_correo from control.cuenta c where c.id = p_cuenta and c.estado <> 'eliminado';
  -- Sus lugares en el equipo de Coddvisor, ya cerrados, no se muestran más (R44). Van antes que las
  -- invitaciones a su correo: es el orden en que los traba quien recibe un lugar.
  update control.equipo_coddvisor set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  -- Sus invitaciones pendientes no la nombran en ningún libro: se vencen y se
  -- vacían, en cada negocio (abierto solo para eso, sin cuenta). Se encuentran
  -- por sus altas, que son del plano de control. Con el candado de la persona
  -- tomado: aceptar lo prueba antes de trabar la invitación.
  if v_correo is not null then
    select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
    for v_alta in
      select a.invitacion_id, a.negocio_id from control.alta_permitida a
        where a.correo = pg_catalog.lower(v_correo) and a.invitacion_id is not null
        order by a.negocio_id, a.invitacion_id
    loop
      perform nucleo.firmar_contexto(v_alta.negocio_id, null);
      update identidad.invitacion set situacion = 'vencida', correo = null
        where tenant_id = v_alta.negocio_id and id = v_alta.invitacion_id
          and situacion = 'pendiente' and estado = 'activo';
      perform identidad.olvidar_correo_de_invitacion(v_alta.invitacion_id, 'vencida');
    end loop;
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    -- Y la que esperaba para sumarla al equipo de Coddvisor (R44): se vence y se vacía, con su alta.
    perform identidad.trabar_invitaciones_de(v_correo);
    update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
      where correo = v_correo and situacion = 'pendiente';
  end if;
  -- Con qué nombre se mostró en el equipo, hoy y antes, sea o no integrante de un negocio:
  -- olvidar pide que ya no sea del equipo. El historial sigue, sin su nombre.
  update control.nombre_del_equipo set nombre = null where cuenta_id = p_cuenta and nombre is not null;
  -- Quien es o fue integrante de un negocio (activa, suspendida o de baja)
  -- sigue con su nombre y su correo: los libros del negocio lo nombran. Una
  -- invitación que no aceptó no la nombra en ningún libro. Se lee con el
  -- candado de la persona tomado: una membresía que nace a la vez espera, y al
  -- seguir ve la cuenta olvidada (CV073).
  if exists (select 1 from control.membresia_de_cuenta m
             where m.cuenta_id = p_cuenta and m.situacion_de_la_membresia in ('activa', 'suspendida', 'de_baja')) then
    return false;
  end if;
  if v_correo is null then
    return true;
  end if;
  -- El alta permitida de su correo tampoco lo guarda: su correo no admite
  -- vacío, así que se cambia por un marcador que no es el correo, y el alta
  -- queda eliminada (volver a entrar pide un alta nueva).
  update control.alta_permitida set correo = 'olvidado:' || id::text, estado = 'eliminado' where correo = v_correo;
  update control.cuenta set nombre = '', correo = 'olvidado:' || id::text, imagen = null, estado = 'eliminado'
    where id = p_cuenta;
  update control.proveedor_cuenta set id_en_proveedor = 'olvidado:' || id::text, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update control.sesion set estado = 'eliminado' where cuenta_id = p_cuenta and estado <> 'eliminado';
  return true;
end
$$;
comment on function identidad.olvidar_cuenta(uuid) is 'Vacía el navegador de las sesiones de la cuenta, cierra las de la app, vence y vacía sus invitaciones pendientes en todo negocio (con su alta y la huella de invitar, identidad.olvidar_correo_de_invitacion) y la que esperaba para sumarla al equipo de Coddvisor, vacía los nombres con que se la mostró en ese equipo, deja eliminados sus lugares y, si nunca fue integrante de un negocio (activa, suspendida o de baja; una invitación sin aceptar no cuenta), olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor y el correo de su alta permitida por olvidado:<id>, y cierra sus demás sesiones. Con una membresía, conserva su nombre y su correo, que los libros del negocio nombran, y sus sesiones de la web siguen abiertas. Devuelve si la cuenta quedó olvidada. La llama solo empleo.olvidar_persona_de (olvidarme y el trabajo anonimizar_vencidos), con el candado de la persona; la aplicación no la ejecuta.';

create function identidad.cancelar_invitaciones_al_equipo() returns integer
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuantas integer;
begin
  with canceladas as (
    update control.invitacion_al_equipo set situacion = 'cancelada', correo = null, nombre = null
      where situacion = 'pendiente' returning id, sistema
  )
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, invitacion_id)
    select nucleo.uuid_nuevo(), c.sistema, 'flujo', 'invitacion_cancelada', c.id from canceladas c;
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$$;
comment on function identidad.cancelar_invitaciones_al_equipo() is 'Cancela todas las invitaciones al equipo que esperan, en todo sistema, y lo anota como del flujo revisado: se vacían el correo y el nombre, su enlace deja de servir y el correo por mandar no sale (RF-TAL-16, RF-TAL-52). Devuelve cuántas. Es para restaurar una copia: la ejecuta solo el rol de ese flujo, coddvisor_olvidos.';
select nucleo.preparar_puerta('identidad.cancelar_invitaciones_al_equipo()');
grant execute on function identidad.cancelar_invitaciones_al_equipo() to coddvisor_olvidos;
comment on role coddvisor_olvidos is 'Con este rol corre el flujo que exporta la lista de olvidados y vuelve a olvidar al restaurar una copia (RF-TAL-16): ejecuta sus seis funciones y nada más. No entra, no se salta la seguridad por fila y no tiene permisos sobre ninguna tabla.';
