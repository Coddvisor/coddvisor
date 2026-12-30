-- Salir de Mi gente (RF-TAL-64, RF-TAL-13, RF-TAL-09; R57 de Talento, T3 y T6). Plan:
-- arquitectura/talento/rondas/r57-mi-gente, decisión 2.
--
-- Un solo núcleo saca, y no guarda por qué. Retirar la postulación por la que la
-- guardaron y bloquear al negocio lo usan en la misma transacción.
-- Errores propios: ninguno.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

create function empleo.sacar_de_mi_gente(p_ids uuid[]) returns integer
  language plpgsql
  set search_path = pg_catalog, pg_temp
as $$
declare
  v_cuantas integer;
begin
  -- Trabadas en orden de id: dos que sacan a la vez se esperan, y quien la está
  -- invitando termina antes o ya no la encuentra.
  perform 1 from empleo.mi_gente g where g.id = any (p_ids) and g.estado = 'activo' order by g.id for update;
  update empleo.llamado l set situacion = 'fuera', respondida_en = null, estado = 'eliminado'
    where l.mi_gente_id = any (p_ids) and l.estado = 'activo';
  update empleo.mi_gente g set situacion = 'fuera', nombre = null, puesto = null, terminada_en = pg_catalog.now(), estado = 'eliminado'
    where g.id = any (p_ids) and g.estado = 'activo';
  get diagnostics v_cuantas = row_count;
  return v_cuantas;
end
$$;
comment on function empleo.sacar_de_mi_gente(uuid[]) is 'Saca de Mi gente las filas dadas (RF-TAL-64): quedan fuera, sin nombre ni puesto y con sus llamados sin valor. No dice por qué: es el único camino de quien dice que no, sale, se retira o bloquea, y de quien quitan. Las que ya no estaban no cambian. Devuelve cuántas sacó. Ve lo que le deja ver quien la llama: lo de la persona, o lo del negocio con su puerta abierta. La aplicación no la ejecuta.';
revoke all on function empleo.sacar_de_mi_gente(uuid[]) from public;
grant execute on function empleo.sacar_de_mi_gente(uuid[]) to coddvisor_puertas_empleo;

create function empleo.anotar_fuera_de_mi_gente() returns trigger
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
as $$
begin
  perform control.anotar_acceso_retirado('mi_gente', new.id, 'fuera', (pg_catalog.now() at time zone 'UTC')::date);
  return null;
end
$$;
comment on function empleo.anotar_fuera_de_mi_gente() is 'El disparador de empleo.mi_gente que anota en control.acceso_retirado que alguien dejó de estar en la lista de un negocio (RF-TAL-64, RF-TAL-16), para no devolverla al restaurar una copia.';
select nucleo.preparar_puerta('empleo.anotar_fuera_de_mi_gente()');
create trigger acceso_retirado after update of situacion on empleo.mi_gente
  for each row when (new.situacion = 'fuera' and old.situacion <> 'fuera') execute function empleo.anotar_fuera_de_mi_gente();

-- reemplaza: empleo.retirar_postulacion_de(uuid, uuid, text). Mismo cuerpo; saca además de Mi gente a quien se guardó por esa postulación, en sus dos finales.
CREATE OR REPLACE FUNCTION empleo.retirar_postulacion_de(p_cuenta uuid, p_id uuid, p_desde text, OUT hecha boolean, OUT como_quedo text)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
  v_pasada record;
  v_negocio uuid;
  v_lectura text;
  v_termino_en timestamptz;
