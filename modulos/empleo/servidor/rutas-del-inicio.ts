// El Inicio del negocio activo (R51, RF-TAL-58): lo que le falta hacer a quien mira. Solo lee: contar no gasta lecturas
// ni anota vistas. Quién ve qué lo decide la base, local por local (RF-TAL-18): las puertas de quienes esperan y de la
// entrevista traen solo los locales donde revisa, y los avisos por corregir o por vencer salen de donde publica.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  InicioDelNegocio,
  POR_RESOLVER_A_LA_VISTA,
  type PorResolver,
} from "../contratos/inicio.ts";
import { crearContextos, json, problema } from "./comun.ts";
import { AVISOS_CON_SU_GRUPO, ORDEN_DE_POSTULANTES } from "./grupos-de-avisos.ts";
import { respuesta } from "./problema.ts";

const rutaDelInicio = createRoute({
  method: "get",
  path: "/api/talento/negocio/inicio",
  responses: {
    200: json(InicioDelNegocio, "Lo que le falta hacer al negocio, para quien mira. Sin caché"),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});

/**
 * Los números, en una sola sentencia. Los días para responder son los de la política que rige hoy en el país del
 * negocio o, si no tiene la suya, en todos.
 */
const NUMEROS = `
  with ${AVISOS_CON_SU_GRUPO},
  revisa as materialized (select identidad.locales_con_permiso('talento.revisar_postulantes') as id),
  esperas as materialized (select * from empleo.pendientes_del_negocio()),
  publicados as (
    select r.id, r.situacion, r.publicado_en, coalesce(e.esperan_respuesta, 0) as esperan_respuesta
      from empleo.aviso r left join esperas e on e.aviso_id = r.id
     where r.estado = 'activo' and r.publicado_en is not null
       and r.establecimiento_id in (select id from revisa))
  select (select l.zona_horaria from nucleo.establecimiento l
           where l.tenant_id = nucleo.tenant_actual() and l.estado = 'activo'
           order by l.creado_en, l.id limit 1) as zona_horaria,
         (select count(*)::int from mios) as avisos,
         (select count(*)::int from mios where grupo <> 'cerrado') as abiertos,
         exists (select 1 from revisa) as revisa,
         (select coalesce(sum(esperan_respuesta), 0)::int from esperas) as esperan,
         (select coalesce(sum(postularon), 0)::int from esperas) as postularon,
         (select r.id from publicados r order by ${ORDEN_DE_POSTULANTES} limit 1) as aviso_que_lleva,
         (select p.valor from empleo.politica p
           where p.clave = 'talento.dias_sin_respuesta' and p.estado = 'activo'
             and p.vigente_desde <= (now() at time zone 'UTC')::date
             and (p.pais_codigo is null or p.pais_codigo in (
                   select m.pais_codigo from nucleo.empresa m where m.tenant_id = nucleo.tenant_actual()))
           order by p.pais_codigo is null, p.vigente_desde desc limit 1) as dias_para_responder`;

interface Numeros {
  zona_horaria: string | null;
  avisos: number;
  abiertos: number;
  revisa: boolean;
  esperan: number;
  postularon: number;
  aviso_que_lleva: string | null;
  dias_para_responder: number | null;
}

/**
 * «Por resolver», ya en orden, las primeras $1 y cuántas son: lo que no deja publicar, quienes esperan (el más urgente
 * primero), quienes escribieron y lo que está por vencer. Siempre trae una fila, con el total.
 */
const POR_RESOLVER = `
  with ${AVISOS_CON_SU_GRUPO},
  publica as materialized (select identidad.locales_con_permiso('talento.publicar_avisos') as id),
  esperas as materialized (
    select e.*, least(e.primera_vence_en, e.termina_en) as hasta from empleo.pendientes_del_negocio() e),
  filas as (
    select case a.situacion when 'pausado' then 'pausado' else 'no_publicado' end as tipo, 1 as orden,
           a.actualizado_en as urgencia, m.id, null::int as cuantas, null::timestamptz as hasta, m.zona_horaria, null::int as dias
      from mios m join empleo.aviso a on a.id = m.id
     where m.grupo = 'abierto' and a.situacion in ('pausado', 'rechazado')
       and a.establecimiento_id in (select id from publica)
    union all
    select 'esperan', 2, e.hasta, m.id, e.esperan_respuesta,
           case when e.primera_vence_en > now() then e.hasta end, m.zona_horaria, null
      from esperas e join mios m on m.id = e.aviso_id where e.esperan_respuesta > 0
    union all
    select 'escribieron', 3, m.creado_en, m.id, e.le_escribieron, null, m.zona_horaria, null
      from esperas e join mios m on m.id = e.aviso_id where e.le_escribieron > 0
    union all
    select 'por_vencer', 4, a.vence_en, m.id, null, a.vence_en, m.zona_horaria, m.dias_para_vencer
      from mios m join empleo.aviso a on a.id = m.id
     where m.grupo = 'por_vencer' and a.establecimiento_id in (select id from publica)),
  primeras as (select * from filas order by orden, urgencia, id limit $1)
  select (select count(*)::int from filas) as total, f.tipo, f.id, f.cuantas, f.hasta, f.zona_horaria, f.dias,
         a.puesto, a.establecimiento_id, a.motivo_del_equipo
    from (select 1) uno
    left join primeras f on true
    left join empleo.aviso a on a.id = f.id
   order by f.orden, f.urgencia, f.id`;

interface FilaPorResolver {
  total: number;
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

interface FilaDeEntrevista {
  dias: number;
  cuantas: number;
  inicia_en: Date | string | null;
  zona_horaria: string | null;
  primer_nombre: string | null;
}

const iso = (v: Date | string) => new Date(v).toISOString();

function aFila(f: FilaPorResolver): PorResolver {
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

export function rutasDelInicio(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono();
  const { conNegocio } = crearContextos(d);

  app.openapi(rutaDelInicio, async (c) => {
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [n] = await tx.consultar<Numeros>(NUMEROS);
      const filas = await tx.consultar<FilaPorResolver>(POR_RESOLVER, [POR_RESOLVER_A_LA_VISTA]);
      const [e] = await tx.consultar<FilaDeEntrevista>(
        "select * from empleo.proxima_entrevista_del_negocio()",
      );
      if (!n || !filas[0]) throw new Error("Inicio no devolvió sus números");
      return { n, filas, e };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { n, filas, e } = r.ok;
    if (n.revisa && (!e || n.dias_para_responder === null))
      throw new Error("Falta una política de Talento para el Inicio del negocio");
    return c.json(
      {
        zonaHoraria: n.zona_horaria,
        hayAvisos: n.avisos > 0,
        abiertos: n.abiertos,
        revisa:
          n.revisa && e && n.dias_para_responder !== null
            ? {
                esperan: n.esperan,
                postularon: n.postularon,
                avisoQueLleva: n.aviso_que_lleva,
                diasParaResponder: n.dias_para_responder,
                entrevistas: {
                  dias: e.dias,
                  cuantas: e.cuantas,
                  proxima:
                    e.inicia_en !== null && e.zona_horaria !== null
                      ? {
                          iniciaEn: iso(e.inicia_en),
                          zonaHoraria: e.zona_horaria,
                          primerNombre: e.primer_nombre,
                        }
                      : null,
                },
              }
            : null,
        porResolver: {
          total: filas[0]?.total ?? 0,
          filas: filas.filter((f) => f.tipo !== null).map(aFila),
        },
      },
      200,
      { "cache-control": "private, no-store" },
    );
  });

  return app;
}
