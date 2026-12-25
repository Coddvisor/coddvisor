// El despliegue del Worker de Talento (R9, T38; decisión 17 del plan de
// arquitectura/talento/rondas/r9-entorno-de-prueba): lo que se arma para
// Cloudflare es la configuración del Worker `coddvisor-talento`, el mismo de la
// maqueta, directo en el dominio de Talento (que ya está conectado a ese Worker en
// el panel de Cloudflare), sin dirección provisional y con noindex hasta abrir.
//
// Lo de app.coddvisor.com no se toca: otra función, otro nombre, otra
// configuración. Estas pruebas no tocan las de despliegue.test.ts.
//
// La dirección, el proyecto y la región salen del entorno «talento» de GitHub
// (TALENTO_ORIGEN, TALENTO_SUPABASE_PROYECTO, TALENTO_REGION): aquí se usan
// valores de ensayo, nunca los de verdad.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { ENCABEZADOS, FRENOS_DE_TALENTO, LIMITES_DEL_REPARTIDOR, repartir, VARIABLES as DEL_WORKER, type EntornoDelRepartidor } from "../../../aplicaciones/repartidor/publico.ts";
import {
  armarElDespliegueDeTalento, configuracionDeWrangler, configuracionDeWranglerDeTalento, DESPLIEGUE, DESPLIEGUE_DE_TALENTO, SISTEMA, VARIABLES_DE_TALENTO,
} from "../despliegue.ts";

const PROYECTO = "abcdefghijklmnopqrst";
// Una región con la forma de las de AWS, que no es la de la base de verdad: si algo
// la escribiera a mano en vez de leerla, estas pruebas lo verían.
const REGION = "xx-ejemplo-9";
const ORIGEN = "https://talento.coddvisor.test";
const DIRECCION = "talento.coddvisor.test";
const PAGINAS = "/ruta/de/ensayo/dist";

const base = { sistema: SISTEMA, paginas: PAGINAS, proyecto: PROYECTO, region: REGION, origen: ORIGEN };
const configuracion = (cambios: Partial<typeof base> = {}): Record<string, unknown> => configuracionDeWranglerDeTalento({ ...base, ...cambios });

describe("RNF-SEG-01: los nombres del entorno «talento» son los del plan", () => {
  it("RNF-SEG-01: el origen, el proyecto y la región se leen de las variables que propone A2", () => {
    assert.equal(VARIABLES_DE_TALENTO.origen, "TALENTO_ORIGEN");
    assert.equal(VARIABLES_DE_TALENTO.region, "TALENTO_REGION");
    assert.equal(VARIABLES_DE_TALENTO.proyecto, "TALENTO_SUPABASE_PROYECTO");
    assert.equal(VARIABLES_DE_TALENTO.tokenDeCloudflare, "CLOUDFLARE_API_TOKEN");
    assert.equal(VARIABLES_DE_TALENTO.cuentaDeCloudflare, "CLOUDFLARE_ACCOUNT_ID");
  });
});

