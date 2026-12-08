-- El módulo empleo (ola 5, rebanada R5, segunda parte): sobre todo ordena
-- (salvo lo que se dice abajo de vaciar_postulacion). Saca de las puertas de la aplicación el núcleo que van a usar
-- también los trabajos de fondo (revisar_ruc y anonimizar_vencidos), que no
-- tienen una cuenta ni un negocio abiertos por el portero:
--   empleo.anotar_verificacion_de: anotar lo que dijo la consulta del RUC de
--     un negocio y pausar sus avisos si dejó de estar activo y habido. La
--     llama empleo.anotar_verificacion con el negocio abierto.
--   empleo.vaciar_postulacion: vaciar una postulación (su copia, su celular,
--     su cuenta, su línea de tiempo, su conversación, sus entrevistas, las
--     veces que se vio el celular, el silencio, el lazo del bloqueo hecho
--     desde ella, las operaciones guardadas de la persona que la nombran y la
--     huella de los mensajes del negocio). La llama empleo.olvidar_persona por
--     cada postulación. Además de ordenar, desde la revisión adversaria de R5
--     corta el lazo del bloqueo con ella y vacía esas operaciones, que
--     dejaban ligada la cuenta. El bloqueo sigue valiendo para la persona y
--     el negocio (RF-TAL-13): solo pierde la postulación vaciada.
--   empleo.olvidar_persona_de: olvidar a una persona por su cuenta. La llama
--     empleo.olvidar_persona con la persona abierta.
-- Ninguna se da a la aplicación: las llaman otras funciones de empleo.
-- Prepara además la columna trabajo_id de control.verificacion_negocio, que
-- todo lo que ya existe deja vacía: un trabajo que se reintenta no anota dos
-- veces (la usa la migración siguiente).
-- contraer: empleo.bloqueo.postulacion_id deja de ser obligatoria (drop not
-- null). Un bloqueo vale para la persona y el negocio (RF-TAL-13), no para la
-- postulación desde la que se hizo: cuando el trabajo anonimizar_vencidos
-- vacía esa postulación, el bloqueo la pierde y sigue vigente. Si no, o
-- quedaba ligada a la cuenta o el bloqueo dejaba de valer.
-- Corre en una sola transacción, la del aplicador.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- La consulta del RUC: el número del trabajo que la anotó
-- ---------------------------------------------------------------------------
alter table control.verificacion_negocio add column trabajo_id uuid;
comment on column control.verificacion_negocio.trabajo_id is 'El trabajo de fondo que hizo la consulta (revisar_ruc), si la hizo uno: un trabajo que se reintenta no la anota dos veces. Vacío cuando la consulta la hizo el servidor al publicar.';
alter table control.verificacion_negocio add constraint verificacion_negocio_trabajo_unico unique (trabajo_id);

-- El bloqueo pierde la postulación vaciada y sigue valiendo.
alter table empleo.bloqueo alter column postulacion_id drop not null;
comment on column empleo.bloqueo.postulacion_id is 'La postulación desde la que bloqueó. Vacía cuando esa postulación se vació (empleo.vaciar_postulacion): el bloqueo sigue valiendo para la persona y el negocio.';

-- Vaciar una postulación busca las operaciones de la persona que la nombran.
create index operacion_de_persona_resultado on empleo.operacion_de_persona (resultado_id)
  where cuenta_id is not null;

create function empleo.anotar_verificacion_de(
  p_negocio uuid,
  p_situacion text,
  p_persona_natural boolean,
  p_fuente text,
  p_consultado_en timestamptz,
  p_trabajo_id uuid
) returns boolean
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_consultado_en timestamptz := least(p_consultado_en, pg_catalog.now());
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.publicaciones|' || p_negocio::text, 0));
  insert into control.verificacion_negocio (id, negocio_id, situacion, persona_natural, fuente, consultado_en, trabajo_id)
    values (nucleo.uuid_nuevo(), p_negocio, p_situacion, p_persona_natural, p_fuente, v_consultado_en, p_trabajo_id)
    on conflict (trabajo_id) do nothing;
  -- El mismo trabajo, reintentado: ya está anotada y ya pausó lo que debía.
  if not found then
    return false;
  end if;
  -- Una respuesta vieja que llega tarde queda en el registro, pero no manda.
  if exists (select 1 from control.verificacion_negocio v
             where v.negocio_id = p_negocio and v.estado = 'activo' and v.consultado_en > v_consultado_en) then
    return true;
  end if;
  if p_situacion <> 'activo_y_habido' then
    update empleo.aviso_publicado p set situacion = 'pausado'
      from control.aviso_publicado_de d
      where d.aviso_publicado_id = p.id and d.negocio_id = p_negocio and p.situacion = 'visible';
    update empleo.aviso set situacion = 'pausado' where tenant_id = p_negocio and situacion = 'publicado';
  end if;
  return true;
