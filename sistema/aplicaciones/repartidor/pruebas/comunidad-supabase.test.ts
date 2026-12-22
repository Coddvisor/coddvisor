// Revisión de la rama claude/talento-tope-y-encabezados (22-dic-2026, solicitud
// 634): el cambio dice «Lo que agrega Supabase no sale del Worker», pero solo lo
// quita en /api de Talento y de gestion (apiDeUnaFuncion). La comunidad también
// le pide su página a una función de Supabase (repartirLaComunidad), la copia con
// todos sus encabezados (deLaComunidad) y la guarda hasta 60 s para todos: el
// proyecto, la región, la versión y el número del pedido de quien pidió primero
// le llegaban a todos los que leían después.
//
// La región de Supabase (x-sb-edge-region) tampoco sale. «Desplegar el servicio»
// la necesita para comprobar por el Worker que la función corre en la región de
// la base: la pregunta (ENCABEZADOS.preguntarRegion), y el Worker la dice con su
// propio encabezado, solo en lo que llegó de la función y sin guardarla.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, LIMITES_DEL_REPARTIDOR, repartir, SEGURIDAD_DE_LA_COMUNIDAD, SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD, VARIABLES,
  type EntornoDelRepartidor, type Freno, type Guardado,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const COMUNIDAD = "comunidad.coddvisor.test";
const IP = "203.0.113.7";

/** Los que traía una respuesta de la función el 22-dic-2026 (los mismos de la prueba de Talento). */
const VISTOS = ["sb-project-ref", "sb-request-id", "sb-gateway-version", "x-deno-execution-id", "x-served-by", "x-sb-edge-region", "endpoint-load-metrics"];
/** Uno nuevo que empiece igual tampoco sale. */
const NUEVOS = ["sb-otro", "x-sb-otro", "x-deno-otro"];
const DE_SUPABASE = [...VISTOS, ...NUEVOS];
/** Donde Supabase dice en qué región corrió la función (supabase.com/docs/guides/functions/regional-invocation). */
const REGION_DE_SUPABASE = "x-sb-edge-region";
const PREGUNTA = { [ENCABEZADOS.preguntarRegion]: "si" };

const pasa: Freno = { limit: () => Promise.resolve({ success: true }) };

/** Lo que Supabase agrega a una respuesta de la función: el número del pedido cambia en cada una. */
const deSupabase = (numero: number, region: string): Record<string, string> =>
  Object.fromEntries(DE_SUPABASE.map((nombre) => [nombre, nombre === "sb-request-id" ? `pedido-${String(numero)}` : nombre === REGION_DE_SUPABASE ? region : "x"]));

interface Montaje {
  readonly estado?: number;
  readonly tipo?: string | null;
  readonly region?: string;
  /** Lo que la función agrega además a su respuesta. */
  readonly extra?: Readonly<Record<string, string>>;
}

function montar({ estado = 200, tipo = "html", region = "sa-east-1", extra = {} }: Montaje = {}) {
  const guardadas = new Map<string, Response>();
  const guardado: Guardado = {
    match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()),
    put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); },
  };
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch: (p: Request): Promise<Response> => Promise.resolve(new URL(p.url).pathname.startsWith("/comunidad/avisos/")
        ? new Response("<!doctype html><title>aviso</title>", { headers: { "content-type": "text/html" } })
        : new Response("body { }", { headers: { "content-type": "text/css" } })),
    },
    [VARIABLES.frenoDeLaApi]: pasa,
    [VARIABLES.frenoDeBuscar]: pasa,
    [VARIABLES.funcion]: FUNCION,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    [VARIABLES.panel]: "app.coddvisor.test",
    [VARIABLES.comunidad]: COMUNIDAD,
  };
  let numero = 0;
  const opciones = {
    anotar: (): void => {},
    guardado,
    // Lo que responde la función por una página de la comunidad, con lo que Supabase le agrega.
    pedirALaFuncion: (): Promise<Response> => {
      numero += 1;
      return Promise.resolve(new Response("<!doctype html>", {
        status: estado,
        headers: {
          "content-type": "text/plain", "cache-control": "public, max-age=0, s-maxage=60", vary: "accept-encoding",
          ...(tipo === null ? {} : { [ENCABEZADOS.tipo]: tipo }), ...deSupabase(numero, region), ...extra,
        },
      }));
    },
  };
  const pedir = (init: RequestInit = {}): Promise<Response> => repartir(new Request(`https://${COMUNIDAD}/espacios`, init), env as EntornoDelRepartidor, opciones);
  return { pedir, guardadas };
}