describe("RNF-SEG-01: la configuración del Worker coddvisor-talento", () => {
  it("RNF-SEG-01: es el Worker de la maqueta, y no el del panel", () => {
    const c = configuracion();
    assert.equal(c["name"], "coddvisor-talento");
    assert.equal(c["name"], DESPLIEGUE_DE_TALENTO.nombre);
    assert.notEqual(DESPLIEGUE_DE_TALENTO.nombre, DESPLIEGUE.nombre);
    assert.ok(String(c["main"]).endsWith("aplicaciones/repartidor/publico.ts"), "el mismo código del repartidor");
  });

  it("RNF-SEG-01: sin workers.dev ni vistas previas, y sin rutas: el dominio ya está conectado al Worker en el panel de Cloudflare y la configuración no lo toca", () => {
    // Cloudflare: «To manage routes via the Cloudflare dashboard only, remove any route
    // and routes keys from your Wrangler configuration file. Then add workers_dev = false»
    // (developers.cloudflare.com/workers/wrangler/configuration/, «Source of truth»).
    const c = configuracion();
    assert.equal(c["workers_dev"], false);
    assert.equal(c["preview_urls"], false);
    assert.equal("routes" in c, false);
    assert.equal("route" in c, false);
  });

  it("RNF-SEG-01: el Worker corre primero en toda dirección (así todo lleva noindex), y una web de una sola página recibe su entrada en toda dirección que no es un archivo", () => {
    const { assets } = configuracion() as { assets: Record<string, unknown> };
    assert.deepEqual(assets, { directory: PAGINAS, binding: DEL_WORKER.paginas, run_worker_first: true, html_handling: "auto-trailing-slash", not_found_handling: "single-page-application" });
  });

  it("RNF-SEG-01: lleva su freno de /api, con su espacio propio, y el registro de siempre; ni el reloj ni el freno de la búsqueda", () => {
    const c = configuracion();
    assert.deepEqual(c["ratelimits"], Object.values(FRENOS_DE_TALENTO).map((f) => ({ name: f.binding, namespace_id: f.espacio, simple: { limit: f.pedidos, period: f.periodoS } })));
    assert.deepEqual(c["observability"], DESPLIEGUE.registro);
    assert.equal("triggers" in c, false);
    assert.equal(JSON.stringify(c).includes(DEL_WORKER.frenoDeBuscar), false);
  });

  it("RF-TAL-01: el Worker de Talento se publica con sus dos frenos: el de /api y el de empezar a entrar, 30 en 60 segundos, cada uno con su espacio", () => {
    assert.deepEqual(configuracion()["ratelimits"], [
      { name: "FRENO_DE_LA_API", namespace_id: "1004", simple: { limit: 600, period: 60 } },
      { name: "FRENO_DE_ENTRAR", namespace_id: "1005", simple: { limit: 30, period: 60 } },
    ]);
  });

  it("RNF-SEG-01: las variables del Worker salen del entorno: la dirección, la función «talento» del proyecto y su región; el secreto no va", () => {
    const c = configuracion() as { vars: Record<string, string> };
    assert.deepEqual(c.vars, {
      [DEL_WORKER.talento]: DIRECCION,
      [DEL_WORKER.funcionDeTalento]: `https://${PROYECTO}.supabase.co/functions/v1/talento`,
      [DEL_WORKER.regionDeTalento]: REGION,
    });
    assert.equal(JSON.stringify(c).includes(DEL_WORKER.secretoDeTalento), false, "el secreto no va en la configuración");
    for (const nombre of Object.values(DEL_WORKER).filter((n) => n.startsWith("CODDVISOR_") && !n.includes("TALENTO"))) {
      assert.equal(JSON.stringify(c).includes(nombre), false, `${nombre} es del panel`);
    }
  });

  it("RNF-SEG-01: cambiar el origen, el proyecto o la región cambia lo que se arma: nada de eso está escrito en el código", () => {
    const otra = configuracion({ origen: "https://talento.otro.test", proyecto: "tsrqponmlkjihgfedcba", region: "yy-otra-1" }) as { vars: Record<string, string> };
    assert.deepEqual(otra.vars, {
      [DEL_WORKER.talento]: "talento.otro.test",
      [DEL_WORKER.funcionDeTalento]: "https://tsrqponmlkjihgfedcba.supabase.co/functions/v1/talento",
      [DEL_WORKER.regionDeTalento]: "yy-otra-1",
    });
  });

  it("RNF-SEG-01: la configuración de app.coddvisor.com sigue siendo la suya, con los mismos datos", () => {
    const panel = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/ruta/de/ensayo/paginas", proyecto: PROYECTO, region: REGION, panel: "https://app.coddvisor.test" }) as { name: string; vars: Record<string, string>; assets: { run_worker_first: unknown } };
    assert.equal(panel.name, DESPLIEGUE.nombre);
    assert.deepEqual(panel.vars, { [DEL_WORKER.funcion]: `https://${PROYECTO}.supabase.co/functions/v1/servicio`, [DEL_WORKER.region]: REGION, [DEL_WORKER.panel]: "app.coddvisor.test" });
    assert.notEqual(panel.assets.run_worker_first, true);
  });

  it("RNF-SEG-01: el Worker que se arma atiende Talento: sus variables, leídas por el repartidor, dan noindex en la web y llevan /api a la función con la región", async () => {
    const { vars } = configuracion() as { vars: Record<string, string> };
    const funcion: Request[] = [];
    const env = {
      ...vars,
      [DEL_WORKER.secretoDeTalento]: "t".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
      [DEL_WORKER.paginas]: { fetch: () => Promise.resolve(new Response("<html>web</html>", { headers: { "content-type": "text/html" } })) },
      [DEL_WORKER.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
      [DEL_WORKER.frenoDeEntrar]: { limit: () => Promise.resolve({ success: true }) },
    } as EntornoDelRepartidor;
    const opciones = { anotar: () => undefined, pedirALaFuncion: (p: Request) => { funcion.push(p); return Promise.resolve(Response.json({})); } };
    const pagina = await repartir(new Request(`${ORIGEN}/avisos/12`), env, opciones);
    assert.equal(pagina.headers.get("x-robots-tag"), "noindex");
    await repartir(new Request(`${ORIGEN}/api/avisos`), env, opciones);
    assert.equal(funcion.length, 1);
    assert.equal((funcion[0] as Request).url, `https://${PROYECTO}.supabase.co/functions/v1/talento/api/avisos`);
    assert.equal((funcion[0] as Request).headers.get(ENCABEZADOS.region), REGION);
    const otra = await repartir(new Request("https://talento-provisional.ejemplo.workers.dev/"), env, opciones);
    assert.equal(otra.status, 404, "ninguna dirección provisional existe");
  });

  it("RF-TAL-34: las páginas legales, que son archivos fijos, también llevan noindex mientras Talento esté cerrado", async () => {
    const { vars } = configuracion() as { vars: Record<string, string> };
    const env = {
      ...vars,
      [DEL_WORKER.secretoDeTalento]: "t".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
      [DEL_WORKER.paginas]: { fetch: () => Promise.resolve(new Response("<html>legal</html>", { headers: { "content-type": "text/html" } })) },
      [DEL_WORKER.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
      [DEL_WORKER.frenoDeEntrar]: { limit: () => Promise.resolve({ success: true }) },
    } as EntornoDelRepartidor;
    const opciones = { anotar: () => undefined, pedirALaFuncion: () => Promise.reject(new Error("una página no va a la función")) };
    for (const ruta of ["/privacidad/", "/terminos/"]) {
      const r = await repartir(new Request(`${ORIGEN}${ruta}`), env, opciones);
      assert.equal(r.headers.get("x-robots-tag"), "noindex", ruta);
      assert.equal(await r.text(), "<html>legal</html>", ruta);
    }
  });
});

describe("RNF-SEG-01: lo que no se arma, y por qué", () => {
  const PEOR: ReadonlyArray<readonly [string, Partial<typeof base>, string]> = [
    ["sin origen", { origen: "" }, VARIABLES_DE_TALENTO.origen],
    ["con http", { origen: "http://talento.coddvisor.test" }, VARIABLES_DE_TALENTO.origen],
    ["con ruta", { origen: `${ORIGEN}/inicio` }, VARIABLES_DE_TALENTO.origen],
    ["con barra al final", { origen: `${ORIGEN}/` }, VARIABLES_DE_TALENTO.origen],
    ["sin punto", { origen: "https://solounnombre" }, VARIABLES_DE_TALENTO.origen],
    ["una dirección provisional de Cloudflare", { origen: "https://coddvisor-talento.ejemplo.workers.dev" }, VARIABLES_DE_TALENTO.origen],
    ["una dirección provisional de Pages", { origen: "https://talento.ejemplo.pages.dev" }, VARIABLES_DE_TALENTO.origen],
    ["sin proyecto", { proyecto: "" }, VARIABLES_DE_TALENTO.proyecto],
    ["un proyecto con otra forma", { proyecto: "no-es-un-proyecto" }, VARIABLES_DE_TALENTO.proyecto],
    ["sin región", { region: "" }, VARIABLES_DE_TALENTO.region],
    ["una región con otra forma", { region: "Sao Paulo" }, VARIABLES_DE_TALENTO.region],
    ["la maqueta como web", { paginas: path.join(SISTEMA, "../prototipos/talento/dist") }, "prototipos"],
  ];
  for (const [nombre, cambio, variable] of PEOR) {
    it(`RNF-SEG-01: ${nombre}: se niega y dice cuál variable, sin su valor`, () => {
      assert.throws(() => configuracion(cambio), (error: unknown) => {
        const mensaje = error instanceof Error ? error.message : "";
        const valor = Object.values(cambio)[0] ?? "";
        return mensaje.includes(variable) && (valor === "" || !mensaje.includes(valor));
      });
    });
  }
});

describe("RNF-SEG-01: armar el despliegue de Talento y su herramienta", () => {
  let carpeta = "";
  let paginas = "";
  before(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-talento-"));
    paginas = path.join(carpeta, "dist");
    await mkdir(paginas, { recursive: true });
    await writeFile(path.join(paginas, "index.html"), "<!doctype html><title>Talento</title>");
  });
  after(async () => {
    await rm(carpeta, { recursive: true, force: true });
  });

  it("RNF-SEG-01: escribe wrangler.json en la salida, con la web ya construida donde está, y no copia nada", async () => {
    const salida = path.join(carpeta, "salida");
    const r = await armarElDespliegueDeTalento({ ...base, paginas, salida });
    assert.equal(r.configuracion, path.join(salida, "wrangler.json"));
    const c = JSON.parse(await readFile(r.configuracion, "utf8")) as { assets: { directory: string } };
    assert.equal(c.assets.directory, paginas);
  });

  it("RNF-SEG-01: sin la web construida (sin su index.html), se niega y dice cómo construirla", async () => {
    await assert.rejects(armarElDespliegueDeTalento({ ...base, paginas: path.join(carpeta, "no-hay"), salida: path.join(carpeta, "otra") }), /index\.html/);
  });

  it("RNF-SEG-01: la herramienta lee el entorno, no necesita ningún secreto y no escribe fuera de la salida", async () => {
    const salida = path.join(carpeta, "cli");
    const r = spawnSync(process.execPath, ["herramientas/repartidor/construir-talento.ts", "--salida", salida, "--paginas", paginas], {
      cwd: SISTEMA, encoding: "utf8",
      env: { PATH: process.env["PATH"] ?? "", [VARIABLES_DE_TALENTO.origen]: ORIGEN, [VARIABLES_DE_TALENTO.proyecto]: PROYECTO, [VARIABLES_DE_TALENTO.region]: REGION },
    });
    assert.equal(r.status, 0, r.stderr);
    const c = JSON.parse(await readFile(path.join(salida, "wrangler.json"), "utf8")) as { name: string; vars: Record<string, string> };
    assert.equal(c.name, "coddvisor-talento");
    assert.equal(c.vars[DEL_WORKER.talento], DIRECCION);
  });

  it("RNF-SEG-01: la herramienta, sin una variable, termina en rojo y la nombra", () => {
    const r = spawnSync(process.execPath, ["herramientas/repartidor/construir-talento.ts", "--salida", path.join(carpeta, "roja"), "--paginas", paginas], {
      cwd: SISTEMA, encoding: "utf8", env: { PATH: process.env["PATH"] ?? "", [VARIABLES_DE_TALENTO.proyecto]: PROYECTO, [VARIABLES_DE_TALENTO.region]: REGION },
    });
    assert.notEqual(r.status, 0);
    assert.ok(r.stderr.includes(VARIABLES_DE_TALENTO.origen), r.stderr);
  });
});
