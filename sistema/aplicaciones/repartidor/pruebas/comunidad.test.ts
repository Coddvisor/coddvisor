// El repartidor en dos direcciones (comunidad-etapa-2.md, sección 1): lo de la
// comunidad va a la función con su propio camino, sus archivos fijos salen de
// Cloudflare, solo con cifrado y con su política de seguridad, por el freno
// ancho (y la búsqueda, por el suyo); de la consulta pasa solo lo que cambia la
// página; lo que es igual para todos se guarda hasta 60 segundos y nunca para
// quien trae la cookie de la comunidad. Y la raíz del panel sigue llevando a entrar.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CAMINO_DE_BUSCAR, CAMINO_DEL_ICONO, COOKIE_DE_LA_COMUNIDAD, ENCABEZADOS, LIMITES_DEL_REPARTIDOR, PORTADA_DEL_PANEL, PREFIJO_DE_LA_COMUNIDAD, repartir,
  SEGURIDAD_DE_LA_COMUNIDAD, SOLO_CON_CIFRADO, VARIABLES, type EntornoDelRepartidor, type Freno, type Guardado,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const COMUNIDAD = "comunidad.coddvisor.test";
const APP = "https://app.coddvisor.test";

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

interface Opciones {
  readonly respuesta?: () => Response;
  readonly comunidad?: string | null;
  readonly frenoDeLaApi?: Freno & { claves: string[] };
  readonly frenoDeBuscar?: Freno & { claves: string[] };
}

function montar({ respuesta = (): Response => new Response("<!doctype html>", { headers: { "content-type": "text/html", "cache-control": "public, max-age=0, s-maxage=60" } }), comunidad = COMUNIDAD, frenoDeLaApi = freno(), frenoDeBuscar = freno() }: Opciones = {}) {
  const pedidos: Request[] = [];
  const archivos: Request[] = [];
  const anotado: string[] = [];
  const guardado = guardadoDePrueba();
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: { fetch: (p: Request) => { archivos.push(p); return Promise.resolve(new Response("body { }", { headers: { "content-type": "text/css" } })); } },
    [VARIABLES.frenoDeLaApi]: frenoDeLaApi,
    [VARIABLES.frenoDeEntrar]: freno(),
    [VARIABLES.frenoDeBuscar]: frenoDeBuscar,
    [VARIABLES.funcion]: FUNCION,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    ...(comunidad === null ? {} : { [VARIABLES.comunidad]: comunidad }),
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => { pedidos.push(p); return Promise.resolve(respuesta()); },
    guardado,
  };
  const pedir = (camino: string, init: RequestInit = {}, base = `https://${COMUNIDAD}`) => repartir(new Request(`${base}${camino}`, init), env as EntornoDelRepartidor, opciones);
  return { pedidos, archivos, anotado, guardado, frenoDeLaApi, frenoDeBuscar, pedir, env };
}

