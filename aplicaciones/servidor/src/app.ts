// La app del servidor: el origen revisado en todo lo que cambia algo, nada
// privado en caché, los errores como problem+json con su clave de texto, y las
// rutas de cada módulo montadas aquí.

import type { ConsultasPorPais } from "@coddvisor/empleo/contratos";
import { crearFrenoPorIp, type FrenoPorIp, rutasDeEmpleo } from "@coddvisor/empleo/servidor";
import {
  crearAutenticacion,
  crearPortero,
  type EntradaDeLaAplicacion,
  lectorDeSesion,
  respuestaDeProblema,
  rutasDeIdentidad,
  rutasDeModulos,
} from "@coddvisor/identidad/servidor";
import { rutasDeTesoreria } from "@coddvisor/tesoreria/servidor";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import type { Conexion } from "./conexion.ts";
import type { Entorno } from "./entorno.ts";
import { darLoDeFabrica } from "./gestion.ts";
import { entradaDeTalento } from "./talento.ts";

export interface DependenciasDelServidor {
  readonly entorno: Entorno;
  readonly conexion: Conexion;
  /** El origen, la cookie, el regreso y los orígenes de confianza que se pasan a identidad. Si falta, los de Talento. */
  readonly aplicacion?: EntradaDeLaAplicacion;
  /**
   * La consulta del identificador tributario de cada país (el puerto de
   * paquetes/paises). Un país sin consulta no publica: responde que la
   * consulta no está disponible. Hoy ningún país tiene una consulta real
   * contratada; las pruebas pasan la falsa.
   */
  readonly consultas?: ConsultasPorPais;
  /**
   * Verdadero en la entrada del sistema de gestión: suma las rutas de los medios
   * de cobro y de los módulos, y un negocio recibe los suyos al entrar a él. Si
   * falta, la app es la de Talento, que no los usa.
   */
  readonly gestion?: boolean;
  /** El reloj del segundo paso, para las pruebas. */
  readonly ahora?: () => number;
  /** El freno por IP de los reportes. Si falta, uno con el tope del entorno. */
  readonly frenoDeReportes?: FrenoPorIp;
  /** El freno por IP de las visitas. Si falta, uno con el tope del entorno. */
  readonly frenoDeVisitas?: FrenoPorIp;
}

/** Lo único que puede guardarse en caché: lo que Talento muestra a todos. */
const PUBLICO = "/api/talento/publico";
const SIN_CAMBIOS = new Set(["GET", "HEAD", "OPTIONS"]);

export function crearApp({
  entorno,
  conexion,
  aplicacion = entradaDeTalento(entorno),
  consultas = {},
  gestion = false,
  ahora,
  frenoDeReportes = crearFrenoPorIp(entorno.REPORTES_POR_IP_POR_HORA),
  frenoDeVisitas = crearFrenoPorIp(entorno.VISITAS_POR_IP_POR_HORA),
}: DependenciasDelServidor) {
  const auth = crearAutenticacion({
    db: conexion.autenticacion as Parameters<typeof crearAutenticacion>[0]["db"],
    aplicacion,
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

  // Lo que cambia algo solo llega desde un origen de confianza de la aplicación.
  const deConfianza = new Set(aplicacion.origenesDeConfianza);
  app.use("*", async (c, next) => {
    if (!SIN_CAMBIOS.has(c.req.method) && !deConfianza.has(c.req.header("origin") ?? ""))
      return respuestaDeProblema(403, "identidad.errores.otro_origen");
    await next();
  });

  app.get("/api/salud", (c) => c.json({ ok: true }));
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
  app.route(
    "/",
    rutasDeIdentidad({
      auth,
      base: conexion,
      portero,
      origen: aplicacion.origen,
      ...(gestion ? { alEntrarAlNegocio: darLoDeFabrica } : {}),
      segundoPaso: {
        llave: entorno.SEGUNDO_PASO_LLAVE,
        emisor: aplicacion.nombreParaLaAppDeCodigos,
        ...(ahora ? { ahora } : {}),
      },
    }),
  );
  const sesion = lectorDeSesion(auth);
  app.route(
    "/",
    rutasDeEmpleo({
      base: conexion,
      portero,
      sesion,
      consultas,
      frenoDeReportes,
      cabeceraDeLaIp: entorno.CABECERA_DE_LA_IP,
      frenoDeVisitas,
      visitas: { origen: aplicacion.origen, pais: entorno.TALENTO_PAIS },
    }),
  );

  if (gestion) {
    app.route("/", rutasDeModulos({ base: conexion, portero, sesion }));
    app.route("/", rutasDeTesoreria({ base: conexion, portero, sesion }));
  }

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
