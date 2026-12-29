// Entrar con el correo y un código (RF-TAL-55; plan de R47): un complemento propio de
// Better Auth, con tres pasos: pedir el código, comprobarlo y, solo quien no tenía
// cuenta, decir su nombre. La base decide todo (los topes, los intentos, si la cuenta
// entra); aquí se calcula el código, se manda el correo y se crean la cuenta y la sesión
// por donde ya nacen con Google, en la misma transacción que gasta el código.
//
// Pedir un código no mira cuentas, altas ni invitaciones: responde lo mismo, y tarda lo
// mismo, para cualquier correo (decisión 7). Lo demás se sabe recién al acertarlo.
import type { GenericEndpointContext } from "@better-auth/core";
import { getCurrentAdapter, runWithTransaction } from "@better-auth/core/context";
import type { CartaArmada, Correo, NoSalio } from "@coddvisor/correo";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { expireCookie, setSessionCookie } from "better-auth/cookies";
import { type SQL, sql } from "drizzle-orm";
import type { z } from "zod";
import {
  type CodigoComprobado,
  type CodigoEnviado,
  ComprobarCodigo,
  DecirNombre,
  type EntradaConCorreo,
  PedirCodigo,
} from "../contratos/codigo.ts";
import { correoCompleto } from "../contratos/valores.ts";
import { type Consultar, consultarEn } from "./adaptador.ts";
import {
  type CodigoPedido,
  MARGEN_DE_LA_COOKIE_MS,
  type PiezasDelCodigo,
  piezasDelCodigo,
} from "./codigo.ts";
import { respuestaDeProblema } from "./problema.ts";
import { PREFIJO_DEL_REGISTRO, resumenDelFallo } from "./registro.ts";

/** Lo que pone la aplicación donde se entra con un código. */
export interface OpcionesDelCodigo {
  /** Por dónde sale el correo. Si está apagado, no se ofrece entrar con el correo. */
  readonly correo: Correo;
  /** El correo que lleva el código, ya armado: identidad no sabe de qué aplicación es. */
  readonly carta: (codigo: string, minutos: number) => CartaArmada;
  /** El encabezado con la dirección de internet de quien pide, que pone el borde de confianza. */
  readonly cabeceraDeLaIp: string;
  /** El reloj, para las pruebas. */
  readonly ahora?: () => number;
}

/** Las rutas de este complemento que abren una sesión: así nace diciendo «codigo». */
export const RUTAS_QUE_ENTRAN_CON_CODIGO: ReadonlySet<string> = new Set([
  "/codigo/comprobar",
  "/codigo/nombre",
]);

/** Para qué se pide: uno pedido para otra cosa no abre una sesión. */
const PARA_ENTRAR = "entrar";
const COMPROBADO = (falta: CodigoComprobado["falta"]): Response =>
  Response.json({ falta } satisfies CodigoComprobado);

/**
 * Mientras el primer toque todavía manda el correo, Resend le dice al segundo que espere: se le vuelve a
 * preguntar cada segundo, lo mismo que se espera por un correo.
 */
const OTRO_LO_ESTA_MANDANDO = "concurrent_idempotent_requests";
const VECES_QUE_SE_PREGUNTA = 10;
const PAUSA_ENTRE_PREGUNTAS_MS = 1_000;

const ERRORES = {
  incompleto: "identidad.codigo.errores.correo_incompleto",
  noSalio: "identidad.codigo.errores.no_salio",
  espera: "identidad.codigo.errores.espera",
  tope: "identidad.codigo.errores.tope",
  noCoincide: "identidad.codigo.errores.no_coincide",
  agotado: "identidad.codigo.errores.agotado",
  vencido: "identidad.codigo.errores.vencido",
  yaNoSirve: "identidad.codigo.errores.ya_no_sirve",
  sinInvitacion: "identidad.codigo.errores.sin_invitacion",
  suspendida: "identidad.codigo.errores.suspendida",
  sinNombre: "identidad.codigo.errores.sin_nombre",
  datos: "identidad.errores.datos_invalidos",
  repetida: "identidad.errores.operacion_repetida",
} as const;

