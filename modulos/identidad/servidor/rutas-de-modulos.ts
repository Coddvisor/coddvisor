// Las rutas de los módulos del negocio activo (RF-REG-03): verlos, que puede
// todo integrante, y encender o apagar uno, que puede solo el dueño. Van en
// identidad porque ella revisa el permiso; qué módulos hay lo dice configuracion.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { CodigoDeModulo, EncenderModulo, ModuloCambiado, Modulos } from "../contratos/modulos.ts";
import { CLAVE_DE_OTRO_NEGOCIO } from "../contratos/pestana.ts";
import { Problema } from "../contratos/problema.ts";
import type { BaseDeLaApp, Portero, Transaccion } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";
import { type Fallo, falloDeIdentidad, NO_ENCONTRADO, SIN_SESION } from "./rutas-de-integrantes.ts";

export interface DependenciasDeModulos {
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
  readonly sesion: (
    headers: Headers,
  ) => Promise<{ readonly cuenta: string; readonly negocioActivo: string | null } | null>;
}

const OTRO_NEGOCIO: Fallo = { status: 409, clave: CLAVE_DE_OTRO_NEGOCIO };

function falloDeModulos(e: unknown): Fallo | null {
  switch ((e as { code?: unknown }).code) {
    case "CV057":
      return { status: 409, clave: "configuracion.errores.modulo_cambio" };
    case "CV140":
      return NO_ENCONTRADO;
    case "CV141":
      return { status: 409, clave: "configuracion.errores.modulo_siempre_encendido" };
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

const rutaModulos = createRoute({
  method: "get",
  path: "/api/modulos",
  responses: {
    200: json(Modulos, "Los módulos que tiene el negocio activo"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo o sin membresía vigente"),
    503: problema("Se cruzó con otra operación: se puede repetir"),
  },
});
const rutaEncender = createRoute({
  method: "post",
  path: "/api/modulos/{codigo}",
  request: {
    params: z.object({ codigo: CodigoDeModulo }),
    body: { content: { "application/json": { schema: EncenderModulo } }, required: true },
  },
  responses: {
    200: json(ModuloCambiado, "Quedó como se pidió; repetir el op_id responde lo mismo"),
    400: problema("Datos inválidos"),
    401: problema("Sin sesión"),
    403: problema("No es el dueño"),
    404: problema("El negocio no tiene ese módulo, o no hay negocio activo"),
    409: problema(
      "Alguien lo cambió antes, no se puede apagar, el negocio activo ya es otro, o el op_id trae otros datos",
    ),
    503: problema("Se cruzó con otra operación: se puede repetir con el mismo op_id"),
  },
});

export function rutasDeModulos(d: DependenciasDeModulos) {
  const app = new OpenAPIHono({
    defaultHook: (r) =>
      r.success ? undefined : respuestaDeProblema(400, "identidad.errores.datos_invalidos"),
  });
  const enNegocio = async <T>(
    headers: Headers,
    fn: (tx: Transaccion) => Promise<T>,
    /** El negocio que veía quien pide, si cambia algo. */
    visto?: string,
  ): Promise<{ ok: T } | { fallo: Fallo }> => {
    const s = await d.sesion(headers);
    if (!s) return { fallo: SIN_SESION };
    const negocio = s.negocioActivo;
    if (negocio === null) return { fallo: NO_ENCONTRADO };
    if (visto !== undefined && visto !== negocio) return { fallo: OTRO_NEGOCIO };
    try {
      return await d.base.enTransaccion(async (tx) =>
        (await d.portero.abrirNegocio(tx, s.cuenta, negocio))
          ? { ok: await fn(tx) }
          : { fallo: NO_ENCONTRADO },
      );
    } catch (e) {
      const fallo = falloDeModulos(e);
      if (fallo) return { fallo };
      throw e;
    }
  };
  const fallar = (f: Fallo) => respuestaDeProblema(f.status, f.clave, f.detalle) as never;

  app.openapi(rutaModulos, async (c) => {
    const r = await enNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<z.infer<typeof Modulos>["modulos"][number]>(
        `select codigo, clave, encendido, se_puede_apagar as "sePuedeApagar", version
           from configuracion.modulos_del_negocio()`,
      ),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ modulos: r.ok }, 200);
  });

  app.openapi(rutaEncender, async (c) => {
    const { codigo } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await enNegocio(
      c.req.raw.headers,
      async (tx) => {
        const [f] = await tx.consultar<{ version: number }>(
          "select identidad.encender_modulo($1, $2, $3, $4) as version",
          [p.opId, codigo, p.encendido, p.version],
        );
        return f?.version ?? 0;
      },
      p.negocioId,
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json({ version: r.ok }, 200);
  });

  return app;
}
