// Lo que encontró la revisión adversaria en el Worker encendido
// (arquitectura/funciones/2026-12-12-la-web-se-publica-sola, solicitud 1). Cada
// prueba nació de un hallazgo de un revisor y falló con el commit 8e41ee89;
// quedan como pruebas permanentes.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, ENTRADA_DE_LA_WEB, ERRORES_DE_LA_WEB, LIMITES_DEL_REPARTIDOR, OFICINA_FUERA_DE_SU_DIRECCION, PREFIJO_DE_LA_COMUNIDAD, repartir, TIPO_DEL_PROBLEMA, VARIABLES,
  type EntornoDelRepartidor, type Guardado,
} from "../publico.ts";

const SERVICIO = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const GESTION = "https://tsrqponmlkjihgfedcba.supabase.co/functions/v1/gestion";
const PANEL = "app.coddvisor.test";
const APP = `https://${PANEL}`;
const COMUNIDAD = "comunidad.coddvisor.test";
const CO = `https://${COMUNIDAD}`;
const REGION_DE_GESTION = "xx-ejemplo-9";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const SECRETO_DE_GESTION = "g".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const NAVEGACION = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

interface Montaje {
  readonly funcion: Request[];
  readonly anotado: string[];
  readonly paginas: string[];
  readonly pedir: (pedido: Request, opciones?: { readonly guardado?: Guardado }) => Promise<Response>;
}