end
$$;
comment on function empleo.anotar_verificacion_de(uuid, text, boolean, text, timestamptz, uuid) is 'El núcleo de anotar la consulta del RUC de un negocio (RF-TAL-04), con el candado del negocio: anota lo que dijo (nunca con hora futura) y, si es la consulta más reciente y el RUC no está activo y habido, pausa sus avisos públicos en la misma transacción. Nunca los reanuda. Con el número de un trabajo ya anotado no anota otra vez y devuelve false. Pide el negocio abierto en el contexto (sus avisos son de custodia). La llaman empleo.anotar_verificacion y el trabajo revisar_ruc; la aplicación no la ejecuta.';

-- reemplaza: empleo.anotar_verificacion (20261208100000_empleo_avisos.sql).
-- Misma firma y mismo efecto: revisa lo mismo y llama al núcleo.
create or replace function empleo.anotar_verificacion(
  p_identificador text,
  p_situacion text,
  p_persona_natural boolean,
  p_fuente text,
  p_consultado_en timestamptz
) returns void
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  -- Anota quien puede publicar en algún local del negocio; un vendedor, no (CV044).
  if not identidad.tiene_permiso('talento.publicar_avisos', null) then
    raise exception 'La cuenta no tiene el permiso talento.publicar_avisos' using errcode = 'CV044';
  end if;
  -- Lo consultado es el RUC de este negocio: si la sesión cambió de negocio
  -- mientras se consultaba, lo de uno no se anota en otro.
  if p_consultado_en is null or not exists (
       select 1 from nucleo.empresa e
       where e.tenant_id = v_tenant and e.identificador_tributario = p_identificador and e.estado = 'activo') then
    raise exception 'La consulta no es del RUC de este negocio' using errcode = 'CV043';
  end if;
  perform empleo.anotar_verificacion_de(v_tenant, p_situacion, p_persona_natural, p_fuente, p_consultado_en, null);
end
$$;

-- ---------------------------------------------------------------------------
-- Vaciar una postulación
-- ---------------------------------------------------------------------------
create function empleo.vaciar_postulacion(p_id uuid) returns void
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_contexto record;
  v_negocio uuid;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  -- La conversación entera, también lo que escribió el negocio: no queda texto ni cuenta.
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.entrevista set cuenta_id = null, situacion = 'olvidada', olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where postulacion_id = p_id;
  -- Cuándo vio el negocio su celular y si silenció la conversación.
  update empleo.celular_visto set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  update empleo.silencio set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella del
  -- texto: se vacía abriendo el negocio solo para eso, y se vuelve al
  -- contexto de quien llamó. Repetir ese op_id después da CV051.
  select d.negocio_id into v_negocio from empleo.postulacion p
    join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
    where p.id = p_id;
  if v_negocio is not null then
    perform nucleo.firmar_contexto(v_negocio, null);
    update empleo.operacion o set huella = null, resultado = null
      where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
        and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  end if;
  -- El bloqueo hecho desde esta postulación pierde la postulación y sigue
  -- valiendo para la persona y el negocio (RF-TAL-13): la cuenta queda en el
  -- bloqueo, no ligada a la postulación vaciada. Olvidar a la persona entera
  -- (olvidar_persona_de) vacía antes la cuenta de sus bloqueos, que ya no
  -- ligan a nadie y conservan su postulación. Las operaciones guardadas
  -- de la persona que apuntan a la postulación, a sus mensajes o a sus
  -- entrevistas se vacían: su cuenta y la huella de lo que escribió la
  -- volvían a ligar a la postulación vaciada (revisión adversaria de R5).
  update empleo.bloqueo set postulacion_id = null where postulacion_id = p_id and cuenta_id is not null;
  update empleo.operacion_de_persona o set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where o.cuenta_id is not null
      and (o.resultado_id = p_id
           or o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id)
           or o.resultado_id in (select e.id from empleo.entrevista e where e.postulacion_id = p_id));
  update empleo.postulacion set copia = null, celular_enviado = null, cuenta_id = null, situacion = 'olvidada',
      olvidado_en = pg_catalog.now()
    where id = p_id;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where postulacion_id = p_id;
end
$$;
comment on function empleo.vaciar_postulacion(uuid) is 'Vacía una postulación: su copia, su celular y su cuenta (queda olvidada), su línea de tiempo, su conversación entera, sus entrevistas, las veces que el negocio vio el celular, su silencio, la postulación del bloqueo hecho desde ella (el bloqueo sigue valiendo para la persona y el negocio), las operaciones guardadas de la persona que apuntan a ella, a sus mensajes o a sus entrevistas (sin cuenta, huella ni resultado) y la huella de los mensajes del negocio en sus operaciones. No toca los libros, ni las lecturas del negocio, ni los reportes o el perfil de la persona. Pide la puerta de la clase persona abierta y la postulación trabada; vuelve al contexto de quien llamó. La llaman empleo.olvidar_persona_de y el trabajo anonimizar_vencidos; la aplicación no la ejecuta.';

