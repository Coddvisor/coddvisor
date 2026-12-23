// El repartidor en dos direcciones (comunidad-etapa-2.md, sección 1): lo de la
// comunidad va a la función con su propio camino, sus archivos fijos salen de
// Cloudflare, solo con cifrado y con su política de seguridad, por el freno
// ancho (y la búsqueda, por el suyo); de la consulta pasa solo lo que cambia
// cada página; lo que es igual para todos se guarda hasta 60 segundos, sin
// hacer esperar a nadie, y nunca para quien trae una cookie de Coddvisor; lo que
// responde la función sale con su tipo de verdad aunque Supabase lo cambie; si
// un freno corta o la función no responde, quien lee ve un aviso y no un JSON.
// Y el panel sigue igual, solo en su dirección: a cualquier otra, 404.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Worker, {
  AVISOS_DE_LA_COMUNIDAD, CAMINO_DE_BUSCAR, CAMINO_DE_LA_COPIA, CAMINO_DEL_ICONO, ENCABEZADOS, ERRORES, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD, PORTADA_DEL_PANEL, PREFIJO_DE_LAS_COOKIES,
  pedirLaCopia, PREFIJO_DE_LA_COMUNIDAD, PRIMER_ESTADO_DE_FALLA, RELOJ_DE_LA_COPIA, repartir, SALIO_DE_LO_GUARDADO, SEGURIDAD_DE_LA_COMUNIDAD, SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD, VARIABLES,
  type ContextoDelWorker, type EntornoDelRepartidor, type Freno, type Guardado,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const COMUNIDAD = "comunidad.coddvisor.test";
const PANEL = "app.coddvisor.test";
const APP = `https://${PANEL}`;
/** Los tipos por su nombre, para buscar uno por un texto cualquiera. */
const TIPOS: Readonly<Record<string, string>> = TIPOS_DE_LA_COMUNIDAD;
const HTML = TIPOS_DE_LA_COMUNIDAD.html;
/**
 * Los métodos de la comunidad cuando el servicio tenga rutas que escriben. Hoy
 * lo que lleva cuerpo no llega a la función (comunidad-metodos.test.ts): con
 * esta lista, sí.
 */
const PARA_ESCRIBIR: readonly string[] = [...METODOS_DE_LA_COMUNIDAD, "POST"];

function freno(pasan = Number.POSITIVE_INFINITY): Freno & { claves: string[] } {
  const claves: string[] = [];
  return { claves, limit: ({ key }) => { claves.push(key); return Promise.resolve({ success: claves.length <= pasan }); } };
}

/** Una caché como la del centro de datos, en memoria: guarda por la dirección. */
function guardadoDePrueba(): Guardado & { guardadas: Map<string, Response> } {
  const guardadas = new Map<string, Response>();
  return {
    guardadas,
    match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()),
    put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); },
  };
}

/**
 * Lo que responde el servicio por una página de la comunidad
 * (aplicaciones/servicio/comunidad/rutas.ts): el cuerpo, su tipo y el nombre del
 * tipo en su encabezado, y si Cloudflare la puede guardar.
 */
function pagina(cuerpo: string | null = "<!doctype html>", { tipo = "html", estado = 200, guardar = true }: { tipo?: string; estado?: number; guardar?: boolean } = {}): Response {
  return new Response(cuerpo, {
    status: estado,
    headers: { "content-type": TIPOS[tipo] ?? "text/html", [ENCABEZADOS.tipo]: tipo, "cache-control": guardar ? "public, max-age=0, s-maxage=60" : "no-store" },
  });
}

/** Los métodos que atiende una función de Supabase: «Edge Functions only support: GET, POST, PUT, PATCH, DELETE, and OPTIONS». */
const METODOS_DE_SUPABASE: ReadonlySet<string> = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

/**
 * Lo que hace Supabase con un pedido a una función por su dirección, según su
 * documentación: a un método que no está en su lista (HEAD) le responde 405 sin
 * llamar a la función (supabase.com/docs/guides/functions/status-codes), y «GET
 * requests that return text/html will be rewritten to text/plain»
 * (supabase.com/docs/guides/functions/limits). Las dos, leídas el 28-nov-2026.
 */
function comoSupabase(respuesta: () => Response, metodo: string): Response {
  if (!METODOS_DE_SUPABASE.has(metodo)) return new Response('{"code":"METHOD_NOT_ALLOWED"}', { status: 405, headers: { "content-type": "application/json" } });
  const original = respuesta();
  if (metodo !== "GET" || !(original.headers.get("content-type") ?? "").startsWith("text/html")) return original;
  const reescrita = new Response(original.body, original);
  reescrita.headers.set("content-type", "text/plain");
  return reescrita;
}

interface Opciones {
  readonly respuesta?: (p: Request) => Response;
  readonly comunidad?: string | null;
  readonly panel?: string | null;
  readonly frenoDeLaApi?: Freno & { claves: string[] };
  readonly frenoDeBuscar?: Freno & { claves: string[] };
  /** Si los archivos fijos traen los avisos que arma el despliegue. */
  readonly avisos?: boolean;
  readonly guardado?: Guardado & { guardadas: Map<string, Response> };
  readonly contexto?: ContextoDelWorker;
  readonly funcionCaida?: boolean;
  /** Los métodos que atiende la comunidad, si no son los de hoy (PARA_ESCRIBIR). */
  readonly metodosDeLaComunidad?: readonly string[];
}

function montar({
  respuesta = (): Response => pagina(), comunidad = COMUNIDAD, panel = PANEL, frenoDeLaApi = freno(), frenoDeBuscar = freno(), avisos = true,
  guardado = guardadoDePrueba(), contexto, funcionCaida = false, metodosDeLaComunidad,
}: Opciones = {}) {
  const pedidos: Request[] = [];
  const archivos: Request[] = [];
  const anotado: string[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch: (p: Request): Promise<Response> => {
        archivos.push(p);
        const camino = new URL(p.url).pathname;
        if (Object.values(AVISOS_DE_LA_COMUNIDAD).includes(camino as never)) {
          return Promise.resolve(avisos ? new Response(`<!doctype html><title>${camino}</title>`, { headers: { "content-type": "text/html" } }) : new Response(null, { status: 404 }));
        }
        return Promise.resolve(new Response("body { }", { headers: { "content-type": "text/css" } }));
      },
    },
    [VARIABLES.frenoDeLaApi]: frenoDeLaApi,
    [VARIABLES.frenoDeBuscar]: frenoDeBuscar,
    [VARIABLES.funcion]: FUNCION,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    ...(panel === null ? {} : { [VARIABLES.panel]: panel }),
    ...(comunidad === null ? {} : { [VARIABLES.comunidad]: comunidad }),
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => {
      pedidos.push(p);
      return funcionCaida ? Promise.reject(new TypeError("red caída")) : Promise.resolve(comoSupabase(() => respuesta(p), p.method));
    },
    guardado,
    ...(contexto === undefined ? {} : { contexto }),
    ...(metodosDeLaComunidad === undefined ? {} : { metodosDeLaComunidad }),
  };
  const pedir = (camino: string, init: RequestInit = {}, base = `https://${COMUNIDAD}`) => repartir(new Request(`${base}${camino}`, init), env as EntornoDelRepartidor, opciones);
  return { pedidos, archivos, anotado, guardado, frenoDeLaApi, frenoDeBuscar, pedir, env, opciones };
}

