/**
 * Las páginas de la comunidad, como las pide el Worker de Cloudflare
 * (comunidad-etapa-2.md, secciones 1 y 11). El Worker reenvía todo lo de
 * comunidad.coddvisor.com que no es un archivo fijo, con el camino detrás de
 * PREFIJO_DE_LA_COMUNIDAD: así ninguna página de la comunidad sale por
 * app.coddvisor.com, ni una ruta de /api por la comunidad.
 *
 * Promete:
 *   - solo lee: GET y HEAD (METODOS_DE_LA_COMUNIDAD), y cada pedido lee en una
 *     sola transacción; a otro método, 405;
 *   - si el país está cerrado para leer, ninguna página muestra nada de la
 *     comunidad: todas dicen que abre pronto;
 *   - una dirección que no tiene forma (una vista, un cursor, un id, un espacio)
 *     responde que no existe, nunca un error de la base; un camino que no es de
 *     ninguna página, sin tocar la base;
 *   - antes de la página, como mucho una vez por minuto en cada copia, saca la
 *     tanda de lo sin firma: cada cosa en su propia transacción (CV324), aparte
 *     del pedido y sin esperar más que su tope por una fila tomada; si falla, la
 *     página sale igual;
 *   - CAMINO_DE_LA_COPIA, por POST, corre la copia de las guías (copia.ts) y
 *     responde cuando termina, con lo que hizo y sin ningún dato de una
 *     pregunta. Lo llama el reloj del repartidor, que no deja pasar ese camino
 *     desde afuera. Sin la base del sitio en la configuración, no existe;
 *   - lo que falla adentro va al registro con su código y su mensaje, nunca con
 *     los datos del pedido ni de la base.
 * Asume: el pedido ya pasó la puerta del servicio (llegó por el Worker).
 */
import type { Firmador } from "#modulos/identidad";
import {
  buscar, casos, leerCursorDeLaVista, leerHilo, leerVista, LIMITES_DE_LA_COMUNIDAD, listarEspacios, listarHilos, listarParaElMapa, permiteLeer,
  presentaciones, sacarUnaDeLaTanda, espaciosDeCadaPerfil, zonaDelPais, type Autor, type Espacio, type HiloEnLista, type RespuestaLeida, type Vista,
} from "#modulos/comunidad";
import type { Transaccion } from "#nucleo";
import { prestar, type Repartidor } from "../base/conexion.ts";
import { copiarLasGuias } from "./copia.ts";
import { nombreDelEspacio } from "./frases.ts";
import type { Html } from "./html.ts";
import { mapaDelSitio, robots, type LoDelMapa as LoDeLaLista } from "./mapa.ts";
import {
  CAMINOS, espaciosDelIndice, PARAMETROS, paginaCerrada, paginaDeBuscar, paginaDeEspacios, paginaDeError, paginaDeInicio, paginaDelEspacio,
  paginaDelHilo, paginaDeNoExiste, paginaFuera, type Busqueda, type Contexto, type Firmas, type Lista,
} from "./paginas.ts";
import { IDIOMA, TEXTOS, type Textos } from "./textos.ts";

/** El camino con que el Worker le pasa al servicio lo de comunidad.coddvisor.com. */
export const PREFIJO_DE_LA_COMUNIDAD = "/comunidad";

/**
 * Lo que atiende la comunidad: los métodos con que se piden sus páginas. Hoy
 * solo hay páginas para leer (comunidad-etapa-2.md, sección 3), y HEAD responde
 * lo mismo que GET, sin el cuerpo. A otro método le responde 405, con esta
 * lista en `allow` y la página «no existe». El repartidor tiene la misma lista
 * (aplicaciones/repartidor/configuracion.ts; una prueba exige que digan igual)
 * y responde ese mismo 405 sin llamar a la función; el de aquí queda por si un
 * pedido así llega igual. Cuando haya rutas que escriben, su método entra en
 * las dos, con esas rutas: las páginas de leer siguen solo con GET y HEAD. La
 * lista dice qué sabe atender el código, no dónde se puede escribir: abrir cada
 * país sigue siendo una fila de comunidad.apertura.
 */
export const METODOS_DE_LA_COMUNIDAD: readonly string[] = ["GET", "HEAD"];

/**
 * El camino de la copia de las guías, detrás del prefijo. Lo pide solo el reloj
 * del repartidor (el mismo camino en aplicaciones/repartidor/configuracion.ts;
 * una prueba exige que digan igual).
 */
