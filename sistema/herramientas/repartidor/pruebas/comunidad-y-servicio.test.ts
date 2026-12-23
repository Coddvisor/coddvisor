// El Worker y el servicio dicen lo mismo de la comunidad: son dos programas que
// se despliegan aparte, y ninguno importa al otro (capas.json). Si uno cambia un
// nombre y el otro no, la comunidad deja de llegar a sus páginas, sale como
// texto en vez de página, la memoria de Cloudflare arma una página por cada
// enlace compartido, o el Worker rechaza un método que el servicio ya atiende (o
// le pasa uno que rechaza). Esta prueba, fuera del producto, los pone lado a lado, y
// arma la cadena entera: el Worker de verdad, un «Supabase» que hace solo lo que
// dice su documentación y las páginas de verdad del servicio, sobre la base en
// memoria de sus pruebas.

import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  CAMINO_DE_LA_COPIA as COPIA_DEL_WORKER, RELOJ_DE_LA_COPIA as RELOJ_DEL_WORKER, ENCABEZADOS, LIMITES_DEL_REPARTIDOR, METODOS_DE_LA_COMUNIDAD as METODOS_DEL_WORKER, PARAMETROS_DE_LA_COMUNIDAD, parametrosDe, PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_WORKER, PREFIJO_DE_LAS_COOKIES, PRIMER_ESTADO_DE_FALLA,
  repartir, SALIO_DE_LO_GUARDADO, TIPOS_DE_LA_COMUNIDAD as TIPOS_DEL_WORKER, VARIABLES, type EntornoDelRepartidor, type Guardado,
} from "../../../aplicaciones/repartidor/publico.ts";
import { CAMINOS, PARAMETROS } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import { montarLaComunidad, ORIGENES_DE_PRUEBA, type MontajeDeLaComunidad } from "../../../aplicaciones/servicio/comunidad/pruebas/montaje.ts";
import {
  CAMINO_DE_LA_COPIA as COPIA_DEL_SERVICIO, ENCABEZADO_DEL_RELOJ, RELOJ_DE_LA_COPIA as RELOJ_DEL_SERVICIO, crearLaComunidad, ENCABEZADO_DEL_TIPO, LIMITES_DE_LAS_PAGINAS, METODOS_DE_LA_COMUNIDAD as METODOS_DEL_SERVICIO,
  PREFIJO_DE_LA_COMUNIDAD as PREFIJO_DEL_SERVICIO, TIPOS_DE_LA_COMUNIDAD as TIPOS_DEL_SERVICIO,
} from "../../../aplicaciones/servicio/comunidad/rutas.ts";
import { COOKIES } from "../../../aplicaciones/servicio/rutas/http.ts";
import { leerLaComunidad, VARIABLES as DEL_SERVICIO, VARIABLES_DE_LA_COMUNIDAD } from "../../../aplicaciones/servicio/configuracion.ts";
import { armarElDespliegue, comprobarLaComunidad, revisarDirecciones } from "../despliegue.ts";
import { cloudflareDePrueba, leerLoArmado } from "./cloudflare-de-prueba.ts";