describe("la dirección de la comunidad", () => {
  it("sus páginas van a la función con el camino de la comunidad, la consulta, la región, el secreto y la IP", async () => {
    const m = montar();
    const r = await m.pedir("/espacio/caja?vista=nuevo", { headers: { "cf-connecting-ip": "203.0.113.7" } });
    assert.equal(r.status, 200);
    assert.equal(m.pedidos.length, 1);
    const p = m.pedidos[0] as Request;
    assert.equal(p.url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/espacio/caja?vista=nuevo`);
    assert.equal(p.headers.get(ENCABEZADOS.region), "sa-east-1");
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.ip), "203.0.113.7");
    for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, nombre);
  });

  it("la portada de la comunidad también es una página: no lleva a entrar", async () => {
    const m = montar();
    const r = await m.pedir("/");
    assert.equal(r.status, 200);
    assert.equal((m.pedidos[0] as Request).url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/`);
  });

  it("sus estilos, colores y logos salen de los archivos fijos, sin la función", async () => {
    const m = montar();
    for (const camino of ["/comunidad/comunidad.css", "/marca/colores.css", "/diseno/medidas.css"]) {
      const r = await m.pedir(camino);
      assert.equal(r.status, 200, camino);
      assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
    }
    assert.equal(m.pedidos.length, 0);
    assert.equal(m.archivos.length, 3);
  });

  it("de la consulta pasa solo lo que lee cada página: la vista y desde dónde sigue en el inicio y en un espacio, lo que se busca en la búsqueda, y nada en las demás", async () => {
    const m = montar();
    const casos: ReadonlyArray<readonly [string, string]> = [
      ["/espacio/caja?utm_source=whatsapp&desde=5.abc&fbclid=x&vista=nuevo&vista=sirvio&q=yape", "/espacio/caja?vista=nuevo&desde=5.abc"],
      ["/?q=yape&desde=7.x&vista=nuevo", "/?vista=nuevo&desde=7.x"],
      [`${CAMINO_DE_BUSCAR}?q=yape%20caja&pagina=2&vista=nuevo&desde=1.x`, `${CAMINO_DE_BUSCAR}?q=yape+caja`],
      ["/hilo/abc?ref=1&vista=nuevo&desde=1.x&q=yape", "/hilo/abc"],
      ["/espacios?vista=nuevo", "/espacios"],
      ["/sitemap.xml?desde=1.x", "/sitemap.xml"],
      ["/robots.txt?q=yape", "/robots.txt"],
      // Una página que no es de la lista (o un espacio sin código) no lee nada.
      ["/espacio?vista=nuevo", "/espacio"],
      ["/buscar/?q=yape", "/buscar/"],
    ];
    for (const [pedida, reenviada] of casos) {
      await m.pedir(pedida);
      assert.equal(m.pedidos.at(-1)?.url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}${reenviada}`, pedida);
    }
  });

  it("la búsqueda pasa además por su propio freno; las demás páginas, no", async () => {
    const m = montar({ frenoDeBuscar: freno(1) });
    assert.equal((await m.pedir(`${CAMINO_DE_BUSCAR}?q=yape`, { headers: { "cf-connecting-ip": "203.0.113.7" } })).status, 200);
    const r = await m.pedir(`${CAMINO_DE_BUSCAR}?q=boleta`, { headers: { "cf-connecting-ip": "203.0.113.7" } });
    assert.equal(r.status, 429);
    assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
    assert.equal((await m.pedir("/espacios", { headers: { "cf-connecting-ip": "203.0.113.7" } })).status, 200);
    assert.deepEqual(m.frenoDeBuscar.claves, ["203.0.113.7", "203.0.113.7"]);
    // Lo que ya está guardado no gasta ningún freno.
    assert.equal((await m.pedir(`${CAMINO_DE_BUSCAR}?q=yape`, { headers: { "cf-connecting-ip": "203.0.113.7" } })).status, 200);
    assert.equal(m.frenoDeBuscar.claves.length, 2);
  });

  it("el ícono que el navegador pide solo no llama a la función ni gasta el freno", async () => {
    const m = montar();
    const r = await m.pedir(CAMINO_DEL_ICONO);
    assert.equal(r.status, 404);
    assert.equal(r.headers.get("cache-control"), `public, max-age=${String(LIMITES_DEL_REPARTIDOR.guardarElIconoS)}`);
    assert.equal(m.pedidos.length + m.archivos.length + m.frenoDeLaApi.claves.length, 0);
  });

  it("sin cifrar: una página para leer va a la misma por https; lo que cambia algo no sigue", async () => {
    const m = montar();
    const r = await m.pedir("/hilo/abc?vista=nuevo", {}, `http://${COMUNIDAD}`);
    assert.equal(r.status, 301);
    assert.equal(r.headers.get("location"), `https://${COMUNIDAD}/hilo/abc?vista=nuevo`);
    const post = await m.pedir("/algo", { method: "POST", body: "{}" }, `http://${COMUNIDAD}`);
    assert.equal(post.status, 403);
    assert.equal(m.pedidos.length, 0);
  });

  it("pasa por el freno ancho antes de ir a la función; si el freno corta, 429", async () => {
    const m = montar({ frenoDeLaApi: freno(1) });
    assert.equal((await m.pedir("/uno")).status, 200);
    const r = await m.pedir("/dos");
    assert.equal(r.status, 429);
    assert.equal(m.pedidos.length, 1);
  });
});

describe("el tipo de lo que responde la función", () => {
  it("Supabase cambia el text/html a text/plain: el Worker pone el tipo que dice el servicio y quita su encabezado", async () => {
    const m = montar();
    const r = await m.pedir("/espacios");
    assert.equal(r.headers.get("content-type"), HTML);
    assert.equal(r.headers.get(ENCABEZADOS.tipo), null);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.equal(await r.text(), "<!doctype html>");
  });

  it("lo guardado también queda con su tipo, y quien llega después lo recibe así, sin pasar por la función", async () => {
    const m = montar();
    await m.pedir("/espacios");
    const guardada = m.guardado.guardadas.get(`https://${COMUNIDAD}/espacios`);
    assert.equal(guardada?.headers.get("content-type"), HTML);
    assert.equal(guardada?.headers.get(ENCABEZADOS.tipo), null);
    const segunda = await m.pedir("/espacios");
    assert.equal(segunda.headers.get("content-type"), HTML);
    assert.equal(m.pedidos.length, 1);
  });

  it("la lista para los buscadores es XML, robots.txt es texto, y un pedido HEAD, que llega a la función como GET, también lleva su tipo", async () => {
    const m = montar({
      respuesta: (p) => {
        const camino = new URL(p.url).pathname;
        if (camino.endsWith("/sitemap.xml")) return pagina("<urlset/>", { tipo: "xml" });
        if (camino.endsWith("/robots.txt")) return pagina("User-agent: *", { tipo: "texto" });
        return pagina();
      },
    });
    assert.equal((await m.pedir("/sitemap.xml")).headers.get("content-type"), TIPOS_DE_LA_COMUNIDAD.xml);
    assert.equal((await m.pedir("/robots.txt")).headers.get("content-type"), TIPOS_DE_LA_COMUNIDAD.texto);
    const head = await m.pedir("/hilo/abc", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), HTML);
    assert.equal(head.headers.get(ENCABEZADOS.tipo), null);
    assert.equal(await head.text(), "");
  });

  it("sin el nombre del tipo, o con uno que no está en su lista, deja el tipo que vino", async () => {
    for (const [nombre, respuesta] of [
      ["sin el nombre", () => new Response("{\"error\":\"no_existe\"}", { status: 404, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } })],
      ["con otro nombre", () => new Response("x", { headers: { "content-type": "application/pdf", [ENCABEZADOS.tipo]: "pdf" } })],
      ["con un nombre heredado", () => new Response("x", { headers: { "content-type": "application/octet-stream", [ENCABEZADOS.tipo]: "constructor" } })],
    ] as const) {
      const m = montar({ respuesta });
      const r = await m.pedir("/espacios");
      const vino = respuesta().headers.get("content-type");
      assert.equal(r.headers.get("content-type"), vino, nombre);
      assert.equal(r.headers.get(ENCABEZADOS.tipo), null, nombre);
    }
  });
});

