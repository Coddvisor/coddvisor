// RF-TAL-31 (R19): al compartir el enlace de un aviso, la puerta de Talento
// pide la cabecera al servidor y la pega en la página de la web. No arma texto:
// reemplaza lo que hay entre las dos marcas del index.html.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CABECERA_DE_UN_AVISO, ENCABEZADOS, LIMITES_DEL_REPARTIDOR, MARCAS_DE_LA_CABECERA, repartir, SEGURIDAD_DE_LAS_PAGINAS, VARIABLES,
  type EntornoDelRepartidor, type Freno, type Guardado,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/talento";
const SECRETO = "t".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const DIRECCION = "talento.coddvisor.test";
const WEB = `https://${DIRECCION}`;
const [ABRE, CIERRA] = MARCAS_DE_LA_CABECERA;
const PAGINA = `<!doctype html><head>${ABRE}<title>Coddvisor Talento</title>${CIERRA}</head><body><div id="raiz"></div></body>`;
const AVISO = "0198b6a2-1111-7222-8333-944455556666";
const CAMINO = "/aviso/ayudante-los-olivos-ab23cd";
const CABECERA = "<title>Ayudante $& $1, en Coddvisor Talento</title>";

const visible = { visible: true, camino: CAMINO, cabecera: CABECERA };
const noEsta = { visible: false, camino: null, cabecera: "<title>Este aviso ya no está</title>" };

function montar({ responde = (): Promise<Response> => Promise.resolve(Response.json(visible)), pasan = Number.POSITIVE_INFINITY, pagina = PAGINA } = {}) {
  const funcion: Request[] = [];
  const archivos: Request[] = [];
  const anotado: string[] = [];
  const guardadas = new Map<string, Response>();
  let pedidos = 0;
  const guardado: Guardado = {
    match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()),
    put: (p, r) => { guardadas.set(p.url, r.clone()); return Promise.resolve(); },
  };
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch(p: Request): Promise<Response> {
        archivos.push(p);
        return Promise.resolve(new Response(p.method === "HEAD" ? null : pagina, { headers: { "content-type": "text/html; charset=utf-8", etag: '"abc"', "last-modified": "Mon, 14 Dec 2026 00:00:00 GMT" } }));
      },
    },
    [VARIABLES.frenoDeLaApi]: { limit: () => Promise.resolve({ success: ++pedidos <= pasan }) } satisfies Freno,
    [VARIABLES.frenoDeEntrar]: { limit: () => Promise.resolve({ success: true }) } satisfies Freno,
    [VARIABLES.talento]: DIRECCION,
    [VARIABLES.funcionDeTalento]: FUNCION,
    [VARIABLES.regionDeTalento]: "xx-ejemplo-9",
    [VARIABLES.secretoDeTalento]: SECRETO,
  };
  const opciones = {
    guardado,
    anotar: (m: string): void => { anotado.push(m); },
    pedirALaFuncion: (p: Request): Promise<Response> => { funcion.push(p); return responde(); },
  };
  const pedir = (camino: string, init: RequestInit = {}): Promise<Response> => repartir(new Request(`${WEB}${camino}`, init), env as EntornoDelRepartidor, opciones);
  return { funcion, archivos, anotado, guardadas, pedir };
}

const conSuSeguridad = (r: Response): void => {
  assert.equal(r.headers.get("x-robots-tag"), "noindex");
  // Una redirección no se guarda: su cache-control es más estricto que el de las páginas.
  for (const [nombre, valor] of Object.entries(SEGURIDAD_DE_LAS_PAGINAS)) assert.equal(r.headers.get(nombre), r.status === 302 && nombre === "cache-control" ? "no-store" : valor, nombre);
};

