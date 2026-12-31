// La página de los planes (R55, RF-TAL-62): qué plan tiene el negocio y qué trae cada uno. Solo lee, y solo para
// quien publica en algún local (RF-TAL-18). Los planes son de configuracion: se piden a su función.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { PlanesDelNegocio } from "../contratos/planes.ts";
import { crearContextos, json, problema } from "./comun.ts";
import { respuesta } from "./problema.ts";

const rutaDeLosPlanes = createRoute({
  method: "get",
  path: "/api/talento/negocio/planes",
  responses: {
    200: json(PlanesDelNegocio, "Los planes, cuál es el del negocio y cuánto trae cada uno"),
    403: problema("Sin sesión, o sin un local donde publicar"),
    404: problema("Sin negocio activo"),
  },
});

const PUBLICACIONES = "talento.publicaciones_al_mes";
/**
 * Lo que se muestra de cada plan, en su orden: solo lo que Talento ya hace cumplir. Quien suma un derecho lo agrega
 * aquí cuando su pantalla lo respeta, con su texto en la página.
 */
const DERECHOS = [
  PUBLICACIONES,
  "identidad.integrantes_por_negocio",
  "talento.opciones_por_aviso",
  "talento.lecturas_al_dia",
  "talento.dias_publicado",
] as const;

export function rutasDePlanes(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono();
  const { conNegocio } = crearContextos(d);

  app.openapi(rutaDeLosPlanes, async (c) => {
    const r = await conNegocio(c.req.raw.headers, (tx) =>
      // Sin un local donde publicar, ninguna fila; con uno, siempre al menos el suyo. Con locales en varias zonas, el día del que termina antes.
      tx.consultar<{
        codigo: string;
        clave: string;
        es_el_suyo: boolean;
        es_de_fabrica: boolean;
        vale_hasta: string | null;
        derechos: Record<string, number>;
      }>(
        `select p.codigo, p.clave_de_texto as clave, p.es_el_suyo, p.derechos,
                p.codigo = configuracion.plan_de_fabrica() as es_de_fabrica,
                (select min(((p.vigente_hasta - interval '1 microsecond') at time zone z.zona)::date)::text
                   from unnest(l.zonas) z(zona)) as vale_hasta
           from (select array_agg(distinct e.zona_horaria) as zonas
                   from nucleo.establecimiento e
                  where e.tenant_id = nucleo.tenant_actual()
                    and e.id in (select identidad.locales_con_permiso('talento.publicar_avisos'))
                 having count(*) > 0) l
          cross join lateral configuracion.planes_del_negocio($1) p
          order by (p.derechos ->> $2)::integer nulls last, p.codigo`,
        [[...DERECHOS], PUBLICACIONES],
      ),
    );
    if ("fallo" in r) return respuesta(r.fallo) as never;
    if (r.ok.length === 0)
      return respuesta({ status: 403, clave: "talento.errores.sin_permiso" }) as never;
    return c.json(
      {
        planes: r.ok.map((p) => ({
          codigo: p.codigo,
          clave: p.clave,
          esElSuyo: p.es_el_suyo,
          esDeFabrica: p.es_de_fabrica,
          valeHasta: p.vale_hasta,
          trae: DERECHOS.flatMap((derecho) => {
            const cuanto = p.derechos[derecho];
            return cuanto === undefined ? [] : [{ derecho, cuanto }];
          }),
        })),
      },
      200,
      { "cache-control": "private, no-store" },
    );
  });

  return app;
}