describe("lo que ve quien lee cuando el Worker no trae la página", () => {
  const ip = { headers: { "cf-connecting-ip": "203.0.113.7" } };

  it("si un freno corta, el aviso «demasiados», con 429, cuánto esperar, sin guardar y con la seguridad de la comunidad", async () => {
    for (const m of [montar({ frenoDeLaApi: freno(0) }), montar({ frenoDeBuscar: freno(0) })]) {
      const r = await m.pedir(`${CAMINO_DE_BUSCAR}?q=yape`, ip);
      assert.equal(r.status, 429);
      assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
      assert.equal(r.headers.get("cache-control"), "no-store");
      assert.equal(r.headers.get("content-type"), HTML);
      assert.equal(await r.text(), `<!doctype html><title>${AVISOS_DE_LA_COMUNIDAD.demasiados}</title>`);
      for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, nombre);
      assert.equal(m.pedidos.length, 0);
      assert.equal(m.guardado.guardadas.size, 0);
    }
  });

  it("si la función no responde, el aviso «interno» con 502; si el freno no responde, con 503", async () => {
    const caida = montar({ funcionCaida: true });
    const r502 = await caida.pedir("/espacios");
    assert.equal(r502.status, 502);
    assert.equal(await r502.text(), `<!doctype html><title>${AVISOS_DE_LA_COMUNIDAD.interno}</title>`);
    assert.deepEqual(caida.anotado, ["La función no respondió: TypeError"]);
    const roto: Freno & { claves: string[] } = { claves: [], limit: () => Promise.reject(new RangeError("sin enlace")) };
    const r503 = await montar({ frenoDeLaApi: roto }).pedir("/espacios");
    assert.equal(r503.status, 503);
    assert.equal(r503.headers.get("retry-after"), null);
    assert.equal(r503.headers.get("content-type"), HTML);
    assert.equal(await r503.text(), `<!doctype html><title>${AVISOS_DE_LA_COMUNIDAD.interno}</title>`);
  });

  it("si Supabase responde su propia falla (500 o más, sin el tipo del servicio), el aviso «interno» con el mismo estado, sin guardar y sin el JSON de Supabase", async () => {
    // Lo que responde Supabase cuando la función no arranca (503 BOOT_ERROR), se pasa de su
    // tiempo (504) o de sus recursos (546): supabase.com/docs/guides/functions/status-codes,
    // leída el 28-nov-2026. Su cuerpo no está documentado: aquí, un JSON.
    for (const estado of [PRIMER_ESTADO_DE_FALLA, 503, 504, 546]) {
      const m = montar({
        respuesta: () => new Response('{"code":"BOOT_ERROR","message":"Function failed to start"}', {
          status: estado, headers: { "content-type": "application/json", "sb-error-code": "BOOT_ERROR", "cache-control": "public, max-age=0, s-maxage=60" },
        }),
      });
      for (const metodo of ["GET", "HEAD"]) {
        const r = await m.pedir("/espacios", { method: metodo });
        assert.equal(r.status, estado, `${metodo} ${String(estado)}`);
        assert.equal(r.headers.get("content-type"), HTML);
        assert.equal(r.headers.get("cache-control"), "no-store");
        assert.equal(await r.text(), metodo === "HEAD" ? "" : `<!doctype html><title>${AVISOS_DE_LA_COMUNIDAD.interno}</title>`);
        for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, nombre);
      }
      assert.equal(m.guardado.guardadas.size, 0, String(estado));
      assert.ok(m.anotado.some((a) => a.includes(String(estado))), m.anotado.join("\n"));
    }
  });

  it("la falla que arma el propio servicio (con su tipo) sale tal cual, y lo de menos de 500 sin el tipo también, en JSON: el paso 8.6 lo usa", async () => {
    const propia = montar({ respuesta: () => pagina("<!doctype html><p>Algo falló</p>", { estado: PRIMER_ESTADO_DE_FALLA, guardar: false }) });
    const r = await propia.pedir("/espacios");
    assert.equal(r.status, PRIMER_ESTADO_DE_FALLA);
    assert.equal(r.headers.get("content-type"), HTML);
    assert.equal(await r.text(), "<!doctype html><p>Algo falló</p>");
    assert.equal(propia.archivos.length, 0, "no buscó el aviso");
    for (const estado of [400, 404, 405, 429, PRIMER_ESTADO_DE_FALLA - 1]) {
      const m = montar({ respuesta: () => new Response('{"error":"no_existe"}', { status: estado, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }) });
      const r4 = await m.pedir("/espacios");
      assert.equal(r4.status, estado);
      assert.equal(r4.headers.get("content-type"), "application/json; charset=utf-8");
      assert.deepEqual(await r4.json(), { error: "no_existe" });
    }
  });

  it("a un pedido HEAD, el mismo aviso sin cuerpo", async () => {
    const r = await montar({ frenoDeLaApi: freno(0) }).pedir("/espacios", { method: "HEAD" });
    assert.equal(r.status, 429);
    assert.equal(r.headers.get("content-type"), HTML);
    assert.equal(await r.text(), "");
  });

  it("si el aviso no está entre los archivos fijos, lo de siempre en JSON, con la seguridad de la comunidad, y queda anotado", async () => {
    const m = montar({ frenoDeLaApi: freno(0), avisos: false });
    const r = await m.pedir("/espacios", ip);
    assert.equal(r.status, 429);
    assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
    assert.deepEqual(await r.json(), { error: ERRORES.demasiados });
    assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
    assert.ok(m.anotado.some((a) => a.includes(AVISOS_DE_LA_COMUNIDAD.demasiados)), m.anotado.join("\n"));
  });

  // Hasta el 11-dic-2026, el freno y la falla de /api del panel salían en JSON, para
  // que su pantalla los tradujera. Desde que /api del panel se retiró, no pasa por el
  // freno ni llega a la función: responde siempre lo mismo, también en JSON.
  it("en el panel, /api no pasa por el freno ni por la función: responde retirada, en JSON y sin los avisos de la comunidad", async () => {
    for (const m of [montar({ frenoDeLaApi: freno(0) }), montar({ funcionCaida: true })]) {
      const r = await m.pedir("/api/negocios", ip, APP);
      assert.equal(r.status, 410);
      assert.deepEqual(await r.json(), { error: ERRORES.noDisponible });
      assert.equal(m.pedidos.length + m.archivos.length, 0);
    }
  });
});

