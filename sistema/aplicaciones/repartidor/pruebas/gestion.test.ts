// La web nueva en app.coddvisor.com (arquitectura/funciones/2026-12-12-la-web-se-publica-sola):
// el interruptor son dos variables opcionales del Worker, la dirección de la
// función «gestion» y su región. Sin las dos, el panel responde como hoy.
//
// Estas pruebas no tocan las de hoy (repartidor.test.ts y comunidad.test.ts),
// que siguen pasando igual: el Worker apagado es el de antes.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CARPETA_DE_LA_WEB, ENCABEZADOS, ENTRADA_DE_LA_WEB, ERRORES_DE_LA_WEB, LIMITES_DEL_REPARTIDOR, PORTADA_DEL_PANEL, PREFIJO_DE_LA_COMUNIDAD, repartir, SEGURIDAD_DE_LAS_PAGINAS, SIN_GUARDAR_EN_EL_CAMINO,
  SOLO_CON_CIFRADO, TIPO_DEL_PROBLEMA, VARIABLES, type EntornoDelRepartidor, type Freno,
} from "../publico.ts";

const SERVICIO = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const GESTION = "https://tsrqponmlkjihgfedcba.supabase.co/functions/v1/gestion";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const PANEL = "app.coddvisor.test";
const APP = `https://${PANEL}`;
const COMUNIDAD = "comunidad.coddvisor.test";
const CO = `https://${COMUNIDAD}`;
/** Una región con la forma de las de AWS: el Worker no conoce ninguna región de memoria. */
const REGION_DE_GESTION = "xx-ejemplo-9";
const NAVEGACION = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

function freno(): Freno & { readonly claves: string[] } {
  const claves: string[] = [];
  return { claves, limit: ({ key }) => { claves.push(key); return Promise.resolve({ success: true }); } };
}

/**
 * Los archivos fijos como los sirve Cloudflare con lo que arma el despliegue: la
 * página de espera, el aviso de privacidad y, si está, la web en /web/. Lo demás
 * no existe (not_found_handling «none»).
 */
const ARCHIVOS: Readonly<Record<string, string>> = {
  "/pronto/": "<!doctype html><title>Pronto</title>",
  "/privacidad/": "<!doctype html><title>Privacidad</title>",
  "/web/": "<!doctype html><title>La web</title>",
  "/marca/colores.css": ":root{}",
};

interface Montaje {
  readonly env: Record<string, unknown>;
  readonly funcion: Request[];
  readonly paginas: string[];
  readonly anotado: string[];
  readonly pedir: (pedido: Request) => Promise<Response>;
}

