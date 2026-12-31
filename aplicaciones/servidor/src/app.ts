// La app del servidor: el origen revisado en todo lo que cambia algo, nada
// privado en caché, los errores como problem+json con su clave de texto, y las
// rutas de cada módulo montadas aquí.

import { type Correo, crearCorreo } from "@coddvisor/correo";
import type { ConsultasPorPais } from "@coddvisor/empleo/contratos";
import {
  crearFrenoPorIp,
  dejarLoLeido,
  type FrenoPorIp,
  falloAlCambiarDeLado,
  ladoDeLaCuenta,
  rutasDeEmpleo,
} from "@coddvisor/empleo/servidor";
import type { ReglasDeIdentificadorPorPais } from "@coddvisor/identidad/contratos";
import { esDePersonaNatural, revisarIdentificador } from "@coddvisor/identidad/dominio";
import {
  atenderLaEntrada,
  crearAutenticacion,
  crearPortero,
  type EntradaDeLaAplicacion,
  exigirLaPestana,
  LIBRES_DE_IDENTIDAD,
  lectorConSuNegocio,
  lectorDeSesion,
  respuestaDeProblema,
  rutasDeIdentidad,
  rutasDeLaEntrada,
  rutasDelEquipo,
  rutasDeNegocios,
  SIN_VUELTA_ATRAS_EN_IDENTIDAD,
} from "@coddvisor/identidad/servidor";
import { OpenAPIHono } from "@hono/zod-openapi";
import { alFallar, SIN_CACHE } from "./al-fallar.ts";
import type { Conexion } from "./conexion.ts";
import { consultasPorPais } from "./consultas.ts";
import { correosDelEquipo } from "./correo-de-la-invitacion.ts";
import { cartaDelCodigo } from "./correo-del-codigo.ts";
import type { Entorno } from "./entorno.ts";
import { identificadoresPorPais } from "./identificadores.ts";
import {
  DE_LA_PERSONA_CON_SU_CUENTA,
  DE_LA_PERSONA_EN_TALENTO,
  entradaDeTalento,
  LIBRES_DE_TALENTO,
  SIN_VUELTA_ATRAS_EN_TALENTO,
} from "./talento.ts";
import { topeDelCuerpo } from "./tope-del-cuerpo.ts";

export interface DependenciasDelServidor {
  readonly entorno: Entorno;
  readonly conexion: Conexion;
  /** El origen, la cookie, el regreso y los orígenes de confianza que se pasan a identidad. Si falta, los de Talento. */
  readonly aplicacion?: EntradaDeLaAplicacion;
  /**
   * La consulta del identificador tributario de cada país (el puerto de
   * paquetes/paises). Un país sin consulta no publica: responde que la
   * consulta no está disponible. Si falta, las de verdad (consultas.ts): hoy
   * la del Perú, con el padrón de la SUNAT. Las pruebas pasan la falsa.
   */
  readonly consultas?: ConsultasPorPais;
  /**
   * La regla del identificador tributario de cada país (identificadores.ts, R29):
   * abrir un negocio la pasa antes de tocar la base. Un país sin regla no abre
   * negocios. Si falta, las de verdad: hoy la del RUC del Perú.
   */
  readonly identificadores?: ReglasDeIdentificadorPorPais;
  /** El reloj del segundo paso, para las pruebas. */
  readonly ahora?: () => number;
  /**
   * Por dónde salen los códigos para entrar (RF-TAL-55). Si falta, Resend con la llave
   * del entorno; sin llave, está apagado. Las pruebas pasan el falso.
   */
  readonly correo?: Correo;
  /** El freno por IP de los reportes. Si falta, uno con el tope del entorno. */
  readonly frenoDeReportes?: FrenoPorIp;
  /** El freno por IP de las visitas. Si falta, uno con el tope del entorno. */
  readonly frenoDeVisitas?: FrenoPorIp;
}

/**
 * El cuerpo más largo que lee el servidor, en bytes (64 KB). El pedido más
 * largo de hoy es un aviso con sus veinte opciones: unos 12 KB en el peor caso,
 * y menos de 16 KB aunque cada letra viaje escapada. Lo que pasa de aquí no se
 * lee: sale 413 (revisión de seguridad del 22-dic-2026). El Worker de Talento
 * corta en el mismo largo, y una prueba de la raíz los mantiene iguales
 * (herramientas/repartidor-de-talento.test.ts). Una ruta que necesite más (la
 * Ficha RUC en PDF de R14, en pausa) cambia este tope con ella.
 */
export const LARGO_MAXIMO_DEL_CUERPO = 65_536;

/** Lo único que puede guardarse en caché: lo que Talento muestra a todos. */
const PUBLICO = "/api/talento/publico";
const SIN_CAMBIOS = new Set(["GET", "HEAD", "OPTIONS"]);

