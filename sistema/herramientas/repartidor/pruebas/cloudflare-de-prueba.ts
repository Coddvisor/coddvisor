// Un Cloudflare de prueba, para probar «Comprobar» de punta a punta sobre lo que
// arma el despliegue de verdad (las páginas, _headers y wrangler.json). Hace solo
// lo que dice la documentación de Cloudflare, leída el 29-nov-2026:
//   - una dirección que no está conectada no existe (como un nombre mal escrito);
//   - lo que cae en una carpeta que run_worker_first deja fuera («!/entrar/*») lo
//     sirven los archivos fijos, sin correr el Worker, con html_handling
//     «auto-trailing-slash» (/entrar/ es entrar/index.html, /x/aviso es
//     x/aviso.html) y con los encabezados de _headers que le tocan, unidos con una
//     coma cuando dos reglas ponen el mismo
//     (developers.cloudflare.com/workers/static-assets/headers/);
//   - lo demás lo atiende el Worker de verdad (repartir), con las variables
//     publicadas, sus archivos fijos sin _headers, frenos que dejan pasar y una
//     memoria por dirección como la del centro de datos.
// Lo que no hace: guarda antes de responder (el Worker de verdad, después; por
// eso «Comprobar» vuelve a pedir), su memoria no vence a los 60 segundos ni es
// una por centro de datos, un archivo que falta en una carpeta fija responde
// 404 en vez de pasar al Worker, y no cambia encabezados como podría hacerlo la
// zona (por ejemplo, su HSTS).
// No es un archivo de pruebas: lo usan comprobar.test.ts y comunidad-y-servicio.test.ts.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { LIMITES_DEL_REPARTIDOR, repartir, VARIABLES as DEL_WORKER, type EntornoDelRepartidor, type Guardado } from "../../../aplicaciones/repartidor/publico.ts";

/** Lo armado que lee el Cloudflare de prueba: la configuración publicada, la carpeta de las páginas y su _headers. */
export interface LoArmado {
  readonly configuracion: Record<string, unknown>;
  readonly paginas: string;
  readonly encabezados: string;
}

export interface OpcionesDeCloudflare {
  readonly armado: LoArmado;
  /** Las direcciones conectadas al Worker en el panel de Cloudflare. */
  readonly conectadas: readonly string[];
  /** Lo que responde la función de Supabase (con lo que hace Supabase delante). */
  readonly funcion: (pedido: Request) => Promise<Response>;
  /** Sin la memoria del centro de datos: el Worker no guarda nada. */
  readonly sinMemoria?: boolean;
  /** Cada pedido que llega, como «MÉTODO redirect dirección». */
  readonly pedidas?: string[];
  /** Los métodos que atiende la comunidad, si no son los de hoy (OpcionesDelRepartidor.metodosDeLaComunidad). */
  readonly metodosDeLaComunidad?: readonly string[];
}

const TIPOS_DE_ARCHIVO: Readonly<Record<string, string>> = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml" };