describe("el Worker y el servicio, de acuerdo en la comunidad", () => {
  it("el camino con que el Worker le pasa la comunidad a la función es el que atiende el servicio", () => {
    assert.equal(PREFIJO_DEL_WORKER, PREFIJO_DEL_SERVICIO);
  });

  it("el camino de la copia de las guías que pide el reloj es el que atiende el servicio", () => {
    assert.equal(COPIA_DEL_WORKER, COPIA_DEL_SERVICIO);
    assert.deepEqual([ENCABEZADOS.reloj, RELOJ_DEL_WORKER], [ENCABEZADO_DEL_RELOJ, RELOJ_DEL_SERVICIO]);
  });

  it("los métodos que atiende la comunidad son los mismos, en el mismo orden: el Worker y el servicio dicen igual qué atienden", () => {
    assert.deepEqual(METODOS_DEL_WORKER, METODOS_DEL_SERVICIO);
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
// Las variables de la comunidad que leen los dos
// ---------------------------------------------------------------------------

/**
 * Las formas de escribir un origen que se prueban, bien y mal: con espacios,
 * mayúsculas, barra, punto final, ruta, consulta, sin https, sin protocolo, con
 * usuario, con puerto, un nombre sin punto y nada.
 */
const formasDeEscribir = (nombre: string): readonly string[] => [
  `https://${nombre}`, `  https://${nombre}  `, `HTTPS://${nombre.toUpperCase()}`, `https://${(nombre[0] ?? "").toUpperCase()}${nombre.slice(1)}`,
  `https://${nombre}/`, `https://${nombre}.`, `https://${nombre}/blog`, `https://${nombre}?a=1`, `https://${nombre}#a`,
  `http://${nombre}`, nombre, `https://usuario@${nombre}`, `https://usuario:clave@${nombre}`, `https://${nombre}:443`, `https://${nombre}:8443`,
  "https://localhost", "https://[::1]", "", "   ",
];

const PANEL_DE_PRUEBA = "https://app.coddvisor.test";
const COMUNIDAD_DE_PRUEBA = "https://comunidad.coddvisor.test";
const SITIO_DE_PRUEBA = "https://www.coddvisor.test";

/** Lo que devuelve una lectura del armado, o null si la rechaza. */
function loQueAcepta<T>(leer: () => T): T | null {
  try {
    return leer();
  } catch {
    return null;
  }
}

/** Lo que guarda el servicio de la comunidad con estas dos variables (y su país), o null si las rechaza. */
function delServicio(origen: string, sitio: string): { readonly origen: string; readonly sitio: string } | null {
  const V = VARIABLES_DE_LA_COMUNIDAD;
  const leida = leerLaComunidad({ [V.pais]: "PE", [V.origen]: origen, [V.sitio]: sitio, [DEL_SERVICIO.origenDelPanel]: PANEL_DE_PRUEBA });
  return leida.ok ? leida.value : null;
}

describe("el armado del repartidor y el servicio leen igual las variables de la comunidad", () => {
  it("el origen del sitio: aceptan y rechazan lo mismo, y lo guardan escrito igual", () => {
    const aceptadas: string[] = [];
    for (const sitio of formasDeEscribir("www.coddvisor.test")) {
      const servicio = delServicio(COMUNIDAD_DE_PRUEBA, sitio)?.sitio ?? null;
      const armado = loQueAcepta(() => revisarDirecciones({ panel: PANEL_DE_PRUEBA, comunidad: COMUNIDAD_DE_PRUEBA, sitio }).comunidad?.sitio ?? null);
      assert.equal(armado, servicio, JSON.stringify(sitio));
      if (armado !== null) aceptadas.push(sitio);
    }
    // Ni todo pasa ni todo se rechaza: la prueba compara de verdad.
    assert.ok(aceptadas.length > 0 && aceptadas.length < formasDeEscribir("x").length, aceptadas.join(" | "));
  });

  it("el origen de la comunidad: lo que el servicio rechaza, el armado también; lo que el armado acepta, el servicio lo guarda igual y el Worker atiende esa dirección; y deja fuera solo lo que el Worker no puede atender", () => {
    const soloElServicio: string[] = [];
    for (const origen of formasDeEscribir("comunidad.coddvisor.test")) {
      const servicio = delServicio(origen, SITIO_DE_PRUEBA)?.origen ?? null;
      const armado = loQueAcepta(() => revisarDirecciones({ panel: PANEL_DE_PRUEBA, comunidad: origen, sitio: SITIO_DE_PRUEBA }).comunidad);
      if (armado !== null) {
        assert.equal(armado.origen, servicio, JSON.stringify(origen));
        assert.equal(new URL(servicio ?? "").hostname, armado.nombre, JSON.stringify(origen));
      } else if (servicio !== null && origen.trim() !== "") {
        soloElServicio.push(origen);
      }
    }
    // Con puerto o con un nombre sin punto, el servicio arranca, pero el Worker no la reconocería: el armado se niega.
    assert.deepEqual(soloElServicio, ["https://comunidad.coddvisor.test:8443", "https://localhost", "https://[::1]"]);
  });
});

// ---------------------------------------------------------------------------
// La cadena entera
// ---------------------------------------------------------------------------

const FUNCION = "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio";
const COMUNIDAD = "comunidad.ejemplo.test";
const AHORA = Date.now();
/** Los orígenes de la comunidad y del sitio con que se arma el despliegue: los mismos del servicio de prueba. */
const ORIGENES_DE_PRUEBA_DEL_ARMADO = { comunidad: ORIGENES_DE_PRUEBA.origen, sitio: ORIGENES_DE_PRUEBA.sitio } as const;

/** Una caché como la del centro de datos, en memoria: guarda por la dirección. */
function guardadoDePrueba(): Guardado & { guardadas: Map<string, Response> } {
  const guardadas = new Map<string, Response>();
  return { guardadas, match: (p) => Promise.resolve(guardadas.get(p.url)?.clone()), put: (p, r) => { guardadas.set(p.url, r); return Promise.resolve(); } };
}

/** Los métodos que atiende una función de Supabase (supabase.com/docs/guides/functions/status-codes, el 405). */
const METODOS_DE_SUPABASE: ReadonlySet<string> = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

/**
 * Lo que hace Supabase con un pedido a la función, según su documentación: a un
 * método que no está en su lista (HEAD) le responde 405 sin llamarla; a los
 * demás les entrega el camino que sigue a la función (el arranque,
 * supabase/functions/servicio/index.ts, quita el nombre), y «GET requests that
 * return text/html will be rewritten to text/plain»
 * (supabase.com/docs/guides/functions/limits). Las dos, leídas el 28-nov-2026.
 */
function supabase(atender: (pedido: Request) => Promise<Response>, llamadas: string[]): (pedido: Request) => Promise<Response> {
  const base = new URL(FUNCION).pathname;
  return async (pedido) => {
    const url = new URL(pedido.url);
    assert.ok(url.pathname.startsWith(`${base}/`), url.pathname);
    const camino = `${url.pathname.slice(base.length)}${url.search}`;
    llamadas.push(`${pedido.method} ${camino}`);
    if (!METODOS_DE_SUPABASE.has(pedido.method)) return new Response('{"code":"METHOD_NOT_ALLOWED"}', { status: 405, headers: { "content-type": "application/json" } });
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

  it("un HEAD que no está guardado llega a la función como GET, y lo que trae queda guardado para el que sigue", async () => {
    const llamadas: string[] = [];
    const guardado = guardadoDePrueba();
    const camino = `${CAMINOS.hilo}${hilo}`;
    const head = await pedir(camino, llamadas, guardado, "HEAD");
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
    const despues = await pedir(camino, llamadas, guardado);
    assert.equal(despues.headers.get(ENCABEZADOS.guardada), SALIO_DE_LO_GUARDADO);
    assert.ok((await despues.text()).startsWith("<!doctype html>"));
    assert.deepEqual(llamadas, [`GET ${PREFIJO_DEL_SERVICIO}${camino}`]);
  });

  it("la falla que arma el servicio llega con su página y su tipo, no como el aviso: el aviso es para lo que Supabase responde en su lugar", async () => {
    const llamadas: string[] = [];
    // El servicio de verdad, con la base que no responde: arma su propia página de «algo falló».
    const rota = crearLaComunidad({
      repartidor: { sesionPropia: true, sacar: async () => await Promise.reject(new Error("se cortó la base")), devolver: async () => { await Promise.resolve(); } },
      firmar: m.comunidad.firmar, pais: "PE", ...ORIGENES_DE_PRUEBA, reloj: () => AHORA, anotarFallo: () => undefined,
    });
    const r = await repartir(new Request(`https://${COMUNIDAD}${CAMINOS.espacios}`), ENTORNO, { anotar: () => undefined, pedirALaFuncion: supabase(rota, llamadas), guardado: guardadoDePrueba() });
    assert.equal(r.status, PRIMER_ESTADO_DE_FALLA);
    assert.equal(r.headers.get("content-type"), TIPOS_DEL_SERVICIO.html);
    // Los archivos fijos de esta prueba dicen «archivo fijo»: si hubiera salido el aviso, diría eso.
    assert.ok((await r.text()).startsWith("<!doctype html>"));
  });

  it("«Comprobar» con la cadena entera: lo que arma el despliegue, el Worker y el servicio de verdad pasan las comprobaciones del paso 8.6", async () => {
    const carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-cadena-"));
    try {
      const armado = await leerLoArmado(await armarElDespliegue({
        salida: carpeta, proyecto: new URL(FUNCION).hostname.split(".")[0] ?? "", region: "sa-east-1", panel: `https://${String(ENTORNO[VARIABLES.panel])}`, ...ORIGENES_DE_PRUEBA_DEL_ARMADO,
      }));
      const llamadas: string[] = [];
      const informado: string[] = [];
      const { lista, veredicto } = await comprobarLaComunidad({
        comunidad: COMUNIDAD, pedir: cloudflareDePrueba({ armado, conectadas: [COMUNIDAD], funcion: supabase(m.atender, llamadas) }), dormir: () => Promise.resolve(), informar: (i) => { informado.push(i); },
      });
      assert.equal(lista, true, `${veredicto}\n${informado.join("\n")}`);
      // La página llegó una sola vez a la función: la segunda salió de lo guardado.
      assert.deepEqual(llamadas.filter((l) => l.endsWith(CAMINOS.espacios)), [`GET ${PREFIJO_DEL_SERVICIO}${CAMINOS.espacios}`]);
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
  });

  it("lo que la comunidad no atiende recibe del Worker, sin llegar a Supabase, la misma respuesta que antes le llegaba del servicio", async () => {
    const carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-cadena-metodos-"));
    try {
      const armado = await leerLoArmado(await armarElDespliegue({
        salida: carpeta, proyecto: new URL(FUNCION).hostname.split(".")[0] ?? "", region: "sa-east-1", panel: `https://${String(ENTORNO[VARIABLES.panel])}`, ...ORIGENES_DE_PRUEBA_DEL_ARMADO,
      }));
      const metodos = [...METODOS_DE_SUPABASE].filter((metodo) => !METODOS_DEL_WORKER.includes(metodo));
      assert.ok(metodos.length > 0, "hay métodos que la comunidad no atiende");
      for (const metodo of metodos) {
        for (const camino of [CAMINOS.inicio, CAMINOS.espacios, `${CAMINOS.hilo}${hilo}`, `${CAMINOS.buscar}?q=yape`, CAMINOS.robots, "/no-es-ninguna-pagina"]) {
          const lado = `${metodo} ${camino}`;
          const pedir = (llamadas: string[], metodosDeLaComunidad?: readonly string[]): Promise<Response> =>
            cloudflareDePrueba({ armado, conectadas: [COMUNIDAD], funcion: supabase(m.atender, llamadas), ...(metodosDeLaComunidad === undefined ? {} : { metodosDeLaComunidad }) })(
              `https://${COMUNIDAD}${camino}`, { method: metodo, body: "{}" },
            );
          const llamadas: string[] = [];
          const delWorker = await pedir(llamadas);
          assert.deepEqual(llamadas, [], `${lado}: no llega a la función`);
          // Como hasta hoy: el Worker se lo pasaba a la función, y el servicio respondía su 405.
          const antes: string[] = [];
          const delServicio = await pedir(antes, [...METODOS_DEL_WORKER, metodo]);
          assert.deepEqual(antes, [`${metodo} ${PREFIJO_DEL_SERVICIO}${camino}`], `${lado}: antes llegaba`);
          assert.equal(delServicio.status, 405, lado);
          assert.equal(delWorker.status, delServicio.status, lado);
          assert.deepEqual([...delWorker.headers].sort(), [...delServicio.headers].sort(), lado);
          assert.equal(await delWorker.text(), await delServicio.text(), lado);
        }
      }
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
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
