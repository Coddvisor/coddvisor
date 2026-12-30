// Novedades de quien busca trabajo (RF-TAL-63, R56): lo que tiene por hacer, lo que cambió, el número de la campana y
// marcar lo visto. Abren a la persona sin negocio: lo de un negocio suyo no llega aquí (RF-TAL-59). Las reglas son de
// la base; aquí solo se traduce. Mirar y contar no cambian nada: marcar visto es un pedido aparte.
//
// Y las del negocio activo, por sus propias rutas: abren el negocio, y lo de la persona no llega ahí. Por hacer son las
// filas de Inicio (por-resolver.ts). Qué ve cada integrante lo decide la base, local por local (RF-TAL-18).
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CuentaDeNovedades,
  MisNovedades,
  NOVEDADES_POR_VEZ,
  type NoticiaDelNegocio,
  NovedadesDelNegocio,
  NovedadesVistas,
  PaginaDeNovedades,
  PaginaDeNovedadesDelNegocio,
  type TipoDeNoticiaDeLaPersona,
  TOPE_DE_LA_CAMPANA,
} from "../contratos/novedades.ts";
import { crearContextos, cuerpo, json, problema } from "./comun.ts";
import {
  aFila,
  COLUMNAS_POR_RESOLVER,
  type FilaPorResolver,
  POR_RESOLVER,
  PRIMERAS_POR_RESOLVER,
  UNIR_POR_RESOLVER,
} from "./por-resolver.ts";
import { respuesta } from "./problema.ts";
import type { Transaccion } from "./puertas.ts";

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

