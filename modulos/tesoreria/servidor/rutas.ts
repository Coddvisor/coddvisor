// Las rutas de los medios de cobro del negocio activo (RF-CAJ-01). Verlos puede
// todo integrante; cambiarlos, solo el dueño (RF-NEG-05). Quien decide es la
// base: cada ruta abre el negocio con el portero y llama a su puerta. Lo de otro
// negocio responde 404, nunca 403.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import {
  AgregarMedio,
  CambiarMedio,
  MedioAgregado,
  type MedioDeCobro,
  MediosCambiados,
  MediosDeCobro,
  MoverMedio,
  OrdenarMedios,
  RenombrarMedio,
} from "../contratos/medios.ts";
import { ProblemaDeTesoreria } from "../contratos/problema.ts";
import {
  DATOS_INVALIDOS,
  type Fallo,
  falloDeLaBase,
  NO_ENCONTRADO,
  OTRO_NEGOCIO,
  respuesta,
  SIN_SESION,
} from "./problema.ts";
import type { BaseDeTesoreria, LeerSesion, PorteroDeTesoreria, Transaccion } from "./puertas.ts";

export interface DependenciasDeTesoreria {
  readonly base: BaseDeTesoreria;
  readonly portero: PorteroDeTesoreria;
  readonly sesion: LeerSesion;
}

const MEDIOS = "/api/tesoreria/medios";
const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: ProblemaDeTesoreria } },
  description,
});
const cuerpo = <T extends z.ZodType>(schema: T) => ({
  body: { content: { "application/json": { schema } }, required: true },
});
const ConId = z.object({ id: z.uuid() });
const CAMBIADOS = json(MediosCambiados, "La versión que quedó; repetir el op_id responde lo mismo");
const FALLOS = {
  400: problema("Datos inválidos, o un nombre vacío o muy largo"),
  401: problema("Sin sesión"),
  403: problema("No es el dueño"),
  404: problema("El medio no es del negocio activo, o no hay negocio activo"),
  409: problema(
    "Alguien los cambió antes, el negocio activo ya es otro, o la regla del medio no lo permite",
  ),
  503: problema("Se cruzó con otra operación: se puede repetir con el mismo op_id"),
};

