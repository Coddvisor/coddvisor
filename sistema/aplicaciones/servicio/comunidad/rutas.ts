/**
 * Las páginas de la comunidad, como las pide el Worker de Cloudflare
 * (comunidad-etapa-2.md, secciones 1 y 11). El Worker reenvía todo lo de
 * comunidad.coddvisor.com que no es un archivo fijo, con el camino detrás de
 * PREFIJO_DE_LA_COMUNIDAD: así ninguna página de la comunidad sale por
 * app.coddvisor.com, ni una ruta de /api por la comunidad.
 *
 * Promete:
 *   - solo lee: GET, y cada pedido lee en una sola transacción;
 *   - si el país está cerrado para leer, ninguna página muestra nada de la
 *     comunidad: todas dicen que abre pronto;
 *   - una dirección que no tiene forma (una vista, un cursor, un id, un espacio)
 *     responde que no existe, nunca un error de la base;
 *   - antes de la página, como mucho una vez por minuto en cada copia, saca la
 *     tanda de lo sin firma: cada cosa en su propia transacción (CV324), aparte
 *     del pedido; si falla, la página sale igual;
 *   - lo que falla adentro va al registro con su código y su mensaje, nunca con
 *     los datos del pedido ni de la base.
 * Asume: el pedido ya pasó la puerta del servicio (llegó por el Worker).
 */
import type { Firmador } from "#modulos/identidad";
import {
  buscar, casos, leerCursor, leerHilo, leerVista, LIMITES_DE_LA_COMUNIDAD, listarEspacios, listarHilos, permiteLeer, presentaciones,
  sacarUnaDeLaTanda, type Autor, type Espacio, type HiloEnLista, type Vista,
} from "#modulos/comunidad";
import type { Transaccion } from "#nucleo";
import { prestar, type Repartidor } from "../base/conexion.ts";
import { nombreDelEspacio } from "./frases.ts";
import type { Html } from "./html.ts";
import {
  CAMINOS, PARAMETROS, paginaCerrada, paginaDeBuscar, paginaDeEspacios, paginaDeError, paginaDeInicio, paginaDelEspacio, paginaDelHilo,
  paginaDeNoExiste, paginaFuera, type Busqueda, type Contexto, type Firmas, type Lista,
} from "./paginas.ts";
import { TEXTOS, type Textos } from "./textos.ts";

/** El camino con que el Worker le pasa al servicio lo de comunidad.coddvisor.com. */
export const PREFIJO_DE_LA_COMUNIDAD = "/comunidad";

export const LIMITES_DE_LAS_PAGINAS = {
  /**
   * Cuánto puede guardar Cloudflare una página que es igual para todos, en
   * segundos (sección 1: algo retirado sigue a la vista como mucho esto). El
   * navegador no la guarda: la vuelve a pedir.
   */
  guardarEnCloudflareS: 60,
  /** Cada cuánto, como mucho, una copia del servicio saca la tanda antes de una página. */
  tandaComoMuchoCadaMs: 60_000,
  /** Cuántas cosas de la tanda saca, como mucho, un pedido de página: el resto, el siguiente. */
  tandaPorPedido: 20,
} as const;

export interface OpcionesDeLaComunidad {
  readonly repartidor: Repartidor;
  readonly firmar: Firmador;
  /** El país de esta comunidad, como código de nucleo.pais. Es un dato de la configuración, nunca del código. */
  readonly pais: string;
  /** El catálogo de textos. Por omisión, el de la comunidad en español del Perú. */
  readonly textos?: Textos;
  /** La hora en milisegundos. Por omisión, el reloj del sistema. */
  readonly reloj?: () => number;
  /** Recibe lo que falló adentro, ya sin los datos (registroSinDatos). */
  readonly anotarFallo?: (error: unknown) => void;
}

export type AtenderLaComunidad = (pedido: Request) => Promise<Response>;

/** Si un camino del servicio es de la comunidad. */
export const esDeLaComunidad = (camino: string): boolean => camino === PREFIJO_DE_LA_COMUNIDAD || camino.startsWith(`${PREFIJO_DE_LA_COMUNIDAD}/`);

/**
 * Lo que va al registro de un fallo: su clase, su código y su mensaje. Nunca el
 * detalle de la base (DETAIL puede traer una fila entera, con un texto y una
 * cuenta), ni la consulta, ni sus parámetros.
 */