interface NumerosDelCodigo {
  readonly cifras: number;
  readonly minutos: number;
  readonly intentos: number;
}
type Pedido =
  | {
      readonly resultado: "pedido";
      readonly id: string;
      readonly repetido: boolean;
      readonly situacion: string;
      readonly envio: string;
      readonly venceEn: string;
      readonly segundos: number;
    }
  | { readonly resultado: "espera" | "tope"; readonly segundos: number };
/** Lo que responde la base al comprobar y al resolver, junto. */
interface Resuelto {
  readonly resultado:
    | "acertado"
    | "no_coincide"
    | "agotado"
    | "vencido"
    | "usado"
    | "reemplazado"
    | "no_vale"
    | "entra"
    | "nace"
    | "falta_nombre"
    | "suspendida"
    | "sin_invitacion";
  readonly quedan?: number;
  readonly segundos?: number;
  readonly cuentaId?: string;
}

/** Corre fn en una transacción con el rol de Better Auth y su espera por un candado. */
export type EnUnaTransaccion = <T>(fn: (consultar: Consultar) => Promise<T>) => Promise<T>;

const una = async <T>(consultar: Consultar, consulta: SQL): Promise<T> => {
  const [fila] = await consultar<{ r: T }>(consulta);
  if (!fila) throw new Error("identidad: la puerta de los códigos no respondió");
  return fila.r;
};
const leerNumeros = (consultar: Consultar) =>
  una<NumerosDelCodigo>(consultar, sql`select identidad.numeros_del_codigo() as r`);

/** Si la base respondió con ese código, en cualquier nivel de la cadena de causas. */
function esDe(error: unknown, codigo: string): boolean {
  for (let e = error, nivel = 0; nivel < 4 && e instanceof Error; e = e.cause, nivel++)
    if ((e as { code?: unknown }).code === codigo) return true;
  return false;
}

/** El nombre en una línea, sin espacios de más ni letras que no se ven. Vacío si no tiene ninguna letra. */
function nombreEnLimpio(escrito: string): string {
  const nombre = escrito
    .replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, "")
    .replace(/[\s\p{Cc}]+/gu, " ")
    .trim();
  return /\p{L}/u.test(nombre) ? nombre : "";
}
const pausa = (ms: number) => new Promise((seguir) => setTimeout(seguir, ms));

