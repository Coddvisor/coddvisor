-- Arreglo de dos pendientes de la revisión adversaria de R12 (T79), en
-- arquitectura/talento/rondas/r12-la-web-con-el-diseno-aprobado.
--
-- RF-TAL-11: el celular se entrega hasta las horas de la política después de la
-- entrevista, pero la respuesta no decía hasta cuándo, y una ficha abierta lo
-- dejaba a la vista. Ahora viene con ese instante y con la hora de la entrega.
--
-- RF-TAL-14: responder desde Me interesa cancela la entrevista vigente, y
-- proponer o aceptar una no cambia la versión de la postulación. Si otra persona
-- del equipo la proponía justo antes, la respuesta la cancelaba sin que nadie la
-- hubiera visto. Ahora quien responde manda la que vio.
--
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- La puerta del celular lleva otro nombre porque devuelve más: la de antes devolvía
-- un texto, y el servidor publicado la sigue llamando hasta que salga el nuevo. Si
-- cambiara de tipo, ese servidor entregaría la fila entera como si fuera el celular.
create function empleo.celular_de_postulacion(p_op_id uuid, p_postulacion uuid)
  returns table (celular text, visible_hasta timestamptz, visto_en timestamptz)
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_huella text := empleo.huella(pg_catalog.jsonb_build_object('postulacion', p_postulacion));
  v_repetida boolean;
  v_postulacion empleo.postulacion;
  v_local record;
  v_entrevista empleo.entrevista;
  v_hasta timestamptz;
  v_visto timestamptz;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida no se anota otra operación, pero se vuelve a mirar la entrevista
  -- y la entrega se anota: el celular nunca se guarda en la operación.
  v_repetida := empleo.operacion_del_negocio_hecha(p_op_id, 'contacto', v_huella) is not null;
  perform nucleo.abrir_puerta('empleo.celular_de_postulacion');
  -- Trabada, como al leer: olvidar a la persona espera o ya terminó.
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_postulacion);
  select * into strict v_local from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local.establecimiento_id);
  v_entrevista := empleo.entrevista_vigente(p_postulacion);
  -- La hora de la entrega, después de esperar la postulación: si la espera cruzó
  -- el límite, el celular ya no sale.
  v_visto := pg_catalog.clock_timestamp();
  -- Fuera de Me interesa o con el proceso detenido (por el RUC, por un retiro
  -- del equipo o en revisión), tampoco. Cerrar un aviso pausado no lo abre.
  if v_postulacion.situacion <> 'me_interesa'
     or not empleo.el_proceso_sigue(v_tenant, v_postulacion.aviso_publicado_id)
     or v_entrevista.situacion is distinct from 'aceptada' then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  -- La ventana es la que la persona aceptó: la política vigente ese día.
  v_hasta := v_entrevista.inicia_en
    + pg_catalog.make_interval(hours => empleo.horas_celular_despues(v_local.pais_codigo, v_entrevista.aceptada_en));
  if v_visto > v_hasta then
    raise exception 'La postulación no tiene una entrevista aceptada' using errcode = 'CV079';
  end if;
  perform empleo.anotar_vista_sin_cupo(v_tenant, p_postulacion, v_local.zona_horaria, 'contacto');
  -- Cada entrega, también la de un op_id repetido: cada vez que el negocio lo
  -- ve queda anotado (decisión 2 del 7-dic-2026), y la persona lo ve.
  insert into empleo.celular_visto (id, postulacion_id, cuenta_id, visto_en)
    values (nucleo.uuid_nuevo(), p_postulacion, v_postulacion.cuenta_id, v_visto);
  if not v_repetida then
    perform empleo.anotar_operacion_del_negocio(p_op_id, 'contacto', p_postulacion, v_huella, '{}'::jsonb);
  end if;
  perform nucleo.cerrar_puerta();
  return query select v_postulacion.celular_enviado, v_hasta, v_visto;