const rutaDelNegocio = createRoute({
  method: "get",
  path: "/api/talento/negocio/novedades",
  request: { query: PaginaDeNovedadesDelNegocio },
  responses: {
    200: json(
      NovedadesDelNegocio,
      "Lo que está por hacer y lo que cambió en el negocio, para quien mira. Sin caché",
    ),
    400: problema("El cursor no es uno de esta lista"),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});
const rutaDeLaCuentaDelNegocio = createRoute({
  method: "get",
  path: "/api/talento/negocio/novedades/cuenta",
  responses: {
    200: json(
      CuentaDeNovedades,
      "Lo que está por hacer más lo que esa cuenta no ha visto en ese negocio, hasta 10. Sin caché",
    ),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});
const rutaDeMarcarVistasDelNegocio = createRoute({
  method: "post",
  path: "/api/talento/negocio/novedades/vistas",
  request: cuerpo(NovedadesVistas),
  responses: {
    204: {
      description:
        "Vistas hasta ahí, solo para esa cuenta en ese negocio. Repetirlo, o mandar una fecha anterior, no cambia nada",
    },
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    404: problema("Sin negocio activo"),
  },
});

const exacta = (columna: string) =>
  `to_char(${columna} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
const CUANDO = `${exacta("ocurrido_en")} as ocurrido_en, sin_leer,
         case when visto_hasta = '-infinity' then '-infinity' else ${exacta("visto_hasta")} end as visto_hasta`;
const NOTICIAS = `
  select tipo, postulacion_id, puesto, negocio, ${CUANDO}
    from empleo.mis_noticias($1::timestamptz, $2::uuid, $3, $4::timestamptz, $5)`;
// Las que no ha visto van primero, así que las diez primeras alcanzan para contar hasta diez.
const CUENTA = `
  select least($1::int, (select count(*) from empleo.mis_pendientes($1::int))
                      + (select count(*) from empleo.mis_noticias(null, null, null, null, $1::int) n where n.sin_leer)
         )::int as cuantas`;

const NOTICIAS_DEL_NEGOCIO = `
  select tipo, id, aviso_id, postulacion_id, establecimiento_id, puesto, primer_nombre, cambia_nombre, cambia_frase,
         ${CUANDO}
    from empleo.noticias_del_negocio($1::timestamptz, $2::uuid, $3, $4::timestamptz, $5)`;
const PENDIENTES_DEL_NEGOCIO = `
  with ${POR_RESOLVER},
  ${PRIMERAS_POR_RESOLVER}
  select n.total, ${COLUMNAS_POR_RESOLVER}
    from (select count(*)::int as total from filas) n
    ${UNIR_POR_RESOLVER}`;
// Si por hacer ya llega al tope, no se lee lo que cambió: la campana diría lo mismo.
export const CUENTA_DEL_NEGOCIO = `
  with ${POR_RESOLVER},
  por_hacer as materialized (select count(*) as n from filas)
  select least($1::int, p.n + case when p.n >= $1::int then 0 else (
           select count(*) from empleo.noticias_del_negocio(null, null, null, null, $1::int) c where c.sin_leer) end
         )::int as cuantas
    from por_hacer p`;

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

interface FilaDeNoticiaDelNegocio {
  tipo: NoticiaDelNegocio["tipo"];
  id: string;
  /** Vacíos en lo de la ficha; el nombre, también si no se puede decir. */
  aviso_id: string | null;
  postulacion_id: string | null;
  establecimiento_id: string | null;
  puesto: string | null;
  primer_nombre: string | null;
  cambia_nombre: boolean | null;
  cambia_frase: boolean | null;
  ocurrido_en: string;
  sin_leer: boolean;
  visto_hasta: string;
}

function aNoticiaDelNegocio(n: FilaDeNoticiaDelNegocio): NoticiaDelNegocio {
  const deToda = { id: n.id, ocurridoEn: n.ocurrido_en, sinLeer: n.sin_leer };
  if (n.tipo === "ficha_aprobada" || n.tipo === "ficha_no_aprobada")
    return {
      tipo: n.tipo,
      ...deToda,
      cambiaNombre: n.cambia_nombre === true,
      cambiaFrase: n.cambia_frase === true,
    };
  const { aviso_id: avisoId, establecimiento_id: establecimientoId, puesto } = n;
  if (avisoId !== null && establecimientoId !== null && puesto !== null) {
    const delAviso = { ...deToda, avisoId, establecimientoId, puesto };
    if (n.tipo === "aviso_aprobado") return { tipo: n.tipo, ...delAviso };
    if (n.postulacion_id !== null)
      return {
        tipo: n.tipo,
        ...delAviso,
        postulacionId: n.postulacion_id,
        primerNombre: n.primer_nombre,
      };
  }
  throw new Error("Lo que cambió devolvió una fila que el contrato no conoce");
}

/** Lo que trae un cursor, en el orden en que lo piden las dos puertas. */
function desdeElCursor(cursor: string | undefined) {
  const [visto = null, desde = null, id = null, tipo = null] = cursor?.split("|") ?? [];
  // Una de más dice si hay otra página, sin ofrecer un «Ver más» que no trae nada.
  return [desde, id, tipo, visto, NOVEDADES_POR_VEZ + 1];
}
/** Las filas de esta página, y el cursor de la siguiente si hay más. */
function pagina<F extends { ocurrido_en: string; visto_hasta: string; tipo: string }>(
  noticias: readonly F[],
  id: (f: F) => string,
) {
  const filas = noticias.slice(0, NOVEDADES_POR_VEZ);
  const ultima = noticias.length > filas.length ? filas.at(-1) : undefined;
  return {
    filas,
    siguiente: ultima
      ? [ultima.visto_hasta, ultima.ocurrido_en, id(ultima), ultima.tipo].join("|")
      : null,
  };
}
async function diasDeNovedades(tx: Transaccion): Promise<number> {
  const [f] = await tx.consultar<{ dias: number }>("select empleo.dias_de_novedades() as dias");
  if (!f) throw new Error("empleo.dias_de_novedades no devolvió los días");
  return f.dias;
}
const contar = (sql: string) => async (tx: Transaccion) => {
  const [f] = await tx.consultar<{ cuantas: number }>(sql, [TOPE_DE_LA_CAMPANA]);
  if (!f) throw new Error("La campana no devolvió su cuenta");
  return f.cuantas;
};
const marcarHasta = (hasta: string) => (tx: Transaccion) =>
  tx.consultar("select empleo.marcar_novedades_vistas($1::timestamptz)", [hasta]);

export function rutasDeNovedades(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conPersona, conNegocio } = crearContextos(d);

  app.openapi(rutaDeMisNovedades, async (c) => {
    const { cursor } = c.req.valid("query");
    const r = await conPersona(c.req.raw.headers, async (tx) => ({
      pendientes: await tx.consultar<FilaPendiente>("select * from empleo.mis_pendientes($1)", [
        NOVEDADES_POR_VEZ,
      ]),
      noticias: await tx.consultar<FilaDeNoticia>(NOTICIAS, desdeElCursor(cursor)),
      dias: await diasDeNovedades(tx),
    }));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { pendientes, noticias, dias } = r.ok;
    const { filas, siguiente } = pagina(noticias, (n) => n.postulacion_id);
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
          siguiente,
        },
      },
      200,
    );
  });

  app.openapi(rutaDeLaCuenta, async (c) => {
    const r = await conPersona(c.req.raw.headers, contar(CUENTA));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json({ cuantas: r.ok }, 200);
  });

  app.openapi(rutaDeMarcarVistas, async (c) => {
    const r = await conPersona(c.req.raw.headers, marcarHasta(c.req.valid("json").hasta));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.body(null, 204);
  });

  app.openapi(rutaDelNegocio, async (c) => {
    const { cursor } = c.req.valid("query");
    const r = await conNegocio(c.req.raw.headers, async (tx) => ({
      pendientes: await tx.consultar<FilaPorResolver & { total: number }>(PENDIENTES_DEL_NEGOCIO, [
        NOVEDADES_POR_VEZ,
      ]),
      noticias: await tx.consultar<FilaDeNoticiaDelNegocio>(
        NOTICIAS_DEL_NEGOCIO,
        desdeElCursor(cursor),
      ),
      dias: await diasDeNovedades(tx),
    }));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    const { pendientes, noticias, dias } = r.ok;
    const { filas, siguiente } = pagina(noticias, (n) => n.id);
    return c.json(
      {
        dias,
        porHacer: {
          total: pendientes[0]?.total ?? 0,
          filas: pendientes.filter((f) => f.tipo !== null).map(aFila),
        },
        loQueCambio: { filas: filas.map(aNoticiaDelNegocio), siguiente },
      },
      200,
    );
  });

  app.openapi(rutaDeLaCuentaDelNegocio, async (c) => {
    const r = await conNegocio(c.req.raw.headers, contar(CUENTA_DEL_NEGOCIO));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.json({ cuantas: r.ok }, 200);
  });

  app.openapi(rutaDeMarcarVistasDelNegocio, async (c) => {
    const r = await conNegocio(c.req.raw.headers, marcarHasta(c.req.valid("json").hasta));
    if ("fallo" in r) return respuesta(r.fallo) as never;
    return c.body(null, 204);
  });

  return app;
}
