// Lo que encontró la revisión adversaria en el Worker encendido
// (arquitectura/funciones/2026-12-12-la-web-se-publica-sola, solicitud 1). Cada
// prueba nació de un hallazgo de un revisor y falló con el commit 8e41ee89;
// quedan como pruebas permanentes. Las del tope de gestion llegaron después, de
// la revisión independiente de la solicitud 634: las que piden cortar fallaron
// con el commit 97ca696a, y la de los trozos, con el Worker de antes de su
// arreglo. Las que piden que lo que cabe siga llegando (un cuerpo justo del
// tope, un POST sin cuerpo) cuidan que el tope no corte de más.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, ENTRADA_DE_LA_WEB, ERRORES, ERRORES_DE_LA_WEB, LIMITES_DEL_REPARTIDOR, OFICINA_FUERA_DE_SU_DIRECCION, PREFIJO_DE_LA_COMUNIDAD, repartir, SIN_GUARDAR_EN_EL_CAMINO, TIPO_DEL_PROBLEMA, VARIABLES,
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

/** Lo que trae un problema de la web: su estado, la clave de su texto y su tipo. */
async function problemaDe(r: Response): Promise<{ estado: number; clave: unknown; tipo: string | null }> {
  const cuerpo = await r.json() as { clave?: unknown; status?: unknown };
  assert.equal(cuerpo.status, r.status, "el problema dice su estado");
  return { estado: r.status, clave: cuerpo.clave, tipo: r.headers.get("content-type") };
}

// La revisión independiente de la solicitud 634 (22-dic-2026): el Worker
// reenviaba a gestion el cuerpo sin leerlo, y el servidor del sistema lo leía
// entero. Ahora el Worker corta en el mismo largo que el servidor del sistema
// (LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA) y gestion no recibe lo que no leería.
// Antes, esta prueba pedía que un cuerpo de más de 1 MB llegara entero, para que
// el Worker no inventara una clave fuera de las de la web: la que pone ahora es
// de la web, la misma que da el servidor, nunca la del JSON de la comunidad.
describe("RNF-DIS-03: /api del panel no lee ni reenvía un cuerpo más largo que el tope del servidor del sistema", () => {
  const TOPE = LIMITES_DEL_REPARTIDOR.largoMaximoDelPedidoDeGestion;
  const enviar = (cuerpo: RequestInit["body"], encabezados: Readonly<Record<string, string>> = {}): Request =>
    new Request(`${APP}/api/tesoreria/medios/orden`, {
      method: "POST",
      headers: { "content-type": "application/json", ...encabezados },
      body: cuerpo,
      duplex: "half",
    } as RequestInit);

  it("RNF-DIS-03: un byte más que el tope no llega a gestion: 413 con la clave de la web («revise los datos»), no la de la comunidad, y sin guardarse en el camino", async () => {
    const m = encendida();
    const r = await m.pedir(enviar("x".repeat(TOPE + 1)));
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
    assert.deepEqual(await problemaDe(r), { estado: 413, clave: ERRORES_DE_LA_WEB.largo, tipo: TIPO_DEL_PROBLEMA });
    assert.notEqual(ERRORES_DE_LA_WEB.largo, ERRORES.largo);
    assert.equal(m.funcion.length, 0);
  });

  it("RNF-DIS-03: un cuerpo justo del tope llega entero a gestion", async () => {
    // Que el pedido más largo del sistema cabe en el tope lo prueba el servidor,
    // con el máximo de su contrato (tope-del-cuerpo-del-sistema.test.ts), y una
    // prueba de la raíz ata este tope con el suyo.
    const cuerpo = "x".repeat(TOPE);
    const m = encendida();
    const r = await m.pedir(enviar(cuerpo));
    assert.equal(r.status, 200);
    const [p] = m.funcion;
    assert.ok(p);
    assert.equal(await p.text(), cuerpo);
  });

  const trozo = 16 * 1024;
  for (const [nombre, encabezados, comoMucho] of [
    ["con un largo declarado falso", { "content-length": "10" }, TOPE + trozo],
    ["sin largo declarado", {}, TOPE + trozo],
    ["con su largo declarado de más", { "content-length": String(20 * TOPE) }, 0],
  ] as const) {
    it(`RNF-DIS-03: un cuerpo por partes ${nombre} se corta apenas pasa el tope (lee ${comoMucho === 0 ? "nada" : "el tope y un trozo, como mucho"})`, async () => {
      const total = 20 * TOPE;
      let entregados = 0;
      const cuerpo = new ReadableStream<Uint8Array>({
        pull(control) {
          if (entregados * trozo >= total) {
            control.close();
            return;
          }
          entregados += 1;
          control.enqueue(new Uint8Array(trozo));
        },
      }, { highWaterMark: 0 });
      const m = encendida();
      const r = await m.pedir(enviar(cuerpo, encabezados));
      assert.equal(r.status, 413);
      assert.equal(m.funcion.length, 0);
      assert.ok(entregados * trozo <= comoMucho, `leyó ${String(entregados)} trozos`);
    });
  }

  it("RNF-DIS-03: un cuerpo que se corta a mitad de la lectura no tumba al Worker: 400 con «revise los datos», y el registro solo lleva el nombre del error", async () => {
    let entregados = 0;
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        entregados += 1;
        if (entregados > 2) control.error(new TypeError("la conexión se cortó con 1.2.3.4"));
        else control.enqueue(new Uint8Array(1024));
      },
    }, { highWaterMark: 0 });
    const m = encendida();
    const r = await m.pedir(enviar(cuerpo));
    assert.deepEqual(await problemaDe(r), { estado: 400, clave: ERRORES_DE_LA_WEB.largo, tipo: TIPO_DEL_PROBLEMA });
    assert.equal(r.headers.get("cache-control"), SIN_GUARDAR_EN_EL_CAMINO);
    assert.equal(m.funcion.length, 0);
    assert.equal(m.anotado.length, 1);
    assert.match(m.anotado[0] ?? "", /TypeError/);
    assert.doesNotMatch(m.anotado[0] ?? "", /1\.2\.3\.4|se cortó/);
  });

  it("RNF-DIS-03: un POST sin cuerpo llega sin cuerpo, como antes", async () => {
    const m = encendida();
    const r = await m.pedir(enviar(null));
    assert.equal(r.status, 200);
    assert.equal((m.funcion[0] as Request).body, null);
  });

  it("RNF-DIS-03: el Worker copia cada trozo apenas lo lee, sin guardarlo: lo que retiene depende de los bytes, no de cuántos trozos lleguen", async () => {
    // Lo encontró la revisión de seguridad de este tope: guardar cada trozo
    // por separado, con trozos de un byte, ocupaba unas 200 veces el cuerpo.
    // Aquí quien manda reusa el mismo trozo: si el Worker guardara los trozos,
    // todos dirían lo último que se escribió en él.
    const letras = "abcdefghijklmnopqrstuvwxyz";
    const trozo = new Uint8Array(1);
    let dadas = 0;
    const cuerpo = new ReadableStream<Uint8Array>({
      pull(control) {
        if (dadas === letras.length) {
          control.close();
          return;
        }
        trozo[0] = letras.charCodeAt(dadas);
        dadas += 1;
        control.enqueue(trozo);
      },
    }, { highWaterMark: 0 });
    const m = encendida();
    const r = await m.pedir(enviar(cuerpo));
    assert.equal(r.status, 200);
    assert.equal(await (m.funcion[0] as Request).text(), letras);
  });
});

describe("RNF-DIS-03: los errores que ve la web, encendida (revisiones de reglas y de estados imposibles)", () => {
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