export const CAMINO_DE_LA_COPIA = "/copia-de-las-guias";

/**
 * El encabezado con que el reloj del repartidor pide la copia, y su valor. El
 * Worker lo descarta de todo pedido de afuera: sin él, la copia no corre aunque
 * alguien llegue al camino. Los mismos del repartidor (una prueba lo exige).
 */
export const ENCABEZADO_DEL_RELOJ = "x-coddvisor-reloj";
export const RELOJ_DE_LA_COPIA = "copia-de-las-guias";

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
  /** El origen de la comunidad (https://comunidad.coddvisor.com), de la configuración: la dirección única de cada página. */
  readonly origen: string;
  /** El origen del sitio (https://www.coddvisor.com), de la configuración: las guías, el libro de reclamaciones y la privacidad. */
  readonly sitio: string;
  /** El catálogo de textos y su idioma. Por omisión, el de la comunidad en español del Perú. */
  readonly textos?: Textos;
  readonly idioma?: string;
  /** La hora en milisegundos. Por omisión, el reloj del sistema. */
  readonly reloj?: () => number;
  /** Recibe lo que falló adentro, entero: quien escribe el registro lo resume sin los datos (aplicaciones/servicio/registro.ts). */
  readonly anotarFallo?: (error: unknown) => void;
  /** La base del sitio, de donde se copian las preguntas de las guías. Sin ella, no se copian. */
  readonly copia?: { readonly direccion: string; readonly clavePublica: string } | null;
  /** Quien le hace los pedidos a la base del sitio. Por omisión, fetch. */
  readonly pedirAlSitio?: (pedido: Request) => Promise<Response>;
}

export type AtenderLaComunidad = (pedido: Request) => Promise<Response>;

/** Si un camino del servicio es de la comunidad. */
export const esDeLaComunidad = (camino: string): boolean => camino === PREFIJO_DE_LA_COMUNIDAD || camino.startsWith(`${PREFIJO_DE_LA_COMUNIDAD}/`);

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CODIGO_DE_ESPACIO = /^[a-z0-9]+([_-][a-z0-9]+)*$/;
const LARGO_MAXIMO_DE_UN_CODIGO = 40;
// Lo que nadie escribe en una búsqueda y la base no acepta (el carácter nulo) o no busca: los caracteres de control.
const CONTROLES = /[\u0000-\u001f\u007f-\u009f]/g;

