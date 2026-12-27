// Las rutas de la sesión del sistema (RF-NEG-13, RNF-SEG-01; plan de «Entrar
// con Google», decisiones 2, 3 y 6): los negocios donde trabaja la persona,
// cuánto le queda a su sesión con las llaves de sus borradores, y el aviso de
// que la usó. La lista de los negocios tiene su propio montaje
// (rutasDeNegocios), que también usa Talento (R24). Ningún pedido alarga la
// sesión por sí solo: solo el aviso de uso. Lo que es de otro, o lo que ya no
// es suyo, responde 404.
import { hkdfSync } from "node:crypto";
import { createRoute, OpenAPIHono, type z } from "@hono/zod-openapi";
import { Problema } from "../contratos/problema.ts";
import {
  NegociosDeLaCuenta,
  PlazoDeLaSesion,
  SesionActual,
  UsoDeLaSesion,
} from "../contratos/sesion.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";
import { type Fallo, falloDeIdentidad, NO_ENCONTRADO, SIN_SESION } from "./rutas-de-integrantes.ts";

/** Cuántos días se guarda un borrador: las llaves de esos días se entregan para abrirlo. */
export const DIAS_DE_UN_BORRADOR = 30;

export interface DependenciasDeNegocios {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  /** La sesión de Better Auth del pedido. */
  readonly sesion: (headers: Headers) => Promise<{ readonly cuenta: string } | null>;
}

export interface DependenciasDeLaSesion extends DependenciasDeNegocios {
  readonly sesion: (headers: Headers) => Promise<{
    readonly cuenta: string;
    readonly sesion: string;
    readonly negocioActivo: string | null;
  } | null>;
  /** El secreto del que salen las llaves de los borradores: del entorno, solo de este sistema. */
  readonly secretoDeBorradores: string;
  /** El reloj, para las pruebas. */
  readonly ahora?: () => number;
}

/** AAAA-MM-DD en UTC. */
const diaDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * La llave de los borradores de una persona en un negocio en un día (decisión
 * 6): HKDF con el secreto del sistema. Quien tenga la de un día no abre lo de
 * otro día, de otra persona ni de otro negocio.
 */
export function llaveDeBorradores(
  secreto: string,
  cuenta: string,
  negocio: string,
  dia: string,
): string {
  return Buffer.from(
    hkdfSync("sha256", secreto, "coddvisor.borradores", `${cuenta}|${negocio}|${dia}`, 32),
  ).toString("base64url");
}

/** Los negocios de la persona que el portero ya abrió, el último usado primero. */
export const negociosDeLaCuenta = (tx: Transaccion) =>
  tx.consultar<{ id: string; nombre: string; roles: string[] }>(
    `select negocio_id as id, nombre, roles from identidad.negocios_de_la_cuenta()
      order by usado_en desc nulls last, nombre, negocio_id`,
  );

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});

