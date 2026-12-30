// El Inicio del negocio activo (R51, RF-TAL-58): lo que le falta hacer a quien mira. Solo lee: contar no gasta lecturas
// ni anota vistas. Quién ve qué lo decide la base, local por local (RF-TAL-18): las puertas de quienes esperan y de la
// entrevista traen solo los locales donde revisa, y los avisos por corregir o por vencer salen de donde publica.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { InicioDelNegocio, POR_RESOLVER_A_LA_VISTA } from "../contratos/inicio.ts";
import { crearContextos, json, problema } from "./comun.ts";
import { ORDEN_DE_POSTULANTES } from "./grupos-de-avisos.ts";
import {
  aFila,
  COLUMNAS_POR_RESOLVER,
  type FilaPorResolver,
  iso,
  POR_RESOLVER,
  PRIMERAS_POR_RESOLVER,
  UNIR_POR_RESOLVER,
} from "./por-resolver.ts";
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
 * Todo Inicio, en una sola sentencia y con una sola cuenta de quienes esperan, para que las cifras y «Por resolver» no
 * se contradigan si otra persona responde mientras se lee: las dos puertas son «stable» y leen con la misma foto. «Por resolver» va en orden: lo que no deja publicar, quienes
 * esperan (el más urgente primero), quienes escribieron y lo que está por vencer. $1, cuántas filas trae. Siempre
 * devuelve al menos una, con los números; sin nada por resolver, con el tipo vacío.
 */
const INICIO = `
  with ${POR_RESOLVER},
  revisa as materialized (select identidad.locales_con_permiso('talento.revisar_postulantes') as id),
  entrevistas as materialized (select * from empleo.proxima_entrevista_del_negocio()),
  publicados as (
    select r.id, r.situacion, r.publicado_en, coalesce(e.esperan_respuesta, 0) as esperan_respuesta
      from empleo.aviso r left join esperas e on e.aviso_id = r.id
     where r.estado = 'activo' and r.publicado_en is not null
       and r.establecimiento_id in (select id from revisa)),
  numeros as (
    select (select l.zona_horaria from nucleo.establecimiento l
             where l.tenant_id = nucleo.tenant_actual() and l.estado = 'activo'
             order by l.creado_en, l.id limit 1) as zona_del_negocio,
           exists (select 1 from locales) as ve_avisos,
           (select count(*)::int from mios) as avisos,
           (select count(*)::int from mios where grupo <> 'cerrado') as abiertos,
           (select coalesce(sum(esperan_respuesta), 0)::int from esperas) as esperan,
           (select coalesce(sum(postularon), 0)::int from esperas) as postularon,
           (select r.id from publicados r order by ${ORDEN_DE_POSTULANTES} limit 1) as aviso_que_lleva,
           (select count(*)::int from filas) as total),
  ${PRIMERAS_POR_RESOLVER}
  select n.*, e.dias as dias_de_entrevistas, e.cuantas as entrevistas, e.inicia_en, e.zona_horaria as zona_de_entrevista,
         e.primer_nombre, ${COLUMNAS_POR_RESOLVER}
    from numeros n
    left join entrevistas e on true
    ${UNIR_POR_RESOLVER}`;

interface Numeros {
  zona_del_negocio: string | null;
  /** Publica o revisa en algún local. */
  ve_avisos: boolean;
  avisos: number;
  abiertos: number;
  esperan: number;
  postularon: number;
  aviso_que_lleva: string | null;
  total: number;
  /** Vacío, como los de la entrevista, si no revisa en ningún local. */
  dias_de_entrevistas: number | null;
  entrevistas: number | null;
  inicia_en: Date | string | null;
  zona_de_entrevista: string | null;
  primer_nombre: string | null;
}

/** Lo de quien revisa postulantes en algún local; vacío si no revisa, también si dejó de hacerlo mientras se leía. */
function loQueRevisa(n: Numeros): InicioDelNegocio["revisa"] {
  if (n.dias_de_entrevistas === null) return null;
  return {
    esperan: n.esperan,
    postularon: n.postularon,
    avisoQueLleva: n.aviso_que_lleva,
    entrevistas: {
      dias: n.dias_de_entrevistas,
      cuantas: n.entrevistas ?? 0,
      proxima:
        n.inicia_en !== null && n.zona_de_entrevista !== null
          ? {
              iniciaEn: iso(n.inicia_en),
              zonaHoraria: n.zona_de_entrevista,
              primerNombre: n.primer_nombre,
            }
          : null,
    },
  };
}

export function rutasDelInicio(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono();
  const { conNegocio } = crearContextos(d);

  app.openapi(rutaDelInicio, async (c) => {
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<Numeros & FilaPorResolver>(INICIO, [POR_RESOLVER_A_LA_VISTA]),
    );
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const [n] = r.ok;
    if (!n) throw new Error("Inicio no devolvió sus números");
    return c.json(
      {
        zonaHoraria: n.zona_del_negocio,
        avisos: n.ve_avisos ? { hay: n.avisos > 0, abiertos: n.abiertos } : null,
        revisa: loQueRevisa(n),
        porResolver: { total: n.total, filas: r.ok.filter((f) => f.tipo !== null).map(aFila) },
      },
      200,
      { "cache-control": "private, no-store" },
    );
  });

  return app;
}