const SEGURIDAD: Readonly<Record<string, string>> = {
  // Sin programas: las páginas de leer no los necesitan.
  "content-security-policy": "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

/** El tipo de cada cosa que responde la comunidad, por su nombre. */
export const TIPOS_DE_LA_COMUNIDAD = {
  html: "text/html; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  texto: "text/plain; charset=utf-8",
} as const;
type Tipo = keyof typeof TIPOS_DE_LA_COMUNIDAD;

/**
 * El encabezado con que el servicio le dice al Worker qué tipo es lo que
 * responde, por su nombre. Hace falta porque Supabase cambia a text/plain el
 * text/html de lo que responde una función por su dirección
 * (supabase.com/docs/guides/functions/limits): el Worker pone el tipo de
 * verdad desde su propia lista (revisión de la #137).
 */
export const ENCABEZADO_DEL_TIPO = "x-coddvisor-tipo";

/** Lo que responde una página: su estado, su cuerpo y su tipo, y si Cloudflare la puede guardar. */
interface Respuesta {
  readonly estado: number;
  readonly cuerpo: string;
  readonly tipo: Tipo;
  readonly guardar: boolean;
}

function responder(r: Respuesta, conCuerpo: boolean): Response {
  const guardado = r.guardar ? `public, max-age=0, s-maxage=${String(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS)}` : "no-store";
  return new Response(conCuerpo ? r.cuerpo : null, {
    status: r.estado,
    headers: { ...SEGURIDAD, "content-type": TIPOS_DE_LA_COMUNIDAD[r.tipo], [ENCABEZADO_DEL_TIPO]: r.tipo, "cache-control": guardado },
  });
}

/** Lo que firma cada cosa de una página, para pedir de una vez cómo se presenta cada perfil y el caso de lo sin firma. */
function quienesFirman(cosas: readonly { readonly id: string; readonly autor: Autor; readonly esPublicacion: boolean }[]): { perfiles: string[]; sinFirma: string[] } {
  const perfiles = cosas.flatMap((x) => (x.autor.perfil === null ? [] : [x.autor.perfil]));
  const sinFirma = cosas.filter((x) => x.esPublicacion && x.autor.autoria === "sin_firma").map((x) => x.id);
  return { perfiles, sinFirma };
}

const deLaLista = (hilos: readonly HiloEnLista[]) => hilos.map((h) => ({ id: h.raiz, autor: h.autor, esPublicacion: true }));

/**
 * Lo que queda a la vista de un hilo cuya publicación se retiró (sección 5): las
 * respuestas de los demás. Lo que respondió quien publicó (su mismo perfil, o
 * «Quien preguntó» en lo sin firma) se calla como lo retirado: queda su lugar
 * solo si otros le respondieron. Retirar es no querer que se vea lo suyo.
 */
function soloLoDeLosDemas(respuestas: readonly RespuestaLeida[], quienPublico: Autor): readonly RespuestaLeida[] {
  const esSuya = (r: RespuestaLeida): boolean => r.autor.autoria === "quien_pregunto" || (quienPublico.perfil !== null && r.autor.perfil === quienPublico.perfil);
  return respuestas.map((r) => (esSuya(r) ? { ...r, texto: null, enCirculacion: false } : r));
}

/** Una página, todavía sin su contexto: así la de un fallo se arma igual, sin haber leído nada. */
type Pagina = { readonly estado: number; readonly pagina: (c: Contexto) => Html; readonly guardar: boolean };

const NO_EXISTE: Pagina = { estado: 404, pagina: paginaDeNoExiste, guardar: true };
const CERRADA: Pagina = { estado: 404, pagina: paginaCerrada, guardar: true };

/** Qué página pide un camino, sin tocar la base. null si no es de ninguna. */
type Ruta =
  | { readonly es: "robots" }
  | { readonly es: "inicio" | "espacios" | "buscar" | "mapa" }
  | { readonly es: "espacio"; readonly codigo: string }
  | { readonly es: "hilo"; readonly id: string };

/** Las rutas que leen la base. */
type RutaQueLee = Exclude<Ruta, { readonly es: "robots" }>;

function rutaDe(camino: string): Ruta | null {
  if (camino === CAMINOS.inicio) return { es: "inicio" };
  if (camino === CAMINOS.espacios) return { es: "espacios" };
  if (camino === CAMINOS.buscar) return { es: "buscar" };
  if (camino === CAMINOS.mapa) return { es: "mapa" };
  if (camino === CAMINOS.robots) return { es: "robots" };
  if (camino.startsWith(CAMINOS.espacio)) {
    const codigo = camino.slice(CAMINOS.espacio.length);
    return codigo.length <= LARGO_MAXIMO_DE_UN_CODIGO && CODIGO_DE_ESPACIO.test(codigo) ? { es: "espacio", codigo } : null;
  }
  if (camino.startsWith(CAMINOS.hilo)) {
    const id = camino.slice(CAMINOS.hilo.length);
    return ID.test(id) ? { es: "hilo", id } : null;
  }
  return null;
}

/** Crea el manejador de las páginas de la comunidad. */
export function crearLaComunidad(opciones: OpcionesDeLaComunidad): AtenderLaComunidad {
  const { repartidor, firmar, pais, origen, sitio } = opciones;
  const textos = opciones.textos ?? TEXTOS;
  const idioma = opciones.idioma ?? IDIOMA;
  const reloj = opciones.reloj ?? Date.now;
  const anotar = (error: unknown): void => { opciones.anotarFallo?.(error); };
  let proximaTandaMs = 0;
  /**
   * La zona horaria del país, con la que las páginas cuentan hoy y ayer (EX-19).
   * Se lee de la base una vez por copia, con la primera página abierta, como lo
   * demás del contexto sale de la configuración: un país no cambia de zona.
   */
  let zona: string | null = null;

  /** La copia de las guías, entera: la responde cuando termina. Solo con POST; sin la base del sitio, no existe. */
  async function copia(pedido: Request): Promise<Response> {
    const sitioDeLaCopia = opciones.copia ?? null;
    if (sitioDeLaCopia === null || pedido.headers.get(ENCABEZADO_DEL_RELOJ) !== RELOJ_DE_LA_COPIA) {
      return responder({ estado: 404, cuerpo: "", tipo: "texto", guardar: false }, true);
    }
    if (pedido.method !== "POST") {
      const r = responder({ estado: 405, cuerpo: "", tipo: "texto", guardar: false }, true);
      r.headers.set("allow", "POST");
      return r;
    }
    const resultado = await copiarLasGuias({
      repartidor, firmar, pais, sitio: sitioDeLaCopia, reloj, anotar,
      ...(opciones.pedirAlSitio === undefined ? {} : { pedir: opciones.pedirAlSitio }),
    });
    // Una copia cortada no es una falla de la página: el reloj la vuelve a pedir. Se le dice con 503.
    return responder({ estado: resultado.estado === "cortada" ? 503 : 200, cuerpo: JSON.stringify(resultado), tipo: "texto", guardar: false }, true);
  }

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

  /** Cómo se presenta cada perfil de una página, el caso de lo sin firma y lo que dice cada espacio. */
  async function firmasDe(t: Transaccion, espacios: readonly Espacio[], cosas: Parameters<typeof quienesFirman>[0]): Promise<Firmas> {
    const { perfiles, sinFirma } = quienesFirman(cosas);
    return {
      presentaciones: perfiles.length === 0 ? new Map() : await presentaciones(t, firmar, perfiles),
      espaciosDeCadaPerfil: perfiles.length === 0 ? new Map() : await espaciosDeCadaPerfil(t, perfiles),
      casos: sinFirma.length === 0 ? new Map() : await casos(t, firmar, sinFirma),
      espacios: new Map(espacios.map((e) => [e.codigo, e])),
    };
  }

  async function lista(t: Transaccion, espacios: readonly Espacio[], espacio: string | null, vista: Vista, url: URL): Promise<Lista | null> {
    const desde = leerCursorDeLaVista(url.searchParams.get(PARAMETROS.desde), vista);
    if (desde === undefined) return null;
    const pagina = await listarHilos(t, { pais, espacio }, vista, desde);
    return { vista, desde, hilos: pagina.hilos, siguiente: pagina.siguiente, firmas: await firmasDe(t, espacios, deLaLista(pagina.hilos)) };
  }

  async function inicio(t: Transaccion, url: URL): Promise<Pagina> {
    const vista = leerVista(url.searchParams.get(PARAMETROS.vista));
    if (vista === null) return NO_EXISTE;
    const datos = await lista(t, await listarEspacios(t, pais), null, vista, url);
    if (datos === null) return NO_EXISTE;
    return { estado: 200, pagina: (c) => paginaDeInicio(c, datos), guardar: true };
  }

  async function espacios(t: Transaccion): Promise<Pagina> {
    const todos = await listarEspacios(t, pais);
    return { estado: 200, pagina: (c) => paginaDeEspacios(c, todos), guardar: true };
  }

  // Todo espacio del país tiene su página, también uno archivado: lo que se publicó ahí sigue.
  async function espacio(t: Transaccion, codigo: string, url: URL): Promise<Pagina> {
    const vista = leerVista(url.searchParams.get(PARAMETROS.vista));
    if (vista === null) return NO_EXISTE;
    const todos = await listarEspacios(t, pais);
    const hallado = todos.find((e) => e.codigo === codigo);
    const nombre = hallado === undefined ? null : nombreDelEspacio(textos, hallado.codigo, hallado.tipo);
    if (hallado === undefined || nombre === null) return NO_EXISTE;
    const datos = await lista(t, todos, codigo, vista, url);
    if (datos === null) return NO_EXISTE;
    return { estado: 200, pagina: (c) => paginaDelEspacio(c, hallado, nombre, datos), guardar: true };
  }

  async function hilo(t: Transaccion, id: string): Promise<Pagina> {
    const encontrado = await leerHilo(t, pais, id);
    if (encontrado === null) return NO_EXISTE;
    const leido = encontrado.publicacion.enCirculacion ? encontrado : { ...encontrado, respuestas: soloLoDeLosDemas(encontrado.respuestas, encontrado.publicacion.autor) };
    // Retirado y sin nada de los demás que mostrar: 410 le dice a Google que lo olvide.
    if (!leido.publicacion.enCirculacion && !leido.respuestas.some((r) => r.enCirculacion)) {
      const autor = leido.publicacion.autor;
      return { estado: 410, pagina: (c) => paginaFuera(c, autor), guardar: true };
    }
    const cosas = [
      { id: leido.publicacion.id, autor: leido.publicacion.autor, esPublicacion: true },
      ...leido.respuestas.map((r) => ({ id: r.id, autor: r.autor, esPublicacion: false })),
    ];
    const firmas = await firmasDe(t, await listarEspacios(t, pais), cosas);
    return { estado: 200, pagina: (c) => paginaDelHilo(c, leido, firmas), guardar: true };
  }

  async function buscarTexto(t: Transaccion, url: URL): Promise<Pagina> {
    const texto = (url.searchParams.get(PARAMETROS.texto) ?? "").replace(CONTROLES, " ").replace(/\s+/g, " ").trim();
    const tope = LIMITES_DE_LA_COMUNIDAD.largoMaximoDeLaBusqueda;
    let busqueda: Busqueda;
    if (texto === "") busqueda = { estado: "vacia" };
    else if (texto.length > tope) busqueda = { estado: "larga", texto, tope };
    else {
      const { hilos, hayMas } = await buscar(t, pais, texto);
      busqueda = { estado: "hecha", texto, hilos, hayMas, firmas: await firmasDe(t, await listarEspacios(t, pais), deLaLista(hilos)) };
    }
    return { estado: 200, pagina: (c) => paginaDeBuscar(c, busqueda), guardar: true };
  }

  /** Lo que pide la ruta, ya en una transacción. Con el país cerrado, ninguna página muestra nada. */
  async function atenderRuta(t: Transaccion, ruta: RutaQueLee, url: URL): Promise<Respuesta | Pagina> {
    const abierta = await permiteLeer(t, pais);
    if (ruta.es === "mapa") {
      // Cerrada, la lista va vacía: nada de la comunidad para los buscadores.
      let lo: LoDeLaLista | null = null;
      if (abierta) {
        const { publicaciones, espaciosConPublicaciones } = await listarParaElMapa(t, pais);
        // Del índice, solo los espacios con algo publicado: uno vacío no es una página para buscar.
        lo = { publicaciones, espacios: espaciosDelIndice(await listarEspacios(t, pais)).filter((e) => espaciosConPublicaciones.has(e.codigo)) };
      }
      return { estado: 200, cuerpo: mapaDelSitio(origen, lo), tipo: "xml", guardar: true };
    }
    if (!abierta) return CERRADA;
    zona ??= await zonaDelPais(t, pais);
    switch (ruta.es) {
      case "inicio": return await inicio(t, url);
      case "espacios": return await espacios(t);
      case "buscar": return await buscarTexto(t, url);
      case "espacio": return await espacio(t, ruta.codigo, url);
      case "hilo": return await hilo(t, ruta.id);
    }
  }

  return async (pedido) => {
    const url = new URL(pedido.url);
    const camino = url.pathname.slice(PREFIJO_DE_LA_COMUNIDAD.length) || CAMINOS.inicio;
    const contexto = (): Contexto => ({ textos, idioma, ahoraMs: reloj(), zona, origen, sitio });
    const comoHtml = (p: Pagina): Respuesta => ({ estado: p.estado, cuerpo: p.pagina(contexto()).seguro, tipo: "html", guardar: p.guardar });
    if (camino === CAMINO_DE_LA_COPIA) return await copia(pedido);
    // HEAD responde lo mismo que GET, sin el cuerpo (RFC 9110): lo piden quienes revisan si un enlace sirve.
    const conCuerpo = pedido.method !== "HEAD";
    if (!METODOS_DE_LA_COMUNIDAD.includes(pedido.method)) {
      const respuesta = responder({ ...comoHtml(NO_EXISTE), estado: 405, guardar: false }, true);
      respuesta.headers.set("allow", METODOS_DE_LA_COMUNIDAD.join(", "));
      return respuesta;
    }
    const ruta = rutaDe(camino);
    if (ruta === null) return responder(comoHtml(NO_EXISTE), conCuerpo);
    if (ruta.es === "robots") return responder({ estado: 200, cuerpo: robots(origen), tipo: "texto", guardar: true }, conCuerpo);
    await tandaSiToca();
    try {
      const atendida = await prestar(repartidor, async (t) => await atenderRuta(t, ruta, url));
      return responder("cuerpo" in atendida ? atendida : comoHtml(atendida), conCuerpo);
    } catch (error) {
      anotar(error);
      return responder(comoHtml({ estado: 500, pagina: paginaDeError, guardar: false }), conCuerpo);
    }
  };
}
