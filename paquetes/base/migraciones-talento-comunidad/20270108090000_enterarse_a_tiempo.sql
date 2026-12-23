-- R30 de Talento, T1 y T2 (RF-TAL-39, RF-TAL-09). Plan:
-- arquitectura/talento/rondas/r30-enterarse-a-tiempo.
--
-- Enterarse a tiempo, sin abrir nada. Al negocio, Mis avisos le dice en cada
-- aviso cuántas postulaciones esperan su primera respuesta y en cuántas
-- conversaciones el último mensaje es de la persona. A la persona, Mis
-- postulaciones le dice su entrevista por responder o aceptada y si el negocio
-- le escribió. No hay tabla ni columna nueva: son lecturas.
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- reemplaza: empleo.la_ve_el_negocio (20270107090000_retirar_y_bloquear_cortan_el_acceso.sql). Misma firma y
-- misma condición, y sigue siendo una sola para las listas y las cuentas. Lo que cambia: los cuerpos de
-- empleo.retirada_por_el_equipo y de empleo.negocio_bloqueado van escritos aquí. Una función con search_path
-- propio no se integra en la consulta, y llamar a las dos en cada fila multiplicaba por cinco lo que tarda
-- contar: con 200 avisos de 200 postulaciones, 5 segundos, cerca de los 8 en que el servidor corta. Si cambia
-- una de esas dos reglas, cambia aquí también: lo cuida la prueba «todas las puertas del negocio».
create or replace function empleo.la_ve_el_negocio(p_negocio uuid, p_postulacion empleo.postulacion)
  returns boolean
  language sql stable
  set search_path = pg_catalog, pg_temp
  as $$
    select p_postulacion.estado = 'activo' and p_postulacion.situacion not in ('retirada', 'olvidada')
      and p_postulacion.quitada_en is null
      and not exists (select 1 from control.revision_del_equipo r
                      where r.negocio_id = p_negocio and r.aviso_id = p_postulacion.aviso_publicado_id
                        and r.situacion = 'retirada_por_el_equipo'
                        and r.numero_de_version_retirada >= p_postulacion.numero_de_version_del_aviso)
      and not exists (select 1 from empleo.bloqueo b
                      where b.cuenta_id = p_postulacion.cuenta_id and b.negocio_id = p_negocio
                        and b.estado = 'activo')
  $$;

-- La única cuenta de «lo que espera al negocio» (plan, decisión 3).
create function empleo.lo_que_espera_al_negocio(p_avisos uuid[])
  returns table (aviso_id uuid, esperan_respuesta integer, le_escribieron integer)
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_tenant uuid := nucleo.tenant_actual();
begin
  perform empleo.revisar_contexto();
  -- La ruta pide los avisos que ya trajo: hasta 200.
  if pg_catalog.cardinality(p_avisos) > 200 then
    raise exception 'Se piden hasta 200 avisos a la vez' using errcode = '22023';
  end if;
  perform nucleo.abrir_puerta('empleo.lo_que_espera_al_negocio');
  return query
    select a.id,
           -- Espera respuesta lo que todavía se puede responder: lo que la
           -- persona ya lee cerrado no recibe respuesta (CV094, RF-TAL-23).
           (pg_catalog.count(*) filter (where empleo.postulacion_a_la_vista(
              p.situacion, p.estado, v.vence_en, v.corregir_hasta) = 'enviada'))::integer,
           (pg_catalog.count(*) filter (where u.quien = 'persona'))::integer
    from empleo.aviso a
    join control.aviso_publicado_de d on d.aviso_publicado_id = a.id and d.negocio_id = v_tenant
    join empleo.aviso_publicado v on v.id = a.id
    -- La misma condición que la lista del aviso: el número es la lista, contada.
    join empleo.postulacion p on p.aviso_publicado_id = a.id and empleo.la_ve_el_negocio(v_tenant, p)
    left join lateral (
      select m.quien from empleo.mensaje m
        where m.postulacion_id = p.id and m.estado = 'activo'
        order by m.escrito_en desc, m.id desc
        limit 1
    ) u on p.situacion = 'me_interesa'
    where a.tenant_id = v_tenant and a.estado = 'activo' and a.id = any (p_avisos)
      -- Solo donde la cuenta revisa hoy, como la lista (RF-TAL-18).
      and identidad.tiene_permiso('talento.revisar_postulantes', a.establecimiento_id)
    group by a.id;
  perform nucleo.cerrar_puerta();
