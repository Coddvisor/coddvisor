// Los locales del negocio activo en Mi negocio (R60, RF-TAL-32): los lee cualquiera
// de sus integrantes; corregirlos va con la ficha, en un solo «Guardar cambios».
//
// Y el uso de uno (R21, T45; el contrato que planea R20):
// lo que se cierra al borrar su dirección, para decirlo antes de confirmar. Solo
// lee y solo cuenta. Quién puede verlo lo decide empleo.uso_del_local.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { LocalesDelNegocio, UsoDelLocal } from "../contratos/local.ts";
import { ConId, crearContextos, json, problema } from "./comun.ts";
import { conOtraClave, respuesta } from "./problema.ts";

/** Lo que la base dice de un aviso, dicho de un local. */
const DEL_LOCAL = {
  "talento.errores.no_encontrado": "identidad.errores.no_encontrado",
  "talento.errores.sin_permiso": "identidad.errores.sin_permiso",
} as const;

const rutaLocales = createRoute({
  method: "get",
  path: "/api/talento/negocio/locales",
  responses: {
    200: json(LocalesDelNegocio, "Los locales activos, con su versión. Sin caché"),
    403: problema("Sin sesión"),
    404: problema("Sin un negocio activo, o ya no es parte de él"),
  },
});

const rutaUsoDelLocal = createRoute({
  method: "get",
  path: "/api/talento/negocio/locales/{id}/uso",
  request: { params: ConId },
  responses: {
    200: json(UsoDelLocal, "Lo que cuelga del local. Sin caché"),
    400: problema("El id no tiene la forma de un id"),
    403: problema("Sin sesión, o sin permiso de administrar"),
    404: problema("Sin un negocio activo, o el local no es suyo o ya no está"),
  },
});

export function rutasDelLocal(d: Parameters<typeof crearContextos>[0]) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success)
        return respuesta({ status: 400, clave: "talento.errores.datos_invalidos" });
      return undefined;
    },
  });
  const { conNegocio } = crearContextos(d);

  app.openapi(rutaLocales, async (c) => {
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{ l: LocalesDelNegocio }>("select empleo.mis_locales() as l");
      if (!f?.l) throw new Error("empleo.mis_locales no devolvió los locales");
      return f.l;
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DEL_LOCAL)) as never;
    return c.json(r.ok, 200, { "cache-control": "private, no-store" });
  });

  app.openapi(rutaUsoDelLocal, async (c) => {
    const { id } = c.req.valid("param");
    const r = await conNegocio(c.req.raw.headers, async (tx) => {
      const [f] = await tx.consultar<{
        esta_revisado: boolean;
        avisos_abiertos: number;
        citas_pendientes: number;
        postulantes_en_curso: number;
      }>("select * from empleo.uso_del_local($1)", [id]);
      if (!f) throw new Error("empleo.uso_del_local no devolvió el uso");
      return {
        revisado: f.esta_revisado,
        avisosAbiertos: f.avisos_abiertos,
        citasPendientes: f.citas_pendientes,
        postulantesEnCurso: f.postulantes_en_curso,
      };
    });
    if ("fallo" in r) return respuesta(conOtraClave(r.fallo, DEL_LOCAL)) as never;
    return c.json(r.ok, 200, { "cache-control": "private, no-store" });
  });

  return app;
}
