// «Por resolver» del negocio activo, en un solo lugar (RF-TAL-58, RF-TAL-63): lo usan Inicio y Novedades, así las dos
// pantallas dicen siempre lo mismo. Quién ve qué lo decide la base, local por local (RF-TAL-18).
import type { PorResolver } from "../contratos/inicio.ts";
import { AVISOS_CON_SU_GRUPO } from "./grupos-de-avisos.ts";

/**
 * Las tablas de un «with»: «filas» trae todo lo que está por resolver. Va en orden: lo que no deja publicar, quienes
 * esperan (el más urgente primero), quienes escribieron y lo que está por vencer.
 */
export const POR_RESOLVER = `${AVISOS_CON_SU_GRUPO},
  publica as materialized (select identidad.locales_con_permiso('talento.publicar_avisos') as id),
  esperas as materialized (
    select e.*, least(e.primera_vence_en, e.termina_en) as hasta from empleo.pendientes_del_negocio() e),
  filas as (
    select case a.situacion when 'pausado' then 'pausado' else 'no_publicado' end as tipo, 1 as orden,
           a.actualizado_en as urgencia, m.id, null::int as cuantas, null::timestamptz as hasta,
           m.zona_horaria, null::int as dias
      from mios m join empleo.aviso a on a.id = m.id
     where m.grupo = 'abierto' and a.situacion in ('pausado', 'rechazado')
       and a.establecimiento_id in (select id from publica)
    union all
    select 'esperan', 2, e.hasta, m.id, e.esperan_respuesta,
           case when e.primera_vence_en > now() then e.hasta end, m.zona_horaria, e.primera_dias
      from esperas e join mios m on m.id = e.aviso_id where e.esperan_respuesta > 0
    union all
    select 'escribieron', 3, m.creado_en, m.id, e.le_escribieron, null, m.zona_horaria, null
      from esperas e join mios m on m.id = e.aviso_id where e.le_escribieron > 0
    union all
    select 'por_vencer', 4, a.vence_en, m.id, null, a.vence_en, m.zona_horaria, m.dias_para_vencer
      from mios m join empleo.aviso a on a.id = m.id
     where m.grupo = 'por_vencer' and a.establecimiento_id in (select id from publica))`;

/** Las primeras $1, en su orden. */
export const PRIMERAS_POR_RESOLVER = `primeras as (select * from filas order by orden, urgencia, id limit $1)`;
export const COLUMNAS_POR_RESOLVER = `f.tipo, f.id, f.cuantas, f.hasta, f.zona_horaria, f.dias,
         a.puesto, a.establecimiento_id, a.motivo_del_equipo`;
/** Se une a una fila con los números: sin nada por resolver, esa fila queda, con el tipo vacío. */
export const UNIR_POR_RESOLVER = `left join primeras f on true
    left join empleo.aviso a on a.id = f.id
   order by f.orden, f.urgencia, f.id`;

export interface FilaPorResolver {
  tipo: PorResolver["tipo"] | null;
  id: string;
  cuantas: number | null;
  hasta: Date | string | null;
  zona_horaria: string;
  dias: number | null;
  puesto: string;
  establecimiento_id: string;
  motivo_del_equipo: string | null;
}

export const iso = (v: Date | string) => new Date(v).toISOString();

export function aFila(f: FilaPorResolver): PorResolver {
  const delAviso = { avisoId: f.id, puesto: f.puesto, establecimientoId: f.establecimiento_id };
  switch (f.tipo) {
    case "pausado":
      return { tipo: f.tipo, ...delAviso };
    case "no_publicado":
      return { tipo: f.tipo, ...delAviso, motivo: f.motivo_del_equipo };
    case "esperan":
      return {
        tipo: f.tipo,
        ...delAviso,
        cuantas: f.cuantas ?? 0,
        hasta: f.hasta === null ? null : iso(f.hasta),
        dias: f.dias ?? 1,
        zonaHoraria: f.zona_horaria,
      };
    case "escribieron":
      return { tipo: f.tipo, ...delAviso, cuantas: f.cuantas ?? 0 };
    case "por_vencer":
      if (f.hasta === null || f.dias === null) break;
      return {
        tipo: f.tipo,
        ...delAviso,
        diasParaVencer: f.dias,
        venceEn: iso(f.hasta),
        zonaHoraria: f.zona_horaria,
      };
  }
  throw new Error("Por resolver devolvió una fila que el contrato no conoce");
}
