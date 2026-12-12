// La web nueva en app.coddvisor.com (arquitectura/funciones/2026-12-12-la-web-se-publica-sola):
// el interruptor son dos variables opcionales del Worker, la dirección de la
// función «gestion» y su región. Sin las dos, el panel responde como hoy.
//
// Estas pruebas no tocan las de hoy (repartidor.test.ts y comunidad.test.ts),
// que siguen pasando igual: el Worker apagado es el de antes.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, LIMITES_DEL_REPARTIDOR, PORTADA_DEL_PANEL, PREFIJO_DE_LA_COMUNIDAD, repartir, VARIABLES,
  type EntornoDelRepartidor, type Freno,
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
        return Promise.resolve(html === undefined ? new Response(null, { status: 404 }) : new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }));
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