end
$$;
comment on function empleo.lo_que_espera_al_negocio(uuid[]) is 'Para el negocio abierto, de los avisos pedidos (hasta 200) que son suyos y de un local donde la cuenta revisa postulantes: cuántas postulaciones que ve el negocio (empleo.la_ve_el_negocio) esperan su primera respuesta y todavía se pueden responder (empleo.postulacion_a_la_vista = enviada), y en cuántas en Me interesa el último mensaje es de la persona (RF-TAL-39). Solo da números: ningún dato de una persona. Contar no es leer: no gasta lecturas ni anota vistas. Es la única cuenta de lo que espera al negocio: otra pantalla la usa en vez de repetirla.';
select nucleo.preparar_puerta('empleo.lo_que_espera_al_negocio(uuid[])');
grant execute on function empleo.lo_que_espera_al_negocio(uuid[]) to coddvisor_app;

-- Mis postulaciones con la entrevista y el último mensaje (RF-TAL-09).
-- contraer: empleo.mis_postulaciones cambia lo que devuelve (cuatro columnas
-- más), y eso no se puede reemplazar: se elimina y se crea en la misma
-- transacción, con las columnas de antes en el mismo orden (BD-14). El código
-- de antes las sigue leyendo igual.
drop function empleo.mis_postulaciones(uuid, integer);
create function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text,
                 situacion text, motivo_codigo text, enviada_en timestamptz, vence_en timestamptz,
                 respondida_en timestamptz, ocupa_cupo boolean, situacion_a_la_vista text,
                 corregir_hasta timestamptz, entrevista_situacion text, entrevista_en timestamptz,
                 entrevista_zona text, ultimo_mensaje_de text)
  -- Volatile: el huso del local se lee abriendo su negocio dentro de la llamada.
  language plpgsql volatile
  security definer
  set search_path = pg_catalog, pg_temp
  as $$
#variable_conflict use_column
declare
  v_cuenta uuid := empleo.revisar_persona();
  v_tenant uuid := nucleo.tenant_actual();
  v_desde timestamptz;
begin
  if p_cursor is not null then
    select p.enviada_en into v_desde from empleo.postulacion p where p.id = p_cursor and p.cuenta_id = v_cuenta;
  end if;
  return query
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now()
             and empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) = 'enviada',
           empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta),
           -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
           case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end,
           e.situacion, e.inicia_en,
           case when e.inicia_en is not null then (
             select l.zona_horaria
               from control.aviso_publicado_de d,
                    lateral empleo.lugar_del_aviso(d.negocio_id, p.aviso_publicado_id, v_cuenta, v_tenant, false) l
               where d.aviso_publicado_id = p.aviso_publicado_id) end,
           -- Solo de una conversación abierta, con la regla de empleo.escribir_mi_mensaje: en una cerrada no se
           -- puede contestar, y la marca no se apagaría nunca. Silenciada, tampoco marca (la entrevista, siempre).
           case when p.situacion = 'me_interesa'
                 and not exists (select 1 from empleo.silencio s
                                  where s.postulacion_id = p.id and s.cuenta_id = v_cuenta and s.esta_silenciada
                                    and s.estado = 'activo')
                 and not exists (select 1 from control.aviso_publicado_de d
                                  where d.aviso_publicado_id = p.aviso_publicado_id
                                    and (empleo.negocio_bloqueado(v_cuenta, d.negocio_id)
                                         or empleo.retirada_por_el_equipo(d.negocio_id, p.aviso_publicado_id,
                                                                          p.numero_de_version_del_aviso)))
             then (select m.quien from empleo.mensaje m
                     where m.postulacion_id = p.id and m.estado = 'activo'
                     order by m.escrito_en desc, m.id desc
                     limit 1) end
    from empleo.postulacion p
    join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
    -- La entrevista por responder o aceptada cuya hora no pasó.
    left join lateral (
      select v.situacion, v.inicia_en from empleo.entrevista_vigente(p.id) v
        where v.cuenta_id = v_cuenta and v.inicia_en > pg_catalog.now()
    ) e on true
    where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
      and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
    order by p.enviada_en desc, p.id desc
    limit least(greatest(coalesce(p_limite, 50), 1), 50);
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, de la más nueva a la más vieja, hasta 50 por vez desde el cursor, sin las que quitó de su lista. Cada una con cómo se lee hoy (empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado), hasta cuándo puede volver a publicarse si el negocio está corrigiendo el aviso (RF-TAL-23) y, sin abrirla (RF-TAL-09): la entrevista propuesta o aceptada cuya hora no pasó, con el huso de su local, y quién escribió el último mensaje (persona o negocio), vacío si la conversación no está abierta (no está en Me interesa, la persona bloqueó al negocio o el equipo retiró el aviso) o si la silenció.';
select nucleo.preparar_puerta('empleo.mis_postulaciones(uuid, integer)');
grant execute on function empleo.mis_postulaciones(uuid, integer) to coddvisor_app;
