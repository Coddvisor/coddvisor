// Las rutas de identidad: quién soy, abrir mi negocio, elegir el negocio activo
// y ver lo que el negocio activo sabe de sí. Cada una, en una transacción que
// abre el portero; lo ajeno responde 404, nunca 403.
import { createRoute, OpenAPIHono, type z } from "@hono/zod-openapi";
import { CuentaActual } from "../contratos/cuenta.ts";
import { AbrirNegocio, ElegirNegocio, MiNegocio, NegocioAbierto } from "../contratos/negocio.ts";
import { Problema } from "../contratos/problema.ts";
import type { Autenticacion } from "./autenticacion.ts";
import type { BaseDeLaApp, Portero } from "./portero.ts";
import { respuestaDeProblema } from "./problema.ts";

export interface DependenciasDeIdentidad {
  readonly auth: Autenticacion;
  readonly base: BaseDeLaApp;
  readonly portero: Portero;
}

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const problema = (description: string) => ({
  content: { "application/problem+json": { schema: Problema } },
  description,
});

const PROBLEM_JSON = { "content-type": "application/problem+json" } as const;
/** Un problema tipado para la ruta: problem+json con su clave de texto. */
const cuerpoDeProblema = <S extends number>(status: S, clave: string) => ({
  type: "about:blank",
  title: clave,
  status,
  clave,
});

const rutaCuenta = createRoute({
  method: "get",
  path: "/api/cuenta",
  responses: {
    200: json(CuentaActual, "La cuenta que entró"),
    401: problema("Sin sesión, o la cuenta ya no está activa"),
  },
});
const rutaAbrirNegocio = createRoute({
  method: "post",
  path: "/api/negocios",
  request: { body: { content: { "application/json": { schema: AbrirNegocio } }, required: true } },
  responses: {
    201: json(NegocioAbierto, "El negocio abierto, o el mismo si el op_id se repite"),
    400: problema("Datos inválidos"),
    401: problema("Sin sesión"),
    404: problema("La cuenta no está activa, o el negocio de ese op_id ya no es suyo"),
  },
});
const rutaElegirNegocio = createRoute({
  method: "post",
  path: "/api/sesion/negocio",
  request: { body: { content: { "application/json": { schema: ElegirNegocio } }, required: true } },
  responses: {
    200: json(ElegirNegocio, "El negocio activo de la sesión"),
    401: problema("Sin sesión"),
    404: problema("No es un negocio de la cuenta"),
  },
});
const rutaMiNegocio = createRoute({
  method: "get",
  path: "/api/negocio",
  responses: {
    200: json(MiNegocio, "El negocio activo"),
    401: problema("Sin sesión"),
    404: problema("Sin negocio activo vigente"),
  },
});

export function rutasDeIdentidad(d: DependenciasDeIdentidad) {
  const app = new OpenAPIHono({
    defaultHook: (resultado) => {
      if (!resultado.success) return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
      return undefined;
    },
  });

  /** La sesión de Better Auth del pedido, o null. */
  const sesion = async (headers: Headers) => {
    const s = await d.auth.api.getSession({ headers });
    if (!s) return null;
    const negocioActivo = (s.session as { negocioActivo?: string | null }).negocioActivo ?? null;
    return { cuenta: s.user, token: s.session.token, negocioActivo };
  };
  const anotarNegocioActivo = async (token: string, negocioActivo: string) => {
    const contexto = await d.auth.$context;
    await contexto.internalAdapter.updateSession(token, { negocioActivo });
  };

  app.openapi(rutaCuenta, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    // Lo propio de una persona pasa por el portero: una cuenta eliminada o
    // suspendida no ve nada, aunque su sesión siga viva.
    const activa = await d.base.enTransaccion((tx) => d.portero.abrirPersona(tx, s.cuenta.id));
    if (!activa)
      return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    return c.json(
      {
        id: s.cuenta.id,
        nombre: s.cuenta.name,
        correo: s.cuenta.email,
        negocioActivo: s.negocioActivo,
      },
      200,
    );
  });

  app.openapi(rutaAbrirNegocio, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const pedido = c.req.valid("json");
    type Resultado = { negocioId: string } | { estado: 400 | 404 };
    const resultado: Resultado = await d.base
      .enTransaccion(async (tx): Promise<Resultado> => {
        if (!(await d.portero.abrirPersona(tx, s.cuenta.id))) return { estado: 404 };
        const [fila] = await tx.consultar<{ negocio: string }>(
          "select identidad.abrir_negocio($1, $2, $3, $4, $5, $6, $7, $8, $9) as negocio",
          [
            pedido.opId,
            pedido.nombre,
            pedido.empresa.identificadorTributario,
            pedido.empresa.paisCodigo,
            pedido.local.nombre,
            pedido.local.direccion,
            pedido.local.distrito,
            pedido.local.divisionTerritorial ?? null,
            pedido.local.zonaHoraria,
          ],
        );
        return fila ? { negocioId: fila.negocio } : { estado: 404 };
      })
      .catch((e: unknown): Resultado => {
        // CV037: el op_id es de un negocio donde la cuenta ya no es integrante
        // activa: 404, como lo ajeno. CV038: la zona horaria no existe: 400.
        const codigo = (e as { code?: unknown }).code;
        if (codigo === "CV037") return { estado: 404 };
        if (codigo === "CV038") return { estado: 400 };
        throw e;
      });
    if ("estado" in resultado)
      return resultado.estado === 400
        ? c.json(cuerpoDeProblema(400, "identidad.errores.datos_invalidos"), 400, PROBLEM_JSON)
        : c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    const { negocioId } = resultado;
    await anotarNegocioActivo(s.token, negocioId);
    return c.json({ negocioId }, 201);
  });

  app.openapi(rutaElegirNegocio, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const { negocioId } = c.req.valid("json");
    const puede = await d.base.enTransaccion((tx) =>
      d.portero.abrirNegocio(tx, s.cuenta.id, negocioId),
    );
    if (!puede)
      return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    await anotarNegocioActivo(s.token, negocioId);
    return c.json({ negocioId }, 200);
  });

  app.openapi(rutaMiNegocio, async (c) => {
    const s = await sesion(c.req.raw.headers);
    if (!s) return c.json(cuerpoDeProblema(401, "identidad.errores.sin_sesion"), 401, PROBLEM_JSON);
    const negocioActivo = s.negocioActivo;
    if (!negocioActivo)
      return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    const negocio = await d.base.enTransaccion(async (tx) => {
      if (!(await d.portero.abrirNegocio(tx, s.cuenta.id, negocioActivo))) return null;
      const [t] = await tx.consultar<{ id: string; nombre: string }>(
        "select id, nombre from nucleo.tenant where estado = 'activo'",
      );
      const [e] = await tx.consultar<{ identificador_tributario: string; pais_codigo: string }>(
        "select identificador_tributario, pais_codigo from nucleo.empresa where estado = 'activo' order by creado_en limit 1",
      );
      const locales = await tx.consultar<{
        id: string;
        nombre: string;
        direccion: string;
        distrito: string | null;
      }>(
        "select id, nombre, direccion, distrito from nucleo.establecimiento where estado = 'activo' order by creado_en, id limit 100",
      );
      if (!t || !e) return null;
      return {
        id: t.id,
        nombre: t.nombre,
        empresa: { identificadorTributario: e.identificador_tributario, paisCodigo: e.pais_codigo },
        locales,
      };
    });
    if (!negocio)
      return c.json(cuerpoDeProblema(404, "identidad.errores.no_encontrado"), 404, PROBLEM_JSON);
    return c.json(negocio, 200);
  });

  return app;
}