describe("lo que se guarda", () => {
  it("lo igual para todos se guarda: la segunda vez sale de lo guardado, sin la función ni el freno, y dice que salió de ahí", async () => {
    const m = montar();
    const primera = await m.pedir("/espacios");
    assert.equal(primera.headers.get(ENCABEZADOS.guardada), null);
    const r = await m.pedir("/espacios");
    assert.equal(r.status, 200);
    assert.equal(r.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
    assert.equal(m.pedidos.length, 1);
    assert.equal(m.frenoDeLaApi.claves.length, 1);
    assert.equal(r.headers.get("content-security-policy"), SEGURIDAD_DE_LA_COMUNIDAD["content-security-policy"]);
    // Lo que se guarda no lleva la marca: la pone el Worker al servirlo.
    assert.equal(m.guardado.guardadas.get(`https://${COMUNIDAD}/espacios`)?.headers.get(ENCABEZADOS.guardada), null);
  });

  it("lo que sale de lo guardado le dice al navegador que no lo guarde, aunque Cloudflare lo devuelva con el «Browser Cache TTL» de la zona", async () => {
    // Medido el 30-nov-2026 en lo que recibe el navegador: lo guardado llega con max-age=14400 (las 4 horas de la zona) y la primera, con max-age=0.
    // Se supone que la zona lo pone en lo que devuelve cache.match (sin confirmar: lo confirma «Comprobar» después de publicar).
    const conLaZona: Guardado & { guardadas: Map<string, Response> } = {
      ...guardadoDePrueba(),
      match: (p) => {
        const guardada = conLaZona.guardadas.get(p.url);
        if (guardada === undefined) return Promise.resolve(undefined);
        const deCloudflare = guardada.clone();
        const marcas = new Headers(deCloudflare.headers);
        marcas.set("cache-control", "public, max-age=14400, s-maxage=60");
        return Promise.resolve(new Response(deCloudflare.body, { status: deCloudflare.status, headers: marcas }));
      },
    };
    const m = montar({ guardado: conLaZona });
    const primera = await m.pedir("/espacios");
    assert.equal(primera.headers.get("cache-control"), "public, max-age=0, s-maxage=60");
    for (const metodo of ["GET", "HEAD"]) {
      const r = await m.pedir("/espacios", { method: metodo });
      assert.equal(r.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO, metodo);
      assert.equal(r.headers.get("cache-control"), "public, max-age=0, s-maxage=60", metodo);
    }
    assert.equal(m.pedidos.length, 1);
  });

  it("lo que sale de lo guardado conserva el s-maxage con que se guardó, en 200, 404 y 410, y nunca más que el tope", async () => {
    for (const estado of [200, 404, 410]) {
      const zona = (sMaxAge: number): Guardado & { guardadas: Map<string, Response> } => {
        const g: Guardado & { guardadas: Map<string, Response> } = {
          ...guardadoDePrueba(),
          match: (p) => {
            const guardada = g.guardadas.get(p.url)?.clone();
            if (guardada === undefined) return Promise.resolve(undefined);
            const marcas = new Headers(guardada.headers);
            marcas.set("cache-control", `public, max-age=14400, s-maxage=${String(sMaxAge)}`);
            return Promise.resolve(new Response(guardada.body, { status: guardada.status, headers: marcas }));
          },
        };
        return g;
      };
      const respuesta = (): Response => new Response("x", { status: estado, headers: { "content-type": "text/html", [ENCABEZADOS.tipo]: "html", "cache-control": "public, max-age=0, s-maxage=30" } });
      const conTreinta = montar({ guardado: zona(30), respuesta });
      await conTreinta.pedir("/espacios");
      const r = await conTreinta.pedir("/espacios");
      assert.equal(r.status, estado);
      assert.equal(r.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO, String(estado));
      assert.equal(r.headers.get("cache-control"), "public, max-age=0, s-maxage=30", String(estado));
      // Si lo devuelto dijera más que el tope, sale con el tope.
      const conSeiscientos = montar({ guardado: zona(600), respuesta });
      await conSeiscientos.pedir("/espacios");
      assert.equal((await conSeiscientos.pedir("/espacios")).headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)}`, String(estado));
    }
  });

  it("lo que sale de lo guardado sin ninguna marca también sale con max-age=0, y con el tope de lo guardado", async () => {
    const sinMarca: Guardado & { guardadas: Map<string, Response> } = {
      ...guardadoDePrueba(),
      match: (p) => {
        const guardada = sinMarca.guardadas.get(p.url)?.clone();
        if (guardada === undefined) return Promise.resolve(undefined);
        const marcas = new Headers(guardada.headers);
        marcas.delete("cache-control");
        return Promise.resolve(new Response(guardada.body, { status: guardada.status, headers: marcas }));
      },
    };
    const m = montar({ guardado: sinMarca });
    await m.pedir("/espacios");
    const r = await m.pedir("/espacios");
    assert.equal(r.headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)}`);
  });

  it("nunca más de 60 segundos, aunque la función pida más", async () => {
    const m = montar({ respuesta: () => new Response("x", { headers: { "cache-control": "public, max-age=0, s-maxage=600" } }) });
    await m.pedir("/espacios");
    const guardada = m.guardado.guardadas.get(`https://${COMUNIDAD}/espacios`);
    assert.equal(guardada?.headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)}`);
  });

  it("no se guarda: lo que la función no marca, lo que dice private, no-store o no-cache, lo que pone una cookie, un error, ni lo que no es para leer", async () => {
    for (const [nombre, respuesta, init] of [
      ["sin s-maxage", () => new Response("x", { headers: { "cache-control": "no-store" } }), {}],
      ["private", () => new Response("x", { headers: { "cache-control": "private, s-maxage=60" } }), {}],
      ["no-store", () => new Response("x", { headers: { "cache-control": "public, s-maxage=60, no-store" } }), {}],
      ["no-cache", () => new Response("x", { headers: { "cache-control": "s-maxage=60,no-cache" } }), {}],
      ["con cookie", () => new Response("x", { headers: { "cache-control": "public, s-maxage=60", "set-cookie": "a=b" } }), {}],
      ["un error", () => new Response("x", { status: 500, headers: { "cache-control": "public, s-maxage=60" } }), {}],
      ["un POST", () => new Response("x", { headers: { "cache-control": "public, s-maxage=60" } }), { method: "POST", body: "{}" }],
    ] as const) {
      // El POST, como cuando el servicio tenga rutas que escriben: hoy ni llega a la función.
      const m = montar({ respuesta, metodosDeLaComunidad: PARA_ESCRIBIR });
      await m.pedir("/pagina", init);
      // Llegó a la función: si no, no guardar no diría nada.
      assert.equal(m.pedidos.length, 1, `${nombre}: llegó a la función`);
      assert.equal(m.guardado.guardadas.size, 0, nombre);
    }
  });

  it("la cookie de bots que pone el frente de Supabase (Domain=supabase.co) no impide guardar ni llega al navegador", async () => {
    // La pone Cloudflare delante de las funciones de Supabase, no el servicio: el
    // navegador la rechaza igual, porque su Domain no es el de la comunidad.
    const deSupabase = "__cf_bm=abc.def-1764460800-1.0.1.1-xyz; HttpOnly; SameSite=None; Partitioned; Secure; Path=/; Domain=supabase.co";
    const m = montar({ respuesta: () => new Response("<p>espacios</p>", { headers: { "cache-control": "public, max-age=0, s-maxage=60", "set-cookie": deSupabase } }) });
    const primera = await m.pedir("/espacios");
    assert.deepEqual(primera.headers.getSetCookie(), []);
    assert.ok(m.guardado.guardadas.has(`https://${COMUNIDAD}/espacios`));
    assert.deepEqual(m.guardado.guardadas.get(`https://${COMUNIDAD}/espacios`)?.headers.getSetCookie(), []);
    const segunda = await m.pedir("/espacios");
    assert.equal(segunda.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
    assert.deepEqual(segunda.headers.getSetCookie(), []);
    assert.equal(m.pedidos.length, 1);
  });

  it("se quita solo la cookie que el navegador rechazaría por su Domain; la de la comunidad pasa y no se guarda la página", async () => {
    for (const [nombre, cookies, pasan] of [
      ["sin Domain", ["a=b; Path=/"], ["a=b; Path=/"]],
      ["Domain de la comunidad", [`a=b; Domain=${COMUNIDAD}`], [`a=b; Domain=${COMUNIDAD}`]],
      ["Domain de lo que la contiene, con punto y en mayúsculas", ["a=b; domain=.CODDVISOR.TEST"], ["a=b; domain=.CODDVISOR.TEST"]],
      ["Domain vacío vale como sin Domain", ["a=b; Domain="], ["a=b; Domain="]],
      ["una propia y una de Supabase", ["a=b; Path=/", "__cf_bm=x; Domain=supabase.co; Path=/"], ["a=b; Path=/"]],
      ["vale el último Domain", ["a=b; Domain=supabase.co; Domain=coddvisor.test"], ["a=b; Domain=supabase.co; Domain=coddvisor.test"]],
      // El navegador recorta solo el espacio y la tabulación: con un espacio duro delante, el atributo no se llama Domain.
      ["un espacio duro delante de Domain no es Domain", ["a=b;\u00a0Domain=supabase.co"], ["a=b;\u00a0Domain=supabase.co"]],
    ] as const) {
      const m = montar({
        respuesta: () => {
          const h = new Headers({ "cache-control": "public, max-age=0, s-maxage=60" });
          for (const c of cookies) h.append("set-cookie", c);
          return new Response("x", { headers: h });
        },
      });
      const r = await m.pedir("/espacios");
      assert.deepEqual(r.headers.getSetCookie(), [...pasan], nombre);
      assert.equal(m.guardado.guardadas.size, 0, nombre);
    }
  });

  it("una cookie de un nombre que solo se parece al de la comunidad es ajena: se quita, y la página se guarda", async () => {
    // munidad.coddvisor.test termina igual que la dirección, pero sin el punto que la separa: es otro nombre.
    // Un Domain vacío no cuenta y deja el anterior (RFC 6265, 5.2.3); con espacios alrededor del = sigue siendo Domain.
    for (const ajena of ["a=b; Domain=otrocoddvisor.test", "a=b; Domain=munidad.coddvisor.test", `a=b; Domain=${COMUNIDAD}.otro.test`, "a=b; Domain=supabase.co; Domain=otro.test", "a=b; Domain=supabase.co; Domain=", "a=b; Domain = supabase.co"]) {
      const m = montar({ respuesta: () => new Response("x", { headers: { "cache-control": "public, max-age=0, s-maxage=60", "set-cookie": ajena } }) });
      const r = await m.pedir("/espacios");
      assert.deepEqual(r.headers.getSetCookie(), [], ajena);
      assert.equal(m.guardado.guardadas.size, 1, ajena);
    }
  });

  it("quien trae cualquier cookie de Coddvisor nunca recibe lo guardado, ni deja nada guardado", async () => {
    const m = montar();
    await m.pedir("/espacios");
    for (const cookie of [`otra=1; ${PREFIJO_DE_LAS_COOKIES}comunidad=pase`, `${PREFIJO_DE_LAS_COOKIES}sesion=x`, `${PREFIJO_DE_LAS_COOKIES}lo-que-venga=1`, "__host-CODDVISOR-comunidad=x"]) {
      await m.pedir("/espacios", { headers: { cookie } });
      await m.pedir("/mio", { headers: { cookie } });
    }
    assert.equal(m.pedidos.length, 9);
    assert.equal(m.guardado.guardadas.has(`https://${COMUNIDAD}/mio`), false);
    // Una cookie de otro sitio, en cambio, no cambia la página.
    await m.pedir("/espacios", { headers: { cookie: "_ga=1; coddvisor-tema=oscuro" } });
    assert.equal(m.pedidos.length, 9);
  });

  it("lo guardado se busca por la dirección sola: sin las cookies ni los encabezados de quien pidió primero", async () => {
    const m = montar();
    await m.pedir("/espacios", { headers: { cookie: "otra=1", "cf-connecting-ip": "203.0.113.7" } });
    const [clave] = [...m.guardado.guardadas.keys()];
    assert.equal(clave, `https://${COMUNIDAD}/espacios`);
  });

  it("un enlace compartido con algo de más en la consulta sale de lo guardado: no arma otra página", async () => {
    const m = montar();
    await m.pedir("/?vista=nuevo");
    for (const otra of ["/?vista=nuevo&utm_source=whatsapp", "/?fbclid=abc&vista=nuevo", "/?vista=nuevo&vista=sirvio", "/?q=yape&vista=nuevo"]) {
      assert.equal((await m.pedir(otra)).status, 200, otra);
    }
    await m.pedir("/hilo/abc");
    await m.pedir("/hilo/abc?vista=nuevo&desde=1.x");
    assert.equal(m.pedidos.length, 2);
    assert.deepEqual([...m.guardado.guardadas.keys()], [`https://${COMUNIDAD}/?vista=nuevo`, `https://${COMUNIDAD}/hilo/abc`]);
  });

  it("un pedido HEAD sale de lo guardado con la llave del GET, sin cuerpo", async () => {
    const m = montar();
    await m.pedir("/espacios");
    for (let i = 0; i < 3; i += 1) {
      const r = await m.pedir("/espacios?utm_source=x", { method: "HEAD" });
      assert.equal(r.status, 200);
      assert.equal(r.headers.get("content-type"), HTML);
      assert.equal(r.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
      assert.equal(await r.text(), "");
    }
    assert.equal(m.pedidos.length, 1);
  });

  it("un HEAD que no está guardado se le pide a la función como GET (Supabase no atiende HEAD), se guarda como un GET y sale sin cuerpo", async () => {
    const m = montar();
    const r = await m.pedir("/hilo/abc?utm_source=x", { method: "HEAD" });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), HTML);
    assert.equal(r.headers.get(ENCABEZADOS.guardada), null);
    assert.equal(await r.text(), "");
    assert.equal(m.pedidos.length, 1);
    assert.equal(m.pedidos[0]?.method, "GET");
    assert.equal(m.pedidos[0]?.url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/hilo/abc`);
    // Lo que trajo quedó guardado entero: el que sigue, por GET, sale de ahí con su cuerpo.
    const despues = await m.pedir("/hilo/abc");
    assert.equal(despues.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
    assert.equal(await despues.text(), "<!doctype html>");
    assert.equal(m.pedidos.length, 1);
    // Con una cookie de Coddvisor, también va como GET, sin cuerpo, y no guarda nada.
    const conCookie = await m.pedir("/mio", { method: "HEAD", headers: { cookie: `${PREFIJO_DE_LAS_COOKIES}comunidad=pase` } });
    assert.equal(conCookie.status, 200);
    assert.equal(await conCookie.text(), "");
    assert.equal(m.pedidos.at(-1)?.method, "GET");
    assert.equal(m.guardado.guardadas.has(`https://${COMUNIDAD}/mio`), false);
  });

  it("con el contexto del Worker, guarda después de responder (waitUntil): la persona no espera a que termine", async () => {
    let soltar: () => void = () => undefined;
    const sigue = new Promise<void>((listo) => { soltar = listo; });
    const guardadas = new Map<string, Response>();
    const lento: Guardado & { guardadas: Map<string, Response> } = {
      guardadas,
      match: () => Promise.resolve(undefined),
      put: async (p, r) => { await sigue; guardadas.set(p.url, r); },
    };
    const tareas: Promise<unknown>[] = [];
    const m = montar({ guardado: lento, contexto: { waitUntil: (tarea) => { tareas.push(tarea); } } });
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const tarde = new Promise<never>((_, no) => { reloj = setTimeout(() => { no(new Error("la respuesta esperó a que terminara el guardado")); }, 1000); });
    const r = await Promise.race([m.pedir("/espacios"), tarde]);
    clearTimeout(reloj);
    assert.equal(r.status, 200);
    assert.equal(tareas.length, 1);
    assert.equal(guardadas.size, 0);
    soltar();
    await Promise.all(tareas);
    assert.equal(guardadas.size, 1);
  });

  it("si guardar falla después de responder, queda anotado y la respuesta ya salió", async () => {
    const tareas: Promise<unknown>[] = [];
    const roto: Guardado & { guardadas: Map<string, Response> } = { guardadas: new Map(), match: () => Promise.resolve(undefined), put: () => Promise.reject(new RangeError("lleno")) };
    const m = montar({ guardado: roto, contexto: { waitUntil: (tarea) => { tareas.push(tarea); } } });
    assert.equal((await m.pedir("/espacios")).status, 200);
    await Promise.all(tareas);
    assert.deepEqual(m.anotado, ["No se pudo guardar la página: RangeError"]);
  });
});

