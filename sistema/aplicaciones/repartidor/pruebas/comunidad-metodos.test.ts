// Revisión de seguridad de la solicitud 651 (22-dic-2026): el servicio responde
// 405 a todo lo que la comunidad no atiende (aplicaciones/servicio/comunidad/
// rutas.ts), pero el Worker leía hasta 1 MB del cuerpo de cada uno de esos
// pedidos y se lo pasaba a la función. Cada uno gastaba el freno, una llamada a
// la función y, si el cuerpo se cortaba a mitad, una línea del registro. Lo que
// la comunidad no atiende (METODOS_DE_LA_COMUNIDAD, los mismos del servicio)
// recibe ahora del Worker lo mismo que respondería el servicio, sin nada de
// eso. Y el método que entre en la lista cuando el servicio tenga rutas que
// escriben llega a la función con su cuerpo, sin otro cambio.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import Worker, {
  AVISOS_DE_LA_COMUNIDAD, CAMINO_DE_BUSCAR, ENCABEZADOS, ERRORES, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD, PREFIJO_DE_LAS_COOKIES, repartir, SEGURIDAD_DE_LA_COMUNIDAD,
  SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD, VARIABLES, type EntornoDelRepartidor, type Freno, type Guardado,
} from "../publico.ts";

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const SECRETO = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const COMUNIDAD = "comunidad.coddvisor.test";
const IP = "203.0.113.7";

/**
 * Los métodos con que un pedido llega a una función de Supabase («Edge Functions
 * only support: GET, POST, PUT, PATCH, DELETE, and OPTIONS»,
 * supabase.com/docs/guides/functions/status-codes) que la comunidad no atiende.
 * Si la lista de la comunidad suma uno, sale de aquí solo.
 */
const QUE_NO_ATIENDE: readonly string[] = ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"].filter((metodo) => !METODOS_DE_LA_COMUNIDAD.includes(metodo));

/** Lo que sirven los archivos fijos en el lugar de cada aviso: así se ve cuál salió. */
const aviso = (camino: string): string => `<!doctype html><title>${camino}</title>`;

function frenoQueCuenta(): Freno & { claves: string[] } {
  const claves: string[] = [];
  return { claves, limit: ({ key }) => { claves.push(key); return Promise.resolve({ success: true }); } };
}

/** Un cuerpo que cuenta cuántos trozos se le pidieron: si nadie lo lee, ninguno. */
function cuerpoQueCuenta(): { readonly flujo: ReadableStream<Uint8Array>; readonly leidos: () => number } {
  let leidos = 0;
  const flujo = new ReadableStream<Uint8Array>({
    pull(control) {
      leidos += 1;
      if (leidos > 4) control.close();
      else control.enqueue(new Uint8Array(1024));
    },
  }, { highWaterMark: 0 });
  return { flujo, leidos: () => leidos };
}

/** Un cuerpo que se corta a mitad de la lectura, con un error que trae la IP de la persona en su mensaje. */
function cortado(): ReadableStream<Uint8Array> {
  let entregados = 0;
  return new ReadableStream<Uint8Array>({
    pull(control) {
      entregados += 1;
      if (entregados > 1) control.error(new TypeError(`la conexión de ${IP} se cortó`));
      else control.enqueue(new Uint8Array(1024));
    },
  }, { highWaterMark: 0 });
}

interface Montaje {
  /** Si los archivos fijos traen los avisos que arma el despliegue. */
  readonly avisos?: boolean;
  /** Los métodos que atiende la comunidad, si no son los de hoy: como cuando haya rutas que escriben. */
  readonly metodos?: readonly string[];
}