function montar(cambios: Record<string, unknown> = {}): Montaje {
  const funcion: Request[] = [];
  const paginas: string[] = [];
  const anotado: string[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch(p: Request): Promise<Response> {
        const camino = new URL(p.url).pathname;
        paginas.push(camino);
        const html = ARCHIVOS[camino];
        if (html === undefined && ARCHIVOS[`${camino}/`] !== undefined) return Promise.resolve(new Response(null, { status: 307, headers: { location: `${camino}/` } }));
        return Promise.resolve(html === undefined ? new Response(null, { status: 404 }) : new Response(html, { headers: { "content-type": camino.endsWith(".css") ? "text/css" : "text/html; charset=utf-8" } }));
      },
    },
    [VARIABLES.frenoDeLaApi]: freno(),
    [VARIABLES.frenoDeBuscar]: freno(),
    [VARIABLES.funcion]: SERVICIO,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    [VARIABLES.panel]: PANEL,
    [VARIABLES.comunidad]: COMUNIDAD,
    ...cambios,
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => {
      funcion.push(p);
      return Promise.resolve(new Response("<p>comunidad</p>", { headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html" } }));
    },
  };
  return { env, funcion, paginas, anotado, pedir: (p) => repartir(p, env as EntornoDelRepartidor, opciones) };
}

/** Lo que se ve de una respuesta: el estado, adónde lleva, su tipo y su cuerpo. */
async function loQueSeVe(r: Response): Promise<{ estado: number; hacia: string | null; tipo: string | null; cuerpo: string }> {
  return { estado: r.status, hacia: r.headers.get("location"), tipo: r.headers.get("content-type"), cuerpo: await r.text() };
}

/** Los pedidos de «igual que hoy»: la raíz, la espera, /api, el aviso de privacidad y la comunidad. */
const PEDIDOS_DE_HOY: ReadonlyArray<() => Request> = [
  () => new Request(`${APP}/`),
  () => new Request(`${APP}/pronto/`),
  () => new Request(`${APP}/api/negocios`, { headers: { accept: "application/json" } }),
  () => new Request(`${APP}/api/entrar/google/vuelta?code=x`, { headers: { accept: NAVEGACION } }),
  () => new Request(`${APP}/privacidad/`),
  () => new Request(`${APP}/entrar`),
  () => new Request(`${CO}/espacios`),
];

describe("RF-NEG-01: el interruptor apagado", () => {
  it("RF-NEG-01: sin las dos variables, la raíz, /pronto/, /api, /privacidad/ y la comunidad responden igual que hoy", async () => {
    const m = montar();
    const vistos = [];
    for (const pedido of PEDIDOS_DE_HOY) vistos.push(await loQueSeVe(await m.pedir(pedido())));
    const [raiz, pronto, api, vuelta, privacidad, entrar, comunidad] = vistos;
    assert.deepEqual(raiz, { estado: 303, hacia: PORTADA_DEL_PANEL, tipo: null, cuerpo: "" });
    assert.equal(pronto?.estado, 200);
    assert.equal(pronto?.cuerpo, ARCHIVOS["/pronto/"]);
    assert.deepEqual(api, { estado: 410, hacia: null, tipo: "application/json; charset=utf-8", cuerpo: JSON.stringify({ error: "no_disponible" }) });
    assert.deepEqual(vuelta, { estado: 303, hacia: PORTADA_DEL_PANEL, tipo: null, cuerpo: "" });
    assert.equal(privacidad?.cuerpo, ARCHIVOS["/privacidad/"]);
    assert.deepEqual(entrar, { estado: 303, hacia: PORTADA_DEL_PANEL, tipo: null, cuerpo: "" });
    assert.equal(comunidad?.estado, 200);
    assert.deepEqual(m.funcion.map((p) => p.url), [`${SERVICIO}${PREFIJO_DE_LA_COMUNIDAD}/espacios`], "solo la comunidad llega a una función, la de hoy");
    assert.deepEqual(m.anotado, []);
  });

  for (const [nombre, sola] of [
    ["solo la dirección", { [VARIABLES.gestion]: GESTION }],
    ["solo la región", { [VARIABLES.regionDeGestion]: REGION_DE_GESTION }],
  ] as const) {
    it(`RF-NEG-01: con ${nombre}, el Worker responde igual que hoy y anota cuál falta, sin su valor`, async () => {
      const hoy = montar();
      const conUna = montar(sola);
      for (const pedido of PEDIDOS_DE_HOY) assert.deepEqual(await loQueSeVe(await conUna.pedir(pedido())), await loQueSeVe(await hoy.pedir(pedido())), pedido().url);
      assert.ok(conUna.funcion.every((p) => !p.url.startsWith(GESTION)), "nada llega a gestion");
      const anotado = conUna.anotado.join("\n");
      const falta = VARIABLES.gestion in sola ? VARIABLES.regionDeGestion : VARIABLES.gestion;
      assert.ok(anotado.includes(falta), anotado);
      for (const valor of Object.values(sola)) assert.ok(!anotado.includes(valor), "el registro no lleva el valor");
    });
  }

  it("RF-NEG-01: con las dos, pero la dirección no es https, el Worker responde igual que hoy y lo anota", async () => {
    const hoy = montar();
    const mal = montar({ [VARIABLES.gestion]: "http://tsrqponmlkjihgfedcba.supabase.co/functions/v1/gestion", [VARIABLES.regionDeGestion]: REGION_DE_GESTION });
    for (const pedido of PEDIDOS_DE_HOY) assert.deepEqual(await loQueSeVe(await mal.pedir(pedido())), await loQueSeVe(await hoy.pedir(pedido())), pedido().url);
    assert.ok(mal.anotado.join("\n").includes(VARIABLES.gestion));
  });
});

// ---------------------------------------------------------------------------
// T3: el Worker encendido
// ---------------------------------------------------------------------------

const SECRETO_DE_GESTION = "g".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const ENCENDIDA = { [VARIABLES.gestion]: GESTION, [VARIABLES.regionDeGestion]: REGION_DE_GESTION, [VARIABLES.secretoDeGestion]: SECRETO_DE_GESTION };

/** El Worker encendido, con lo que responde la función gestion y el freno de /api. */
function encendida({ responde = (): Promise<Response> => Promise.resolve(Response.json({ ok: true })), pasan = Number.POSITIVE_INFINITY, cambios = {} as Record<string, unknown> } = {}): Montaje & { readonly claves: string[] } {
  const claves: string[] = [];
  const m = montar({
    ...ENCENDIDA,
    [VARIABLES.frenoDeLaApi]: { limit: ({ key }: { key: string }) => { claves.push(key); return Promise.resolve({ success: claves.length <= pasan }); } },
    ...cambios,
  });
  const opciones = {
    anotar: (mensaje: string): void => { m.anotado.push(mensaje); },
    pedirALaFuncion: async (p: Request): Promise<Response> => {
      m.funcion.push(p);
      return p.url.startsWith(GESTION) ? await responde() : new Response("<p>comunidad</p>", { headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html" } });
    },
  };
  return { ...m, claves, pedir: (p) => repartir(p, m.env as EntornoDelRepartidor, opciones) };
}

/** Lo que trae un problema de la web: su estado y la clave de su texto. */
async function problemaDe(r: Response): Promise<{ estado: number; clave: unknown; tipo: string | null }> {
  const cuerpo = await r.json() as { clave?: unknown; status?: unknown };
  assert.equal(cuerpo.status, r.status, "el problema dice su estado");
  return { estado: r.status, clave: cuerpo.clave, tipo: r.headers.get("content-type") };
}

describe("RF-NEG-01: la web nueva en el panel, encendida", () => {
  it("RF-NEG-01: /, /entrar y una página cualquiera reciben la web", async () => {
    const m = encendida();
    for (const camino of ["/", "/entrar", "/elegir-negocio", "/una/pagina/cualquiera", "/entrar/"]) {
      const r = await m.pedir(new Request(`${APP}${camino}`, { headers: { accept: NAVEGACION } }));
      assert.equal(r.status, 200, camino);
      assert.equal(await r.text(), ARCHIVOS["/web/"], camino);
      assert.match(r.headers.get("content-type") ?? "", /^text\/html/);
    }
    assert.ok(m.paginas.includes(CARPETA_DE_LA_WEB));
    assert.equal(m.funcion.length, 0, "una página no llega a ninguna función");
  });

  it("RF-NEG-01: /pronto y /inicio llevan a la entrada, también lo que cuelga de ellas", async () => {
    const m = encendida();
    for (const camino of ["/pronto", "/pronto/", "/pronto/pronto.js", "/inicio", "/inicio/", "/inicio/negocio"]) {
      const r = await m.pedir(new Request(`${APP}${camino}`));
      assert.equal(r.status, 303, camino);
      assert.equal(r.headers.get("location"), ENTRADA_DE_LA_WEB, camino);
    }
    // Un nombre que solo empieza igual es una página más de la web.
    assert.equal((await m.pedir(new Request(`${APP}/prontos`))).status, 200);
  });

  it("RF-NEG-01: la comunidad no ve la web: sigue yendo a su función, la de hoy", async () => {
    const m = encendida();
    for (const camino of ["/", "/entrar", "/espacios"]) {
      const r = await m.pedir(new Request(`${CO}${camino}`));
      assert.equal(r.status, 200, camino);
      assert.notEqual(await r.text(), ARCHIVOS["/web/"], camino);
    }
    assert.ok(!m.paginas.includes(CARPETA_DE_LA_WEB), "la comunidad nunca pide la web");
    assert.ok(m.funcion.every((p) => p.url.startsWith(`${SERVICIO}${PREFIJO_DE_LA_COMUNIDAD}/`)), "todo va al servicio, con la comunidad delante");
    const api = await m.pedir(new Request(`${CO}/api/negocios`));
    assert.ok(!m.funcion.some((p) => p.url.startsWith(GESTION)), `/api de la comunidad no llega a gestion (${String(api.status)})`);
  });

  it("RF-NEG-01: /privacidad/ y la marca responden igual que con la web apagada", async () => {
    const apagada = montar();
    const m = encendida();
    for (const camino of ["/privacidad/", "/privacidad", "/marca/colores.css"]) {
      assert.deepEqual(await loQueSeVe(await m.pedir(new Request(`${APP}${camino}`))), await loQueSeVe(await apagada.pedir(new Request(`${APP}${camino}`))), camino);
    }
  });

  it("RNF-POR-01: cada respuesta de la web lleva la política de seguridad y pide quedarse en https", async () => {
    const m = encendida();
    for (const camino of ["/", "/entrar", "/privacidad/"]) {
      const r = await m.pedir(new Request(`${APP}${camino}`));
      for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LAS_PAGINAS, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, `${camino}: ${nombre}`);
    }
  });

  it("RF-NEG-01: sin la web entre los archivos fijos, lo anota y no inventa una página", async () => {
    const m = encendida({ cambios: { [VARIABLES.paginas]: { fetch: () => Promise.resolve(new Response(null, { status: 404 })) } } });
    const r = await m.pedir(new Request(`${APP}/entrar`));
    assert.equal(r.status, 404);
    assert.ok(m.anotado.some((a) => a.includes(CARPETA_DE_LA_WEB)), m.anotado.join("\n"));
  });
});

describe("RNF-SEG-01: /api del panel, encendida, va a gestion", () => {
  it("RNF-SEG-01: con la región, la IP de la persona y el secreto de gestion, y el resto del pedido tal cual", async () => {
    const m = encendida();
    const r = await m.pedir(new Request(`${APP}/api/negocios?desde=2`, {
      method: "POST",
      headers: { "cf-connecting-ip": "203.0.113.7", "content-type": "application/json", origin: APP, cookie: "__Host-coddvisor-gestion=abc" },
      body: JSON.stringify({ nombre: "Bodega" }),
    }));
    assert.equal(r.status, 200);
    const [p] = m.funcion;
    assert.ok(p);
    assert.equal(p.url, `${GESTION}/api/negocios?desde=2`);
    assert.equal(p.method, "POST");
    assert.equal(p.redirect, "manual");
    assert.equal(p.headers.get(ENCABEZADOS.region), REGION_DE_GESTION);
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO_DE_GESTION);
    assert.notEqual(p.headers.get(ENCABEZADOS.secreto), SECRETO, "el secreto de gestion no es el de la comunidad");
    assert.equal(p.headers.get(ENCABEZADOS.ip), "203.0.113.7");
    assert.equal(p.headers.get("cookie"), "__Host-coddvisor-gestion=abc");
    assert.equal(p.headers.get("origin"), APP);
    assert.deepEqual(await p.json(), { nombre: "Bodega" });
    assert.deepEqual(m.claves, ["203.0.113.7"], "pasa por el freno de /api, por IP");
  });

  it("RNF-SEG-01: lo que manda la persona no reemplaza la IP, la región ni el secreto", async () => {
    const m = encendida();
    await m.pedir(new Request(`${APP}/api/negocios`, {
      headers: { "cf-connecting-ip": "203.0.113.7", [ENCABEZADOS.ip]: "198.51.100.1", [ENCABEZADOS.region]: "us-east-1", [ENCABEZADOS.secreto]: "inventado", [ENCABEZADOS.reloj]: "copia-de-las-guias" },
    }));
    const [p] = m.funcion;
    assert.ok(p);
    assert.equal(p.headers.get(ENCABEZADOS.ip), "203.0.113.7");
    assert.equal(p.headers.get(ENCABEZADOS.region), REGION_DE_GESTION);
    assert.equal(p.headers.get(ENCABEZADOS.secreto), SECRETO_DE_GESTION);
    assert.equal(p.headers.get(ENCABEZADOS.reloj), null);
  });

  it("RNF-SEG-01: lo que responde /api va con «private, no-store», también sus errores y sus redirecciones", async () => {
    const respuestas = [
      Response.json({ ok: true }, { headers: { "cache-control": "public, max-age=3600, s-maxage=3600" } }),
      new Response(null, { status: 302, headers: { location: "https://accounts.google.test/o/oauth2", "set-cookie": "__Host-coddvisor-gestion=x; Path=/; Secure; HttpOnly" } }),
      Response.json({ type: "about:blank", title: "identidad.errores.sin_acceso", status: 403, clave: "identidad.errores.sin_acceso" }, { status: 403, headers: { "content-type": TIPO_DEL_PROBLEMA } }),
    ];
    const m = encendida({ responde: () => Promise.resolve(respuestas.shift() ?? new Response(null, { status: 204 })) });
    for (let i = 0; i < 3; i += 1) {
      const r = await m.pedir(new Request(`${APP}/api/sesion`));
      assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO, String(r.status));
      for (const [nombre, valor] of Object.entries(SOLO_CON_CIFRADO)) assert.equal(r.headers.get(nombre), valor);
      if (r.status === 302) {
        assert.equal(r.headers.get("location"), "https://accounts.google.test/o/oauth2", "la redirección la sigue el navegador");
        assert.deepEqual(r.headers.getSetCookie(), ["__Host-coddvisor-gestion=x; Path=/; Secure; HttpOnly"], "la cookie de Coddvisor pasa");
      }
    }
    // Los errores que pone el Worker, también.
    const caida = encendida({ responde: () => Promise.reject(new TypeError("fetch failed")) });
    assert.equal((await caida.pedir(new Request(`${APP}/api/sesion`))).headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
  });

  it("RNF-SEG-01: la cookie que pone el frente de Supabase no llega al navegador", async () => {
    const m = encendida({ responde: () => Promise.resolve(new Response("{}", { headers: { "content-type": "application/json", "set-cookie": "__cf_bm=x; Path=/; Domain=supabase.co; Secure" } })) });
    const r = await m.pedir(new Request(`${APP}/api/sesion`));
    assert.deepEqual(r.headers.getSetCookie(), []);
  });

  it("RNF-SEG-01: sin cifrar no llega: lleva a la misma dirección por https, sin la función ni el freno", async () => {
    const m = encendida();
    const r = await m.pedir(new Request(`http://${PANEL}/api/negocios?x=1`, { method: "POST", body: "{}" }));
    assert.equal(r.status, 308);
    assert.equal(r.headers.get("location"), `${APP}/api/negocios?x=1`);
    assert.equal(m.funcion.length, 0);
    assert.deepEqual(m.claves, []);
  });

  it("RNF-SEG-01: sin el secreto de gestion no reenvía nada, y anota cuál falta sin su valor", async () => {
    const corto = "c".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto - 1);
    for (const secreto of [undefined, corto]) {
      const m = encendida({ cambios: { [VARIABLES.secretoDeGestion]: secreto } });
      const r = await m.pedir(new Request(`${APP}/api/negocios`, { headers: { accept: "application/json" } }));
      assert.deepEqual(await problemaDe(r), { estado: 503, clave: ERRORES_DE_LA_WEB.sinServidor, tipo: TIPO_DEL_PROBLEMA });
      assert.equal(m.funcion.length, 0);
      assert.ok(m.anotado.join("\n").includes(VARIABLES.secretoDeGestion));
      assert.ok(!m.anotado.join("\n").includes(corto));
      // Las páginas de la web siguen saliendo.
      assert.equal((await m.pedir(new Request(`${APP}/entrar`))).status, 200);
    }
  });

  // Revisión de seguridad de la solicitud 651 (22-dic-2026): con un salto de línea
  // adentro, armar los encabezados para gestion lanzaba un TypeError, y el Worker
  // caía en cada pedido a /api (en Node, también con una letra que no cabe en un
  // byte). Cuenta como un secreto que falta.
  it("RNF-SEG-01: con un secreto de gestion con algo que no es una letra visible de ASCII tampoco reenvía nada, y el Worker no cae", async () => {
    for (const secreto of [`${SECRETO_DE_GESTION}\n${SECRETO_DE_GESTION}`, `${SECRETO_DE_GESTION}\u20ac`]) {
      const m = encendida({ cambios: { [VARIABLES.secretoDeGestion]: secreto } });
      const r = await m.pedir(new Request(`${APP}/api/negocios`, { headers: { accept: "application/json" } }));
      assert.deepEqual(await problemaDe(r), { estado: 503, clave: ERRORES_DE_LA_WEB.sinServidor, tipo: TIPO_DEL_PROBLEMA });
      assert.equal(m.funcion.length, 0);
      const anotado = m.anotado.join("\n");
      assert.ok(anotado.includes(VARIABLES.secretoDeGestion), anotado);
      assert.ok(!anotado.includes(SECRETO_DE_GESTION), "el registro no lleva su valor");
      assert.equal((await m.pedir(new Request(`${APP}/entrar`))).status, 200);
    }
  });
});

describe("RNF-DIS-03: cuando gestion no responde o el freno corta", () => {
  it("RNF-DIS-03: la función no responde: la web recibe un error con su clave de texto", async () => {
    const caida = encendida({ responde: () => Promise.reject(new TypeError("fetch failed")) });
    assert.deepEqual(await problemaDe(await caida.pedir(new Request(`${APP}/api/sesion`))), { estado: 502, clave: ERRORES_DE_LA_WEB.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    assert.ok(caida.anotado.some((a) => a.includes("TypeError")) && !caida.anotado.some((a) => a.includes("fetch failed")), "anota el nombre del error, no su mensaje");
    // Supabase responde en su lugar (la función no arrancó, o se pasó de su tiempo): el mismo error, con su estado.
    const sinArrancar = encendida({ responde: () => Promise.resolve(Response.json({ code: "BOOT_ERROR" }, { status: 503 })) });
    assert.deepEqual(await problemaDe(await sinArrancar.pedir(new Request(`${APP}/api/sesion`))), { estado: 503, clave: ERRORES_DE_LA_WEB.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    // Un problema del propio servidor pasa como vino.
    const delServidor = encendida({ responde: () => Promise.resolve(Response.json({ type: "about:blank", title: "x", status: 500, clave: "identidad.errores.interno" }, { status: 500, headers: { "content-type": TIPO_DEL_PROBLEMA } })) });
    assert.equal((await problemaDe(await delServidor.pedir(new Request(`${APP}/api/sesion`)))).clave, "identidad.errores.interno");
  });

  it("RNF-DIS-03: el freno corta: 429 con su clave de texto y cuánto esperar, sin llegar a la función", async () => {
    const m = encendida({ pasan: 1 });
    assert.equal((await m.pedir(new Request(`${APP}/api/sesion`))).status, 200);
    const r = await m.pedir(new Request(`${APP}/api/sesion`));
    assert.deepEqual(await problemaDe(r), { estado: 429, clave: ERRORES_DE_LA_WEB.demasiados, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(r.headers.get("retry-after"), String(LIMITES_DEL_REPARTIDOR.esperaTrasElFrenoS));
    assert.equal(m.funcion.length, 1);
    // Si el freno mismo falla, el error de «no se pudo», sin llegar a la función.
    const sinFreno = encendida({ cambios: { [VARIABLES.frenoDeLaApi]: { limit: () => Promise.reject(new Error("caído")) } } });
    assert.deepEqual(await problemaDe(await sinFreno.pedir(new Request(`${APP}/api/sesion`))), { estado: 503, clave: ERRORES_DE_LA_WEB.sinServidor, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(sinFreno.funcion.length, 0);
  });

  it("RNF-DIS-03: una navegación que no se pudo atender vuelve a la entrada: una persona no ve un JSON", async () => {
    const caida = encendida({ responde: () => Promise.reject(new TypeError("fetch failed")) });
    const frenada = encendida({ pasan: 0 });
    for (const m of [caida, frenada]) {
      for (const metodo of ["GET", "HEAD"]) {
        const r = await m.pedir(new Request(`${APP}/api/auth/callback/google?code=x&state=y`, { method: metodo, headers: { accept: NAVEGACION } }));
        assert.equal(r.status, 303);
        assert.equal(r.headers.get("location"), ENTRADA_DE_LA_WEB);
        assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
      }
    }
  });

  it("las claves de error son de la web, distintas entre sí, y no son las del JSON de la comunidad", () => {
    const claves = Object.values(ERRORES_DE_LA_WEB);
    assert.equal(new Set(claves).size, claves.length);
    for (const clave of claves) assert.match(clave, /^[a-z]+\.errores\.[a-z_]+$/);
  });
});
