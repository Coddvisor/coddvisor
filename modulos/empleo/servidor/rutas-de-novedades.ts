// Novedades de quien busca trabajo (RF-TAL-63, R56): lo que tiene por hacer, lo que cambió, el número de la campana y
// marcar lo visto. Abren a la persona sin negocio: lo de un negocio suyo no llega aquí (RF-TAL-59). Las reglas son de
// la base; aquí solo se traduce. Mirar y contar no cambian nada: marcar visto es un pedido aparte.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CuentaDeNovedades,
  MisNovedades,
  NOVEDADES_POR_VEZ,
  NovedadesVistas,
  PaginaDeNovedades,
  type TipoDeNoticiaDeLaPersona,
  TOPE_DE_LA_CAMPANA,
} from "../contratos/novedades.ts";
import { crearContextos, cuerpo, json, problema } from "./comun.ts";
import { respuesta } from "./problema.ts";

const rutaDeMisNovedades = createRoute({
  method: "get",
  path: "/api/talento/mis-novedades",
  request: { query: PaginaDeNovedades },
  responses: {
    200: json(MisNovedades, "Lo que tiene por hacer y lo que cambió, para quien mira. Sin caché"),
    400: problema("El cursor no es uno de esta lista"),
    403: problema("Sin sesión"),
  },
});
const rutaDeLaCuenta = createRoute({
  method: "get",
  path: "/api/talento/mis-novedades/cuenta",
  responses: {
    200: json(
      CuentaDeNovedades,
      "Lo que está por hacer más lo que no ha visto, hasta 10. Sin caché",
    ),
    403: problema("Sin sesión"),
  },
});
const rutaDeMarcarVistas = createRoute({
  method: "post",
  path: "/api/talento/mis-novedades/vistas",
  request: cuerpo(NovedadesVistas),
  responses: {
    204: {
      description: "Vistas hasta ahí. Repetirlo, o mandar una fecha anterior, no cambia nada",
    },
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
  },
});

const exacta = (columna: string) =>
  `to_char(${columna} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
const NOTICIAS = `
  select tipo, postulacion_id, puesto, negocio, ${exacta("ocurrido_en")} as ocurrido_en, sin_leer,
         case when visto_hasta = '-infinity' then '-infinity' else ${exacta("visto_hasta")} end as visto_hasta
    from empleo.mis_noticias($1::timestamptz, $2::uuid, $3, $4::timestamptz, $5)`;
// Las que no ha visto van primero, así que las diez primeras alcanzan para contar hasta diez.
const CUENTA = `
  select least($1::int, (select count(*) from empleo.mis_pendientes($1::int))
                      + (select count(*) from empleo.mis_noticias(null, null, null, null, $1::int) n where n.sin_leer)
         )::int as cuantas`;

interface FilaPendiente {
  postulacion_id: string;
  puesto: string;
  negocio: string | null;
  inicia_en: Date | string;
  zona_horaria: string;
  total: number;
}
interface FilaDeNoticia {
  tipo: TipoDeNoticiaDeLaPersona;
  postulacion_id: string;
  puesto: string;
  negocio: string | null;
  ocurrido_en: string;
  sin_leer: boolean;
  visto_hasta: string;
}

export function rutasDeNovedades(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conPersona } = crearContextos(d);

  app.openapi(rutaDeMisNovedades, async (c) => {
    const [visto = null, desde = null, postulacion = null, tipo = null] =
      c.req.valid("query").cursor?.split("|") ?? [];
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const pendientes = await tx.consultar<FilaPendiente>(
        "select * from empleo.mis_pendientes($1)",
        [NOVEDADES_POR_VEZ],
      );
      // Una de más dice si hay otra página, sin ofrecer un «Ver más» que no trae nada.
      const noticias = await tx.consultar<FilaDeNoticia>(NOTICIAS, [
        desde,
        postulacion,
        tipo,
        visto,
        NOVEDADES_POR_VEZ + 1,
      ]);
      const [dias] = await tx.consultar<{ dias: number }>(
        "select empleo.dias_de_novedades() as dias",
      );
      if (!dias) throw new Error("empleo.dias_de_novedades no devolvió los días");
      return { pendientes, noticias, dias: dias.dias };
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { pendientes, noticias, dias } = r.ok;
    const filas = noticias.slice(0, NOVEDADES_POR_VEZ);
    const ultima = noticias.length > filas.length ? filas.at(-1) : undefined;
    return c.json(
      {
        dias,
        porHacer: {
          total: pendientes[0]?.total ?? 0,
          filas: pendientes.map((p) => ({
            postulacionId: p.postulacion_id,
            puesto: p.puesto,
            negocio: p.negocio,
            iniciaEn: new Date(p.inicia_en).toISOString(),
            zonaHoraria: p.zona_horaria,
          })),
        },
        loQueCambio: {
          filas: filas.map((n) => ({
            tipo: n.tipo,
            postulacionId: n.postulacion_id,
            puesto: n.puesto,
            negocio: n.negocio,
            ocurridoEn: n.ocurrido_en,
            sinLeer: n.sin_leer,
          })),
          siguiente: ultima
            ? [ultima.visto_hasta, ultima.ocurrido_en, ultima.postulacion_id, ultima.tipo].join("|")
            : null,
        },
      },
      200,
    );
  });

  app.openapi(rutaDeLaCuenta, async (c) => {
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ cuantas: number }>(CUENTA, [TOPE_DE_LA_CAMPANA]);
      if (!f) throw new Error("La campana no devolvió su cuenta");
      return f.cuantas;
    });
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json({ cuantas: r.ok }, 200);
  });

  app.openapi(rutaDeMarcarVistas, async (c) => {
    const { hasta } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, (tx) =>
      tx.consultar("select empleo.marcar_novedades_vistas($1::timestamptz)", [hasta]),
    );
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.body(null, 204);
  });

  return app;
}