describe("las direcciones que atiende", () => {
  it("con su variable mal escrita, no atiende la comunidad y lo anota, pero el panel sigue", async () => {
    const m = montar({ comunidad: "Comunidad Coddvisor" });
    const r = await m.pedir("/");
    assert.equal(r.status, 404);
    assert.equal(m.pedidos.length, 0);
    assert.ok(m.anotado.some((a) => a.includes(VARIABLES.comunidad)), m.anotado.join("\n"));
    // El panel sigue: su raíz lleva a la espera, y su /api responde retirada como siempre.
    assert.equal((await m.pedir("/", {}, APP)).status, 303);
    assert.equal((await m.pedir("/api/negocios", {}, APP)).status, 410);
    assert.equal(m.pedidos.length, 0);
  });

  it("si su variable dice la dirección del panel, no atiende la comunidad: el panel sigue entero, y lo anota cuando llega un pedido a la comunidad", async () => {
    const m = montar({ comunidad: PANEL, respuesta: () => Response.json({ ok: true }) });
    assert.equal((await m.pedir("/", {}, APP)).status, 303);
    assert.equal((await m.pedir("/api/negocios", {}, APP)).status, 410);
    assert.equal((await m.pedir("/pronto/", {}, APP)).status, 200);
    assert.equal(m.pedidos.length, 0);
    assert.equal(m.anotado.length, 0);
    assert.equal((await m.pedir("/espacios")).status, 404);
    assert.ok(m.anotado.some((a) => a.includes(VARIABLES.comunidad) && a.includes(VARIABLES.panel)), m.anotado.join("\n"));
  });

  it("sin su variable, el Worker atiende solo el panel, como antes: la dirección de la comunidad responde que no existe", async () => {
    const m = montar({ comunidad: null });
    for (const camino of ["/", "/api/negocios", "/hilo/abc", "/entrar"]) {
      const r = await m.pedir(camino);
      assert.equal(r.status, 404, camino);
      assert.deepEqual(await r.json(), { error: ERRORES.noExiste });
    }
    assert.equal(m.pedidos.length + m.archivos.length + m.frenoDeLaApi.claves.length, 0);
    const raiz = await m.pedir("/", {}, APP);
    assert.equal(raiz.status, 303);
    assert.equal(raiz.headers.get("location"), PORTADA_DEL_PANEL);
  });

  it("a cualquier otra dirección, también con un punto al final, responde que no existe, sin la función ni los archivos", async () => {
    const m = montar();
    for (const base of [`https://${COMUNIDAD}.`, `https://${PANEL}.`, "https://www.coddvisor.test", "https://otro.ejemplo.test", "http://otro.ejemplo.test"]) {
      for (const camino of ["/", "/api/negocios", "/entrar/", "/espacios"]) {
        const r = await m.pedir(camino, {}, base);
        assert.equal(r.status, 404, `${base}${camino}`);
        assert.equal(r.headers.get("strict-transport-security"), null);
      }
    }
    assert.equal(m.pedidos.length + m.archivos.length + m.frenoDeLaApi.claves.length, 0);
  });

  it("sin la dirección del panel, o mal escrita, no reenvía nada, como con lo demás de su configuración", async () => {
    for (const panel of [null, "", "App.Coddvisor.Test", "https://app.coddvisor.test", "app"]) {
      const m = montar({ panel });
      for (const [camino, base] of [["/api/negocios", APP], ["/espacios", `https://${COMUNIDAD}`]] as const) {
        const r = await m.pedir(camino, {}, base);
        assert.equal(r.status, 503, `${String(panel)} ${base}${camino}`);
      }
      assert.equal(m.pedidos.length, 0);
      assert.ok(m.anotado.every((a) => a.includes(VARIABLES.panel)), m.anotado.join("\n"));
    }
  });
});

