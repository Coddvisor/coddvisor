// El Worker y el servicio dicen lo mismo de la comunidad: son dos programas que
// se despliegan aparte, y ninguno importa al otro (capas.json). Si uno cambia un
// nombre y el otro no, la comunidad deja de llegar a sus páginas, sale como
// texto en vez de página, o la memoria de Cloudflare arma una página por cada
// enlace compartido. Esta prueba, fuera del producto, los pone lado a lado, y
// arma la cadena entera: el Worker de verdad, un «Supabase» que hace solo lo que
// dice su documentación y las páginas de verdad del servicio, sobre la base en
// memoria de sus pruebas.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import {
  ENCABEZADOS, LIMITES_DEL_REPARTIDOR, PARAMETROS_DE_LA_COMUNIDAD, parametrosDe, PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_WORKER, PREFIJO_DE_LAS_COOKIES, repartir,
  SALIO_DE_LO_GUARDADO, TIPOS_DE_LA_COMUNIDAD as TIPOS_DEL_WORKER, VARIABLES, type EntornoDelRepartidor, type Guardado,
} from "../../../aplicaciones/repartidor/publico.ts";
import { CAMINOS, PARAMETROS } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import { montarLaComunidad, type MontajeDeLaComunidad } from "../../../aplicaciones/servicio/comunidad/pruebas/montaje.ts";
import {
  ENCABEZADO_DEL_TIPO, LIMITES_DE_LAS_PAGINAS, PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_SERVICIO, TIPOS_DE_LA_COMUNIDAD as TIPOS_DEL_SERVICIO,
} from "../../../aplicaciones/servicio/comunidad/rutas.ts";
import { COOKIES } from "../../../aplicaciones/servicio/rutas/http.ts";

describe("el Worker y el servicio, de acuerdo en la comunidad", () => {
  it("el camino con que el Worker le pasa la comunidad a la función es el que atiende el servicio", () => {
    assert.equal(PREFIJO_DEL_WORKER, PREFIJO_DEL_SERVICIO);
  });

  it("el tipo de lo que responde se dice con el mismo encabezado y los mismos nombres, y cada nombre es el mismo tipo", () => {
    assert.equal(ENCABEZADOS.tipo, ENCABEZADO_DEL_TIPO);
    assert.deepEqual(TIPOS_DEL_WORKER, TIPOS_DEL_SERVICIO);
  });

  it("de la consulta, el Worker deja pasar en cada página justo lo que ella lee: ni menos (se romperían) ni más (saltaría la memoria)", () => {
    const deLaLista = [PARAMETROS.vista, PARAMETROS.desde];
    assert.deepEqual(PARAMETROS_DE_LA_COMUNIDAD, [
      { camino: CAMINOS.inicio, exacto: true, parametros: deLaLista },
      { camino: CAMINOS.espacio, exacto: false, parametros: deLaLista },
      { camino: CAMINOS.buscar, exacto: true, parametros: [PARAMETROS.texto] },
    ]);
    for (const camino of [CAMINOS.espacios, `${CAMINOS.hilo}abc`, CAMINOS.mapa, CAMINOS.robots]) assert.deepEqual(parametrosDe(camino), [], camino);
    assert.deepEqual([...new Set(PARAMETROS_DE_LA_COMUNIDAD.flatMap((p) => p.parametros))].sort(), Object.values(PARAMETROS).sort());
  });

  it("toda cookie del servicio empieza como las que hacen saltar lo guardado", () => {
    for (const nombre of Object.values(COOKIES)) assert.ok(nombre.startsWith(PREFIJO_DE_LAS_COOKIES), nombre);
  });

  it("lo que el servicio pide guardar cabe en lo más que guarda el Worker", () => {
    assert.ok(LIMITES_DE_LAS_PAGINAS.guardarEnCloudflareS <= LIMITES_DEL_REPARTIDOR.guardarComoMuchoS);
  });
});

// ---------------------------------------------------------------------------
// La cadena entera
// ---------------------------------------------------------------------------

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const COMUNIDAD = "comunidad.ejemplo.test";
const AHORA = Date.now();

/** Una caché como la del centro de datos, en memoria: guarda por la dirección. */
function guardadoDePrueba(): Guardado & { guardadas: Map<string, Response> } {
  const guardadas = new Map<string, Response>();
  return { guardadas, match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()), put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); } };
}

/**
 * Lo que hace Supabase con un pedido a la función, según su documentación: le
 * entrega el camino que sigue a la función (el arranque,
 * supabase/functions/servicio/index.ts, quita el nombre) y «GET requests that
 * return text/html will be rewritten to text/plain»
 * (supabase.com/docs/guides/functions/limits, leída el 28-nov-2026).
 */
function supabase(atender: (pedido: Request) => Promise<Response>, llamadas: string[]): (pedido: Request) => Promise<Response> {
  const base = new URL(FUNCION).pathname;
  return async (pedido) => {
    const url = new URL(pedido.url);
    assert.ok(url.pathname.startsWith(`${base}/`), url.pathname);
    const camino = `${url.pathname.slice(base.length)}${url.search}`;
    llamadas.push(`${pedido.method} ${camino}`);
    const respuesta = await atender(new Request(new URL(camino, "https://funcion.ejemplo.test"), { method: pedido.method, headers: pedido.headers }));
    if (pedido.method !== "GET" || !(respuesta.headers.get("content-type") ?? "").startsWith("text/html")) return respuesta;
    const reescrita = new Response(respuesta.body, respuesta);
    reescrita.headers.set("content-type", "text/plain");
    return reescrita;
  };
}