function montar({ avisos = true, metodos }: Montaje = {}) {
  const pedidos: Request[] = [];
  const anotado: string[] = [];
  const guardadas = new Map<string, Response>();
  const frenoDeLaApi = frenoQueCuenta();
  const frenoDeBuscar = frenoQueCuenta();
  const env: Record<string, unknown> = {
    [VARIABLES.paginas]: {
      fetch: (p: Request): Promise<Response> => {
        const camino = new URL(p.url).pathname;
        const esAviso = Object.values(AVISOS_DE_LA_COMUNIDAD).includes(camino as never);
        return Promise.resolve(avisos && esAviso ? new Response(aviso(camino), { headers: { "content-type": "text/html" } }) : new Response(null, { status: 404 }));
      },
    },
    [VARIABLES.frenoDeLaApi]: frenoDeLaApi,
    [VARIABLES.frenoDeBuscar]: frenoDeBuscar,
    [VARIABLES.funcion]: FUNCION,
    [VARIABLES.region]: "sa-east-1",
    [VARIABLES.secreto]: SECRETO,
    [VARIABLES.panel]: "app.coddvisor.test",
    [VARIABLES.comunidad]: COMUNIDAD,
  };
  const guardado: Guardado = {
    match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()),
    put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); },
  };
  const opciones = {
    anotar: (m: string): void => { anotado.push(m); },
    guardado,
    // La función responde como el servicio a lo que sí atiende: una página que no se guarda.
    pedirALaFuncion: (p: Request): Promise<Response> => {
      pedidos.push(p);
      return Promise.resolve(new Response("<!doctype html>", { headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html", "cache-control": "no-store" } }));
    },
    ...(metodos === undefined ? {} : { metodosDeLaComunidad: metodos }),
  };
  const pedir = (camino: string, init: RequestInit = {}, base = `https://${COMUNIDAD}`): Promise<Response> =>
    repartir(new Request(`${base}${camino}`, init), env as EntornoDelRepartidor, opciones);
  return { pedir, pedidos, anotado, guardadas, frenoDeLaApi, frenoDeBuscar, env };
}

describe("lo que la comunidad no atiende", () => {
  it("hay métodos que la comunidad no atiende, y los de leer siempre los atiende", () => {
    assert.ok(QUE_NO_ATIENDE.length > 0, METODOS_DE_LA_COMUNIDAD.join(", "));
    for (const metodo of ["GET", "HEAD"]) assert.ok(METODOS_DE_LA_COMUNIDAD.includes(metodo), metodo);
  });

  it("recibe del Worker lo que respondería el servicio: 405, lo que sí atiende en allow y la página «no existe», sin guardar", async () => {
    const m = montar();
    for (const metodo of QUE_NO_ATIENDE) {
      const r = await m.pedir("/hilo/abc", { method: metodo, body: "{}" });
      assert.equal(r.status, 405, metodo);
      assert.equal(r.headers.get("allow"), METODOS_DE_LA_COMUNIDAD.join(", "), metodo);
      assert.equal(r.headers.get("content-type"), TIPOS_DE_LA_COMUNIDAD.html, metodo);
      assert.equal(r.headers.get("cache-control"), "no-store", metodo);
      for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LA_COMUNIDAD, ...SOLO_CON_CIFRADO })) assert.equal(r.headers.get(nombre), valor, `${metodo}: ${nombre}`);
      assert.equal(await r.text(), aviso(AVISOS_DE_LA_COMUNIDAD.noExiste), metodo);
    }
    assert.equal(m.guardadas.size, 0);
  });

  it("no llega a la función, no gasta ningún freno, no lee el cuerpo y no anota nada: en toda página, también la búsqueda, con un cuerpo más largo que el tope o con una cookie de Coddvisor", async () => {
    const m = montar();
    const cookie = { cookie: `${PREFIJO_DE_LAS_COOKIES}comunidad=pase` };
    const largo = { "content-length": String(LIMITES_DEL_REPARTIDOR.largoMaximoDelPedido + 1) };
    for (const metodo of QUE_NO_ATIENDE) {
      for (const camino of ["/", "/espacios", "/hilo/abc", `${CAMINO_DE_BUSCAR}?q=caja`, "/lo-que-venga"]) {
        for (const encabezados of [{}, cookie, largo]) {
          const cuerpo = cuerpoQueCuenta();
          const r = await m.pedir(camino, { method: metodo, body: cuerpo.flujo, duplex: "half", headers: { [ENCABEZADOS.ipDeCloudflare]: IP, ...encabezados } } as RequestInit);
          const lado = `${metodo} ${camino} ${JSON.stringify(encabezados)}`;
          assert.equal(r.status, 405, lado);
          assert.equal(cuerpo.leidos(), 0, `${lado}: no lee el cuerpo`);
        }
      }
    }
    assert.deepEqual(m.pedidos.map((p) => `${p.method} ${p.url}`), []);
    assert.deepEqual({ ancho: m.frenoDeLaApi.claves, buscar: m.frenoDeBuscar.claves }, { ancho: [], buscar: [] });
    assert.deepEqual(m.anotado, []);
  });

  it("un cuerpo que se corta a mitad ya no deja una línea en el registro: ni se lee", async () => {
    const m = montar();
    const r = await m.pedir("/hilo/abc", { method: "POST", body: cortado(), duplex: "half", headers: { [ENCABEZADOS.ipDeCloudflare]: IP } } as RequestInit);
    assert.equal(r.status, 405);
    assert.deepEqual(m.anotado, []);
    assert.deepEqual(m.pedidos, []);
  });

  it("sin cifrar, sigue sin pasar como hasta hoy: 403 «origen», sin la función", async () => {
    const m = montar();
    for (const metodo of QUE_NO_ATIENDE) {
      const r = await m.pedir("/hilo/abc", { method: metodo, body: "{}" }, `http://${COMUNIDAD}`);
      assert.equal(r.status, 403, metodo);
      assert.deepEqual(await r.json(), { error: ERRORES.sinCifrar }, metodo);
    }
    assert.deepEqual(m.pedidos, []);
  });

  it("si el aviso no está entre los archivos fijos, el mismo 405 en JSON, con «metodo», y lo anota sin nada de la persona", async () => {
    const m = montar({ avisos: false });
    const r = await m.pedir("/espacios", { method: "POST", body: "{}", headers: { [ENCABEZADOS.ipDeCloudflare]: IP } });
    assert.equal(r.status, 405);
    assert.equal(r.headers.get("allow"), METODOS_DE_LA_COMUNIDAD.join(", "));
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.deepEqual(await r.json(), { error: ERRORES.metodo });
    assert.equal(m.anotado.length, 1);
    assert.ok((m.anotado[0] ?? "").includes(AVISOS_DE_LA_COMUNIDAD.noExiste), m.anotado.join("\n"));
    assert.ok(!(m.anotado[0] ?? "").includes(IP), m.anotado.join("\n"));
    assert.deepEqual(m.pedidos, []);
  });

  // Revisión de seguridad de esta rama: la lista solo se cambia en el código. La
  // entrada que llama Cloudflare no pasa otra, ni la lee del entorno.
  it("por la entrada que llama Cloudflare (publico.ts), tampoco sale a la red: ni con variables del entorno que se llamen como la lista", async () => {
    const { env } = montar();
    const conVariables = { ...env, metodosDeLaComunidad: [...METODOS_DE_LA_COMUNIDAD, "POST"], METODOS_DE_LA_COMUNIDAD: `${METODOS_DE_LA_COMUNIDAD.join(", ")}, POST` };
    const original = globalThis.fetch;
    const afuera: string[] = [];
    globalThis.fetch = ((p: Request) => {
      afuera.push(`${p.method} ${p.url}`);
      return Promise.resolve(new Response("{}"));
    }) as typeof fetch;
    try {
      for (const metodo of QUE_NO_ATIENDE) {
        const r = await Worker.fetch(new Request(`https://${COMUNIDAD}/hilo/abc`, { method: metodo, body: "{}" }), conVariables as EntornoDelRepartidor);
        assert.equal(r.status, 405, metodo);
        assert.equal(r.headers.get("allow"), METODOS_DE_LA_COMUNIDAD.join(", "), metodo);
      }
    } finally {
      globalThis.fetch = original;
    }
    assert.deepEqual(afuera, []);
  });

  it("cuando el servicio tenga rutas que escriben, el método que entra en la lista llega a la función con su cuerpo, y el 405 de los demás dice la lista nueva", async () => {
    const [nuevo, otro] = QUE_NO_ATIENDE;
    assert.ok(nuevo !== undefined && otro !== undefined, QUE_NO_ATIENDE.join(", "));
    const lista = [...METODOS_DE_LA_COMUNIDAD, nuevo];
    const m = montar({ metodos: lista });
    const r = await m.pedir("/hilo/abc", { method: nuevo, body: JSON.stringify({ texto: "Me sirvió" }) });
    assert.equal(r.status, 200);
    assert.deepEqual(m.pedidos.map((p) => p.method), [nuevo]);
    assert.deepEqual(await m.pedidos[0]?.json(), { texto: "Me sirvió" });
    const demas = await m.pedir("/hilo/abc", { method: otro, body: "{}" });
    assert.equal(demas.status, 405);
    assert.equal(demas.headers.get("allow"), lista.join(", "));
    assert.equal(m.pedidos.length, 1);
  });
});