export function registroSinDatos(error: unknown): { readonly nombre: string; readonly codigo: string | null; readonly mensaje: string } {
  if (typeof error !== "object" || error === null) return { nombre: typeof error, codigo: null, mensaje: "" };
  const nombre = error instanceof Error ? error.name : "objeto";
  const codigo = "code" in error && typeof error.code === "string" ? error.code : null;
  const mensaje = error instanceof Error ? error.message : "";
  return { nombre, codigo, mensaje };
}

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CODIGO_DE_ESPACIO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LARGO_MAXIMO_DE_UN_CODIGO = 40;

const SEGURIDAD: Readonly<Record<string, string>> = {
  // Sin programas: las páginas de leer no los necesitan.
  "content-security-policy": "default-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "content-type": "text/html; charset=utf-8",
};

function responder(estado: number, pagina: Html, guardar: boolean): Response {
  const guardado = guardar ? `public, max-age=0, s-maxage=${String(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS)}` : "no-store";
  return new Response(pagina.seguro, { status: estado, headers: { ...SEGURIDAD, "cache-control": guardado } });
}

/** Lo que firma cada cosa de una página, para pedir de una vez cómo se presenta cada perfil y el caso de lo sin firma. */
function quienesFirman(cosas: readonly { readonly id: string; readonly autor: Autor; readonly esPublicacion: boolean }[]): { perfiles: string[]; sinFirma: string[] } {
  const perfiles = cosas.flatMap((x) => (x.autor.perfil === null ? [] : [x.autor.perfil]));
  const sinFirma = cosas.filter((x) => x.esPublicacion && x.autor.autoria === "sin_firma").map((x) => x.id);
  return { perfiles, sinFirma };
}

async function firmasDe(t: Transaccion, firmar: Firmador, cosas: Parameters<typeof quienesFirman>[0]): Promise<Firmas> {
  const { perfiles, sinFirma } = quienesFirman(cosas);
  return {
    presentaciones: perfiles.length === 0 ? new Map() : await presentaciones(t, perfiles),
    casos: sinFirma.length === 0 ? new Map() : await casos(t, firmar, sinFirma),
  };
}

const deLaLista = (hilos: readonly HiloEnLista[]) => hilos.map((h) => ({ id: h.raiz, autor: h.autor, esPublicacion: true }));

type Pagina = { readonly estado: number; readonly pagina: (c: Contexto) => Html; readonly guardar: boolean };

const NO_EXISTE: Pagina = { estado: 404, pagina: paginaDeNoExiste, guardar: true };
const CERRADA: Pagina = { estado: 404, pagina: paginaCerrada, guardar: true };

