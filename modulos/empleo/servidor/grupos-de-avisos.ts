// En qué grupo está cada aviso del negocio (RF-TAL-51): lo usan Mis avisos (rutas.ts) y el Inicio (rutas-del-inicio.ts,
// RF-TAL-58), así «Avisos abiertos» dice el mismo número en las dos pantallas.

// Solo los avisos de los locales donde la cuenta publica o revisa hoy: un
// vendedor no ve ninguno, y un encargado, los de su local (RF-TAL-18).
export const LOCALES_DE_LA_CUENTA = `
      select identidad.locales_con_permiso('talento.publicar_avisos')
      union select identidad.locales_con_permiso('talento.revisar_postulantes')`;

/**
 * Las tablas de un «with»: «mios» trae cada aviso de los locales de la cuenta con su grupo, que se decide aquí, una vez:
 * - cerrado: se cerró, o estaba a la vista o pausado y su fecha pasó. Un borrador, uno en revisión o uno no
 *   publicado pueden guardar la fecha vieja de cuando salieron: esa no los vence.
 * - por_vencer: a la vista, con los días de la política o menos, por el calendario de su local.
 * - abierto: lo demás, que todavía se puede terminar.
 */
export const AVISOS_CON_SU_GRUPO = `locales as materialized (
    select e.id, e.zona_horaria, empleo.dias_por_vencer(m.pais_codigo) as por_vencer
      from nucleo.establecimiento e
      join nucleo.empresa m on m.tenant_id = e.tenant_id and m.id = e.empresa_id
     where e.id in (${LOCALES_DE_LA_CUENTA})),
  con_su_plazo as (
    select a.id, a.creado_en, a.situacion, l.zona_horaria, l.por_vencer,
           a.situacion in ('publicado', 'pausado') and a.vence_en <= now() as vencido,
           (a.vence_en at time zone l.zona_horaria)::date - (now() at time zone l.zona_horaria)::date as dias
      from empleo.aviso a join locales l on l.id = a.establecimiento_id
     where a.estado = 'activo'),
  mios as materialized (
    select p.id, p.creado_en, p.zona_horaria, p.vencido,
           case when p.situacion = 'publicado' and not p.vencido then p.dias end as dias_para_vencer,
           case when p.situacion = 'cerrado' or p.vencido then 'cerrado'
                when p.situacion = 'publicado' and p.dias <= p.por_vencer then 'por_vencer'
                else 'abierto' end as grupo
      from con_su_plazo p)`;

/**
 * A qué aviso lleva «Postulantes» (RF-TAL-49): el que tiene más personas esperando y, si nadie espera, el publicado más
 * recientemente. Uno que hoy no está publicado, pausado ni cerrado va después: el equipo pudo retirarlo. «r» es el
 * aviso, y «esperan_respuesta», cuántas esperan en él.
 */
export const ORDEN_DE_POSTULANTES = `esperan_respuesta desc, r.situacion not in ('publicado', 'pausado', 'cerrado'),
            r.publicado_en desc, r.id desc`;
