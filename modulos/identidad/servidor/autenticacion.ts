// Better Auth 1.7.30 solo para entrar (identidad.md, «Entrar»): con Google y, donde
// la aplicación lo pide, con el correo y un código (entrar-con-codigo.ts);
// tablas en español en control, ids UUIDv7, sin unir cuentas por correo, sin
// guardar los tokens de Google, la sesión resumida, nada se borra y el gancho
// del alta dentro de la misma transacción en que nace la cuenta. La membresía,
// los roles y los permisos no son de Better Auth: son de identidad.
import { getCurrentAdapter } from "@better-auth/core/context";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { parseCookies } from "better-auth/cookies";
import { type SQL, sql } from "drizzle-orm";
import { esquema } from "../base/esquema.ts";
import type { EntradaConCorreo } from "../contratos/codigo.ts";
import { puedeDarseDeAlta } from "../dominio/alta.ts";
import { type Consultar, enUnPedido, envolver, type Transaccion } from "./adaptador.ts";
import {
  type EnUnaTransaccion,
  entrarConCodigo,
  type OpcionesDelCodigo,
  RUTAS_QUE_ENTRAN_CON_CODIGO,
} from "./entrar-con-codigo.ts";
import { ESPERA_POR_UN_CANDADO } from "./portero.ts";
import { PREFIJO_DEL_REGISTRO, registroSinDatos } from "./registro.ts";
import { sumarGoogleAlVolver } from "./sumar-google.ts";

/**
 * Lo que pone la aplicación que monta identidad: identidad no sabe de Talento
 * ni del sistema de gestión. Cada aplicación pasa su origen, su cookie y
 * adónde vuelve un error, y el sistema de gestión usa la misma identidad sin
 * tocar este código.
 */
export interface EntradaDeLaAplicacion {
  /** El origen donde la aplicación sirve /api/auth, como https://app.example. */
  readonly origen: string;
  /** Los orígenes desde donde se aceptan cambios. Incluye el propio origen. */
  readonly origenesDeConfianza: readonly string[];
  /**
   * La cookie de la sesión. Su nombre lleva el prefijo __Host-, que obliga al
   * navegador a Secure, Path=/ y ningún Domain. El prefijo va en las demás
   * cookies de Better Auth; la de la entrada lleva además __Host- (R32).
   */
  readonly cookie: { readonly nombre: string; readonly prefijo: string };
  /**
   * Adónde vuelve un error de la entrada, con su código en ?error=, si quien
   * empezó a entrar no dijo otra ruta (la web siempre la dice) o si no se puede
   * leer cuál dijo.
   */
  readonly urlDeError: string;
  /** El nombre con que la app de códigos del equipo muestra esta aplicación. */
  readonly nombreParaLaAppDeCodigos: string;
  /**
   * El sistema de la aplicación, como lo nombra control.sistema_del_equipo:
   * sus sesiones son de él y no ve las de otro (servidor/adaptador.ts, punto
   * 6). Obligatorio: una aplicación que no lo dijera vería las sesiones de
   * todas.
   */
  readonly sistema: string;
  /**
   * Verdadero si en la aplicación entra solo quien trabaja en un negocio que
   * tiene su sistema (RF-NEG-01): ninguna cuenta nace aquí, y la sesión nace
   * solo si identidad.entrada_al_sistema dice que entra. Si no, vuelve a la
   * entrada con ?error=sin_acceso o ?error=sin_negocio. Si falta, falso.
   */
  readonly pideAcceso?: boolean;
  /**
   * Falso si Better Auth no alarga la sesión sola: la alarga el uso que anotan
   * las puertas de identidad (RF-NEG-13). Si falta, verdadero.
   */
  readonly renuevaLaSesion?: boolean;
  /** Cuántos días dura la cookie de la sesión. Si falta, los de Better Auth. */
  readonly diasDeLaCookie?: number;
  /** Verdadero si Google siempre pide elegir la cuenta. Si falta, falso. */
  readonly eligeLaCuenta?: boolean;
  /** Verdadero si cancelar en Google vuelve adonde iba, sin el error. Si falta, falso. */
  readonly cancelarSinError?: boolean;
}