begin
  if p_cuenta is null or p_id is null then
    raise exception 'Retirar pide la persona y su postulación' using errcode = '22004';
  end if;
  hecha := false;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select * into v_postulacion from empleo.postulacion p
    where p.id = p_id and p.cuenta_id = p_cuenta and p.estado = 'activo' and p.quitada_en is null for update;
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Cómo se lee hoy, y cuándo terminó el aviso si ya terminó.
  select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta),
         case when a.corregir_hasta is not null and a.corregir_hasta <= pg_catalog.now() then a.corregir_hasta
              else a.vence_en end
    into strict v_lectura, v_termino_en
    from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id;
  -- Ya no está como la vio (el negocio respondió, el aviso terminó, o se
  -- retiró en otra pestaña): no se hace nada y se responde cómo está. Si el
  -- negocio cerró en el mismo instante, vale lo que llegó primero. Se compara y
  -- se retira con la misma lectura: entre dos, el negocio podría publicarlo otra vez.
  if p_desde is not null and v_lectura <> p_desde then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    como_quedo := v_lectura;
    return;
  end if;
  -- Lo que ya se lee cerrado conserva su situación (decisión 5): cómo terminó
  -- el proceso y si la persona lo guarda en su lista son dos hechos. Retirarlo
  -- vacía la copia y el celular y lo quita de su lista; puede volver a
  -- postular si el aviso vuelve (RF-TAL-08). Lo que se lee cerrado por la hora,
  -- todavía enviada, se escribe primero como terminó, con su paso dado por el
  -- aviso cuando terminó.
  if v_lectura in ('aviso_cerrado', 'aviso_vencido') then
    if v_postulacion.situacion = 'enviada' then
      update empleo.postulacion set situacion = v_lectura where id = p_id and cuenta_id = p_cuenta;
      insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
        values (nucleo.uuid_nuevo(), p_id, p_cuenta, v_lectura, 'aviso', v_termino_en);
    end if;
    update empleo.postulacion set copia = null, celular_enviado = null, quitada_en = pg_catalog.now()
      where id = p_id and cuenta_id = p_cuenta;
    perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id = p_cuenta));
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    hecha := true;
    como_quedo := v_lectura;
    return;
  end if;
  if not exists (select 1 from empleo.transicion t
                 where t.desde = v_postulacion.situacion and t.hacia = 'retirada' and t.quien = 'persona' and t.estado = 'activo') then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return;
  end if;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, no cancelada.
  for v_pasada in
    update empleo.entrevista set situacion = 'realizada'
      where postulacion_id = p_id and cuenta_id = p_cuenta and situacion = 'aceptada' and inicia_en <= pg_catalog.now()
      returning id, inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'entrevista_realizada', 'persona', v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente se cancela por la persona: el negocio lo ve y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = p_id and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada') for update
  loop
    perform empleo.cancelar_entrevista_trabada(v_entrevista.negocio_id, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  -- Lo que la persona guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía. Repetir ese op_id después da CV051. Va antes de vaciar
  -- la conversación: después, sus mensajes ya no llevan su cuenta.
  update empleo.operacion_de_persona o set huella = null, resultado = null
    where o.cuenta_id = p_cuenta and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'persona');
  -- La conversación se vacía también, los dos lados: no queda texto ni cuenta
  -- (los checks de empleo.mensaje atan el texto vacío al olvido). Al vaciar la
  -- cuenta, la fila deja de ser de la persona: la puerta deja escribirla.
  perform nucleo.abrir_puerta_sin_negocio('empleo.retirar_postulacion_de');
  update empleo.mensaje set texto = null, cuenta_id = null, olvidado_en = pg_catalog.now(), estado = 'eliminado'
    where postulacion_id = p_id and olvidado_en is null;
  -- Lo que el negocio guardó para repetir sus mensajes lleva la huella de su
  -- texto: se vacía también, abriendo el negocio solo para eso y sin la cuenta
  -- de la persona (como al olvidar). Repetir ese op_id después da CV051.
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d
    where d.aviso_publicado_id = v_postulacion.aviso_publicado_id;
  perform nucleo.firmar_contexto(v_negocio, null);
  update empleo.operacion o set huella = null, resultado = null
    where o.tenant_id = v_negocio and o.tipo = 'escribir_mensaje'
      and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = p_id and m.quien = 'negocio');
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform nucleo.cerrar_puerta();
  -- Retirar revoca el consentimiento de esa entrega: la copia se vacía.
  update empleo.postulacion set situacion = 'retirada', copia = null, celular_enviado = null
    where id = p_id and cuenta_id = p_cuenta;
  -- Y el permiso que nació de ella: deja de estar en la lista de ese negocio (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.postulacion_id = p_id and g.cuenta_id = p_cuenta));
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, p_cuenta, 'retirada', 'persona', pg_catalog.clock_timestamp());
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  hecha := true;
  como_quedo := 'retirada';
end
$function$;