const rutaNegocios = createRoute({
  method: "get",
  path: "/api/negocios",
  responses: {
    200: json(
      NegociosDeLaCuenta,
      "Los negocios donde trabaja y que tienen la aplicación que pregunta, el último usado primero",
    ),
    401: problema("Sin sesión, o la cuenta ya no está activa"),
  },
});
const rutaSesion = createRoute({
  method: "get",
  path: "/api/sesion",
  responses: {
    200: json(SesionActual, "Cuánto le queda a la sesión, y las llaves de sus borradores"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo, o ya no trabaja en él"),
  },
});
const rutaUso = createRoute({
  method: "post",
  path: "/api/sesion/uso",
  request: { body: { content: { "application/json": { schema: UsoDeLaSesion } }, required: true } },
  responses: {
    200: json(PlazoDeLaSesion, "El uso quedó anotado: cuánto le queda ahora"),
    400: problema("Datos inválidos"),
    401: problema("Sin sesión, o ya venció"),
  },
});

const fallar = (f: Fallo) => respuestaDeProblema(f.status, f.clave, f.detalle) as never;
type Resultado<T> = { ok: T } | { fallo: Fallo };
/** Corre fn en una transacción; lo conocido de identidad pasa a su respuesta. */
async function enTransaccion<T>(
  base: BaseDeLaApp,
  fn: (tx: Transaccion) => Promise<Resultado<T>>,
): Promise<Resultado<T>> {
  try {
    return await base.enTransaccion(fn);
  } catch (e) {
    const fallo = falloDeIdentidad(e);
    if (fallo) return { fallo };
    throw e;
  }
}

/**
 * GET /api/negocios, sola: la monta Talento (R24), que no trae lo demás de la
 * sesión ni su secreto de borradores, y la reutiliza rutasDeLaSesion.
 */
export function rutasDeNegocios(d: DependenciasDeNegocios) {
  const app = new OpenAPIHono();
  app.openapi(rutaNegocios, async (c) => {
    const s = await d.sesion(c.req.raw.headers);
    if (!s) return fallar(SIN_SESION);
    const r = await enTransaccion(d.base, async (tx) => {
      if (!(await d.portero.abrirPersona(tx, s.cuenta))) return { fallo: SIN_SESION };
      return { ok: await negociosDeLaCuenta(tx) };
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ negocios: r.ok }, 200);
  });
  return app;
}

export function rutasDeLaSesion(d: DependenciasDeLaSesion) {
  const app = new OpenAPIHono({
    defaultHook: (r) =>
      r.success ? undefined : respuestaDeProblema(400, "identidad.errores.datos_invalidos"),
  });
  const ahora = d.ahora ?? Date.now;

  app.route("/", rutasDeNegocios(d));

  app.openapi(rutaSesion, async (c) => {
    const s = await d.sesion(c.req.raw.headers);
    if (!s) return fallar(SIN_SESION);
    const negocio = s.negocioActivo;
    if (negocio === null) return fallar(NO_ENCONTRADO);
    const r = await enTransaccion(d.base, async (tx) => {
      // Las llaves salen solo si el portero abre el negocio: quien ya no
      // trabaja ahí no recibe ninguna.
      if (!(await d.portero.abrirNegocio(tx, s.cuenta, negocio))) return { fallo: NO_ENCONTRADO };
      const [p] = await tx.consultar<{ vence_en: Date; minutos_sin_uso: number | null }>(
        "select vence_en, minutos_sin_uso from identidad.plazo_de_sesion($1)",
        [s.sesion],
      );
      if (!p || p.minutos_sin_uso === null) return { fallo: NO_ENCONTRADO };
      return {
        ok: { venceEn: new Date(p.vence_en).toISOString(), minutosSinUso: p.minutos_sin_uso },
      };
    });
    if ("fallo" in r) return fallar(r.fallo);
    const hoy = ahora();
    const llaves: Record<string, string> = {};
    for (let i = 0; i < DIAS_DE_UN_BORRADOR; i++) {
      const dia = diaDe(hoy - i * 24 * 60 * 60 * 1000);
      llaves[dia] = llaveDeBorradores(d.secretoDeBorradores, s.cuenta, negocio, dia);
    }
    return c.json(
      {
        cuentaId: s.cuenta,
        negocioId: negocio,
        ...r.ok,
        borradores: { hoy: diaDe(hoy), llaves },
      },
      200,
    );
  });

  app.openapi(rutaUso, async (c) => {
    const { haceSegundos } = c.req.valid("json");
    const s = await d.sesion(c.req.raw.headers);
    if (!s) return fallar(SIN_SESION);
    const r = await enTransaccion(d.base, async (tx) => {
      if (!(await d.portero.abrirPersona(tx, s.cuenta))) return { fallo: SIN_SESION };
      const [p] = await tx.consultar<{
        vence_en: Date;
        minutos_sin_uso: number | null;
        vigente: boolean;
      }>(
        // Con el reloj de la base, el mismo que mira Better Auth.
        "select vence_en, minutos_sin_uso, vence_en > clock_timestamp() as vigente from identidad.anotar_uso_de_sesion($1, $2)",
        [s.sesion, haceSegundos],
      );
      // Un uso que llega tarde no revive la sesión: ya venció.
      if (!p || p.minutos_sin_uso === null || !p.vigente) return { fallo: SIN_SESION };
      return {
        ok: { venceEn: new Date(p.vence_en).toISOString(), minutosSinUso: p.minutos_sin_uso },
      };
    });
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(r.ok, 200);
  });

  return app;
}