export interface OpcionesDeAutenticacion {
  /** Drizzle sobre la conexión que corre con el rol coddvisor_autenticacion. */
  readonly db: Parameters<typeof drizzleAdapter>[0];
  /** El origen, la cookie y el regreso de la aplicación que monta identidad. */
  readonly aplicacion: EntradaDeLaAplicacion;
  /** El secreto con que Better Auth firma: del entorno, nunca del repositorio. */
  readonly secreto: string;
  readonly google: { readonly clienteId: string; readonly clienteSecreto: string };
  /**
   * Entrar con el correo y un código (RF-TAL-55). Si falta, la aplicación no tiene
   * esas rutas: hoy, solo Talento las tiene, y en su base están sus puertas.
   */
  readonly codigo?: OpcionesDelCodigo;
  /** Solo para la prueba que muestra por qué hace falta el adaptador envuelto. */
  readonly envolverAdaptador?: boolean;
}

/** UUIDv7 (RFC 9562): 48 bits de milisegundos, versión 7 y variante 10. */
export function uuidv7(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const ms = BigInt(Date.now());
  for (let i = 0; i < 6; i++) b[i] = Number((ms >> BigInt(8 * (5 - i))) & 0xffn);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const estado = {
  estado: { type: "string", required: false, input: false, defaultValue: "activo" },
} as const;
const tiempos = { createdAt: "creadoEn", updatedAt: "actualizadoEn" } as const;

/** Frena al montar una entrada que dejaría la cookie o el regreso abiertos. */
function revisarEntrada(a: EntradaDeLaAplicacion): void {
  if (!a.cookie.nombre.startsWith("__Host-"))
    throw new Error("identidad: la cookie de la sesión tiene que empezar por __Host-");
  if (a.cookie.prefijo === "" || a.cookie.prefijo.startsWith("__"))
    throw new Error("identidad: el prefijo de las cookies no puede estar vacío ni empezar por __");
  if (!a.origenesDeConfianza.includes(a.origen))
    throw new Error(
      "identidad: el origen de la aplicación tiene que estar entre sus orígenes de confianza",
    );
  if (!a.origenesDeConfianza.includes(new URL(a.urlDeError).origin))
    throw new Error("identidad: la dirección de error tiene que ser de un origen de confianza");
  if (!/^[a-z][a-z_]*$/.test(a.sistema))
    throw new Error("identidad: el sistema de la aplicación es un código del catálogo de sistemas");
  if (
    a.diasDeLaCookie !== undefined &&
    !(Number.isInteger(a.diasDeLaCookie) && a.diasDeLaCookie > 0)
  )
    throw new Error("identidad: los días de la cookie son un número entero mayor que cero");
}

/**
 * Los errores de una vuelta de Google que no viene de una entrada empezada
 * aquí, o cuya cookie no se puede abrir (state_invalid: el secreto cambió a
 * mitad de entrar, o la cookie llegó alterada).
 */
const SIN_ENTRADA = new Set([
  "state_not_found",
  "state_mismatch",
  "state_invalid",
  "please_restart_the_process",
]);

/** Lo que Better Auth agrega al final de la consulta del regreso al cancelar. */
const LO_QUE_AGREGA_CANCELAR = /[?&]error=access_denied(?:&error_description=[^&#]*)?(?=#|$)/;

/**
 * Cómo nace la sesión, por la ruta que la crea: la vuelta de Google es la única
 * que dice google. Lo que no se reconoce queda sin decir, y una sesión así no
 * abre el panel del equipo (RF-TAL-55; plan de R47, decisión 5).
 */
function comoSeEntro(ctx: unknown): "google" | "codigo" | null {
  const pedido = ctx as { path?: string; params?: { id?: string } } | null;
  if (pedido?.path === "/callback/:id" && pedido.params?.id === "google") return "google";
  return RUTAS_QUE_ENTRAN_CON_CODIGO.has(pedido?.path ?? "") ? "codigo" : null;
}

/** Lo que responde identidad.entrada_al_sistema. */
type Entrada = "entra" | "sin_acceso" | "sin_negocio";

/** Las filas de una consulta de Drizzle, sea cual sea el controlador. */
function filasDe<T>(resultado: unknown): T[] {
  if (Array.isArray(resultado)) return resultado as T[];
  return ((resultado as { rows?: T[] } | null)?.rows ?? []) as T[];
}

export function crearAutenticacion(o: OpcionesDeAutenticacion) {
  revisarEntrada(o.aplicacion);
  const configuracion = { provider: "pg", schema: esquema } as const;
  const adaptadorDrizzle = drizzleAdapter(o.db, { ...configuracion, transaction: true });
  type Opciones = Parameters<typeof adaptadorDrizzle>[0];
  // Cada transacción de Better Auth, con su adaptador y su candado: así crear
  // la cuenta se puede repetir (servidor/adaptador.ts, punto 5).
  const consultarCon =
    (tx: typeof o.db): Consultar =>
    async <F>(consulta: SQL) =>
      filasDe<F>(await tx.execute(consulta));
  const transaccion =
    (opciones: Opciones): Transaccion =>
    (cb) =>
      o.db.transaction(async (tx: typeof o.db) => {
        await tx.execute(sql.raw(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`));
        return await cb(
          drizzleAdapter(tx, { ...configuracion, transaction: false })(opciones),
          async (clave) => {
            await tx.execute(
              sql`select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(${clave}, 0))`,
            );
          },
          consultarCon(tx),
        );
      });
  const sistema = o.aplicacion.sistema;
  const database =
    o.envolverAdaptador === false
      ? adaptadorDrizzle
      : (opciones: Opciones) =>
          envolver(adaptadorDrizzle(opciones), transaccion(opciones), undefined, sistema);

  /** Si la cuenta entra hoy al sistema de la aplicación (decisión 4). */
  const entradaAlSistema = async (cuenta: string): Promise<Entrada> => {
    const [fila] = filasDe<{ entrada: Entrada }>(
      await o.db.execute(
        sql`select identidad.entrada_al_sistema(${cuenta}::uuid, ${sistema}) as entrada`,
      ),
    );
    return fila?.entrada ?? "sin_acceso";
  };
  const a = o.aplicacion;
  const enTransaccion: EnUnaTransaccion = (fn) =>
    o.db.transaction(async (tx: typeof o.db) => {
      await tx.execute(sql.raw(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`));
      return await fn(consultarCon(tx));
    });
  const conCodigo =
    o.codigo &&
    entrarConCodigo({
      ...o.codigo,
      secreto: o.secreto,
      prefijoDeLasCookies: a.cookie.prefijo,
      enTransaccion,
    });
  const cookieDeLaEntrada = `__Host-${a.cookie.prefijo}.oauth_state`;

  const auth = betterAuth({
    baseURL: o.aplicacion.origen,
    secret: o.secreto,
    trustedOrigins: [...o.aplicacion.origenesDeConfianza],
    database,
    emailAndPassword: { enabled: false },
    // Rutas de Better Auth que no existen aquí: responden 404 (RF-TAL-01).
    // - /update-user: el nombre y la foto de la cuenta vienen de Google al
    //   entrar, y los leen las listas de integrantes, el panel del equipo y lo
    //   anotado. Ninguna pantalla los edita.
    // - /link-social: unir otra cuenta de Google. Ninguna pantalla la usa, y
    //   abierta dejaba una verificación de entrada que no se borraba (R32).
    disabledPaths: ["/update-user", "/link-social"],
    // Un error de la entrada vuelve a la pantalla de entrar de la aplicación,
    // con su código. Un fallo que no es de la entrada (la base que no
    // responde) sigue hasta la app, que responde sin anotar nada: Better Auth
    // y better-call anotarían el error entero, con los datos de la consulta
    // (registro.ts).
    onAPIError: { errorURL: o.aplicacion.urlDeError, throw: true },
    logger: { log: registroSinDatos },
    advanced: {
      // La revisión del esquema de Better Auth pide columnas para los tokens,
      // que control.proveedor_cuenta no tiene a propósito. El esquema lo
      // revisan nuestras pruebas.
      database: { generateId: () => uuidv7(), validateSchema: false },
      // La IP no va en la sesión: va en identidad.entrada_red, con plazo.
      ipAddress: { disableIpTracking: true },
      // Sin el prefijo __Secure- de Better Auth: la cookie lleva su propio
      // nombre __Host-, que exige Secure, Path=/ y ningún Domain.
      // Better Auth apaga la revisión del origen y del regreso cuando corre en
      // pruebas (isTest). Aquí va encendida siempre, para que las pruebas
      // prueben lo mismo que corre en producción.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      useSecureCookies: false,
      cookiePrefix: o.aplicacion.cookie.prefijo,
      cookies: {
        session_token: { name: o.aplicacion.cookie.nombre },
        // La de la entrada (storeStateStrategy, abajo): es lo único que ata la
        // vuelta de Google al navegador que empezó, y con __Host- ninguna otra
        // dirección del dominio puede poner una con ese nombre.
        oauth_state: { name: cookieDeLaEntrada },
      },
      defaultCookieAttributes: { secure: true, httpOnly: true, sameSite: "lax", path: "/" },
    },
    telemetry: { enabled: false },
    user: {
      modelName: "cuenta",
      fields: {
        name: "nombre",
        email: "correo",
        emailVerified: "correoVerificado",
        image: "imagen",
        ...tiempos,
      },
      additionalFields: estado,
      deleteUser: { enabled: false },
      changeEmail: { enabled: false },
    },
    session: {
      modelName: "sesion",
      ...(a.diasDeLaCookie ? { expiresIn: a.diasDeLaCookie * 24 * 60 * 60 } : {}),
      // Sin renovar: la alarga el uso (RF-NEG-13). Nunca en la cookie: una sesión
      // acortada o cerrada en la base deja de valer en el pedido siguiente.
      disableSessionRefresh: a.renuevaLaSesion === false,
      cookieCache: { enabled: false },
      fields: {
        userId: "cuentaId",
        token: "tokenResumido",
        expiresAt: "venceEn",
        ipAddress: "direccionIp",
        userAgent: "agente",
        ...tiempos,
      },
      additionalFields: {
        ...estado,
        negocioActivo: { type: "string", required: false, input: false },
        // Lo pone el adaptador con el sistema de la aplicación; nadie lo cambia.
        sistemaCodigo: { type: "string", required: false, input: false },
        // Lo pone el gancho de la sesión, según por dónde se entró (comoSeEntro).
        entroCon: { type: "string", required: false, input: false },
      },
    },
    account: {
      modelName: "proveedorCuenta",
      fields: {
        userId: "cuentaId",
        providerId: "proveedor",
        accountId: "idEnProveedor",
        scope: "alcance",
        ...tiempos,
      },
      additionalFields: estado,
      // Unir cuentas por correo, apagado: el mismo correo con otro
      // identificador de Google vuelve con account_not_linked.
      accountLinking: { enabled: false },
      updateAccountOnSignIn: false,
      storeAccountCookie: false,
      // Lo que hace falta para terminar de entrar (el state, el código de PKCE
      // y el regreso) va cifrado en una cookie de 10 minutos, no en la base:
      // empezar a entrar no escribe ninguna fila (RF-TAL-01, R32). Que no se
      // use dos veces lo cuidan el navegador, que la suelta al volver, y
      // Google, que da cada código para una sola vez.
      storeStateStrategy: "cookie",
    },
    verification: {
      modelName: "verificacion",
      fields: { identifier: "identificador", value: "valor", expiresAt: "venceEn", ...tiempos },
      additionalFields: estado,
      storeIdentifier: "hashed",
    },
    plugins: [
      {
        id: "alta-permitida",
        schema: {
          altaPermitida: {
            fields: {
              correo: { type: "string", required: true, input: false },
              vigenteDesde: { type: "date", required: true, input: false },
              vigenteHasta: { type: "date", required: false, input: false },
              estado: { type: "string", required: false, input: false },
            },
          },
        },
      },
      ...(conCodigo ? [conCodigo.complemento] : []),
    ],
    socialProviders: {
      google: {
        clientId: o.google.clienteId,
        clientSecret: o.google.clienteSecreto,
        includeGrantedScopes: false,
        // Solo el flujo con código y PKCE: Google da cada código para una sola
        // vez (RF-TAL-01: una vuelta de Google abre una sola sesión). Encendida,
        // POST /sign-in/social aceptaría un pase de Google suelto (idToken)
        // tantas veces como se mande mientras no venza, sin PKCE y sin nonce
        // que se gaste. Ninguna entrada web lo usa.
        disableIdTokenSignIn: true,
        // Donde se entra con un código, una cuenta puede no tener Google todavía.
        ...(conCodigo ? { getAccountFields: sumarGoogleAlVolver(enTransaccion) } : {}),
        ...(a.eligeLaCuenta ? { prompt: "select_account" as const } : {}),
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (cuenta, ctx) => {
            // Donde se pide el acceso, ninguna cuenta nace al entrar: nace con
            // la invitación (RF-NEG-01). No queda nada.
            if (a.pideAcceso) throw new APIError("FORBIDDEN", { code: "sin_acceso" });
            // Lee dentro de la misma transacción en que nace la cuenta.
            const contexto = (ctx as { context?: { adapter?: unknown } } | null)?.context;
            const adaptador = await getCurrentAdapter(
              contexto?.adapter as Parameters<typeof getCurrentAdapter>[0],
            );
            const altas = (await adaptador.findMany({
              model: "altaPermitida",
              where: [
                { field: "correo", value: String(cuenta.email).toLowerCase() },
                { field: "estado", value: "activo" },
              ],
            })) as { vigenteDesde: Date; vigenteHasta: Date | null }[];
            const ok = puedeDarseDeAlta({
              correoVerificado: cuenta.emailVerified === true,
              altas: altas.map((a) => ({
                desde: new Date(a.vigenteDesde),
                hasta: a.vigenteHasta ? new Date(a.vigenteHasta) : null,
              })),
              ahora: new Date(),
            });
            return ok ? { data: cuenta } : false;
          },
        },
      },
      session: {
        create: {
          // Sin el acceso, la sesión no nace y la entrada vuelve con su código.
          // La base lo exige otra vez al insertarla (CV142).
          before: async (sesion, ctx) => {
            const data = { ...sesion, entroCon: comoSeEntro(ctx) };
            if (!a.pideAcceso) return { data };
            const entrada = await entradaAlSistema(String(sesion.userId));
            if (entrada !== "entra") throw new APIError("FORBIDDEN", { code: entrada });
            return { data };
          },
        },
      },
    },
  });
  // Cada pedido recuerda los tokens en claro que vio, para que listar y cerrar
  // sesiones reconozcan la sesión propia (servidor/adaptador.ts).
  const handler = auth.handler;
  const vuelveDeGoogle = (pedido: Request) =>
    new URL(pedido.url).pathname.endsWith("/callback/google");
  /** Entró solo si nació su sesión: la cookie de la sesión vuelve con valor. */
  const nacioLaSesion = (respuesta: Response): boolean =>
    respuesta.headers
      .getSetCookie()
      .some((c) => c.startsWith(`${a.cookie.nombre}=`) && !c.startsWith(`${a.cookie.nombre}=;`));
  /** Adónde vuelve: el destino puede llegar completo o solo con su ruta, como lo manda la web. */
  const destinoDe = (respuesta: Response): URL =>
    new URL(respuesta.headers.get("location") ?? "", a.origen);
  /**
   * La vuelta de una entrada que empezó en este navegador: el GET que trae su
   * cookie. Un POST (Better Auth lo manda a volver por GET), un HEAD o un robot
   * que abre la dirección no son una entrada.
   */
  const vuelveDeUnaEntrada = (pedido: Request): boolean =>
    pedido.method === "GET" &&
    vuelveDeGoogle(pedido) &&
    Boolean(parseCookies(pedido.headers.get("cookie") ?? "").get(cookieDeLaEntrada));
  /**
   * El error con que terminó la vuelta, o null si nació la sesión. Better Auth
   * lo agrega al final: el regreso puede traer escrito otro.
   */
  const errorDeLaVuelta = (respuesta: Response): string | null =>
    nacioLaSesion(respuesta)
      ? null
      : (destinoDe(respuesta).searchParams.getAll("error").at(-1) ?? null);
  /**
   * Cuántos entran (RF-NEG-01): donde se pide el acceso, cada vuelta de Google
   * suma uno a su resultado en el día, sin decir de quién. Si contar falla, la
   * entrada sigue igual.
   */
  const contar = async (respuesta: Response): Promise<void> => {
    const error = errorDeLaVuelta(respuesta);
    const entro = nacioLaSesion(respuesta);
    // Ni entró ni volvió con un error: Better Auth no pudo leer la dirección
    // (400) y la entrada sigue a medias. La de una pestaña vieja, una vencida o
    // una cookie que no se puede abrir no son de Google. Nada de eso se cuenta.
    if (!entro && (error === null || SIN_ENTRADA.has(error))) return;
    const resultado = entro
      ? "entro"
      : error === "sin_acceso" || error === "sin_negocio"
        ? error
        : error === "access_denied"
          ? "cancelo"
          : "google_fallo";
    try {
      await o.db.execute(sql`select identidad.contar_entrada(${sistema}, ${resultado})`);
    } catch (e) {
      registroSinDatos("warn", "", e);
    }
  };
  /**
   * La vuelta de Google que falla por la base termina en un 302, no en un error
   * que llegue a la app: se anota aquí, con el comienzo por el que se cuentan
   * las fallas y sin nada del pedido. Su causa ya la anotó Better Auth. No falló
   * nada si la persona entró, o si el error ya venía escrito en la dirección.
   */
  const anotarSiFallo = (pedido: Request, respuesta: Response): void => {
    if (!vuelveDeGoogle(pedido) || nacioLaSesion(respuesta)) return;
    if (new URL(pedido.url).searchParams.has("error")) return;
    if (destinoDe(respuesta).searchParams.get("error") !== "internal_server_error") return;
    console.error(`${PREFIJO_DEL_REGISTRO} volver de Google: internal_server_error`);
  };
  /**
   * Cancelar en Google no es un error: vuelve adonde iba sin lo que se le agregó
   * al final (el error y, si Google la manda, su descripción). Se corta del
   * texto para dejar lo demás del regreso tal como llegó.
   */
  const sinError = (respuesta: Response): Response => {
    const destino = respuesta.headers.get("location") ?? "";
    const otra = new Response(null, respuesta);
    otra.headers.set("location", destino.replace(LO_QUE_AGREGA_CANCELAR, ""));
    return otra;
  };
  /**
   * Al entrar por cualquier camino y al salir, el navegador olvida el código que había pedido: en una
   * computadora compartida, la entrada no muestra el correo de quien ya se fue (RF-TAL-55).
   */
  const olvidarElCodigo = (pedido: Request, respuesta: Response): Response => {
    if (!conCodigo || !parseCookies(pedido.headers.get("cookie") ?? "").has(conCodigo.cookie))
      return respuesta;
    const sale = new URL(pedido.url).pathname.endsWith("/sign-out") && respuesta.ok;
    if (!sale && !nacioLaSesion(respuesta)) return respuesta;
    const otra = new Response(respuesta.body, respuesta);
    otra.headers.append(
      "set-cookie",
      `${conCodigo.cookie}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`,
    );
    return otra;
  };
  const manejar = async (pedido: Request): Promise<Response> => {
    const respuesta = olvidarElCodigo(pedido, await enUnPedido(() => handler(pedido)));
    anotarSiFallo(pedido, respuesta);
    if (!vuelveDeUnaEntrada(pedido)) return respuesta;
    if (a.pideAcceso) await contar(respuesta);
    if (a.cancelarSinError && errorDeLaVuelta(respuesta) === "access_denied")
      return sinError(respuesta);
    return respuesta;
  };
  /**
   * Lo que la pantalla de entrar pregunta antes de dibujarse: si se puede entrar con el
   * correo y el código que este navegador ya pidió (RF-TAL-55).
   */
  const verEntrada = async (encabezados: Headers): Promise<EntradaConCorreo> => {
    if (!conCodigo) return { conCorreo: null, pendiente: null };
    const cookies = parseCookies(encabezados.get("cookie") ?? "");
    return await conCodigo.verEntrada(cookies.get(conCodigo.cookie));
  };
  return Object.assign(auth, { handler: manejar, verEntrada });
}

export type Autenticacion = ReturnType<typeof crearAutenticacion>;
