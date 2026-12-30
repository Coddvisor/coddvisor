// Las rutas del equipo de Coddvisor (RF-TAL-52, RF-TAL-25, EX-04; R44 de Talento): quién
// es del equipo, las invitaciones que esperan y el historial, para quien administra.
// Quien decide es la base: cada ruta abre a la persona del equipo con el portero y llama
// a su puerta. Lo que su rol no ve responde 404, igual que a quien no es del equipo: la
// ruta no dice qué existe. Las monta solo Talento: esas puertas viven en su base.
import { nacioEnOtraPagina } from "@coddvisor/nucleo";
import { createRoute, OpenAPIHono, type z } from "@hono/zod-openapi";
import {
  HistorialDelEquipo,
  InvitacionesAlEquipo,
  PaginaDelEquipo,
  PersonasDelEquipo,
} from "../contratos/equipo.ts";
import { Problema } from "../contratos/problema.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";
import { type Fallo, falloDeIdentidad, NO_ENCONTRADO, SIN_SESION } from "./rutas-de-integrantes.ts";

export interface SesionDelEquipo {
  readonly cuenta: string;
  readonly sesion: string;
}

export interface DependenciasDelEquipo {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  readonly sesion: (headers: Headers) => Promise<SesionDelEquipo | null>;
  /** Si hoy salen los correos de las invitaciones: la pantalla dice cuándo no. */
  readonly correoEncendido: boolean;
}

/** El fallo de un error de la base en estas rutas, o null si es del servidor (500). */
function falloDelEquipo(e: unknown): Fallo | null {
  switch ((e as { code?: unknown }).code) {
    // Su rol no lo ve, o no lo hace hoy: como si no existiera.
    case "CV052":
      return NO_ENCONTRADO;
    default:
      return falloDeIdentidad(e);
  }
}

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});
const DE_LISTA = {
  400: problema("Un cursor de otra lista o un límite inválido"),
  401: problema("Sin sesión, o el pedido nació en otra página"),
  404: problema("No es del equipo, o su rol no lo ve"),
};

const rutaPersonas = createRoute({
  method: "get",
  path: "/api/equipo/personas",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(PersonasDelEquipo, "Quiénes son y fueron del equipo, y los roles que se pueden dar"),
    ...DE_LISTA,
  },
});
const rutaInvitaciones = createRoute({
  method: "get",
  path: "/api/equipo/personas/invitaciones",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(InvitacionesAlEquipo, "Las invitaciones que esperan respuesta, sin su enlace"),
    ...DE_LISTA,
  },
});
const rutaHistorial = createRoute({
  method: "get",
  path: "/api/equipo/personas/historial",
  request: { query: PaginaDelEquipo },
  responses: {
    200: json(HistorialDelEquipo, "Los cambios del equipo, del más nuevo al más viejo"),
    ...DE_LISTA,
  },
});

type Resultado<T> = { ok: T } | { fallo: Fallo };

/** Una fecha de la base como texto ISO, o null: en un jsonb viene con la zona de la sesión. */
const iso = (v: string | null): string | null => (v === null ? null : new Date(v).toISOString());

export function rutasDelEquipo(d: DependenciasDelEquipo) {
  const app = new OpenAPIHono({
    defaultHook: (r) => {
      if (!r.success) return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
      return undefined;
    },
  });

  /** Con la persona del equipo abierta. Un pedido que nació en otra página no cuenta con su sesión (RF-TAL-25). */
  const conEquipo = async <T>(
    headers: Headers,
    fn: (tx: Transaccion, s: SesionDelEquipo) => Promise<T>,
  ): Promise<Resultado<T>> => {
    if (nacioEnOtraPagina(headers.get("sec-fetch-site"))) return { fallo: SIN_SESION };
    const s = await d.sesion(headers);
    if (!s) return { fallo: SIN_SESION };
    try {
      return await d.base.enTransaccion(async (tx): Promise<Resultado<T>> => {
        if (!(await d.portero.abrirEquipo(tx, s.cuenta, s.sesion))) return { fallo: NO_ENCONTRADO };
        return { ok: await fn(tx, s) };
      });
    } catch (e) {
      const fallo = falloDelEquipo(e);
      if (fallo) return { fallo };
      throw e;
    }
  };
  const fallar = (f: Fallo) => respuestaDeProblema(f.status, f.clave, f.detalle) as never;

  /** Una página de una de las tres listas, como la arma la base. */
  const pagina = async <F>(
    tx: Transaccion,
    puerta: "personas_del_equipo" | "invitaciones_al_equipo" | "historial_del_equipo",
    { cursor, limite }: z.infer<typeof PaginaDelEquipo>,
  ): Promise<{ filas: F[]; cursor: string | null }> => {
    const [f] = await tx.consultar<{ p: { filas: F[]; cursor: string | null } }>(
      `select identidad.${puerta}($1, $2) as p`,
      [cursor ?? null, limite ?? null],
    );
    if (!f) throw new Error(`identidad.${puerta} no respondió`);
    return f.p;
  };

  app.openapi(rutaPersonas, async (c) => {
    const r = await conEquipo(c.req.raw.headers, async (tx) => {
      const p = await pagina<PersonasDelEquipo["filas"][number] & { cuentaId: string }>(
        tx,
        "personas_del_equipo",
        c.req.valid("query"),
      );
      const rolesQueSeDan = await tx.consultar<PersonasDelEquipo["rolesQueSeDan"][number]>(
        "select codigo, clave from identidad.roles_que_se_dan_al_invitar()",
      );
      return { ...p, rolesQueSeDan };
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        // El id de la cuenta se queda aquí: la pantalla no lo usa.
        filas: r.ok.filas.map(({ cuentaId: _, ...f }) => ({
          ...f,
          desde: iso(f.desde) ?? f.desde,
          hasta: iso(f.hasta),
          ultimaVez: iso(f.ultimaVez),
        })),
        cursor: r.ok.cursor,
        rolesQueSeDan: r.ok.rolesQueSeDan,
      },
      200,
    );
  });

  app.openapi(rutaInvitaciones, async (c) => {
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      pagina<InvitacionesAlEquipo["filas"][number]>(
        tx,
        "invitaciones_al_equipo",
        c.req.valid("query"),
      ),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        filas: r.ok.filas.map((f) => ({
          ...f,
          enviadaEn: iso(f.enviadaEn),
          venceEn: iso(f.venceEn) ?? f.venceEn,
        })),
        cursor: r.ok.cursor,
        correoEncendido: d.correoEncendido,
      },
      200,
    );
  });

  app.openapi(rutaHistorial, async (c) => {
    const r = await conEquipo(c.req.raw.headers, (tx) =>
      pagina<HistorialDelEquipo["filas"][number]>(tx, "historial_del_equipo", c.req.valid("query")),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        filas: r.ok.filas.map((f) => ({ ...f, cuando: iso(f.cuando) ?? f.cuando })),
        cursor: r.ok.cursor,
      },
      200,
    );
  });

  return app;
}
