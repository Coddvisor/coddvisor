-- Invitar al equipo de Coddvisor desde el panel (RF-TAL-52, RF-TAL-01; R44 de
-- Talento, T6).
--
-- La puerta identidad.invitar_al_equipo recibe el correo, el nombre y el rol. En una
-- operación deja la invitación pendiente, el alta que permite crear la cuenta de ese
-- correo mientras vale (la pone el disparador de T4), el correo por mandar en la
-- bandeja y la anotación en el historial. Devuelve la parte secreta del enlace, que
-- quien invita ve una vez.
--
--   * El orden de los candados: la operación, las invitaciones a ese correo, el rol,
--     el tope del sistema y la app de quien invita.
--   * Repetir el mismo pedido devuelve lo mismo, sin gastar otro código. Su huella no
--     lleva el correo ni el nombre: se comparan con la invitación mientras espera.
--     Después ya no están en ninguna parte, y responde cómo quedó.
--   * El tope es de todo el sistema y de las últimas 24 horas, como el de los pedidos
--     de acceso: así frena también a quien robó una cuenta y sumó a un cómplice. Lo que
--     se envía otra vez cuenta, porque manda otro correo.
--
-- Errores propios: CV461 ya es del equipo (el detalle dice su lugar), CV462 ya tiene
-- una invitación pendiente (cuál), CV463 estuvo en el equipo y se le puede devolver el
-- acceso (su último lugar), CV464 el tope del día (desde cuándo se puede) y CV465 ese
-- rol no se da. CV472 era del piso. Usa además CV051, CV052, CV053, CV055, CV056, CV088, CV360, CV361,
-- CV467 y 22023.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function identidad.rol_del_equipo_vigente(p_rol text, p_sistema text, p_al_invitar boolean) returns boolean
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
begin
  if p_rol is null then
    return false;
  end if;
  -- El candado de aviso del rol, compartido: el catálogo no lo cambia a mitad de la operación.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('identidad.equipo.rol|' || p_rol, 0));
  return exists (
    select 1 from control.rol_del_equipo r
      cross join (select pg_catalog.clock_timestamp() as ahora) h
      where r.codigo = p_rol and r.sistema = p_sistema and r.estado = 'activo'
        and (r.es_ofrecible_al_invitar or not p_al_invitar)
        and r.vigente_desde <= h.ahora and (r.vigente_hasta is null or h.ahora < r.vigente_hasta)
        and exists (select 1 from control.parte_del_rol_del_equipo p
                    where p.rol_codigo = r.codigo and p.estado = 'activo'
                      and p.vigente_desde <= h.ahora and (p.vigente_hasta is null or h.ahora < p.vigente_hasta)));
end
$$;
comment on function identidad.rol_del_equipo_vigente(text, text, boolean) is 'Si ese rol del equipo rige hoy en ese sistema y ve alguna parte del panel; si es para invitar o para cambiar el de alguien, que además se ofrezca (RF-TAL-52). Toma compartido el candado del rol: el catálogo espera.';
revoke execute on function identidad.rol_del_equipo_vigente(text, text, boolean) from public;
grant execute on function identidad.rol_del_equipo_vigente(text, text, boolean) to coddvisor_puertas_identidad;

create function identidad.nombre_del_equipo_en_limpio(p_nombre text) returns text
  language plpgsql immutable
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_nombre text := pg_catalog.btrim(p_nombre);
begin
  -- Sale en un correo y en una lista: una línea, sin caracteres de control ni que no se ven,
  -- y con algo más que espacios de cualquier clase.
  if v_nombre is null or v_nombre !~ '[^\s\u00a0\u2000-\u200a\u202f\u205f\u3000]' or pg_catalog.length(v_nombre) > 120 or v_nombre ~ '[[:cntrl:]\u0085\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]' then
    raise exception 'El nombre no es válido' using errcode = '22023';
  end if;
  return v_nombre;
end
$$;
comment on function identidad.nombre_del_equipo_en_limpio(text) is 'El nombre de una persona del equipo sin los espacios de los lados. Vacío, de más de 120 letras o con saltos de línea, 22023 (RF-TAL-52).';
revoke execute on function identidad.nombre_del_equipo_en_limpio(text) from public;
grant execute on function identidad.nombre_del_equipo_en_limpio(text) to coddvisor_puertas_identidad;