/** El Worker encendido, con la comunidad. `responde` es lo que devuelve gestion; la comunidad responde una página. */
function encendida({ responde = (): Response => Response.json({ ok: true }), cambios = {} as Record<string, unknown> } = {}): Montaje {
  const funcion: Request[] = [];
  const anotado: string[] = [];
  const paginas: string[] = [];
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch: (p: Request): Promise<Response> => {
        const camino = new URL(p.url).pathname;
        paginas.push(camino);
        return Promise.resolve(camino === "/pronto/" || camino === "/web/"
          ? new Response(`<!doctype html><title>${camino}</title>`, { headers: { "content-type": "text/html; charset=utf-8" } })
          : new Response(null, { status: 404 }));
      },
    },
    [VARIABLES.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
    [VARIABLES.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) },
    [VARIABLES.funcion]: SERVICIO,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    [VARIABLES.panel]: PANEL,
    [VARIABLES.comunidad]: COMUNIDAD,
    [VARIABLES.gestion]: GESTION,
    [VARIABLES.regionDeGestion]: REGION_DE_GESTION,
    [VARIABLES.secretoDeGestion]: SECRETO_DE_GESTION,
    ...cambios,
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => {
      funcion.push(p);
      return Promise.resolve(p.url.startsWith(GESTION)
        ? responde()
        : new Response("<p>comunidad</p>", { headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html", "cache-control": "public, max-age=0, s-maxage=60" } }));
    },
  };
  return { funcion, anotado, paginas, pedir: (p, extra = {}) => repartir(p, env as EntornoDelRepartidor, { ...opciones, ...extra }) };
}

/**
 * Las cookies que un navegador guardaría de estas Set-Cookie recibidas en
 * `desde`, y mandaría después a `hacia` (RFC 6265, 5.1.3 y 5.3, y el prefijo
 * __Host- de RFC 6265bis): sin Domain, solo a la misma dirección; con Domain, a
 * esa dirección y a las que cuelgan de ella.
 */
function lasQueElNavegadorMandaria(setCookies: readonly string[], desde: string, hacia: string): string[] {
  const mandadas: string[] = [];
  for (const cookie of setCookies) {
    const [par = "", ...atributos] = cookie.split(";");
    const dominio = atributos.map((a) => a.trim()).filter((a) => a.toLowerCase().startsWith("domain="))
      .map((a) => a.slice("domain=".length).replace(/^\./, "").toLowerCase()).filter((d) => d !== "").at(-1) ?? null;
    if (par.trim().startsWith("__Host-") && dominio !== null) continue;
    if (dominio !== null && desde !== dominio && !desde.endsWith(`.${dominio}`)) continue;
    const llega = dominio === null ? hacia === desde : hacia === dominio || hacia.endsWith(`.${dominio}`);
    if (llega) mandadas.push(par.trim());
  }
  return mandadas;
}

describe("RNF-SEG-01: lo que la persona o gestion no pueden mover (revisión de privacidad)", () => {
  it("RNF-SEG-01: la persona no elige la región de gestion con el parámetro de Supabase (forceFunctionRegion), escrito como sea", async () => {
    // supabase.com/docs/guides/functions/regional-invocation: la región se pide con
    // x-region o con el parámetro forceFunctionRegion de la consulta.
    for (const nombre of ["forceFunctionRegion", "forcefunctionregion", "FORCEFUNCTIONREGION"]) {
      const m = encendida();
      await m.pedir(new Request(`${APP}/api/negocios?${nombre}=us-east-1&desde=2`));
      const [p] = m.funcion;
      assert.ok(p);
      const url = new URL(p.url);
      assert.deepEqual([...url.searchParams.keys()], ["desde"], p.url);
      assert.equal(p.headers.get(ENCABEZADOS.region), REGION_DE_GESTION);
    }
  });

  it("RNF-SEG-01: una cookie con Domain que pusiera gestion no sale del panel: no llega a la comunidad ni a la función del servicio", async () => {
    const m = encendida({
      responde: () => Response.json({ ok: true }, {
        headers: [
          ["set-cookie", "coddvisor-sesion=panel-secreta; Domain=coddvisor.test; Path=/; Secure; HttpOnly; SameSite=Lax"],
          ["set-cookie", "__Host-coddvisor-gestion=propia; Path=/; Secure; HttpOnly; SameSite=Lax"],
        ],
      }),
    });
    const delPanel = await m.pedir(new Request(`${APP}/api/sesion`, { method: "POST", body: "{}" }));
    assert.deepEqual(delPanel.headers.getSetCookie(), ["__Host-coddvisor-gestion=propia; Path=/; Secure; HttpOnly; SameSite=Lax"], "la de la dirección pasa; la de toda la zona, no");
    assert.ok(m.anotado.some((a) => a.includes("Domain")), "se anota, sin la cookie");
    assert.ok(!m.anotado.some((a) => a.includes("panel-secreta")));
    const guardadas = lasQueElNavegadorMandaria(delPanel.headers.getSetCookie(), PANEL, COMUNIDAD);
    const antes = m.funcion.length;
    await m.pedir(new Request(`${CO}/espacios`, guardadas.length === 0 ? {} : { headers: { cookie: guardadas.join("; ") } }));
    const alServicio = m.funcion.slice(antes).find((p) => p.url.startsWith(`${SERVICIO}${PREFIJO_DE_LA_COMUNIDAD}/`));
    assert.ok(alServicio);
    assert.ok(!(alServicio.headers.get("cookie") ?? "").includes("panel-secreta"));
  });

  it("RNF-SEG-01: si el secreto de gestion es el mismo de la comunidad, no se usa: quien tenga uno abriría las dos", async () => {
    const m = encendida({ cambios: { [VARIABLES.secretoDeGestion]: SECRETO } });
    const r = await m.pedir(new Request(`${APP}/api/negocios`, { headers: { accept: "application/json" } }));
    assert.equal(r.status, 503);
    assert.equal(((await r.json()) as { clave?: unknown }).clave, ERRORES_DE_LA_WEB.sinServidor);
    assert.equal(m.funcion.length, 0);
    assert.ok(m.anotado.some((a) => a.includes(VARIABLES.secretoDeGestion) && a.includes(VARIABLES.secreto)));
    assert.ok(!m.anotado.some((a) => a.includes(SECRETO)), "sin el valor");
  });

  it("RNF-SEG-01: lo que diga gestion para las cachés de Cloudflare no se respeta: nada de /api se guarda en el camino", async () => {
    const m = encendida({ responde: () => Response.json({ ok: true }, { headers: { "cdn-cache-control": "max-age=600", "cloudflare-cdn-cache-control": "max-age=600", "surrogate-control": "max-age=600" } }) });
    const r = await m.pedir(new Request(`${APP}/api/sesion`));
    for (const nombre of ["cdn-cache-control", "cloudflare-cdn-cache-control", "surrogate-control"]) assert.equal(r.headers.get(nombre), null, nombre);
  });

  it("RNF-SEG-01: un pedido que pide una versión con el encabezado no lee ni deja nada en lo guardado de la comunidad", async () => {
    // Las versiones comparten la memoria del centro de datos: lo que respondiera la
    // versión al 0 % mientras se prueba quedaría servido a todos hasta 60 segundos.
    const usado: string[] = [];
    const guardado: Guardado = {
      match: () => { usado.push("match"); return Promise.resolve(undefined); },
      put: () => { usado.push("put"); return Promise.resolve(); },
    };
    const m = encendida();
    await m.pedir(new Request(`${CO}/espacios`, { headers: { [ENCABEZADOS.pedirVersion]: "coddvisor-app=\"x\"" } }), { guardado });
    assert.deepEqual(usado, []);
    await m.pedir(new Request(`${CO}/espacios`), { guardado });
    assert.deepEqual(usado, ["match", "put"], "sin el encabezado, como siempre");
  });
});

describe("RNF-DIS-03: los errores que ve la web, encendida (revisiones de reglas y de estados imposibles)", () => {
  it("RNF-DIS-03: un cuerpo de más de 1 MB llega entero a gestion, que pone su propio tope: el Worker no inventa una clave fuera de las suyas", async () => {
    const largo = "x".repeat(LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido + 1);
    const m = encendida();
    const r = await m.pedir(new Request(`${APP}/api/negocios`, { method: "POST", headers: { "content-type": "application/json" }, body: largo }));
    assert.equal(r.status, 200);
    const [p] = m.funcion;
    assert.ok(p);
    assert.equal((await p.text()).length, largo.length);
  });

  for (const [que, responde] of [
    ["la función no está publicada (404)", (): Response => Response.json({ code: "NOT_FOUND", message: "Requested function was not found" }, { status: 404 })],
    ["la función pide un JWT (401)", (): Response => Response.json({ code: 401, message: "Missing authorization header" }, { status: 401 })],
    ["un error del servidor (403, problem+json)", (): Response => Response.json({ type: "about:blank", title: "x", status: 403, clave: "identidad.errores.sin_acceso" }, { status: 403, headers: { "content-type": TIPO_DEL_PROBLEMA } })],
  ] as const) {
    it(`RNF-DIS-03: ${que}: una navegación vuelve a la entrada, una persona nunca ve un JSON`, async () => {
      const m = encendida({ responde });
      const r = await m.pedir(new Request(`${APP}/api/auth/callback/google?code=x&state=y`, { headers: { accept: NAVEGACION } }));
      assert.equal(r.status, 303);
      assert.equal(r.headers.get("location"), ENTRADA_DE_LA_WEB);
    });
  }

  it("RNF-DIS-03: a lo que pide la web (no una navegación), un 4xx del servidor pasa como vino: Better Auth responde los suyos en JSON propio", async () => {
    const m = encendida({ responde: () => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }) });
    const r = await m.pedir(new Request(`${APP}/api/auth/get-session`, { headers: { accept: "application/json" } }));
    assert.equal(r.status, 401);
    assert.deepEqual(await r.json(), { code: "UNAUTHORIZED" });
  });

  it("RNF-DIS-03: un HEAD a /api llega a gestion como GET (Supabase no atiende HEAD) y vuelve sin cuerpo", async () => {
    const m = encendida();
    const r = await m.pedir(new Request(`${APP}/api/salud/base`, { method: "HEAD" }));
    assert.equal(r.status, 200);
    assert.equal(m.funcion[0]?.method, "GET");
    assert.equal(r.body, null);
  });
});

describe("RF-NEG-01: encendida, la comunidad no cambia (revisión de estados imposibles)", () => {
  it("RF-NEG-01: comunidad…/pronto/ sale como hoy, la página fija aislada, sin la función ni el freno", async () => {
    const frenadas: string[] = [];
    const m = encendida({ cambios: { [VARIABLES.frenoDeLaApi]: { limit: ({ key }: { key: string }) => { frenadas.push(key); return Promise.resolve({ success: true }); } } } });
    for (const camino of ["/pronto/", "/pronto/pronto.js"]) {
      const r = await m.pedir(new Request(`${CO}${camino}`));
      for (const [nombre, valor] of Object.entries(OFICINA_FUERA_DE_SU_DIRECCION)) assert.ok((r.headers.get(nombre) ?? "").includes(valor), `${camino}: ${nombre}`);
    }
    assert.equal(m.funcion.length, 0);
    assert.deepEqual(frenadas, []);
    // Y en el panel, la misma carpeta lleva a la entrada.
    assert.equal((await m.pedir(new Request(`${APP}/pronto/`))).headers.get("location"), ENTRADA_DE_LA_WEB);
  });
});