const quedaron = (r: Response): string[] => DE_SUPABASE.filter((nombre) => r.headers.has(nombre));

describe("revisión: lo que agrega Supabase tampoco sale por la comunidad", () => {
  it("una página de la comunidad sale sin el proyecto, la región, la versión ni los números del pedido de Supabase, ni uno nuevo con la misma forma; lo del servicio sí", async () => {
    const r = await montar().pedir();
    assert.equal(r.status, 200);
    assert.deepEqual(quedaron(r), [], `salieron: ${quedaron(r).join(", ")}`);
    assert.equal(r.headers.get("content-type"), TIPOS_DE_LA_COMUNIDAD.html);
    assert.equal(r.headers.get("vary"), "accept-encoding");
    for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, nombre);
    assert.equal(await r.text(), "<!doctype html>");
  });

  it("tampoco en un HEAD, en la página de «no existe», en la falla que arma el propio servicio ni en lo de menos de 500 sin el tipo del servicio", async () => {
    for (const [nombre, montaje, init] of [
      ["un HEAD", montar(), { method: "HEAD" }],
      ["un 404", montar({ estado: 404 }), {}],
      ["la falla del servicio", montar({ estado: 500 }), {}],
      ["un 403 sin el tipo", montar({ estado: 403, tipo: null }), {}],
    ] as const) {
      const r = await montaje.pedir(init);
      assert.deepEqual(quedaron(r), [], `${nombre}: salieron ${quedaron(r).join(", ")}`);
    }
  });

  it("lo guardado tampoco los guarda: quien pide después no recibe el número del pedido de quien pidió primero", async () => {
    const m = montar();
    await m.pedir();
    for (const [, guardada] of m.guardadas) assert.deepEqual(quedaron(guardada), [], "lo guardado");
    const segunda = await m.pedir();
    assert.equal(segunda.headers.get(ENCABEZADOS.guardada) !== null, true, "la segunda salió de lo guardado");
    assert.deepEqual(quedaron(segunda), []);
  });

  it("lo que quedó guardado antes del arreglo, con lo de Supabase, sale sin ello", async () => {
    const m = montar();
    m.guardadas.set(`https://${COMUNIDAD}/espacios`, new Response("<!doctype html>", {
      headers: { "content-type": TIPOS_DE_LA_COMUNIDAD.html, "cache-control": "public, max-age=0, s-maxage=60", ...deSupabase(0, "sa-east-1") },
    }));
    const r = await m.pedir();
    assert.equal(r.headers.get(ENCABEZADOS.guardada) !== null, true, "salió de lo guardado");
    assert.deepEqual(quedaron(r), [], `salieron: ${quedaron(r).join(", ")}`);
  });
});