export function entrarConCodigo(
  o: OpcionesDelCodigo & {
    readonly secreto: string;
    readonly prefijoDeLasCookies: string;
    readonly enTransaccion: EnUnaTransaccion;
  },
) {
  const ahora = o.ahora ?? Date.now;
  const piezas: PiezasDelCodigo = piezasDelCodigo(o.secreto, ahora);
  const cookie = {
    name: `__Host-${o.prefijoDeLasCookies}.codigo`,
    attributes: {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    },
  } as const;
  const recordar = (ctx: GenericEndpointContext, pedido: CodigoPedido) =>
    ctx.setCookie(cookie.name, piezas.cerrar(pedido), {
      ...cookie.attributes,
      maxAge: Math.ceil((pedido.sirveHasta - ahora() + MARGEN_DE_LA_COOKIE_MS) / 1000),
    });

  /** Manda el correo. Uno que no respondió se repite una vez, con su misma llave: no llega dos veces. */
  const enviar = async (
    id: string,
    para: string,
    cifras: number,
    minutos: number,
  ): Promise<{ readonly salio: true } | NoSalio> => {
    const { asunto, html, texto } = o.carta(piezas.codigo(id, cifras), minutos);
    const uno = { para, asunto, html, texto, llave: `codigo-${id}` };
    let envio = await o.correo.enviar(uno);
    if (!envio.salio && envio.motivo === "sin_respuesta" && envio.codigo !== OTRO_LO_ESTA_MANDANDO)
      envio = await o.correo.enviar(uno);
    for (
      let vez = 0;
      vez < VECES_QUE_SE_PREGUNTA && !envio.salio && envio.codigo === OTRO_LO_ESTA_MANDANDO;
      vez++
    ) {
      await pausa(PAUSA_ENTRE_PREGUNTAS_MS);
      envio = await o.correo.enviar(uno);
    }
    // Con esta llave ya se recibió este código, en un correo que decía otros minutos.
    return !envio.salio && envio.motivo === "llave_usada" ? { salio: true } : envio;
  };
  /** Por qué no salió, para quien cuida el servidor. Nunca a quién. */
  const anotarFalla = ({ motivo, codigo }: NoSalio) =>
    console.warn(
      `${PREFIJO_DEL_REGISTRO} el correo del código no salió: ${motivo}${codigo ? ` (${codigo})` : ""}`,
    );

  /**
   * Anota si salió. El correo ya se mandó: si la base falla justo aquí, la persona sigue igual y el código
   * cuenta como si hubiera salido.
   */
  const anotarEnvio = async (id: string, salio: boolean) => {
    try {
      await o.enTransaccion((consultar) =>
        consultar(sql`select identidad.anotar_envio_del_codigo(${id}::uuid, ${salio}) as r`),
      );
    } catch (e) {
      console.warn(
        `${PREFIJO_DEL_REGISTRO} no se anotó el envío de un código: ${resumenDelFallo(e)}`,
      );
    }
  };

  /** Los errores de un código que no abrió, iguales al comprobarlo y al decir el nombre. */
  const queNoAbrio = async (r: Resuelto): Promise<Response> => {
    switch (r.resultado) {
      case "no_coincide":
        return respuestaDeProblema(400, ERRORES.noCoincide, [String(r.quedan)]);
      case "agotado": {
        const { intentos } = await o.enTransaccion(leerNumeros);
        return respuestaDeProblema(410, ERRORES.agotado, [String(intentos)]);
      }
      case "vencido":
        return respuestaDeProblema(410, ERRORES.vencido);
      case "sin_invitacion":
        return respuestaDeProblema(403, ERRORES.sinInvitacion);
      case "suspendida":
        return respuestaDeProblema(403, ERRORES.suspendida);
      default:
        return respuestaDeProblema(410, ERRORES.yaNoSirve);
    }
  };
  /** Los que cierran el camino de este código: el navegador lo olvida y vuelve a pedir el correo. */
  const SE_OLVIDA: ReadonlySet<Resuelto["resultado"]> = new Set([
    "usado",
    "no_vale",
    "suspendida",
    "sin_invitacion",
  ]);

  const pedir = createAuthEndpoint("/codigo/pedir", { method: "POST" }, async (ctx) => {
    const datos = leido(PedirCodigo, ctx.body);
    if (!datos) return respuestaDeProblema(400, ERRORES.datos);
    const correo = correoCompleto(datos.correo);
    if (correo === null) return respuestaDeProblema(400, ERRORES.incompleto);
    if (!o.correo.encendido) return respuestaDeProblema(503, ERRORES.noSalio);

    const { opId } = datos;
    const anterior = piezas.abrir(ctx.getCookie(cookie.name) ?? undefined);
    const conexion = piezas.huellaDeLaConexion(ctx.headers?.get(o.cabeceraDeLaIp) ?? null);
    const id = ctx.context.generateId({ model: "session" }) || crypto.randomUUID();
    let numeros: NumerosDelCodigo;
    let r: Pedido;
    try {
      [numeros, r] = await o.enTransaccion(async (consultar) => {
        const n = await leerNumeros(consultar);
        const resumen = piezas.resumen(id, piezas.codigo(id, n.cifras));
        return [
          n,
          await una<Pedido>(
            consultar,
            sql`select identidad.pedir_codigo(${opId}::uuid, ${id}::uuid, ${PARA_ENTRAR}, ${correo}, ${conexion}, ${resumen}, ${anterior?.id ?? null}::uuid) as r`,
          ),
        ];
      });
    } catch (e) {
      if (esDe(e, "CV051")) return respuestaDeProblema(409, ERRORES.repetida);
      throw e;
    }
    if (r.resultado !== "pedido")
      return respuestaDeProblema(429, ERRORES[r.resultado], [String(r.segundos)]);
    // Un reintento de uno que ya no espera que lo escriban: no se manda otra vez.
    if (r.repetido && (r.situacion !== "pendiente" || Date.parse(r.venceEn) <= Date.now()))
      return respuestaDeProblema(410, ERRORES.yaNoSirve);
    // Uno que se supo que no salió no gastó el tope del correo: mandarlo ahora lo saltaría. Se responde
    // lo mismo, y pedir de nuevo es otra operación, que sí se cuenta.
    if (r.repetido && r.envio === "no_salio") {
      expireCookie(ctx, cookie);
      return respuestaDeProblema(503, ERRORES.noSalio);
    }

    // Los que le quedan: un reintento puede llegar minutos después del primero.
    const minutos = r.repetido
      ? Math.max(1, Math.floor((Date.parse(r.venceEn) - Date.now()) / 60_000))
      : numeros.minutos;
    const pedido: CodigoPedido = {
      id: r.id,
      correo,
      otroDesde: ahora() + r.segundos * 1000,
      sirveHasta: ahora() + minutos * 60_000,
    };
    // La fila ya está confirmada y no hay ninguna transacción abierta mientras sale.
    if (r.envio !== "salio") {
      const envio = await enviar(r.id, correo, numeros.cifras, minutos);
      const noSeSabe = !envio.salio && envio.motivo === "sin_respuesta";
      if (!noSeSabe) await anotarEnvio(r.id, envio.salio);
      if (!envio.salio) {
        anotarFalla(envio);
        // Si no se sabe, puede llegar: que su código sirva. Si no salió, el que tenía ya quedó
        // reemplazado: que la pantalla no vuelva a él.
        if (noSeSabe) recordar(ctx, pedido);
        else expireCookie(ctx, cookie);
        return respuestaDeProblema(503, ERRORES.noSalio);
      }
    }
    recordar(ctx, pedido);
    const cuerpo: CodigoEnviado = {
      minutos,
      cifras: numeros.cifras,
      segundos: r.segundos,
    };
    return Response.json(cuerpo, { status: 202 });
  });

  /**
   * Resuelve el código acertado y crea lo que toque, en una sola transacción con lo que
   * haga «antes». Si algo falla en el camino, se deshace todo y el código sigue sirviendo.
   */
  const entrar = async (
    ctx: GenericEndpointContext,
    p: { readonly id: string; readonly correo: string; readonly opId: string },
    nombre: string | null,
    antes?: (consultar: Consultar) => Promise<Resuelto>,
  ): Promise<Response> => {
    const { internalAdapter, adapter } = ctx.context;
    const { r, abierta } = await runWithTransaction(adapter, async () => {
      const consultar = consultarEn(await getCurrentAdapter(adapter));
      const primero = await antes?.(consultar);
      if (primero && primero.resultado !== "acertado") return { r: primero, abierta: null };
      const resuelto = await una<Resuelto>(
        consultar,
        sql`select identidad.resolver_codigo(${p.id}::uuid, ${p.opId}::uuid, ${p.correo}, ${nombre !== null}) as r`,
      );
      if (resuelto.resultado !== "entra" && resuelto.resultado !== "nace")
        return { r: resuelto, abierta: null };
      const cuenta =
        resuelto.resultado === "nace"
          ? await internalAdapter.createUser(
              { name: nombre ?? "", email: p.correo, emailVerified: true },
              { method: "email-otp" },
            )
          : await internalAdapter.findUserById(String(resuelto.cuentaId));
      if (!cuenta) throw new Error("identidad: la cuenta del código no quedó");
      // Quien lo acertó tiene el buzón hoy: un Google que no asegura ese correo deja de abrir la cuenta,
      // y sus sesiones se cierran (decisión 12). A las de Gmail no les cambia nada.
      if (resuelto.resultado === "entra")
        await consultar(sql`select identidad.soltar_google(${cuenta.id}::uuid)`);
      const sesion = await internalAdapter.createSession(cuenta.id);
      if (!sesion) throw new Error("identidad: la sesión del código no quedó");
      await consultar(
        sql`select identidad.anotar_sesion_del_codigo(${p.id}::uuid, ${p.opId}::uuid, ${sesion.id}::uuid)`,
      );
      return { r: resuelto, abierta: { session: sesion, user: cuenta } };
    });
    if (abierta) {
      expireCookie(ctx, cookie);
      await setSessionCookie(ctx, abierta);
      return COMPROBADO(null);
    }
    if (r.resultado === "falta_nombre") {
      const nombreHasta = ahora() + (r.segundos ?? 0) * 1000;
      recordar(ctx, {
        id: p.id,
        correo: p.correo,
        otroDesde: ahora(),
        nombreHasta,
        sirveHasta: nombreHasta,
      });
      return COMPROBADO("nombre");
    }
    if (SE_OLVIDA.has(r.resultado)) expireCookie(ctx, cookie);
    return await queNoAbrio(r);
  };

  const comprobar = createAuthEndpoint("/codigo/comprobar", { method: "POST" }, async (ctx) => {
    const datos = leido(ComprobarCodigo, ctx.body);
    const escrito = datos?.codigo.replace(/\s+/g, "") ?? "";
    if (!datos || !/^\d+$/.test(escrito)) return respuestaDeProblema(400, ERRORES.datos);
    const pedido = piezas.abrir(ctx.getCookie(cookie.name) ?? undefined);
    if (!pedido) return respuestaDeProblema(410, ERRORES.yaNoSirve);
    const { id, correo } = pedido;
    return await entrar(ctx, { id, correo, opId: datos.opId }, null, (consultar) =>
      una<Resuelto>(
        consultar,
        sql`select identidad.comprobar_codigo(${id}::uuid, ${datos.opId}::uuid, ${PARA_ENTRAR}, ${piezas.resumen(id, escrito)}) as r`,
      ),
    );
  });

  const decirNombre = createAuthEndpoint("/codigo/nombre", { method: "POST" }, async (ctx) => {
    const datos = leido(DecirNombre, ctx.body);
    if (!datos) return respuestaDeProblema(400, ERRORES.datos);
    const nombre = nombreEnLimpio(datos.nombre);
    if (nombre === "") return respuestaDeProblema(400, ERRORES.sinNombre);
    const pedido = piezas.abrir(ctx.getCookie(cookie.name) ?? undefined);
    // Sin haberlo acertado aquí, no hay nombre que decir. Pasa con una pestaña vieja, si en otra se pidió
    // un código nuevo: ese sigue sirviendo. Que lo acertó de verdad lo dice la base.
    if (pedido?.nombreHasta === undefined) return respuestaDeProblema(410, ERRORES.yaNoSirve);
    return await entrar(ctx, { id: pedido.id, correo: pedido.correo, opId: datos.opId }, nombre);
  });

  const complemento = {
    id: "entrar-con-codigo",
    endpoints: {
      pedirCodigo: pedir,
      comprobarCodigo: comprobar,
      decirNombreDelCodigo: decirNombre,
    },
  } satisfies BetterAuthPlugin;

  /** Lo que la pantalla de entrar necesita antes de dibujarse, con la cookie de este navegador. */
  const verEntrada = async (valorDeLaCookie: string | undefined): Promise<EntradaConCorreo> => {
    if (!o.correo.encendido) return { conCorreo: null, pendiente: null };
    const { cifras, minutos } = await o.enTransaccion(leerNumeros);
    const pedido = piezas.abrir(valorDeLaCookie);
    return {
      conCorreo: { cifras, minutos },
      pendiente: pedido && {
        correo: pedido.correo,
        falta: ahora() < (pedido.nombreHasta ?? 0) ? "nombre" : "codigo",
        segundos: Math.max(0, Math.ceil((pedido.otroDesde - ahora()) / 1000)),
      },
    };
  };
  return { complemento, cookie: cookie.name, verEntrada };
}

function leido<S extends z.ZodType>(esquema: S, cuerpo: unknown): z.infer<S> | null {
  const r = esquema.safeParse(cuerpo);
  return r.success ? r.data : null;
}