-- ---------------------------------------------------------------------------
-- Olvidar a una persona por su cuenta
-- ---------------------------------------------------------------------------
create function empleo.olvidar_persona_de(p_cuenta uuid, p_anotar_olvido boolean) returns boolean
  language plpgsql volatile
  set search_path = ''
  as $$
declare
  v_contexto record;
  v_ids uuid[];
  v_id uuid;
  v_olvidada boolean;
begin
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform empleo.trabar_persona(p_cuenta);
  -- Una cuenta del equipo de Coddvisor vigente (o por empezar) no se olvida:
  -- lo que revisó la nombra. Primero se cierra su rol, y no se toca nada.
  if exists (select 1 from control.equipo_coddvisor e
             where e.cuenta_id = p_cuenta and e.estado = 'activo'
               and (e.vigente_hasta is null or pg_catalog.now() < e.vigente_hasta)) then
    raise exception 'Una cuenta del equipo de Coddvisor no se olvida mientras su rol siga vigente' using errcode = 'CV072';
  end if;
  -- Sus postulaciones, trabadas en orden de id (el mismo de leer_postulaciones)
  -- antes de vaciarlas: una lectura, una entrevista o un mensaje del negocio a
  -- la vez espera o ya terminó.
  v_ids := array(select p.id from empleo.postulacion p where p.cuenta_id = p_cuenta order by p.id for update);
  -- Olvidar sella como el sistema: su cuenta no queda en actualizado_por de nada.
  perform nucleo.firmar_contexto(v_contexto.tenant, null);
  -- Al vaciar la cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta('empleo.olvidar_persona');
  update control.postulacion_vista set postulacion_id = null where postulacion_id = any(v_ids);
  -- A quién bloqueó.
  update empleo.bloqueo set cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where cuenta_id = p_cuenta;
  -- Sus reportes quedan en su caso, sin su cuenta, y lo que solo se contó, sin su cuenta.
  update control.reporte_de_aviso set cuenta_id = null where cuenta_id = p_cuenta;
  update control.reporte_contado_de_cuenta set cuenta_id = null where cuenta_id = p_cuenta;
  foreach v_id in array v_ids loop
    perform empleo.vaciar_postulacion(v_id);
  end loop;
  update empleo.postulacion_evento set cuenta_id = null, estado = 'eliminado' where cuenta_id = p_cuenta;
  update empleo.perfil_postulante set nombre = null, fecha_nacimiento = null, distrito = null, celular = null,
      presentacion = null, oficios = null, experiencia = null, cuenta_id = null, olvidado_en = pg_catalog.now(),
      estado = 'eliminado'
    where cuenta_id = p_cuenta;
  update empleo.operacion_de_persona set cuenta_id = null, huella = null, resultado = null, estado = 'eliminado'
    where cuenta_id = p_cuenta;
  perform nucleo.cerrar_puerta();
  if p_anotar_olvido then
    insert into control.olvido (id, resumen)
      values (nucleo.uuid_nuevo(), pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_cuenta::text, 'UTF8')), 'hex'))
      on conflict (resumen) do nothing;
  end if;
  v_olvidada := identidad.olvidar_cuenta(p_cuenta);
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_olvidada;
end
$$;
comment on function empleo.olvidar_persona_de(uuid, boolean) is 'El núcleo de olvidar a una persona (RF-TAL-16), con su candado: si es del equipo de Coddvisor con su rol vigente, CV072 y no toca nada. Vacía cada postulación suya (empleo.vaciar_postulacion), las vistas de los negocios (la lectura sigue contada), sus bloqueos, la cuenta de sus reportes, su perfil y sus operaciones guardadas, sin tocar los libros. Sella como el sistema y vuelve al contexto de quien llamó. Si se pide, anota el resumen de su cuenta en control.olvido. Olvida su identidad si nunca fue integrante de un negocio (identidad.olvidar_cuenta) y devuelve si quedó olvidada. La llaman empleo.olvidar_persona y el trabajo anonimizar_vencidos; la aplicación no la ejecuta.';

-- reemplaza: empleo.olvidar_persona (20261211090000_empleo_reportes.sql).
-- Misma firma y mismo efecto: revisa lo mismo y llama al núcleo, que anota el olvido.
create or replace function empleo.olvidar_persona(p_op_id uuid) returns boolean
  language plpgsql volatile
  security definer
  set search_path = ''
  as $$
declare
  v_cuenta uuid := empleo.revisar_persona();
begin
  -- Olvidar se puede repetir sin daño: el op_id no se guarda (lo que lo
  -- guardaría se vacía al olvidar), pero se pide como en toda escritura.
  if p_op_id is null then
    raise exception 'Una operación de empleo pide su op_id' using errcode = '22004';
  end if;
  return empleo.olvidar_persona_de(v_cuenta, true);
end
$$;
