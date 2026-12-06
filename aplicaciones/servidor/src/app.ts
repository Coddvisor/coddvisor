// La app del servidor: el origen revisado en todo lo que cambia algo, nada
// privado en caché, los errores como problem+json con su clave de texto, y las
// rutas de cada módulo montadas aquí.
import {
  crearAutenticacion,
  crearPortero,
  respuestaDeProblema,
  rutasDeIdentidad,
} from "@coddvisor/identidad/servidor";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import type { Conexion } from "./conexion.ts";
import type { Entorno } from "./entorno.ts";

export interface DependenciasDelServidor {
  readonly entorno: Entorno;
  readonly conexion: Conexion;
}

/** Lo único que puede guardarse en caché: lo que Talento muestra a todos. */
const PUBLICO = "/api/talento/publico";
const SIN_CAMBIOS = new Set(["GET", "HEAD", "OPTIONS"]);

export function crearApp({ entorno, conexion }: DependenciasDelServidor) {
  const auth = crearAutenticacion({
    db: conexion.autenticacion as Parameters<typeof crearAutenticacion>[0]["db"],
    origen: entorno.TALENTO_ORIGEN,
    secreto: entorno.AUTENTICACION_SECRETO,
    google: {
      clienteId: entorno.GOOGLE_CLIENTE_ID,
      clienteSecreto: entorno.GOOGLE_CLIENTE_SECRETO,
    },
  });
  const portero = crearPortero(entorno.PORTERO_LLAVE);
  const app = new OpenAPIHono();

  // Nada privado en caché (RF-TAL-01).
  app.use("*", async (c, next) => {
    await next();
    if (c.req.path.startsWith(PUBLICO)) return;
    try {
      c.res.headers.set("cache-control", "private, no-store");
    } catch {
      const copia = new Response(c.res.body, c.res);
      copia.headers.set("cache-control", "private, no-store");
      c.res = copia;
    }
  });

  // Lo que cambia algo solo llega desde Talento.
  app.use("*", async (c, next) => {
    if (!SIN_CAMBIOS.has(c.req.method) && c.req.header("origin") !== entorno.TALENTO_ORIGEN)
      return respuestaDeProblema(403, "identidad.errores.otro_origen");
    await next();
  });

  app.get("/api/salud", (c) => c.json({ ok: true }));
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
  app.route("/", rutasDeIdentidad({ auth, base: conexion, portero }));

  app.notFound(() => respuestaDeProblema(404, "identidad.errores.no_encontrado"));
  // Un error de quien pide (un cuerpo que no es JSON, por ejemplo) es 400, no
  // un error del servidor: no cuenta en las alarmas de 5xx.
  app.onError((e) => {
    if (e instanceof HTTPException && e.status >= 400 && e.status < 500)
      return respuestaDeProblema(400, "identidad.errores.datos_invalidos");
    return respuestaDeProblema(500, "identidad.errores.algo_fallo");
  });
  return app;
}