-- reemplaza: empleo.bloquear_negocio_de(uuid, uuid). Mismo cuerpo; la saca además de las listas de ese negocio.
CREATE OR REPLACE FUNCTION empleo.bloquear_negocio_de(p_cuenta uuid, p_postulacion uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
declare
  v_contexto record;
  v_aviso uuid;
  v_negocio uuid;
  v_ids uuid[];
  v_nuevos integer;
  v_pasada record;
  v_postulacion empleo.postulacion;
  v_entrevista empleo.entrevista;
begin
  if p_cuenta is null or p_postulacion is null then
    raise exception 'Bloquear pide la persona y su postulación' using errcode = '22004';
  end if;
  -- Como la persona: lo que se toca es suyo.
  select c.tenant, c.cuenta into v_contexto from nucleo.contexto_firmado() c;
  perform nucleo.firmar_contexto(v_contexto.tenant, p_cuenta);
  perform empleo.trabar_persona(p_cuenta);
  select p.aviso_publicado_id into v_aviso from empleo.postulacion p
    where p.id = p_postulacion and p.cuenta_id = p_cuenta and p.estado = 'activo';
  if not found then
    perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
    return null;
  end if;
  select d.negocio_id into strict v_negocio from control.aviso_publicado_de d where d.aviso_publicado_id = v_aviso;
  -- Sus postulaciones a ese negocio, trabadas en orden de id: una propuesta o
  -- un mensaje del negocio a la vez espera o ya terminó, y después ve el bloqueo.
  v_ids := array(select p.id from empleo.postulacion p
                   join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id
                  where p.cuenta_id = p_cuenta and d.negocio_id = v_negocio
                  order by p.id for update of p);
  insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
    values (nucleo.uuid_nuevo(), p_cuenta, v_negocio, p_postulacion, pg_catalog.now())
    on conflict (cuenta_id, negocio_id) where estado = 'activo' and cuenta_id is not null do nothing;
  get diagnostics v_nuevos = row_count;
  -- Una aceptada cuya hora ya pasó se hizo: queda realizada, con la hora de la entrevista.
  for v_pasada in
    update empleo.entrevista e set situacion = 'realizada'
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion = 'aceptada'
        and e.inicia_en <= pg_catalog.now()
      returning e.id, e.postulacion_id, e.inicia_en
  loop
    insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
      values (nucleo.uuid_nuevo(), v_pasada.postulacion_id, p_cuenta, 'entrevista_realizada', 'persona',
              v_pasada.inicia_en, v_pasada.id);
  end loop;
  -- La entrevista vigente con ese negocio se cancela por ella: el negocio lo
  -- ve como una cancelación de la persona y deja de recibir su celular.
  for v_entrevista in
    select e.* from empleo.entrevista e
      where e.postulacion_id = any(v_ids) and e.cuenta_id = p_cuenta and e.situacion in ('propuesta', 'aceptada')
      order by e.postulacion_id
      for update
  loop
    select p.* into strict v_postulacion from empleo.postulacion p where p.id = v_entrevista.postulacion_id;
    perform empleo.cancelar_entrevista_trabada(v_negocio, v_postulacion, v_entrevista, null, 'persona');
  end loop;
  -- Deja de estar en las listas de ese negocio, en todos sus locales, también si ya
  -- lo había bloqueado (RF-TAL-64).
  perform empleo.sacar_de_mi_gente(array(select g.id from empleo.mi_gente g where g.cuenta_id = p_cuenta and g.negocio_id = v_negocio));
  perform nucleo.firmar_contexto(v_contexto.tenant, v_contexto.cuenta);
  return v_nuevos > 0;
end
$function$;
comment on function empleo.retirar_postulacion_de(uuid, uuid, text) is 'El núcleo de retirar una postulación (RF-TAL-08, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Si ya no se lee como en p_desde, no hace nada y dice cómo está; con p_desde vacío, como al restaurar, no compara. La que ya se lee cerrada conserva su situación y sale de su lista (quitada_en); lo demás queda retirada, con su entrevista vigente cancelada por la persona (una aceptada cuya hora ya pasó queda realizada). Las dos vacían la copia y el celular; retirarla vacía también la conversación y la huella de sus mensajes. Devuelve si la retiró y cómo está, vacío si no hay nada que retirar: no es suya, ya la quitó de su lista o el catálogo no lo permite. No revisa quién lo pide: eso lo hace empleo.retirar_postulacion. La aplicación no la ejecuta. Saca además de Mi gente a quien se guardó por esa postulación (RF-TAL-64).';
comment on function empleo.bloquear_negocio_de(uuid, uuid) is 'El núcleo de bloquear al negocio de una postulación (RF-TAL-13, RF-TAL-16): actúa como la persona y vuelve al contexto de quien llamó. Cancela, por ella, su entrevista vigente con ese negocio; una aceptada cuya hora ya pasó queda realizada. Devuelve si el bloqueo es nuevo: bloquear otra vez no pone otro. Desde una postulación que no es suya, o que ya se vació, no hace nada y devuelve vacío. No revisa quién lo pide: eso lo hace empleo.bloquear_negocio. La aplicación no la ejecuta. La saca además de todas las listas de Mi gente de ese negocio (RF-TAL-64).';
