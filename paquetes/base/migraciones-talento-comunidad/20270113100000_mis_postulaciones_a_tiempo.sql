-- R30 de Talento, T2 (RF-TAL-09). Plan:
-- arquitectura/talento/rondas/r30-enterarse-a-tiempo.
--
-- La lista de la persona decía solo la situación: para enterarse de una
-- entrevista propuesta o de un mensaje había que abrir cada postulación. Ahora
-- cada fila trae su entrevista vigente, quién escribió lo último y cuál de las
-- dos cosas va primero. El orden lo decide la base, para que la web y la app no
-- digan cosas distintas (plan, decisión 7).
-- Corre en una sola transacción, la del aplicador: aquí no hay begin ni commit.
set local lock_timeout = '1s';
set local statement_timeout = '30s';

-- contraer: empleo.mis_postulaciones cambia lo que devuelve, y eso no se puede reemplazar: se elimina y se crea otra vez con la misma firma, los mismos permisos y las mismas columnas de antes, más cinco al final. El servidor de antes pide las suyas por su nombre y sigue funcionando.
drop function empleo.mis_postulaciones(uuid, integer);
create function empleo.mis_postulaciones(p_cursor uuid default null, p_limite integer default null)
  returns table (id uuid, aviso_publicado_id uuid, opcion_publicada_id uuid, puesto text, distrito text,
                 situacion text, motivo_codigo text, enviada_en timestamptz, vence_en timestamptz,
                 respondida_en timestamptz, ocupa_cupo boolean, situacion_a_la_vista text,
                 corregir_hasta timestamptz, entrevista_situacion text, entrevista_en timestamptz,
                 entrevista_zona_horaria text, ultimo_mensaje_de text, lo_primero text)
  -- Sin stable: leer el huso del local abre y cierra el negocio (empleo.lugar_de_la_entrevista).
  language plpgsql security definer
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
    with pagina as materialized (
      select p.id, p.aviso_publicado_id, p.opcion_publicada_id, a.puesto, a.distrito, p.situacion, p.motivo_codigo,
             p.enviada_en, p.vence_en, p.respondida_en, p.negocio_id, p.numero_de_version_del_aviso,
             empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
             -- Hasta cuándo se corrige, solo mientras corre: pasado, ya se lee cerrado.
             case when a.corregir_hasta > pg_catalog.now() then a.corregir_hasta end as corregir_hasta
      from empleo.postulacion p
      join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.cuenta_id = v_cuenta and p.estado = 'activo' and p.quitada_en is null
        and (v_desde is null or (p.enviada_en, p.id) < (v_desde, p_cursor))
      order by p.enviada_en desc, p.id desc
      limit least(greatest(coalesce(p_limite, 50), 1), 50)
    )
    select p.id, p.aviso_publicado_id, p.opcion_publicada_id, p.puesto, p.distrito, p.situacion, p.motivo_codigo,
           p.enviada_en, p.vence_en, p.respondida_en,
           -- La misma regla que empleo.cupo_ocupado.
           p.situacion = 'enviada' and p.vence_en > pg_catalog.now() and p.a_la_vista = 'enviada',
           p.a_la_vista, p.corregir_hasta,
           e.situacion, e.inicia_en,
           -- El huso es el del local de la entrevista, no el del que el aviso tenga ahora (R8, decisión 13).
           case when e.situacion is not null then
             (empleo.lugar_de_la_entrevista(p.negocio_id, e.establecimiento_id, v_cuenta, v_tenant, false)).zona_horaria end,
           m.quien,
           case when e.situacion = 'propuesta' then 'responder_entrevista'
                when m.quien = 'negocio' then 'leer_mensaje'
                when e.situacion = 'aceptada' then 'ir_a_la_entrevista' end
    from pagina p
    -- La vigente cuya hora no llegó: una propuesta pasada ya no se acepta (CV077) y una aceptada pasada ya se realizó.
    left join lateral (
      select v.situacion, v.inicia_en, v.establecimiento_id from empleo.entrevista_vigente(p.id) v
      where v.inicia_en > pg_catalog.now()
    ) e on true
    -- El último mensaje, solo donde la persona todavía conversa: en Me interesa, sin silenciar, sin
    -- bloquear al negocio y sin que el equipo haya retirado el aviso.
    left join lateral (
      select x.quien from empleo.mensaje x
      where p.situacion = 'me_interesa' and x.postulacion_id = p.id and x.estado = 'activo'
        and not exists (select 1 from empleo.silencio s
                        where s.postulacion_id = p.id and s.esta_silenciada and s.estado = 'activo')
        and not empleo.negocio_bloqueado(v_cuenta, p.negocio_id)
        and not empleo.retirada_por_el_equipo(p.negocio_id, p.aviso_publicado_id, p.numero_de_version_del_aviso)
      order by x.escrito_en desc, x.id desc
      limit 1
    ) m on true
    order by p.enviada_en desc, p.id desc;
end
$$;
comment on function empleo.mis_postulaciones(uuid, integer) is 'Las postulaciones de la persona abierta por el portero, sin las que quitó de su lista, las más nuevas primero, hasta 50 por vez desde el cursor (el id de la última que vio): en qué va cada una (la situación guardada y cómo se lee hoy, con empleo.postulacion_a_la_vista), si ocupa cupo (la regla de empleo.cupo_ocupado) y, si el negocio está corrigiendo el aviso, hasta cuándo puede volver a publicarlo (RF-TAL-23). Además (RF-TAL-09, R30): la entrevista propuesta o aceptada cuya hora no llegó, con el huso de su local (el de la entrevista, aunque el aviso haya pasado a otro); quién escribió lo último en la conversación (persona o negocio), vacío si no está en Me interesa, si la persona la silenció, si bloqueó al negocio o si el equipo retiró el aviso; y qué va primero: responder_entrevista, leer_mensaje, ir_a_la_entrevista o vacío. No entrega el texto de ningún mensaje ni la dirección de la entrevista.';
select nucleo.preparar_puerta('empleo.mis_postulaciones(uuid, integer)');
grant execute on function empleo.mis_postulaciones(uuid, integer) to coddvisor_app;
comment on function empleo.lugar_de_la_entrevista(uuid, uuid, uuid, uuid, boolean) is 'El nombre del local de una entrevista, su distrito, su huso y, solo si se pide, su dirección exacta, leídos abriendo su negocio solo dentro de la llamada. La llaman empleo.mi_entrevista, que pide la dirección solo con la entrevista aceptada (RF-TAL-11), y empleo.mis_postulaciones, que nunca la pide (RF-TAL-09); la aplicación no la ejecuta.';