// Revisión de seguridad de esta rama (22-dic-2026): sin la región, «Desplegar el
// servicio» ya no veía por el Worker en qué región corre la función, ni sabía con
// certeza qué respuesta llegó de ella. La región no es reservada: este
// repositorio, que es público, la dice.
describe("la región en que corrió la función, solo a quien la pregunta", () => {
  it("a quien pregunta, el Worker le dice la región en que corrió la función con su propio encabezado, sin el de Supabase", async () => {
    const r = await montar().pedir({ headers: PREGUNTA });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get(ENCABEZADOS.regionEnQueCorrio), "sa-east-1");
    assert.equal(r.headers.has(REGION_DE_SUPABASE), false);
    const otra = await montar({ region: "us-east-1" }).pedir({ headers: PREGUNTA });
    assert.equal(otra.headers.get(ENCABEZADOS.regionEnQueCorrio), "us-east-1", "dice la de Supabase, no la que pidió");
  });

  it("también en un HEAD, un 404 y la falla que arma el servicio: todo lo que llegó de la función", async () => {
    for (const [nombre, montaje, init] of [
      ["un HEAD", montar(), { method: "HEAD", headers: PREGUNTA }],
      ["un 404", montar({ estado: 404 }), { headers: PREGUNTA }],
      ["la falla del servicio", montar({ estado: 500 }), { headers: PREGUNTA }],
    ] as const) {
      const r = await montaje.pedir(init);
      assert.equal(r.headers.get(ENCABEZADOS.regionEnQueCorrio), "sa-east-1", nombre);
    }
  });

  it("sin preguntar, no la dice", async () => {
    const r = await montar().pedir();
    assert.equal(r.headers.has(ENCABEZADOS.regionEnQueCorrio), false);
  });

  it("no la guarda: lo guardado no la lleva, y quien pregunta después recibe lo guardado sin región", async () => {
    const m = montar();
    const primera = await m.pedir({ headers: PREGUNTA });
    assert.equal(primera.headers.get(ENCABEZADOS.regionEnQueCorrio), "sa-east-1");
    assert.equal(m.guardadas.size, 1);
    for (const [, guardada] of m.guardadas) assert.equal(guardada.headers.has(ENCABEZADOS.regionEnQueCorrio), false, "lo guardado");
    const segunda = await m.pedir({ headers: PREGUNTA });
    assert.equal(segunda.headers.get(ENCABEZADOS.guardada) !== null, true, "la segunda salió de lo guardado");
    assert.equal(segunda.headers.has(ENCABEZADOS.regionEnQueCorrio), false);
  });

  it("un aviso del Worker no la dice: si Supabase responde su falla en lugar de la función, el aviso sale sin región", async () => {
    const r = await montar({ estado: 546, tipo: null }).pedir({ headers: PREGUNTA });
    assert.equal(r.status, 546);
    assert.equal(r.headers.has(ENCABEZADOS.regionEnQueCorrio), false);
    assert.deepEqual(quedaron(r), []);
  });

  it("solo una región con la forma de una región", async () => {
    for (const region of ["", "sa-east-1, us-east-1", "<script>", "SA-EAST-1"]) {
      const r = await montar({ region }).pedir({ headers: PREGUNTA });
      assert.equal(r.headers.has(ENCABEZADOS.regionEnQueCorrio), false, JSON.stringify(region));
    }
  });
});

// Revisión de seguridad de esta rama (22-dic-2026): en /api de gestion y de
// Talento, lo que la función y el Worker se dicen no sale aunque la función lo
// repita. En la comunidad sí salía, y se guardaba 60 s para todos.
describe("lo que la función y el Worker se dicen tampoco sale por la comunidad", () => {
  it("si la función repitiera el secreto o la IP de quien pidió, no salen ni se guardan", async () => {
    const m = montar({ extra: { [ENCABEZADOS.secreto]: SECRETO, [ENCABEZADOS.ip]: IP } });
    const r = await m.pedir({ headers: { [ENCABEZADOS.ipDeCloudflare]: IP } });
    assert.equal(r.status, 200);
    for (const nombre of [ENCABEZADOS.secreto, ENCABEZADOS.ip]) assert.equal(r.headers.has(nombre), false, nombre);
    for (const [, guardada] of m.guardadas) for (const nombre of [ENCABEZADOS.secreto, ENCABEZADOS.ip]) assert.equal(guardada.headers.has(nombre), false, `guardado: ${nombre}`);
  });
});