/** Un patrón de Cloudflare («/entrar/*», «https://comunidad.ejemplo.test/inicio/*») como expresión: el asterisco es cualquier cosa, también nada. */
const patron = (texto: string): RegExp => new RegExp(`^${texto.split("*").map((parte) => parte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);

/** Las reglas de _headers: el camino (o la dirección entera) y sus encabezados. */
function reglasDe(encabezados: string): ReadonlyArray<{ readonly patron: RegExp; readonly encabezados: ReadonlyArray<readonly [string, string]> }> {
  const reglas: Array<{ patron: RegExp; encabezados: Array<[string, string]> }> = [];
  for (const linea of encabezados.split("\n")) {
    if (linea.trim() === "" || linea.startsWith("#")) continue;
    if (!linea.startsWith(" ")) {
      reglas.push({ patron: patron(linea.trim()), encabezados: [] });
      continue;
    }
    const [nombre, ...valor] = linea.trim().split(":");
    reglas.at(-1)?.encabezados.push([(nombre ?? "").trim(), valor.join(":").trim()]);
  }
  return reglas;
}

/** El archivo que sirve Cloudflare para un camino, con html_handling «auto-trailing-slash». null si no hay. */
async function archivoDe(paginas: string, camino: string): Promise<{ readonly cuerpo: Buffer; readonly tipo: string } | null> {
  const candidatos = camino.endsWith("/") ? [`${camino}index.html`] : [`${camino}.html`, camino];
  for (const candidato of candidatos) {
    const archivo = path.join(paginas, ...candidato.split("/"));
    if (!archivo.startsWith(paginas)) return null;
    try {
      return { cuerpo: await readFile(archivo), tipo: TIPOS_DE_ARCHIVO[path.extname(archivo)] ?? "application/octet-stream" };
    } catch {
      // No está: el que sigue.
    }
  }
  return null;
}

/** Una memoria como la del centro de datos, en memoria: guarda por la dirección. */
function memoriaDePrueba(): Guardado {
  const guardadas = new Map<string, Response>();
  return { match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()), put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); } };
}

const sinFreno = { limit: (): Promise<{ success: boolean }> => Promise.resolve({ success: true }) };

/** Cómo se pide una dirección a este Cloudflare: como el fetch de Node. */
export function cloudflareDePrueba({ armado, conectadas, funcion, sinMemoria = false, pedidas = [], metodosDeLaComunidad }: OpcionesDeCloudflare): (direccion: string, opciones: RequestInit) => Promise<Response> {
  const reglas = reglasDe(armado.encabezados);
  const assets = armado.configuracion["assets"] as { readonly run_worker_first: readonly string[] };
  const sinWorker = assets.run_worker_first.filter((p) => p.startsWith("!")).map((p) => patron(p.slice(1)));
  const archivosFijos = {
    fetch: async (p: Request): Promise<Response> => {
      const archivo = await archivoDe(armado.paginas, new URL(p.url).pathname);
      return archivo === null ? new Response(null, { status: 404 }) : new Response(new Uint8Array(archivo.cuerpo), { headers: { "content-type": archivo.tipo } });
    },
  };
  const env: EntornoDelRepartidor = {
    ...(armado.configuracion["vars"] as Record<string, string>),
    [DEL_WORKER.paginas]: archivosFijos,
    [DEL_WORKER.frenoDeLaApi]: sinFreno,
    [DEL_WORKER.frenoDeBuscar]: sinFreno,
    [DEL_WORKER.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
  };
  const guardado = sinMemoria ? undefined : memoriaDePrueba();
  return async (direccion, opciones) => {
    const metodo = opciones.method ?? "GET";
    pedidas.push(`${metodo} ${String(opciones.redirect)} ${direccion}`);
    const url = new URL(direccion);
    if (!conectadas.includes(url.hostname)) throw new TypeError("fetch failed", { cause: new Error(`getaddrinfo ENOTFOUND ${url.hostname}`) });
    if (sinWorker.some((p) => p.test(url.pathname))) {
      const archivo = await archivoDe(armado.paginas, url.pathname);
      const headers = new Headers(archivo === null ? {} : { "content-type": archivo.tipo });
      for (const regla of reglas) {
        if (regla.patron.test(url.pathname) || regla.patron.test(`${url.origin}${url.pathname}`)) for (const [nombre, valor] of regla.encabezados) headers.append(nombre, valor);
      }
      return new Response(archivo === null || metodo === "HEAD" ? null : new Uint8Array(archivo.cuerpo), { status: archivo === null ? 404 : 200, headers });
    }
    const delWorker = await repartir(new Request(direccion, opciones), env, {
      anotar: () => undefined, pedirALaFuncion: funcion, ...(guardado === undefined ? {} : { guardado }), ...(metodosDeLaComunidad === undefined ? {} : { metodosDeLaComunidad }),
    });
    // Como llega por la red: el cuerpo entero, ya no atado a la copia que quedó
    // en la memoria (soltar una de dos copias espera a que se suelte la otra).
    return new Response(delWorker.body === null ? null : await delWorker.arrayBuffer(), { status: delWorker.status, headers: delWorker.headers });
  };
}

/** La cookie de bots que pone el frente de Cloudflare de Supabase en cada respuesta de una función (vista el 30-nov-2026). */
export const COOKIE_DE_SUPABASE = "__cf_bm=prueba-1764460800-1.0.1.1-x; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co";

/**
 * Los encabezados que agrega Supabase a cada respuesta de una función: los siete
 * que traía una el 22-dic-2026. Dicen el proyecto, la región, la versión y el
 * número del pedido. Una prueba de comprobar.test.ts exige que el Worker los
 * reconozca a todos (esDeSupabase). Los valores son de mentira, y cada uno
 * distinto de todo lo demás: así una prueba puede exigir que ninguno llegue al
 * registro.
 */
export const LO_QUE_AGREGA_SUPABASE: Readonly<Record<string, string>> = {
  "sb-project-ref": "proyectodeprueba0000",
  "sb-request-id": "pedido-de-prueba-0000",
  "sb-gateway-version": "version-de-prueba-0000",
  "x-deno-execution-id": "ejecucion-de-prueba-0000",
  "x-served-by": "servidor-de-prueba-0000",
  "x-sb-edge-region": "region-de-prueba-0000",
  "endpoint-load-metrics": "carga-de-prueba-0000",
};

/**
 * Lo que hace Supabase delante de la función: a un HEAD, 405 sin llamarla; a un
 * GET que responde text/html, se lo cambia a text/plain
 * (supabase.com/docs/guides/functions/limits y status-codes); y a toda respuesta
 * le agrega su cookie de bots (COOKIE_DE_SUPABASE) y sus encabezados
 * (LO_QUE_AGREGA_SUPABASE).
 */
export function detrasDeSupabase(atender: (pedido: Request) => Promise<Response>): (pedido: Request) => Promise<Response> {
  return async (pedido) => {
    if (pedido.method === "HEAD") {
      return new Response('{"code":"METHOD_NOT_ALLOWED"}', { status: 405, headers: { "content-type": "application/json", "set-cookie": COOKIE_DE_SUPABASE, ...LO_QUE_AGREGA_SUPABASE } });
    }
    const respuesta = await atender(pedido);
    const reescrita = new Response(respuesta.body, respuesta);
    reescrita.headers.append("set-cookie", COOKIE_DE_SUPABASE);
    for (const [nombre, valor] of Object.entries(LO_QUE_AGREGA_SUPABASE)) reescrita.headers.set(nombre, valor);
    if (pedido.method === "GET" && (respuesta.headers.get("content-type") ?? "").startsWith("text/html")) reescrita.headers.set("content-type", "text/plain");
    return reescrita;
  };
}

/** Lee lo que dejó armarElDespliegue en su carpeta: la configuración y el _headers. */
export async function leerLoArmado({ configuracion, paginas }: { readonly configuracion: string; readonly paginas: string }): Promise<LoArmado> {
  return {
    configuracion: JSON.parse(await readFile(configuracion, "utf8")) as Record<string, unknown>,
    paginas,
    encabezados: await readFile(path.join(paginas, "_headers"), "utf8"),
  };
}