const sinFreno = { limit: (): Promise<{ success: boolean }> => Promise.resolve({ success: true }) };
const ENTORNO: EntornoDelRepartidor = {
  [VARIABLES.paginas]: { fetch: (): Promise<Response> => Promise.resolve(new Response("archivo fijo", { headers: { "content-type": "text/css" } })) },
  [VARIABLES.frenoDeLaApi]: sinFreno,
  [VARIABLES.frenoDeEntrar]: sinFreno,
  [VARIABLES.frenoDeBuscar]: sinFreno,
  [VARIABLES.funcion]: FUNCION,
  [VARIABLES.region]: "sa-east-1",
  [VARIABLES.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
  [VARIABLES.panel]: "app.ejemplo.test",
  [VARIABLES.comunidad]: COMUNIDAD,
};

describe("la cadena entera: el Worker, Supabase y las páginas del servicio", () => {
  let m: MontajeDeLaComunidad;
  let hilo = "";
  before(async () => {
    // Con el reloj quieto, dos pedidos a la misma página salen iguales.
    m = await montarLaComunidad({ reloj: () => AHORA });
    for (let i = 0; i < 11; i += 1) await m.comunidad.persona("Vecina");
    const rosa = await m.comunidad.persona("Rosa");
    hilo = await m.comunidad.publicar(rosa, { segundo: "bodega", texto: "¿Cómo cuadro la caja cuando me pagan con Yape?" });
  });
  after(async () => {
    await m.cerrar();
  });

  const pedir = (camino: string, llamadas: string[], guardado = guardadoDePrueba(), metodo = "GET") =>
    repartir(new Request(`https://${COMUNIDAD}${camino}`, { method: metodo }), ENTORNO, { anotar: () => undefined, pedirALaFuncion: supabase(m.atender, llamadas), guardado });

  it("cada página sale como página, aunque Supabase la cambie a texto: también lo guardado y quien llega después", async () => {
    const llamadas: string[] = [];
    const guardado = guardadoDePrueba();
    const primera = await pedir(CAMINOS.espacios, llamadas, guardado);
    assert.equal(primera.status, 200);
    assert.equal(primera.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    assert.equal(primera.headers.get(ENCABEZADOS.tipo), null);
    assert.ok((await primera.text()).startsWith("<!doctype html>"));
    assert.equal(guardado.guardadas.get(`https://${COMUNIDAD}${CAMINOS.espacios}`)?.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    const segunda = await pedir(CAMINOS.espacios, llamadas, guardado);
    assert.equal(segunda.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    assert.equal(segunda.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
    assert.deepEqual(llamadas, [`GET ${PREFIJO_DEL_SERVICIO}${CAMINOS.espacios}`]);
  });

  it("la lista para los buscadores sale como XML, robots.txt como texto, una que no existe como página, y un HEAD también con su tipo", async () => {
    const llamadas: string[] = [];
    assert.equal((await pedir(CAMINOS.mapa, llamadas)).headers.get("content-type"), TIPOS_DEL_SERVICIO.xml);
    assert.equal((await pedir(CAMINOS.robots, llamadas)).headers.get("content-type"), TIPOS_DEL_SERVICIO.texto);
    const noExiste = await pedir("/no-es-ninguna-pagina", llamadas);
    assert.equal(noExiste.status, 404);
    assert.equal(noExiste.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    const head = await pedir(`${CAMINOS.hilo}${hilo}`, llamadas, guardadoDePrueba(), "HEAD");
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    assert.equal(await head.text(), "");
  });

  it("el Worker deja pasar un parámetro a una página justo cuando la página cambia con él", async () => {
    const paginas = [CAMINOS.inicio, CAMINOS.espacios, `${CAMINOS.espacio}caja`, `${CAMINOS.hilo}${hilo}`, CAMINOS.buscar, CAMINOS.mapa, CAMINOS.robots];
    // Un valor que cambia la página si la página lo lee: otra vista, un cursor que no sirve, algo que buscar.
    const valores: Readonly<Record<string, string>> = { [PARAMETROS.vista]: "nuevo", [PARAMETROS.desde]: "no-es-un-cursor", [PARAMETROS.texto]: "yape" };
    const leer = async (camino: string): Promise<string> => {
      const r = await m.pedir(camino);
      return `${String(r.status)}\n${await r.text()}`;
    };
    for (const camino of paginas) {
      const sola = await leer(camino);
      for (const parametro of Object.values(PARAMETROS)) {
        const conEl = await leer(`${camino}?${new URLSearchParams({ [parametro]: valores[parametro] ?? "" }).toString()}`);
        const cambia = conEl !== sola;
        assert.equal(parametrosDe(camino).includes(parametro), cambia, `${camino} ${cambia ? "lee" : "no lee"} «${parametro}»`);
      }
    }
  });
});