end
$$;
comment on function empleo.celular_de_postulacion(uuid, uuid) is 'El celular que envió la persona, para el negocio abierto, solo con una entrevista aceptada y vigente de un aviso cuyo proceso sigue, aunque esté cerrado o vencido (empleo.el_proceso_sigue), y hasta las horas de talento.horas_celular_despues vigentes el día en que la persona aceptó, contadas desde la hora de la entrevista (CV079 si no; cancelada, deja de entregarse en el acto). Pide el permiso de revisar en el local (CV044) y una postulación a un aviso suyo a la vista (CV064). Anota cada entrega, también la de un op_id repetido, en empleo.celular_visto, que la persona ve, y la lectura del negocio (puerta contacto) una vez por día, sin gastar lecturas. El mismo op_id repetido no anota otra operación; con otra postulación, CV051. Es la única puerta que lo lee y lo anota (RF-TAL-11); empleo.contacto_de_postulacion solo la llama. Con él devuelve hasta cuándo se puede ver (visible_hasta) y la hora en que se entregó, la misma que queda anotada (visto_en): con las dos, la pantalla cuenta lo que falta sin creerle a su reloj y deja de mostrarlo a tiempo.';
select nucleo.preparar_puerta('empleo.celular_de_postulacion(uuid, uuid)');
grant execute on function empleo.celular_de_postulacion(uuid, uuid) to coddvisor_app;

-- reemplaza: empleo.contacto_de_postulacion (20270110100000_el_proceso_sigue.sql). Ahora solo llama a empleo.celular_de_postulacion y devuelve su celular, para el servidor publicado. Cuando nadie la llame, se quita en otra migración (BD-15).
create or replace function empleo.contacto_de_postulacion(p_op_id uuid, p_postulacion uuid) returns text
  language sql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$ select c.celular from empleo.celular_de_postulacion(p_op_id, p_postulacion) c $$;
comment on function empleo.contacto_de_postulacion(uuid, uuid) is 'El celular solo, sin hasta cuándo se puede ver: llama a empleo.celular_de_postulacion, con sus mismas reglas y sus mismos errores (RF-TAL-11). Queda para el servidor publicado antes de esa puerta; se quita en otra migración cuando nadie la llame (BD-15).';

-- contraer: la firma de empleo.responder sin la entrevista que vio quien
-- responde se elimina en la misma migración que crea la nueva (BD-14). Los dos
-- parámetros nuevos nacen vacíos: quien llama sin ellos dice que no vio ninguna,
-- y nunca cancela a ciegas.
drop function empleo.responder(uuid, uuid, text, text, integer);
create function empleo.responder(p_op_id uuid, p_id uuid, p_toque text, p_motivo text, p_version integer,
                                 p_entrevista uuid default null, p_entrevista_version integer default null)
  returns text
  language plpgsql
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_tenant uuid := nucleo.tenant_actual();
  v_postulacion empleo.postulacion;
  v_local uuid;
  v_transicion empleo.transicion;
  v_huella text;
  v_hecha jsonb;
  v_entrevista empleo.entrevista;
  v_lugar record;