export function crearApp({
  entorno,
  conexion,
  aplicacion = entradaDeTalento(entorno),
  consultas = consultasPorPais(conexion),
  identificadores = identificadoresPorPais(),
  ahora,
  correo = crearCorreo({
    llave: entorno.CORREO_DE_CODIGOS_LLAVE,
    remitente: entorno.CORREO_DE_CODIGOS_REMITENTE,
  }),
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
    codigo: {
      correo,
      carta: (codigo, minutos) => cartaDelCodigo(aplicacion.origen, codigo, minutos),
      cabeceraDeLaIp: entorno.CABECERA_DE_LA_IP,
      ...(ahora ? { ahora } : {}),
    },
  });
  const portero = crearPortero(entorno.PORTERO_LLAVE);
  const app = new OpenAPIHono();

  // Nada privado en caché (RF-TAL-01). De lo público, solo lo que salió bien:
  // un error que una ruta pública devuelve (ese aviso ya no existe) tampoco se
  // guarda en el camino (EX-04). Este intermediario corre después de alFallar,
  // así que cubre lo lanzado y lo devuelto.
  app.use("*", async (c, next) => {
    await next();
    if (c.req.path.startsWith(PUBLICO) && c.res.status < 400) return;
    try {
      c.res.headers.set("cache-control", SIN_CACHE);
    } catch {
      const copia = new Response(c.res.body, c.res);
      copia.headers.set("cache-control", SIN_CACHE);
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

  // Ningún cuerpo se lee más allá del tope (tope-del-cuerpo.ts). Va después
  // del origen, que no lee el cuerpo.
  app.use("*", topeDelCuerpo(LARGO_MAXIMO_DEL_CUERPO));

  // La persona y el negocio de la pestaña, si los dice (R24, decisión 4). Va
  // después del tope del cuerpo, que a veces cambia el pedido por otro: la
  // sesión que lee aquí es la misma que usa la ruta. Lo que no se deshace la
  // exige siempre (R21). Lo de la persona va con lo
  // libre: tampoco compara quién es, salvo escribirle a Coddvisor.
  const sesion = lectorDeSesion(auth);
  const sesionConNegocio = lectorConSuNegocio({ base: conexion, portero, leer: sesion });
  app.use(
    "*",
    exigirLaPestana({
      sesion: sesionConNegocio,
      libres: [...LIBRES_DE_IDENTIDAD, ...LIBRES_DE_TALENTO, ...DE_LA_PERSONA_EN_TALENTO],
      deLaPersona: DE_LA_PERSONA_CON_SU_CUENTA,
      soloSiLaDice: true,
      siempre: [...SIN_VUELTA_ATRAS_EN_IDENTIDAD, ...SIN_VUELTA_ATRAS_EN_TALENTO],
    }),
  );

  app.get("/api/salud", (c) => c.json({ ok: true }));
  app.on(["GET", "POST"], "/api/auth/*", atenderLaEntrada(auth));
  app.route("/", rutasDeLaEntrada({ auth }));
  app.route(
    "/",
    rutasDeIdentidad({
      auth,
      base: conexion,
      portero,
      identificadores,
      origen: aplicacion.origen,
      // Talento no tiene pantalla para elegir negocio (RF-TAL-02).
      entraASuUnicoNegocio: true,
      dejaNegocios: true,
      ladoDeLaCuenta,
      antesDeAceptar: dejarLoLeido,
      falloDeLaAplicacion: falloAlCambiarDeLado,
      segundoPaso: {
        llave: entorno.SEGUNDO_PASO_LLAVE,
        emisor: aplicacion.nombreParaLaAppDeCodigos,
        cierraLaSesionEquivocada: true,
        ...(ahora ? { ahora } : {}),
      },
    }),
  );
  // El equipo de Coddvisor, desde su panel (R44).
  app.route(
    "/",
    rutasDelEquipo({
      base: conexion,
      portero,
      sesion,
      origen: aplicacion.origen,
      segundoPaso: {
        llave: entorno.SEGUNDO_PASO_LLAVE,
        cierraLaSesionEquivocada: true,
        ...(ahora ? { ahora } : {}),
      },
      correoEncendido: correosDelEquipo(entorno).correo.encendido,
      freno: crearFrenoPorIp(entorno.INVITACIONES_POR_IP_POR_HORA),
      cabeceraDeLaIp: entorno.CABECERA_DE_LA_IP,
    }),
  );
  // La lista para elegir en qué negocio entrar (R24).
  app.route("/", rutasDeNegocios({ base: conexion, portero, sesion }));
  app.route(
    "/",
    rutasDeEmpleo({
      base: conexion,
      portero,
      sesion,
      sesionConNegocio,
      consultas,
      revisarIdentificador: (pais, escrito) => revisarIdentificador(identificadores, pais, escrito),
      esDePersonaNatural: (pais, identificador) =>
        esDePersonaNatural(identificadores, pais, identificador),
      origenDeLaWeb: aplicacion.origen,
      frenoDeReportes,
      cabeceraDeLaIp: entorno.CABECERA_DE_LA_IP,
      frenoDeVisitas,
      visitas: { origen: aplicacion.origen, pais: entorno.TALENTO_PAIS },
    }),
  );

  app.notFound(() => respuestaDeProblema(404, "identidad.errores.no_encontrado"));
  app.onError(alFallar);
  return app;
}