describe("el panel, con el Worker delante de todo", () => {
  it("la raíz de app lleva a la página de espera, solo con cifrado", async () => {
    const m = montar();
    const r = await m.pedir("/", {}, APP);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL);
    assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
  });

  it("una página del panel sigue saliendo de los archivos fijos, y /api del panel ya no llega a la función, ni con el camino de la comunidad", async () => {
    const m = montar({ respuesta: () => new Response("{}", { headers: { "content-type": "application/json", [ENCABEZADOS.tipo]: "html" } }) });
    await m.pedir("/pronto/", {}, APP);
    const api = await m.pedir("/api/negocios", {}, APP);
    assert.equal(m.archivos.length, 1);
    assert.equal(m.pedidos.length, 0);
    assert.equal(api.status, 410);
    assert.equal(api.headers.get("content-type"), "application/json; charset=utf-8");
  });
});

describe("el reloj de la copia de las guías", () => {
  it("desde afuera, el camino de la copia no existe y no llega a la función, con ningún método", async () => {
    const m = montar();
    for (const method of ["GET", "POST", "HEAD"]) {
      const r = await m.pedir(CAMINO_DE_LA_COPIA, { method });
      assert.equal(r.status, 404, method);
    }
    assert.equal(m.pedidos.length, 0);
  });

  it("el reloj la pide a la función por POST, con la región, el secreto y sin la IP de nadie", async () => {
    const m = montar({ respuesta: () => new Response('{"estado":"no_le_toca"}', { status: 200 }) });
    await pedirLaCopia(m.env as EntornoDelRepartidor, m.opciones);
    assert.equal(m.pedidos.length, 1);
    const p = m.pedidos[0] as Request;
    assert.deepEqual([p.method, p.url], ["POST", `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}${CAMINO_DE_LA_COPIA}`]);
    assert.equal(p.headers.get(ENCABEZADOS.region), "sa-east-1");
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(p.headers.get(ENCABEZADOS.ip), "sin-ip");
    assert.equal(p.headers.get(ENCABEZADOS.reloj), RELOJ_DE_LA_COPIA);
    assert.deepEqual(m.anotado, []);
  });

  it("el encabezado del reloj que manda alguien de afuera no llega a la función", async () => {
    const m = montar();
    await m.pedir("/", { headers: { [ENCABEZADOS.reloj]: RELOJ_DE_LA_COPIA } });
    assert.equal((m.pedidos[0] as Request).headers.get(ENCABEZADOS.reloj), null);
  });

  it("si la copia se corta o la función no responde, lo anota sin el secreto y no lanza", async () => {
    const cortada = montar({ respuesta: () => new Response("{}", { status: 503 }) });
    await pedirLaCopia(cortada.env as EntornoDelRepartidor, cortada.opciones);
    assert.equal(cortada.anotado.length, 1);
    const caida = montar({ funcionCaida: true });
    await pedirLaCopia(caida.env as EntornoDelRepartidor, caida.opciones);
    assert.equal(caida.anotado.length, 1);
    assert.ok([...cortada.anotado, ...caida.anotado].every((a) => !a.includes(SECRETO)));
  });

  it("el Worker que despliega Cloudflare atiende su reloj con scheduled, y espera la copia", async () => {
    const m = montar();
    const original = globalThis.fetch;
    const pedidos: Request[] = [];
    let respondio = false;
    // La función tarda en responder: si scheduled no esperara la copia, volvería antes.
    globalThis.fetch = (async (p: Request) => {
      pedidos.push(p);
      await new Promise((listo) => { setTimeout(listo, 10); });
      respondio = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    try {
      await Worker.scheduled({}, m.env as EntornoDelRepartidor);
    } finally {
      globalThis.fetch = original;
    }
    assert.ok(respondio, "scheduled esperó a que la función respondiera");
    assert.equal(pedidos.length, 1);
    assert.equal(pedidos[0]?.url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}${CAMINO_DE_LA_COPIA}`);
  });

  it("sin la comunidad en su configuración, el reloj no pide nada", async () => {
    const m = montar({ comunidad: null });
    await pedirLaCopia(m.env as EntornoDelRepartidor, m.opciones);
    assert.equal(m.pedidos.length, 0);
  });
});

describe("lo que anota el Worker, que queda guardado en su registro", () => {
  // El registro del Worker se guarda en Cloudflare, días, para mirarlo después
  // (herramientas/repartidor/despliegue.ts, DESPLIEGUE.registro). Por eso lo que
  // anota no puede llevar nada de la persona que pidió: ni su IP, ni sus cookies,
  // ni lo que buscó. Los errores de esta prueba los traen a propósito en su
  // mensaje: el Worker anota solo su nombre.
  const IP = "203.0.113.77";
  const BUSCADO = "Rosa Quispe 987654321";
  const COOKIE = "valor-de-la-cookie-de-rosa";
  const DE_LA_PERSONA = [IP, "Rosa", "Quispe", "987654321", COOKIE, SECRETO];
  const busqueda = `${CAMINO_DE_BUSCAR}?${new URLSearchParams({ q: BUSCADO }).toString()}`;
  const conCookie = { headers: { [ENCABEZADOS.ipDeCloudflare]: IP, cookie: `${PREFIJO_DE_LAS_COOKIES}sesion=${COOKIE}; otra=${COOKIE}` } };
  const sinCookie = { headers: { [ENCABEZADOS.ipDeCloudflare]: IP } };
  const roto = (): never => { throw new TypeError(`fetch failed para ${IP}: ${BUSCADO}`); };
  const frenoRoto = (): Freno & { claves: string[] } => ({ claves: [], limit: () => Promise.reject(new Error(`sin cupo para ${IP}`)) });
  const guardadoRoto = (): Guardado & { guardadas: Map<string, Response> } => ({
    guardadas: new Map(), match: () => Promise.reject(new Error(`sin memoria para ${BUSCADO}`)), put: () => Promise.reject(new Error(`sin espacio para ${BUSCADO}`)),
  });

  /** Un cuerpo que se corta a mitad de la lectura, con un error que trae datos de la persona en su mensaje. */
  const cortado = (): ReadableStream<Uint8Array> => {
    let entregados = 0;
    return new ReadableStream<Uint8Array>({
      pull(control) {
        entregados += 1;
        if (entregados > 1) control.error(new TypeError(`la conexión de ${IP} se cortó: ${BUSCADO}`));
        else control.enqueue(new Uint8Array(1024));
      },
    }, { highWaterMark: 0 });
  };

  const casos: ReadonlyArray<readonly [string, () => Promise<string[]>]> = [
    ["el cuerpo se corta a mitad, con un método que escribe en la lista", async () => { const m = montar({ metodosDeLaComunidad: PARA_ESCRIBIR }); await m.pedir("/hilo/abc", { method: "POST", body: cortado(), duplex: "half", ...conCookie } as RequestInit); return m.anotado; }],
    ["el freno ancho no responde", async () => { const m = montar({ frenoDeLaApi: frenoRoto() }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["el freno de la búsqueda no responde", async () => { const m = montar({ frenoDeBuscar: frenoRoto() }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["la función no responde", async () => { const m = montar({ respuesta: roto }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["Supabase responde su falla", async () => { const m = montar({ respuesta: () => new Response(`{"msg":"${BUSCADO}"}`, { status: 546 }) }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["el aviso no está entre los archivos fijos", async () => { const m = montar({ avisos: false, respuesta: roto }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["llega lo que la comunidad no atiende, y su aviso no está entre los archivos fijos", async () => {
      const m = montar({ avisos: false });
      await m.pedir(busqueda, { method: "POST", body: BUSCADO, ...conCookie });
      return m.anotado;
    }],
    ["lo guardado no responde, y guardar falla", async () => { const m = montar({ guardado: guardadoRoto() }); await m.pedir(busqueda, sinCookie); return m.anotado; }],
    ["la variable de la comunidad está mal escrita", async () => { const m = montar({ comunidad: "Comunidad Coddvisor" }); await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["falta el secreto", async () => { const m = montar(); delete m.env[VARIABLES.secreto]; await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["el secreto lleva un salto de línea", async () => { const m = montar(); m.env[VARIABLES.secreto] = `${SECRETO}\n${SECRETO}`; await m.pedir(busqueda, conCookie); return m.anotado; }],
    ["la copia de las guías se corta", async () => { const m = montar({ respuesta: roto }); await pedirLaCopia(m.env as EntornoDelRepartidor, m.opciones); return m.anotado; }],
  ];
  for (const [nombre, anotar] of casos) {
    it(`${nombre}: lo anota, sin nada de la persona ni el secreto`, async () => {
      const anotado = await anotar();
      assert.ok(anotado.length > 0, "hay algo anotado que revisar");
      for (const linea of anotado) for (const dato of DE_LA_PERSONA) assert.ok(!linea.includes(dato), `«${dato}» en «${linea}»`);
    });
  }
});