create function identidad.exigir_tope_de_invitaciones(p_sistema text) returns void
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_libre timestamptz;
begin
  -- Contar y después anotar va en fila: dos a la vez no se pasan del tope.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('identidad.equipo.tope_de_invitaciones|' || p_sistema, 0));
  -- La que llena el tope: cuando esa deja de contar, se libera un lugar.
  select c.creado_en + interval '24 hours' into v_libre from control.cambio_del_equipo c
    where c.sistema = p_sistema and c.tipo in ('invitacion_enviada', 'invitacion_reenviada')
      and c.creado_en > pg_catalog.clock_timestamp() - interval '24 hours'
    order by c.creado_en desc
    offset identidad.regla_de('identidad.invitaciones_al_equipo_por_dia') - 1 limit 1;
  if found then
    raise exception 'Este sistema ya mandó las invitaciones al equipo de hoy' using errcode = 'CV464',
      -- El segundo siguiente: a la hora que se dice, ya se puede.
      detail = pg_catalog.to_char((v_libre + interval '1 second') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;
end
$$;
comment on function identidad.exigir_tope_de_invitaciones(text) is 'Frena con CV464, y con el instante desde el que se puede en el detalle, si en las últimas 24 horas ese sistema mandó identidad.invitaciones_al_equipo_por_dia invitaciones, contando las que se enviaron otra vez (RF-TAL-52). Las cuenta en el historial.';
revoke execute on function identidad.exigir_tope_de_invitaciones(text) from public;
grant execute on function identidad.exigir_tope_de_invitaciones(text) to coddvisor_puertas_identidad;

create function identidad.invitar_al_equipo(p_op_id uuid, p_paso bigint, p_correo text, p_nombre text, p_rol text)
  returns table (id uuid, numero_de_envio integer, vence_en timestamptz, enlace text)
  language plpgsql security definer
  set search_path = pg_catalog, pg_temp
as $$
#variable_conflict use_column
declare
  v_actor uuid := nucleo.equipo_actual();
  v_sistema text := nucleo.equipo_sistema_actual();
  v_correo text := identidad.correo_en_limpio(p_correo);
  v_nombre text;
  v_huella text;
  v_hecha jsonb;
  v_invitacion control.invitacion_al_equipo;
  v_lugar record;
  v_id uuid;
  v_enlace text;
  v_vence timestamptz;
begin
  perform identidad.revisar_quien_suma();
  -- Lo mismo que pide la tabla: si lo rechazara ella, el error llevaría la fila entera al registro.
  -- Solo letras sin tilde, como los correos de Google, y sin caracteres que no se ven.
  if v_correo is null or v_correo ~ '[^\x21-\x7e]' or v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or pg_catalog.length(v_correo) > 254 then
    raise exception 'El correo no es válido' using errcode = '22023';
  end if;
  v_nombre := identidad.nombre_del_equipo_en_limpio(p_nombre);
  v_huella := identidad.huella(pg_catalog.jsonb_build_object('invitar_al_equipo', v_sistema, 'rol', p_rol));
  v_hecha := identidad.operacion_del_equipo_hecha(p_op_id, 'invitar', v_huella);
  if v_hecha is not null then
    select i.* into v_invitacion from control.invitacion_al_equipo i where i.id = (v_hecha ->> 'id')::uuid;
    -- Ya cerrada no guarda el correo, y no se sabe si es el mismo pedido: se dice cómo quedó, no que se invitó.
    if v_invitacion.situacion <> 'pendiente' then
      raise exception 'Esa invitación ya se cerró' using errcode = 'CV467', detail = v_invitacion.situacion;
    end if;
    if (v_invitacion.correo, v_invitacion.nombre) is distinct from (v_correo, v_nombre) then
      raise exception 'El op_id % ya se usó con otros datos', p_op_id using errcode = 'CV051';
    end if;
    return query select v_invitacion.id, 1, (v_hecha ->> 'venceEn')::timestamptz,
      case when v_invitacion.numero_de_envio = 1
                and v_invitacion.vence_en > pg_catalog.clock_timestamp()
           then identidad.enlace_al_equipo(v_invitacion.id, 1) end;
    return;
  end if;

  perform identidad.trabar_invitaciones_de(v_correo);
  -- Vence al escribir: una que ya pasó su plazo no frena a la nueva.
  update control.invitacion_al_equipo set situacion = 'vencida', correo = null, nombre = null
    where sistema = v_sistema and correo = v_correo and situacion = 'pendiente' and vence_en <= pg_catalog.clock_timestamp();
  -- Su último lugar en este sistema, si tuvo alguno.
  select e.id, e.origen, e.rol_del_equipo as rol, (e.vigente_hasta is null or e.vigente_hasta > pg_catalog.clock_timestamp()) as abierto into v_lugar
    from control.cuenta c join control.equipo_coddvisor e on e.cuenta_id = c.id
    where c.correo = v_correo and c.estado <> 'eliminado' and e.sistema = v_sistema and e.estado = 'activo'
    order by e.vigente_desde desc limit 1;
  if v_lugar.abierto then
    raise exception 'Esa persona ya es del equipo' using errcode = 'CV461', detail = v_lugar.id::text;
  elsif v_lugar.origen = 'piso' then
    raise exception 'Esa persona era del piso del equipo: solo vuelve por el flujo revisado' using errcode = 'CV472', detail = v_lugar.id::text;
  elsif v_lugar.id is not null and identidad.rol_del_equipo_vigente(v_lugar.rol, v_sistema, false) then
    -- Si el rol que tenía ya no rige, no hay qué devolverle: se la invita con otro.
    raise exception 'Esa persona estuvo en el equipo: se le devuelve el acceso' using errcode = 'CV463', detail = v_lugar.id::text;
  end if;
  select i.id into v_id from control.invitacion_al_equipo i
    where i.sistema = v_sistema and i.correo = v_correo and i.situacion = 'pendiente';
  if found then
    raise exception 'Ese correo ya tiene una invitación pendiente' using errcode = 'CV462', detail = v_id::text;
  end if;
  if not identidad.rol_del_equipo_vigente(p_rol, v_sistema, true) then
    raise exception 'Ese rol no se da al invitar en este sistema' using errcode = 'CV465';
  end if;
  perform identidad.exigir_tope_de_invitaciones(v_sistema);
  perform identidad.exigir_codigo_del_equipo(p_paso);
  -- Con el último candado: mientras esperaba, a quien invita pudieron quitarle el acceso.
  perform identidad.revisar_quien_suma();

  v_id := nucleo.uuid_nuevo();
  v_enlace := identidad.enlace_al_equipo(v_id, 1);
  v_vence := pg_catalog.now() + pg_catalog.make_interval(days => identidad.regla_de('identidad.dias_de_la_invitacion_al_equipo'));
  insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
    values (v_id, v_sistema, v_correo, v_nombre, p_rol,
            pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_enlace, 'UTF8')), 'hex'), v_vence, v_actor);
  insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
    values (nucleo.uuid_nuevo(), 'invitacion_al_equipo', v_id, 1);
  insert into control.cambio_del_equipo (id, sistema, origen, tipo, actor_id, invitacion_id)
    values (nucleo.uuid_nuevo(), v_sistema, 'panel', 'invitacion_enviada', v_actor, v_id);
  perform identidad.anotar_operacion_del_equipo(p_op_id, 'invitar', v_huella,
    pg_catalog.jsonb_build_object('id', v_id, 'venceEn', v_vence));
  return query select v_id, 1, v_vence, v_enlace;
end
$$;
comment on function identidad.invitar_al_equipo(uuid, bigint, text, text, text) is 'Invita a un correo al equipo de Coddvisor, con un nombre y un rol, en el sistema abierto (RF-TAL-52). Pide la parte sumar_al_equipo (CV052) y un código nuevo de la app de quien invita (CV088, CV053, CV056, CV360, CV361). Si ya es del equipo, CV461; si ya tiene una pendiente, CV462; si estuvo y se le quitó el acceso, CV463, y si era del piso, CV472; con el tope del día cumplido, CV464; un rol que no se ofrece, CV465. Repetir con el mismo op_id da lo mismo, sin otro código; con otros datos, CV051, y si esa invitación ya se cerró, CV467 con cómo quedó. Devuelve la invitación, su número de envío, hasta cuándo vale y la parte secreta de su enlace, que va vacía en un pedido repetido si ese envío ya no es el vigente. Mientras vale, deja nacer la cuenta de ese correo.';
select nucleo.preparar_puerta('identidad.invitar_al_equipo(uuid, bigint, text, text, text)');
grant execute on function identidad.invitar_al_equipo(uuid, bigint, text, text, text) to coddvisor_app;
