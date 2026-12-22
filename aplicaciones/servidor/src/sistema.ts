// El servidor del sistema: la gestión del negocio, en app.coddvisor.com (plan
// de «Entrar con Google», «El servidor del sistema»). Usa la misma identidad que
// Talento, con su propia entrada, su cookie y sus llaves con nombre propio. Aquí
// entra solo quien trabaja en un negocio que tiene el sistema (RF-NEG-01): un
// negocio no se abre desde aquí (nace con la invitación) y no hay rutas de
// empleo. Lo que es de un negocio pide la persona y el negocio de la pestaña
// (RNF-SEG-01). Lo publica «La web se publica sola».
import {
  crearAutenticacion,
  crearPortero,
  DE_LA_PERSONA_EN_IDENTIDAD,
  type EntradaDeLaAplicacion,
  exigirLaPestana,
  LIBRES_DE_IDENTIDAD,
  lectorDeSesion,
  respuestaDeProblema,
  rutasDeIdentidad,
  rutasDeLaSesion,
  rutasDeModulos,
} from "@coddvisor/identidad/servidor";
import { rutasDeTesoreria } from "@coddvisor/tesoreria/servidor";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { bodyLimit } from "hono/body-limit";
import { alFallar } from "./al-fallar.ts";
import type { Conexion } from "./conexion.ts";
import type { EntornoDelSistema } from "./entorno.ts";
import { darLoDeFabrica } from "./gestion.ts";

/** El sistema en el catálogo control.sistema_del_equipo: el de su llave y sus sesiones. */
export const SISTEMA = "sistema";

/** La cookie de la sesión del sistema. El prefijo __Host- obliga a Secure, Path=/ y ningún Domain. */
export const COOKIE_DEL_SISTEMA = "__Host-coddvisor-gestion";

/**
 * Cuántos días dura la cookie: lo más que guarda un navegador, para que nunca
 * se borre antes que la sesión. La sesión la cierra la base, con los tiempos
 * de su catálogo; la cookie no los copia.
 */
const DIAS_DE_LA_COOKIE = 400;

/**
 * El cuerpo más largo que lee el servidor del sistema, en bytes (512 KB). El
 * pedido más largo de hoy es ordenar los medios de cobro con todos los
 * identificadores que admite su contrato (OrdenarMedios, 10 000): 390 130 bytes
 * con la versión más larga, unos 381 KB. Los demás no pasan de 13 KB, aunque
 * cada letra viaje escapada. 512 KB le deja un tercio de holgura. No cabe en el
 * tope de Talento (LARGO_MAXIMO_DEL_CUERPO, 64 KB, en app.ts): por eso el
 * sistema tiene el suyo. Lo que pasa de aquí no se lee: sale 413 (revisión
 * independiente de la solicitud 634, 22-dic-2026). El Worker corta /api del
 * panel en el mismo largo, y una prueba de la raíz los mantiene iguales
 * (herramientas/repartidor-de-talento.test.ts). Una ruta o un contrato que
 * necesite más cambia este tope con él.
 */
export const LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA = 524_288;

/** Cómo monta identidad el sistema: su origen, su cookie, su sistema y lo que pide al entrar. */
export function entradaDelSistema(
  entorno: Pick<EntornoDelSistema, "GESTION_ORIGEN" | "GESTION_ORIGENES_DE_CONFIANZA">,
): EntradaDeLaAplicacion {
  const origen = entorno.GESTION_ORIGEN;
  return {
    origen,
    origenesDeConfianza: [
      origen,
      ...(entorno.GESTION_ORIGENES_DE_CONFIANZA ?? []).filter((o) => o !== origen),
    ],
    cookie: { nombre: COOKIE_DEL_SISTEMA, prefijo: "coddvisor-gestion" },
    urlDeError: `${origen}/entrar`,
    nombreParaLaAppDeCodigos: "Coddvisor",
    sistema: SISTEMA,
    pideAcceso: true,
    renuevaLaSesion: false,
    diasDeLaCookie: DIAS_DE_LA_COOKIE,
    eligeLaCuenta: true,
    cancelarSinError: true,
  };
}

/**
 * Frena el arranque si la llave del portero no es una vigente del sistema: con
 * la de Talento, el portero no exigiría el acceso del negocio.
 */
export async function revisarLaLlaveDelSistema(conexion: Conexion, llave: string): Promise<void> {
  const sistema = await conexion
    .enTransaccion(async (tx) => {
      const [f] = await tx.consultar<{ s: string }>("select portero.sistema_de_la_llave($1) as s", [
        llave,
      ]);
      return f?.s ?? null;
    })
    .catch((e: unknown) => {
      if ((e as { code?: unknown }).code === "CV035") return null;
      throw e;
    });
  if (sistema !== SISTEMA)
    throw new Error(
      sistema === null
        ? "El servidor del sistema no arranca: GESTION_PORTERO_LLAVE no es una llave vigente del portero"
        : "El servidor del sistema no arranca: GESTION_PORTERO_LLAVE es la llave de otro sistema",
    );
}