const rutaMedios = createRoute({
  method: "get",
  path: MEDIOS,
  responses: {
    200: json(MediosDeCobro, "Los medios del negocio activo, en su orden"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo o sin membresía vigente"),
    503: problema("Se cruzó con otra operación: se puede repetir"),
  },
});
const rutaAgregar = createRoute({
  method: "post",
  path: MEDIOS,
  request: cuerpo(AgregarMedio),
  responses: { 201: json(MedioAgregado, "El medio nuevo, prendido y al final"), ...FALLOS },
});
const rutaOrdenar = createRoute({
  method: "post",
  path: `${MEDIOS}/orden`,
  request: cuerpo(OrdenarMedios),
  responses: { 200: CAMBIADOS, ...FALLOS },
});
const rutaRenombrar = createRoute({
  method: "post",
  path: `${MEDIOS}/{id}/nombre`,
  request: { params: ConId, ...cuerpo(RenombrarMedio) },
  responses: { 200: CAMBIADOS, ...FALLOS },
});
const rutaMover = createRoute({
  method: "post",
  path: `${MEDIOS}/{id}/destino`,
  request: { params: ConId, ...cuerpo(MoverMedio) },
  responses: { 200: CAMBIADOS, ...FALLOS },
});
/** Lo que se hace con un medio sin más datos, y su puerta. */
const PUERTAS = {
  prender: "tesoreria.prender_medio",
  apagar: "tesoreria.apagar_medio",
  eliminar: "tesoreria.eliminar_medio",
} as const;
const rutaAccion = createRoute({
  method: "post",
  path: `${MEDIOS}/{id}/{accion}`,
  request: {
    params: ConId.extend({ accion: z.enum(["prender", "apagar", "eliminar"]) }),
    ...cuerpo(CambiarMedio),
  },
  responses: { 200: CAMBIADOS, ...FALLOS },
});

export function rutasDeTesoreria(d: DependenciasDeTesoreria) {
  const app = new OpenAPIHono({
    defaultHook: (r) => (r.success ? undefined : respuesta(DATOS_INVALIDOS)),
  });
  /** Corre fn con el negocio activo abierto y traduce los errores de la base. */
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
      const fallo = falloDeLaBase(e);
      if (fallo) return { fallo };
      throw e;
    }
  };
  const fallar = (f: Fallo) => respuesta(f) as never;
  /** Llama a una puerta que devuelve la versión que quedó. */
  const cambiar = (headers: Headers, visto: string, sql: string, datos: readonly unknown[]) =>
    enNegocio(
      headers,
      async (tx) => {
        const [f] = await tx.consultar<{ version: number }>(`select ${sql} as version`, datos);
        return { version: f?.version ?? 0 };
      },
      visto,
    );

  app.openapi(rutaMedios, async (c) => {
    const r = await enNegocio(c.req.raw.headers, (tx) =>
      tx.consultar<MedioDeCobro & { version: number }>(
        `select id, nombre, destino, orden, prendido, siempre_esta as "siempreEsta",
                da_vuelto as "daVuelto", version
           from tesoreria.medios()`,
      ),
    );
    if ("fallo" in r) return fallar(r.fallo);
    return c.json(
      {
        version: r.ok[0]?.version ?? 0,
        medios: r.ok.map(({ version: _, ...medio }) => medio),
      },
      200,
    );
  });

  app.openapi(rutaAgregar, async (c) => {
    const p = c.req.valid("json");
    const r = await enNegocio(
      c.req.raw.headers,
      async (tx) => {
        const [f] = await tx.consultar<{ id: string; version: number }>(
          "select id, version from tesoreria.agregar_medio($1, $2, $3, $4)",
          [p.opId, p.version, p.nombre, p.destino],
        );
        return f;
      },
      p.negocioId,
    );
    if ("fallo" in r) return fallar(r.fallo);
    if (!r.ok) return fallar(NO_ENCONTRADO);
    return c.json(r.ok, 201);
  });

  app.openapi(rutaOrdenar, async (c) => {
    const p = c.req.valid("json");
    const r = await cambiar(
      c.req.raw.headers,
      p.negocioId,
      "tesoreria.ordenar_medios($1, $2, $3::uuid[])",
      [p.opId, p.version, p.medios],
    );
    return "fallo" in r ? fallar(r.fallo) : c.json(r.ok, 200);
  });

  app.openapi(rutaRenombrar, async (c) => {
    const p = c.req.valid("json");
    const r = await cambiar(
      c.req.raw.headers,
      p.negocioId,
      "tesoreria.renombrar_medio($1, $2, $3, $4)",
      [p.opId, p.version, c.req.valid("param").id, p.nombre],
    );
    return "fallo" in r ? fallar(r.fallo) : c.json(r.ok, 200);
  });

  app.openapi(rutaMover, async (c) => {
    const p = c.req.valid("json");
    const r = await cambiar(
      c.req.raw.headers,
      p.negocioId,
      "tesoreria.mover_medio($1, $2, $3, $4)",
      [p.opId, p.version, c.req.valid("param").id, p.destino],
    );
    return "fallo" in r ? fallar(r.fallo) : c.json(r.ok, 200);
  });

  app.openapi(rutaAccion, async (c) => {
    const { id, accion } = c.req.valid("param");
    const p = c.req.valid("json");
    const r = await cambiar(c.req.raw.headers, p.negocioId, `${PUERTAS[accion]}($1, $2, $3)`, [
      p.opId,
      p.version,
      id,
    ]);
    return "fallo" in r ? fallar(r.fallo) : c.json(r.ok, 200);
  });

  return app;
}