/** Crea el manejador de las páginas de la comunidad. */
export function crearLaComunidad(opciones: OpcionesDeLaComunidad): AtenderLaComunidad {
  const { repartidor, firmar, pais } = opciones;
  const textos = opciones.textos ?? TEXTOS;
  const reloj = opciones.reloj ?? Date.now;
  const anotar = (error: unknown): void => { opciones.anotarFallo?.(registroSinDatos(error)); };
  let proximaTandaMs = 0;

  /** Saca lo que toca de la tanda, cada cosa en su transacción. Si falla, se anota y la página sigue. */
  async function tandaSiToca(): Promise<void> {
    const ahora = reloj();
    if (ahora < proximaTandaMs) return;
    proximaTandaMs = ahora + LIMITES_DE_LAS_PAGINAS.tandaComoMuchoCadaMs;
    try {
      for (let i = 0; i < LIMITES_DE_LAS_PAGINAS.tandaPorPedido; i += 1) {
        const hizo = await prestar(repartidor, async (t) => await sacarUnaDeLaTanda(t, firmar));
        if (!hizo) return;
      }
    } catch (error) {
      anotar(error);
    }
  }

  async function lista(t: Transaccion, espacio: string | null, vista: Vista, url: URL): Promise<Lista | null> {
    const cursor = leerCursor(url.searchParams.get(PARAMETROS.desde));
    if (cursor === undefined) return null;
    const pagina = await listarHilos(t, { pais, espacio }, vista, cursor);
    return { vista, hilos: pagina.hilos, siguiente: pagina.siguiente, firmas: await firmasDe(t, firmar, deLaLista(pagina.hilos)) };
  }

  async function inicio(t: Transaccion, url: URL): Promise<Pagina> {
    const vista = leerVista(url.searchParams.get(PARAMETROS.vista));
    if (vista === null) return NO_EXISTE;
    const datos = await lista(t, null, vista, url);
    if (datos === null) return NO_EXISTE;
    return { estado: 200, pagina: (c) => paginaDeInicio(c, datos), guardar: true };
  }

  async function espacios(t: Transaccion): Promise<Pagina> {
    const todos = await listarEspacios(t, pais);
    return { estado: 200, pagina: (c) => paginaDeEspacios(c, todos), guardar: true };
  }

  async function espacio(t: Transaccion, codigo: string, url: URL): Promise<Pagina> {
    if (codigo.length > LARGO_MAXIMO_DE_UN_CODIGO || !CODIGO_DE_ESPACIO.test(codigo)) return NO_EXISTE;
    const vista = leerVista(url.searchParams.get(PARAMETROS.vista));
    if (vista === null) return NO_EXISTE;
    // Solo los espacios que reciben publicaciones: los temas y los rubros.
    const hallado: Espacio | undefined = (await listarEspacios(t, pais)).find((e) => e.codigo === codigo && (e.tipo === "tema" || e.tipo === "rubro"));
    const nombre = hallado === undefined ? null : nombreDelEspacio(textos, hallado.codigo, hallado.tipo);
    if (hallado === undefined || nombre === null) return NO_EXISTE;
    const datos = await lista(t, codigo, vista, url);
    if (datos === null) return NO_EXISTE;
    return { estado: 200, pagina: (c) => paginaDelEspacio(c, hallado, nombre, datos), guardar: true };
  }

  async function hilo(t: Transaccion, id: string): Promise<Pagina> {
    if (!ID.test(id)) return NO_EXISTE;
    const leido = await leerHilo(t, pais, id);
    if (leido === null) return NO_EXISTE;
    // Lo que salió de circulación ya no se muestra: 410 le dice a Google que lo olvide.
    if (!leido.publicacion.enCirculacion) return { estado: 410, pagina: paginaFuera, guardar: true };
    const cosas = [
      { id: leido.publicacion.id, autor: leido.publicacion.autor, esPublicacion: true },
      ...leido.respuestas.map((r) => ({ id: r.id, autor: r.autor, esPublicacion: false })),
    ];
    const firmas = await firmasDe(t, firmar, cosas);
    return { estado: 200, pagina: (c) => paginaDelHilo(c, leido, firmas), guardar: true };
  }

  async function buscarTexto(t: Transaccion, url: URL): Promise<Pagina> {
    const texto = (url.searchParams.get(PARAMETROS.texto) ?? "").replace(/\s+/g, " ").trim();
    let busqueda: Busqueda;
    if (texto === "") busqueda = { estado: "vacia" };
    else if (texto.length > LIMITES_DE_LA_COMUNIDAD.largoMaximoDeLaBusqueda) busqueda = { estado: "larga", texto, tope: LIMITES_DE_LA_COMUNIDAD.largoMaximoDeLaBusqueda };
    else {
      const hilos = await buscar(t, pais, texto);
      busqueda = { estado: "hecha", texto, hilos, firmas: await firmasDe(t, firmar, deLaLista(hilos)) };
    }
    return { estado: 200, pagina: (c) => paginaDeBuscar(c, busqueda), guardar: true };
  }

  async function elegir(t: Transaccion, camino: string, url: URL): Promise<Pagina> {
    if (!(await permiteLeer(t, pais))) return CERRADA;
    if (camino === CAMINOS.inicio) return await inicio(t, url);
    if (camino === CAMINOS.espacios) return await espacios(t);
    if (camino === CAMINOS.buscar) return await buscarTexto(t, url);
    if (camino.startsWith(CAMINOS.espacio)) return await espacio(t, camino.slice(CAMINOS.espacio.length), url);
    if (camino.startsWith(CAMINOS.hilo)) return await hilo(t, camino.slice(CAMINOS.hilo.length));
    return NO_EXISTE;
  }

  return async (pedido) => {
    const url = new URL(pedido.url);
    const camino = url.pathname.slice(PREFIJO_DE_LA_COMUNIDAD.length) || CAMINOS.inicio;
    const contexto = (): Contexto => ({ textos, ahoraMs: reloj() });
    if (pedido.method !== "GET") {
      const respuesta = responder(405, paginaDeNoExiste(contexto()), false);
      respuesta.headers.set("allow", "GET");
      return respuesta;
    }
    await tandaSiToca();
    try {
      const elegida = await prestar(repartidor, async (t) => await elegir(t, camino, url));
      return responder(elegida.estado, elegida.pagina(contexto()), elegida.guardar);
    } catch (error) {
      anotar(error);
      return responder(500, paginaDeError(contexto()), false);
    }
  };
}