export interface DependenciasDelSistema {
  readonly entorno: EntornoDelSistema;
  readonly conexion: Conexion;
  /** El reloj del segundo paso y de las llaves de los borradores, para las pruebas. */
  readonly ahora?: () => number;
}

const SIN_CAMBIOS = new Set(["GET", "HEAD", "OPTIONS"]);

const Entrada = z
  .object({
    /** A dónde lleva «Pedir acceso»: la sección de contacto del sitio o el correo del equipo. */
    pedirAcceso: z.string(),
  })
  .openapi("EntradaDelSistema");

const rutaEntrada = createRoute({
  method: "get",
  path: "/api/entrada",
  responses: {
    200: {
      content: { "application/json": { schema: Entrada } },
      description: "Lo que la entrada muestra sin sesión",
    },
  },
});

/** Las rutas que no son de un negocio, además de las de identidad. */
const LIBRES_DEL_SISTEMA = [
  { metodo: "GET", camino: /^\/api\/salud$/ },
  { metodo: "GET", camino: /^\/api\/entrada$/ },
] as const;

export function crearAppDelSistema({ entorno, conexion, ahora }: DependenciasDelSistema) {
  const aplicacion = entradaDelSistema(entorno);
  const auth = crearAutenticacion({
    db: conexion.autenticacion as Parameters<typeof crearAutenticacion>[0]["db"],
    aplicacion,
    secreto: entorno.GESTION_AUTENTICACION_SECRETO,
    google: {
      clienteId: entorno.GOOGLE_CLIENTE_ID,
      clienteSecreto: entorno.GOOGLE_CLIENTE_SECRETO,
    },
  });
  const portero = crearPortero(entorno.GESTION_PORTERO_LLAVE);
  const sesion = lectorDeSesion(auth);
  const app = new OpenAPIHono();

  // Nada en caché: aquí todo es privado.
  app.use("*", async (c, next) => {
    await next();
    try {
      c.res.headers.set("cache-control", "private, no-store");
    } catch {
      const copia = new Response(c.res.body, c.res);
      copia.headers.set("cache-control", "private, no-store");
      c.res = copia;
    }
  });

  // Lo que cambia algo solo llega desde un origen de confianza del sistema.
  const deConfianza = new Set(aplicacion.origenesDeConfianza);
  app.use("*", async (c, next) => {
    if (!SIN_CAMBIOS.has(c.req.method) && !deConfianza.has(c.req.header("origin") ?? ""))
      return respuestaDeProblema(403, "identidad.errores.otro_origen_del_sistema");
    await next();
  });

  // Ningún cuerpo se lee más allá del tope, tampoco en las rutas de Better
  // Auth: con su largo declarado de más ni se empieza a leer, y sin él se deja
  // de leer apenas pasa. Va después del origen, que no lee el cuerpo, y antes
  // de la pestaña, que pregunta a la base por la sesión.
  app.use(
    "*",
    bodyLimit({
      maxSize: LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA,
      onError: () => respuestaDeProblema(413, "identidad.errores.datos_invalidos"),
    }),
  );

  // La persona y el negocio de la pestaña (decisión 5).
  app.use(
    "*",
    exigirLaPestana({
      sesion,
      libres: [...LIBRES_DE_IDENTIDAD, ...LIBRES_DEL_SISTEMA],
      deLaPersona: DE_LA_PERSONA_EN_IDENTIDAD,
    }),
  );

  app.get("/api/salud", (c) => c.json({ ok: true }));
  app.openapi(rutaEntrada, (c) => c.json({ pedirAcceso: entorno.GESTION_PEDIR_ACCESO }, 200));
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
  app.route(
    "/",
    rutasDeIdentidad({
      auth,
      base: conexion,
      portero,
      origen: aplicacion.origen,
      alEntrarAlNegocio: darLoDeFabrica,
      abreNegocios: false,
      segundoPaso: {
        llave: entorno.SEGUNDO_PASO_LLAVE,
        emisor: aplicacion.nombreParaLaAppDeCodigos,
        ...(ahora ? { ahora } : {}),
      },
    }),
  );
  app.route(
    "/",
    rutasDeLaSesion({
      base: conexion,
      portero,
      sesion,
      secretoDeBorradores: entorno.GESTION_BORRADORES_SECRETO,
      ...(ahora ? { ahora } : {}),
    }),
  );
  app.route("/", rutasDeModulos({ base: conexion, portero, sesion }));
  app.route("/", rutasDeTesoreria({ base: conexion, portero, sesion }));

  app.notFound(() => respuestaDeProblema(404, "identidad.errores.no_encontrado"));
  app.onError(alFallar);
  return app;
}
