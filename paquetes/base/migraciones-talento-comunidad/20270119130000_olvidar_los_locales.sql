-- R21 de Talento, solicitud 3, T34 y T35 (RF-TAL-16). Plan:
-- arquitectura/talento/rondas/r21-la-apertura, fila 29 y decisiones 18 a 20.
--
-- La única persona de un negocio, que ya pidió que la olviden, borra además la
-- dirección de sus locales. Son dos funciones: el núcleo, que olvida un local, y
-- la puerta, que revisa que sea la única y lo llama por cada uno. El núcleo lo
-- usará también volver a olvidar después de restaurar una copia, sin una cuenta
-- abierta: el permiso para llamarlo va en la migración que lo use.
--
-- Ninguna nombra nada de Talento: identidad no lee empleo. Cerrar los avisos,
-- cancelar las citas y anotar el local en la lista de olvidados lo hace un
-- disparador de empleo, en la misma transacción.
--
-- Van solo en la base pública porque llenan tablas de las cuentas (decisión 22):
-- suman su línea a DERIVA_PERMITIDA.
--
-- Error propio: CV195, el negocio tiene otra persona, activa o suspendida.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.olvidar_local_de(p_negocio uuid, p_local uuid) returns boolean
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contexto record;
  v_zona text;
  v_olvidado boolean;
begin
  if p_negocio is null or p_local is null then
    raise exception 'Olvidar un local pide su negocio y su id' using errcode = '22004';
  end if;
  -- Con la cuenta de quien llamó, si hay una: el disparador de empleo mira
  -- quién lo pide. El sistema, que vuelve a olvidar, no tiene ninguna.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(p_negocio, v_contexto.cuenta);
  update nucleo.establecimiento
     set nombre = null, direccion = null, distrito = null, division_territorial = null,
         estado = 'eliminado', olvidado_en = pg_catalog.now()
   where tenant_id = p_negocio and id = p_local and olvidado_en is null
  returning zona_horaria into v_zona;
  v_olvidado := found;
  if v_olvidado then
    -- La huella de sumar el local deja de llevar lo suyo: queda la de su zona
    -- horaria, como la de invitar queda sin el correo. Repetir ese op_id con lo
    -- que se pidió ya no coincide (CV051): no dice si la dirección era esa ni
    -- devuelve un local que ya no está.
    update identidad.operacion
       set huella = identidad.huella(pg_catalog.jsonb_build_object('zona', v_zona))
     where tenant_id = p_negocio and tipo = 'agregar_local' and resultado ->> 'id' = p_local::text;
  elsif not exists (select 1 from nucleo.establecimiento l where l.tenant_id = p_negocio and l.id = p_local) then
    raise exception 'El local no existe para ese negocio' using errcode = 'CV043';
  end if;
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidado;
end
$$;
comment on function identidad.olvidar_local_de(uuid, uuid) is 'El núcleo de olvidar un local (RF-TAL-16): vacía su nombre, su dirección, su distrito y el código de su distrito, lo deja eliminado con su fecha de olvido y rehace la huella con que se sumó, sin esos datos. Devuelve si lo olvidó: uno ya olvidado no cambia. Uno que no es de ese negocio, CV043. Firma ese negocio con la cuenta de quien llamó, si hay una, y vuelve al contexto de antes. No revisa quién lo pide: eso lo hace identidad.olvidar_locales. La aplicación no lo ejecuta. Quien olvide varios en una sola transacción los traba todos antes, por id.';
select nucleo.preparar_puerta('identidad.olvidar_local_de(uuid, uuid)');

create function identidad.olvidar_locales(p_op_id uuid) returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text;
  v_hecha jsonb;
  v_actor uuid;
  v_id uuid;
  v_olvidados integer := 0;
begin
  perform identidad.revisar_contexto();
  -- El candado de invitar, aceptar y cambiar a los integrantes: quien acepta su
  -- invitación a la vez espera, y ya no la encuentra, o entró antes y esto se
  -- rechaza.
  perform identidad.trabar_integrantes(v_tenant);
  v_huella := identidad.huella('{}'::jsonb);
  v_hecha := identidad.operacion_hecha(p_op_id, 'olvidar_locales', v_huella);
  -- No da acceso: no pide el segundo paso (como sumar un local).
  v_actor := identidad.exigir_permiso('identidad.administrar', null, true, null, false);
  if v_hecha is not null then
    return (v_hecha ->> 'locales')::integer;
  end if;
  -- Quien está de baja ya no es del negocio y no cuenta.
  if exists (select 1 from identidad.membresia m
             where m.tenant_id = v_tenant and m.id <> v_actor
               and m.situacion in ('activa', 'suspendida') and m.estado = 'activo') then
    raise exception 'El negocio tiene otra persona: sus locales no se borran' using errcode = 'CV195';
  end if;
  -- Todos los locales de una vez, antes de vaciar el primero: quien guarda un
  -- aviso traba su local y después el aviso, y olvidar uno traba todos los
  -- avisos del negocio. De a uno, con dos locales se esperarían en círculo.
  perform 1 from nucleo.establecimiento l
    where l.tenant_id = v_tenant and l.olvidado_en is null order by l.id for no key update;
  -- También los desactivados y los eliminados: guardan la misma dirección.
  for v_id in
    select l.id from nucleo.establecimiento l
     where l.tenant_id = v_tenant and l.olvidado_en is null
     order by l.id
  loop
    if identidad.olvidar_local_de(v_tenant, v_id) then
      v_olvidados := v_olvidados + 1;
    end if;
  end loop;
  -- Las invitaciones, después de los locales: olvidar a una persona traba primero
  -- sus postulaciones y después sus invitaciones, y si va al revés se esperan en
  -- círculo con alguien que postuló y está invitado.
  for v_id in
    select i.id from identidad.invitacion i
     where i.tenant_id = v_tenant and i.situacion = 'pendiente' and i.estado = 'activo'
     order by i.id
     for update
  loop
    update identidad.invitacion set situacion = 'cancelada', correo = null where tenant_id = v_tenant and id = v_id;
    perform identidad.olvidar_correo_de_invitacion(v_id, 'cancelada');
  end loop;
  perform identidad.anotar_operacion(p_op_id, 'olvidar_locales', v_huella,
    pg_catalog.jsonb_build_object('locales', v_olvidados));
  return v_olvidados;
end
$$;
comment on function identidad.olvidar_locales(uuid) is 'La única persona del negocio abierto, con identidad.administrar en todo él (CV044), borra la dirección de sus locales (RF-TAL-16). Con otra persona activa o suspendida, CV195: una de baja no cuenta. Cancela las invitaciones pendientes, con su correo y el de su alta, y olvida cada local, también los desactivados (identidad.olvidar_local_de). La membresía, la cuenta y el negocio siguen. No se deshace. No da acceso: no pide el segundo paso. Devuelve cuántos locales olvidó; el mismo op_id devuelve lo mismo.';
select nucleo.preparar_puerta('identidad.olvidar_locales(uuid)');
grant execute on function identidad.olvidar_locales(uuid) to coddvisor_app;
