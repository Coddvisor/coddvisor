// Las rutas de los términos (RF-TAL-34, R21): si quien está abierto ya los
// aceptó, y aceptarlos. La persona acepta su parte con su sesión; la del
// negocio, quien puede publicar por el negocio activo. Cuál versión rige y
// quién puede aceptar lo decide la base; aquí solo se traduce. Lo que rige para
// cualquiera, sin sesión, va en los catálogos públicos.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  AceptarTerminos,
  EstadoDeLosTerminos,
  PedirTerminos,
  TerminosAceptados,
} from "../contratos/terminos.ts";
import { crearContextos, cuerpo, type EnContexto, json, problema } from "./comun.ts";
import { conOtraClave, type Fallo, respuesta } from "./problema.ts";
import type { DependenciasDePostulaciones } from "./rutas-de-postulaciones.ts";

/** Lo que la base dice de un aviso o de postular, dicho de los términos. */
const DE_LOS_TERMINOS = {
  "talento.errores.operacion_repetida": "talento.errores.pedido_repetido",
  "talento.errores.postular_no_disponible": "talento.errores.terminos_no_disponibles",
  "talento.errores.sin_permiso": "identidad.errores.sin_permiso",
  "talento.errores.no_encontrado": "talento.errores.sin_negocio_abierto",
} as const;

const ESTADO = "La versión que rige en ese país, o null, y si ya está al día. Sin caché";
const ACEPTADA =
  "La aceptación: la misma si el op_id se repite o si ya estaba aceptada, por quien sea";
const CAMBIARON =
  "La versión ya no es la que rige (detalle: la que rige), o el op_id se usó con otros datos";
const SIN_TERMINOS = "Ese país todavía no tiene términos";

const rutaMisTerminos = createRoute({
  method: "get",
  path: "/api/talento/terminos",
  request: { query: PedirTerminos },
  responses: {
    200: json(EstadoDeLosTerminos, ESTADO),
    400: problema("Falta el país"),
    403: problema("Sin sesión"),
  },
});
const rutaAceptarMios = createRoute({
  method: "post",
  path: "/api/talento/terminos/aceptar",
  request: cuerpo(AceptarTerminos),
  responses: {
    200: json(TerminosAceptados, ACEPTADA),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión"),
    409: problema(CAMBIARON),
    503: problema(SIN_TERMINOS),
  },
});
const rutaDelNegocio = createRoute({
  method: "get",
  path: "/api/talento/negocio/terminos",
  request: { query: PedirTerminos },
  responses: {
    200: json(EstadoDeLosTerminos, ESTADO),
    400: problema("Falta el país"),
    403: problema("Sin sesión, o sin permiso de publicar"),
    404: problema("Sin un negocio activo"),
  },
});
const rutaAceptarDelNegocio = createRoute({
  method: "post",
  path: "/api/talento/negocio/terminos/aceptar",
  request: cuerpo(AceptarTerminos),
  responses: {
    200: json(TerminosAceptados, ACEPTADA),
    400: problema("Datos inválidos"),
    403: problema("Sin sesión, o sin permiso de publicar"),
    404: problema("Sin un negocio activo"),
    409: problema(CAMBIARON),
    503: problema(SIN_TERMINOS),
  },
});

const iso = (v: string): string => new Date(v).toISOString();
const fallar = (f: Fallo) => respuesta(conOtraClave(f, DE_LOS_TERMINOS)) as never;
const es = <T>(r: EnContexto<T>): r is { fallo: Fallo } => "fallo" in r;

/** Lo que devuelve la base (fechas como texto de jsonb), a sus contratos. */
const estado = (e: EstadoDeLosTerminos): EstadoDeLosTerminos => ({
  vigente: e.vigente && { numero: e.vigente.numero, vigenteDesde: iso(e.vigente.vigenteDesde) },
  alDia: e.alDia,
});
const aceptada = (a: TerminosAceptados): TerminosAceptados => ({
  id: a.id,
  numero: a.numero,
  aceptadoEn: iso(a.aceptadoEn),
});

export function rutasDeTerminos(d: DependenciasDePostulaciones) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conNegocio, conPersona } = crearContextos(d);

  app.openapi(rutaMisTerminos, async (c) => {
    const { pais } = c.req.valid("query");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ e: EstadoDeLosTerminos }>(
        "select empleo.mis_terminos($1) as e",
        [pais],
      );
      if (!f?.e) throw new Error("empleo.mis_terminos no devolvió el estado");
      return f.e;
    });
    if (es(r)) return fallar(r.fallo);
    return c.json(estado(r.ok), 200);
  });

  app.openapi(rutaAceptarMios, async (c) => {
    const { opId, pais, numero } = c.req.valid("json");
    const r = await conPersona(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ a: TerminosAceptados }>(
        "select empleo.aceptar_terminos_de_persona($1, $2, $3) as a",
        [opId, pais, numero],
      );
      if (!f?.a) throw new Error("empleo.aceptar_terminos_de_persona no devolvió la aceptación");
      return f.a;
    });
    if (es(r)) return fallar(r.fallo);
    return c.json(aceptada(r.ok), 200);
  });

  app.openapi(rutaDelNegocio, async (c) => {
    const { pais } = c.req.valid("query");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ e: EstadoDeLosTerminos }>(
        "select empleo.terminos_de_mi_negocio($1) as e",
        [pais],
      );
      if (!f?.e) throw new Error("empleo.terminos_de_mi_negocio no devolvió el estado");
      return f.e;
    });
    if (es(r)) return fallar(r.fallo);
    return c.json(estado(r.ok), 200);
  });

  app.openapi(rutaAceptarDelNegocio, async (c) => {
    const { opId, pais, numero } = c.req.valid("json");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ a: TerminosAceptados }>(
        "select empleo.aceptar_terminos_del_negocio($1, $2, $3) as a",
        [opId, pais, numero],
      );
      if (!f?.a) throw new Error("empleo.aceptar_terminos_del_negocio no devolvió la aceptación");
      return f.a;
    });
    if (es(r)) return fallar(r.fallo);
    return c.json(aceptada(r.ok), 200);
  });

  return app;
}