begin
  perform empleo.revisar_contexto();
  if not identidad.tiene_permiso('talento.revisar_postulantes', null) then
    raise exception 'La cuenta no tiene el permiso talento.revisar_postulantes' using errcode = 'CV044';
  end if;
  -- Repetida, responde el toque que dio la primera vez: nunca la situación de
  -- hoy, que diría si la persona se retiró o pidió que la olviden. La versión
  -- y la entrevista que vio no entran en la huella: un reenvío manda las mismas.
  v_huella := empleo.huella(pg_catalog.jsonb_build_object('id', p_id, 'toque', p_toque, 'motivo', p_motivo));
  v_hecha := empleo.operacion_del_negocio_hecha(p_op_id, 'responder', v_huella);
  if v_hecha is not null then
    return v_hecha ->> 'situacion';
  end if;
  perform nucleo.abrir_puerta('empleo.responder');
  v_postulacion := empleo.trabar_postulacion_del_negocio(v_tenant, p_id);
  -- Quien bloqueó al negocio deja de estar a su vista, como si se hubiera retirado (RF-TAL-13).
  if empleo.negocio_bloqueado(v_postulacion.cuenta_id, v_tenant) then
    raise exception 'La postulación no existe para este negocio' using errcode = 'CV064';
  end if;
  select a.establecimiento_id into strict v_local from empleo.aviso a
    where a.tenant_id = v_tenant and a.id = v_postulacion.aviso_publicado_id;
  perform empleo.revisar_permiso('talento.revisar_postulantes', v_local);
  -- Lo que la persona ya leyó cerrado queda cerrado: el negocio no le responde
  -- después (RF-TAL-23). El aviso se lee sin trabarlo: trabarlo después de la
  -- postulación chocaría con cerrar_aviso, que traba primero la cara pública.
  -- Va antes de comparar la versión: el cierre la sube, y decir «otra persona
  -- de su equipo ya respondió» sería falso. Se lee con la hora de después de trabar la fila (clock_timestamp), no con
  -- la de inicio de la transacción: si la espera cruzó el vencimiento, la
  -- persona ya pudo leer «terminó su plazo» y no se le responde.
  if (select empleo.postulacion_a_la_vista(v_postulacion.situacion, v_postulacion.estado, a.vence_en, a.corregir_hasta,
                                           pg_catalog.clock_timestamp())
        from empleo.aviso_publicado a where a.id = v_postulacion.aviso_publicado_id)
     in ('aviso_cerrado', 'aviso_vencido') then
    raise exception 'La postulación ya terminó' using errcode = 'CV094';
  end if;
  -- Se responde sobre lo que se leyó: si otra persona del equipo respondió antes, no lo pisa.
  if p_version is distinct from v_postulacion.version then
    raise exception 'Otra persona de su equipo ya respondió' using errcode = 'CV067';
  end if;
  select * into v_transicion from empleo.transicion t
    where t.desde = v_postulacion.situacion and t.hacia = p_toque and t.quien = 'negocio' and t.estado = 'activo';
  if not found then
    raise exception 'Ese paso no está en el catálogo' using errcode = 'CV065';
  end if;
  if v_transicion.requiere_motivo then
    -- El motivo vale si está en la lista y lo respalda la versión del aviso que
    -- aceptó la persona: la misma lista que entrega leer_postulaciones.
    if p_motivo is null or not empleo.motivos_respaldados(v_tenant, v_postulacion.aviso_publicado_id,
                                 v_postulacion.numero_de_version_del_aviso)
                             @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('codigo', p_motivo)) then
      raise exception 'Ese paso pide un motivo de la lista que el aviso respalde' using errcode = 'CV066';
    end if;
  elsif p_motivo is not null then
    raise exception 'Ese paso no lleva motivo' using errcode = 'CV066';
  end if;
  if not exists (select 1 from control.postulacion_vista v where v.negocio_id = v_tenant and v.postulacion_id = p_id) then
    raise exception 'El negocio no leyó la postulación' using errcode = 'CV069';
  end if;

  -- Responder a quien está en Me interesa cierra su proceso: la entrevista
  -- vigente se cancela en la misma operación, con el mismo núcleo que
  -- cancelarla, y con ella deja de entregarse el celular (RF-TAL-11). Una
  -- aceptada cuya hora ya pasó se hizo: queda realizada, como al proponer la
  -- siguiente. Primero la postulación, después la entrevista: el orden de toda
  -- puerta.
  if v_postulacion.situacion = 'me_interesa' then
    select e.* into v_entrevista from empleo.entrevista e
      where e.postulacion_id = p_id and e.situacion in ('propuesta', 'aceptada') and e.estado = 'activo'
      for update;
    -- Se cancela solo lo que vio quien responde (RF-TAL-14): proponer, aceptar
    -- o cancelar una entrevista no cambia la versión de la postulación. Sin una
    -- vigente, v_entrevista queda vacía y solo vale no haber visto ninguna.
    if v_entrevista.id is distinct from p_entrevista
       or v_entrevista.version is distinct from p_entrevista_version then
      raise exception 'La entrevista cambió desde que se abrió' using errcode = 'CV076';
    end if;
    if v_entrevista.id is not null then
      -- Con la hora de después de esperar: si la espera cruzó la de la entrevista, se hizo.
      if v_entrevista.situacion = 'aceptada' and v_entrevista.inicia_en <= pg_catalog.clock_timestamp() then
        update empleo.entrevista set situacion = 'realizada' where id = v_entrevista.id;
        insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, quien, ocurrido_en, entrevista_id)
          values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, 'entrevista_realizada', 'negocio',
                  v_entrevista.inicia_en, v_entrevista.id);
      else
        select * into strict v_lugar from empleo.local_de_la_postulacion(v_tenant, v_postulacion.aviso_publicado_id);
        perform empleo.cancelar_entrevista_por_el_negocio(v_tenant, v_postulacion, v_entrevista,
          v_lugar.establecimiento_id, v_lugar.pais_codigo);
      end if;
    end if;
  end if;
  update empleo.postulacion set situacion = p_toque, motivo_codigo = p_motivo, respondida_en = pg_catalog.now()
    where id = p_id;
  insert into empleo.postulacion_evento (id, postulacion_id, cuenta_id, hacia, motivo_codigo, quien, ocurrido_en)
    values (nucleo.uuid_nuevo(), p_id, v_postulacion.cuenta_id, p_toque, p_motivo, 'negocio', pg_catalog.clock_timestamp());
  perform nucleo.cerrar_puerta();
  perform empleo.anotar_operacion_del_negocio(p_op_id, 'responder', p_id, v_huella,
    pg_catalog.jsonb_build_object('situacion', p_toque));
  return p_toque;