describe("RF-TAL-31: la puerta pega la cabecera del aviso", () => {
  it("RF-TAL-31: la reemplaza una sola vez, tal cual, y conserva los encabezados de seguridad y noindex", async () => {
    const m = montar();
    const r = await m.pedir(CAMINO);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), PAGINA.replace(`${ABRE}<title>Coddvisor Talento</title>${CIERRA}`, () => CABECERA));
    conSuSeguridad(r);
    assert.equal(r.headers.get("etag"), null, "la marca del archivo no vale para la página armada");
    assert.equal(r.headers.get("last-modified"), null);
    assert.equal(m.funcion.length, 1);
    assert.equal(m.funcion[0]?.url, `${FUNCION}/api/talento/publico/cabeceras/ayudante-los-olivos-ab23cd`);
    assert.equal(m.funcion[0]?.headers.get(ENCABEZADOS.secreto), SECRETO);
    assert.equal(new URL(m.archivos[0]?.url ?? "").pathname, "/");
  });

  it("RF-TAL-31: no pasa a la función las cookies ni pide el archivo con condiciones", async () => {
    const m = montar();
    await m.pedir(CAMINO, { headers: { cookie: "__Host-coddvisor-talento=abc", "if-none-match": '"abc"' } });
    assert.equal(m.funcion[0]?.headers.get("cookie"), null);
    assert.equal(m.archivos[0]?.headers.get("if-none-match"), null);
  });

  it("RF-TAL-31: lo que no está a la vista responde 404 con la misma página y sin datos", async () => {
    const m = montar({ responde: () => Promise.resolve(Response.json(noEsta)) });
    const r = await m.pedir(CAMINO);
    assert.equal(r.status, 404);
    assert.match(await r.text(), /Este aviso ya no está<\/title><\/head><body><div id="raiz">/);
    conSuSeguridad(r);
  });

  it("RF-TAL-31: la dirección de antes y las palabras cambiadas llevan a la nueva, con su «de»", async () => {
    for (const camino of [`/trabajos/${AVISO}`, "/aviso/otras-palabras-ab23cd"]) {
      const r = await montar().pedir(`${camino}?de=cartel`);
      assert.equal(r.status, 302, camino);
      assert.equal(r.headers.get("location"), `${CAMINO}?de=cartel`);
      assert.equal(r.headers.get("cache-control"), "no-store");
      conSuSeguridad(r);
    }
  });

  it("RF-TAL-31: la dirección de antes de un aviso que no está no revela la nueva", async () => {
    const r = await montar({ responde: () => Promise.resolve(Response.json(noEsta)) }).pedir(`/trabajos/${AVISO}`);
    assert.equal(r.status, 404);
    assert.equal(r.headers.get("location"), null);
  });

  it("RF-TAL-31: guarda la cabecera 60 segundos por código y antes del freno", async () => {
    const m = montar({ pasan: 1 });
    await m.pedir(CAMINO);
    const r = await m.pedir("/aviso/otras-palabras-ab23cd");
    assert.equal(r.status, 302, "salió de lo guardado, sin función ni freno");
    assert.equal(m.funcion.length, 1);
    assert.equal(m.guardadas.size, 1);
    assert.match([...m.guardadas.values()][0]?.headers.get("cache-control") ?? "", /s-maxage=60/);
  });

  it("RF-TAL-01: las imágenes y los marcos de otra web a un aviso no gastan el freno de /api", async () => {
    const m = montar({ pasan: 1 });
    for (const destino of ["image", "iframe", "empty"]) {
      const r = await m.pedir(CAMINO, { headers: { "sec-fetch-site": "cross-site", "sec-fetch-dest": destino } });
      assert.equal(await r.text(), PAGINA, destino);
    }
    assert.equal(m.funcion.length, 0);
    const r = await m.pedir(CAMINO, { headers: { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" } });
    assert.match(await r.text(), /Ayudante/, "quien sigue un enlace recibe la cabecera, con el cupo entero");
  });

  it("RF-TAL-31: con la función caída, con su falla o con el freno, sale la web sin cabecera y nada se guarda", async () => {
    const casos = [
      montar({ responde: () => Promise.reject(new TypeError("sin red")) }),
      montar({ responde: () => Promise.resolve(new Response("falla", { status: 500 })) }),
      montar({ responde: () => Promise.resolve(Response.json({ otra: "cosa" })) }),
      montar({ pasan: 0 }),
    ];
    for (const m of casos) {
      const r = await m.pedir(CAMINO);
      assert.equal(r.status, 200);
      assert.equal(await r.text(), PAGINA);
      conSuSeguridad(r);
      assert.equal(m.guardadas.size, 0);
    }
  });

  it("RF-TAL-31: a un HEAD le responde el mismo estado, sin cuerpo", async () => {
    const r = await montar().pedir(CAMINO, { method: "HEAD" });
    assert.equal(r.status, 200);
    assert.equal(await r.text(), "");
  });

  it("RF-TAL-31: si la página no trae las marcas, sale como está y queda anotado", async () => {
    const m = montar({ pagina: "<!doctype html><title>x</title>" });
    const r = await m.pedir(CAMINO);
    assert.equal(await r.text(), "<!doctype html><title>x</title>");
    assert.equal(m.anotado.length, 1);
  });

  it("RF-TAL-31: las demás páginas no llaman a la función", async () => {
    const m = montar();
    for (const camino of ["/", "/trabajos", "/trabajos/mios", "/aviso", "/entrar"]) assert.equal((await m.pedir(camino)).status, 200);
    await m.pedir(CAMINO, { method: "POST" });
    assert.equal(m.funcion.length, 0);
  });
});

describe("RF-TAL-31: lo que encontró la revisión adversaria en la puerta", () => {
  it("RF-TAL-31: un pedido que prueba otra versión no deja su cabecera guardada para todos", async () => {
    const m = montar();
    await m.pedir(CAMINO, { headers: { [ENCABEZADOS.pedirVersion]: 'coddvisor-talento="version-al-0"' } });
    assert.equal(m.guardadas.size, 0);
  });

  it("RF-TAL-31: la dirección de antes con mayúsculas también lleva a la nueva", async () => {
    const m = montar();
    const r = await m.pedir(`/trabajos/${AVISO.toUpperCase()}`);
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), CAMINO);
  });

  it("RF-TAL-31: si la función no contesta a tiempo, sale la web sin cabecera", async () => {
    let conPlazo = false;
    const m = montar({ responde: () => Promise.reject(new DOMException("tarde", "TimeoutError")) });
    const r = await m.pedir(CAMINO);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), PAGINA);
    conPlazo = m.funcion[0]?.signal instanceof AbortSignal && CABECERA_DE_UN_AVISO.esperaMs > 0;
    assert.ok(conPlazo, "el pedido de la cabecera no lleva un plazo");
  });
});