describe("la dirección de la comunidad", () => {
  it("sus páginas van a la función con el camino de la comunidad, la consulta, la región, el secreto y la IP", async () => {
    const m = montar();
    const r = await m.pedir("/hilo/abc?vista=nuevo", { headers: { "cf-connecting-ip": "203.0.113.7" } });
    assert.equal(r.status, 200);
    assert.equal(m.pedidos.length, 1);
    const p = m.pedidos[0] as Request;
    assert.equal(p.url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/hilo/abc?vista=nuevo`);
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

  it("de la consulta pasa solo lo que cambia la página: la vista, desde dónde sigue y lo que se busca, una vez y en orden", async () => {
    const m = montar();
    await m.pedir("/espacio/caja?utm_source=whatsapp&desde=5.abc&fbclid=x&vista=nuevo&vista=sirvio");
    assert.equal((m.pedidos[0] as Request).url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/espacio/caja?vista=nuevo&desde=5.abc`);
    await m.pedir("/hilo/abc?ref=1");
    assert.equal((m.pedidos[1] as Request).url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}/hilo/abc`);
    await m.pedir(`${CAMINO_DE_BUSCAR}?q=yape%20caja&pagina=2`);
    assert.equal((m.pedidos[2] as Request).url, `${FUNCION}${PREFIJO_DE_LA_COMUNIDAD}${CAMINO_DE_BUSCAR}?q=yape+caja`);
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

  it("con su variable mal escrita, no reenvía nada", async () => {
    const m = montar({ comunidad: "Comunidad Coddvisor" });
    const r = await m.pedir("/");
    assert.equal(r.status, 503);
    assert.ok(m.anotado.some((a) => a.includes(VARIABLES.comunidad)));
  });

  it("sin su variable, el Worker atiende solo el panel, como antes", async () => {
    const m = montar({ comunidad: null });
    const r = await m.pedir("/");
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL);
    assert.equal(m.pedidos.length, 0);
  });
});

describe("lo que se guarda", () => {
  it("lo igual para todos se guarda: la segunda vez sale de lo guardado, sin la función ni el freno", async () => {
    const m = montar();
    await m.pedir("/espacios");
    const r = await m.pedir("/espacios");
    assert.equal(r.status, 200);
    assert.equal(m.pedidos.length, 1);
    assert.equal(m.frenoDeLaApi.claves.length, 1);
    assert.equal(r.headers.get("content-security-policy"), SEGURIDAD_DE_LA_COMUNIDAD["content-security-policy"]);
  });

  it("nunca más de 60 segundos, aunque la función pida más", async () => {
    const m = montar({ respuesta: () => new Response("x", { headers: { "cache-control": "public, max-age=0, s-maxage=600" } }) });
    await m.pedir("/espacios");
    const guardada = m.guardado.guardadas.get(`https://${COMUNIDAD}/espacios`);
    assert.equal(guardada?.headers.get("cache-control"), `public, max-age=0, s-maxage=${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)}`);
  });

  it("no se guarda: lo que la función no marca, lo que pone una cookie, un error, ni lo que no es para leer", async () => {
    for (const [nombre, respuesta, init] of [
      ["sin s-maxage", () => new Response("x", { headers: { "cache-control": "no-store" } }), {}],
      ["con cookie", () => new Response("x", { headers: { "cache-control": "public, s-maxage=60", "set-cookie": "a=b" } }), {}],
      ["un error", () => new Response("x", { status: 500, headers: { "cache-control": "public, s-maxage=60" } }), {}],
      ["un POST", () => new Response("x", { headers: { "cache-control": "public, s-maxage=60" } }), { method: "POST", body: "{}" }],
    ] as const) {
      const m = montar({ respuesta });
      await m.pedir("/pagina", init);
      assert.equal(m.guardado.guardadas.size, 0, nombre);
    }
  });

  it("quien trae la cookie de la comunidad nunca recibe lo guardado, ni deja nada guardado", async () => {
    const m = montar();
    await m.pedir("/espacios");
    const conCookie = { headers: { cookie: `otra=1; ${COOKIE_DE_LA_COMUNIDAD}=pase` } };
    await m.pedir("/espacios", conCookie);
    await m.pedir("/mio", conCookie);
    assert.equal(m.pedidos.length, 3);
    assert.equal(m.guardado.guardadas.has(`https://${COMUNIDAD}/mio`), false);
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
    for (const otra of ["/?vista=nuevo&utm_source=whatsapp", "/?fbclid=abc&vista=nuevo", "/?vista=nuevo&vista=sirvio"]) {
      assert.equal((await m.pedir(otra)).status, 200, otra);
    }
    assert.equal(m.pedidos.length, 1);
    assert.deepEqual([...m.guardado.guardadas.keys()], [`https://${COMUNIDAD}/?vista=nuevo`]);
  });
});

describe("el panel, con el Worker delante de todo", () => {
  it("la raíz de app lleva a entrar, solo con cifrado", async () => {
    const m = montar();
    const r = await m.pedir("/", {}, APP);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), PORTADA_DEL_PANEL);
    assert.equal(r.headers.get("strict-transport-security"), SOLO_CON_CIFRADO["strict-transport-security"]);
  });

  it("una página del panel sigue saliendo de los archivos fijos, y /api de la función, sin el camino de la comunidad", async () => {
    const m = montar({ respuesta: () => Response.json({ ok: true }) });
    await m.pedir("/entrar/", {}, APP);
    await m.pedir("/api/negocios", {}, APP);
    assert.equal(m.archivos.length, 1);
    assert.equal((m.pedidos[0] as Request).url, `${FUNCION}/api/negocios`);
  });
});