end
$$;
comment on function empleo.responder(uuid, uuid, text, text, integer, uuid, integer) is 'El negocio abierto responde una postulación a un aviso suyo (CV064, también si la persona bloqueó al negocio, RF-TAL-13; CV174 si el equipo retiró el aviso, RF-TAL-17) con un toque: me_interesa, para_la_proxima o esta_vez_no; desde Me interesa, Para la próxima o Esta vez no (RF-TAL-12). Pide el permiso de revisar en el local (CV044), que no sea la de quien responde (CV093), la versión que leyó (CV067), un paso del catálogo (CV065), el motivo que el paso pide y que el aviso respalda (CV066) y haberla leído antes (CV069). Lo que la persona ya lee cerrado (empleo.postulacion_a_la_vista: aviso_cerrado o aviso_vencido) no recibe respuesta (CV094, RF-TAL-23; se dice antes que CV067, porque el cierre también cambia la versión), leído con la hora de después de trabar la postulación. Desde Me interesa, pide además la entrevista vigente que vio quien responde y su versión, vacías si no vio ninguna: si cambió desde entonces (otra persona del equipo la propuso, o la persona la aceptó o la canceló), CV076 y no se cancela nada; quien no la dice no cancela ninguna (RF-TAL-14). Después cancela en la misma operación su entrevista vigente con empleo.cancelar_entrevista_por_el_negocio (una aceptada que todavía no ocurre cuenta como cancelación del negocio, RF-TAL-14; una aceptada cuya hora ya pasó queda realizada). Anota el paso en la línea de tiempo de la persona. Responder después de los días sin respuesta vale. El mismo op_id repetido devuelve el toque que dio la primera vez, aunque la persona se haya retirado u olvidado; con otra postulación, otro toque u otro motivo, CV051. Devuelve la situación.';
select nucleo.preparar_puerta('empleo.responder(uuid, uuid, text, text, integer, uuid, integer)');
grant execute on function empleo.responder(uuid, uuid, text, text, integer, uuid, integer) to coddvisor_app;
