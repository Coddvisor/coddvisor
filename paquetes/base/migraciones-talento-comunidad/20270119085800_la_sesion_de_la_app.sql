-- Cuánto dura la sesión de la app del teléfono, y cómo se cierra al olvidar a una
-- persona (RF-TAL-28; R16 de Talento, T7 y T8, decisión D).
--
-- 90 días, renovados con el uso: quien abre la app una vez al mes sigue dentro.
-- Es un dato de Coddvisor, igual para todos, no de cada negocio (DR,
-- 15-dic-2026). La hace cumplir identidad.revisar_sesion_del_sistema, que la lee
-- solo para una sesión de la app.
--
-- Olvidar a una persona cierra siempre sus sesiones de la app. Hasta hoy, a quien
-- es o fue integrante de un negocio no se le cerraba ninguna: su cuenta sigue,
-- porque los libros del negocio la nombran. Las de la web siguen así, y vencen en
-- días si nadie las usa. La de la app dura meses, en un teléfono que puede ya no
-- ser suyo. También la que se está creando a la vez: olvidar toma el candado de
-- las sesiones de la cuenta, y entrar con la app también.
--
-- Va solo a la base pública: la regla es una fila de las cuentas, y
-- identidad.olvidar_cuenta llena tablas de las cuentas (regla 6 de BD-15). En la
-- del ERP sigue la de antes: ahí no nace ninguna sesión de la app. Su línea está
-- en DERIVA_PERMITIDA.
--
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

insert into identidad.regla (clave, valor) values
  ('identidad.dias_de_sesion_de_la_app', 90);

-- reemplaza: identidad.olvidar_cuenta(uuid) (20261212090000_integrantes.sql). Mismo cuerpo; además toma el candado de las sesiones de la cuenta y cierra siempre las de la app, antes de la salida de quien es o fue integrante.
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
  end if;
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
comment on function identidad.olvidar_cuenta(uuid) is 'Vacía el navegador de las sesiones de la cuenta, cierra las de la app, vence y vacía sus invitaciones pendientes en todo negocio (con su alta y la huella de invitar, identidad.olvidar_correo_de_invitacion) y, si nunca fue integrante de un negocio (activa, suspendida o de baja; una invitación sin aceptar no cuenta), olvida su identidad: vacía su nombre, su correo y su imagen, cambia su identificador en el proveedor y el correo de su alta permitida por olvidado:<id>, y cierra sus demás sesiones. Con una membresía, conserva su nombre y su correo, que los libros del negocio nombran, y sus sesiones de la web siguen abiertas. Devuelve si la cuenta quedó olvidada. La llama solo empleo.olvidar_persona_de (olvidarme y el trabajo anonimizar_vencidos), con el candado de la persona; la aplicación no la ejecuta.';
