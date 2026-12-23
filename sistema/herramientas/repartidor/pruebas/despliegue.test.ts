// El despliegue del repartidor: lo que se arma para Cloudflare (las páginas, los
// avisos de la comunidad, _headers y la configuración, con las direcciones que
// atiende), el orden en que se guarda el secreto compartido y que el flujo de
// GitHub use lo mismo que la ceremonia de la llave (versiones fijadas).

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  ARCHIVOS_DE_LA_COMUNIDAD, AVISOS_DE_LA_COMUNIDAD, ENCABEZADOS, FRENOS, repartir, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, VARIABLES as DEL_WORKER,
} from "../../../aplicaciones/repartidor/publico.ts";
import { DEL_SITIO, paginaDeError, paginaDeNoExiste } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import { IDIOMA, TEXTOS } from "../../../aplicaciones/servicio/comunidad/textos.ts";
import { leerConfiguracion, VARIABLES as DE_LA_FUNCION, VARIABLES_DE_LA_COMUNIDAD } from "../../../aplicaciones/servicio/configuracion.ts";
import { ENCABEZADOS_DEL_WORKER, puertaDelWorker } from "../../../aplicaciones/servicio/rutas/puerta.ts";
import {
  armarElDespliegue, avisosDeLaComunidad, CARPETAS, CATALOGO, configuracionDeWrangler, DESPLIEGUE, publicar, revisarProyecto, secretoNuevo, SISTEMA, VARIABLES,
  type Programa,
} from "../despliegue.ts";
import { DEL_ENTORNO, direccionDeLaFuncion } from "../../desplegar/supabase.ts";

const PROYECTO = "abcdefghijklmnopqrst";
// Una región con la forma de las de AWS, que no es la de la base: si algo la
// escribiera a mano en vez de leerla, estas pruebas lo verían.
const REGION = "xx-ejemplo-9";
const PANEL = "https://app.coddvisor.test";
/** El origen de la comunidad, como lo pone la fundadora en base-real (lo lee también el servicio). */
const COMUNIDAD = "https://comunidad.coddvisor.test";
/** El nombre de su dirección, que el armado saca del origen y le da al Worker. */
const NOMBRE_DE_LA_COMUNIDAD = "comunidad.coddvisor.test";
const SITIO = "https://www.coddvisor.test";
const leer = (archivo: string): Promise<string> => readFile(archivo, "utf8");
const catalogo = JSON.parse(readFileSync(path.join(SISTEMA, CATALOGO.archivo), "utf8")) as Record<string, string>;

/** Escapado como lo escribe una página: así se busca un texto del catálogo dentro de ella. */
const comoEnLaPagina = (texto: string): string => texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

describe("lo que se arma para Cloudflare", () => {
  let salida = "";
  let armado: Awaited<ReturnType<typeof armarElDespliegue>>;
  before(async () => {
    salida = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-"));
    armado = await armarElDespliegue({ salida, proyecto: PROYECTO, region: REGION, panel: PANEL });
  });
  after(async () => {
    await rm(salida, { recursive: true, force: true });
  });

  it("trae las páginas, sin sus pruebas, y solo lo que usan de diseno y marca", () => {
    for (const a of ["pronto/index.html", "pronto/pronto.js", "privacidad/index.html", "comun/oficina.js", "diseno/medidas.css", "diseno/textos/es-PE.json", "marca/colores.css", "marca/logo/favicon.svg"]) {
      assert.ok(armado.archivos.includes(a), a);
    }
    // Las pantallas de entrar y el inicio se retiraron el 11-dic-2026: no se publican.
    assert.ok(!armado.archivos.some((a) => a.startsWith("entrar/") || a.startsWith("inicio/")), "no se publica entrar/ ni inicio/");
    for (const a of armado.archivos) {
      assert.ok(!a.split("/").includes("pruebas"), a);
      assert.ok(!a.endsWith(".md") && !a.endsWith(".ts"), a);
      if (a.startsWith("marca/")) assert.ok(a === "marca/colores.css" || a.endsWith(".svg"), a);
    }
  });

  it("todo lo que piden las páginas por su camino está en lo armado", async () => {
    const paginas = armado.archivos.filter((a) => a.endsWith(".html"));
    assert.ok(paginas.length > 0);
    for (const pagina of paginas) {
      const html = await leer(path.join(armado.paginas, pagina));
      for (const m of html.matchAll(/(?:href|src|srcset)="(\/(?:marca|diseno|comun|pronto|privacidad)\/[^"?#]+\.[a-z]+)"/g)) {
        const camino = (m[1] ?? "").slice(1);
        assert.ok(existsSync(path.join(armado.paginas, camino)), `${pagina} pide /${camino}`);
      }
    }
  });

  it("_headers pone en toda página los encabezados de seguridad, y no hay _redirects: la raíz la lleva el Worker", async () => {
    const encabezados = await leer(path.join(armado.paginas, "_headers"));
    assert.match(encabezados, /^\/\*$/m);
    for (const [nombre, valor] of Object.entries({ ...SEGURIDAD_DE_LAS_PAGINAS, ...SOLO_CON_CIFRADO })) assert.ok(encabezados.includes(`  ${nombre}: ${valor}\n`), nombre);
    for (const linea of encabezados.split("\n")) assert.ok(linea.length <= 2000, "Cloudflare acepta líneas de hasta 2.000 caracteres");
    // Cloudflare no aplica _redirects a lo que responde el Worker, y la raíz corre el Worker.
    assert.equal(existsSync(path.join(armado.paginas, "_redirects")), false);
    const c = JSON.parse(await leer(armado.configuracion)) as { assets: { run_worker_first: string[] } };
    assert.ok(!c.assets.run_worker_first.some((p) => p === "!/" || p === "!/*"), "la raíz corre el Worker");
  });

  it("la configuración corre el Worker en todo menos los archivos fijos, sin workers.dev, con sus frenos y sus variables", async () => {
    const c = JSON.parse(await leer(armado.configuracion)) as Record<string, unknown>;
    assert.equal(c["name"], DESPLIEGUE.nombre);
    assert.equal(c["workers_dev"], false);
    assert.equal(c["preview_urls"], false);
    assert.ok(existsSync(String(c["main"])));
    // Cada carpeta de primer nivel de lo armado sale sin correr el Worker; lo demás, con él.
    const carpetas = (await readdir(armado.paginas, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    assert.ok(["comun", "diseno", "pronto", "privacidad", "marca"].every((c) => carpetas.includes(c)));
    const fijas = carpetas.map((c) => `!/${c}/*`);
    assert.deepEqual(c["assets"], { directory: armado.paginas, binding: DEL_WORKER.paginas, run_worker_first: ["/*", ...fijas], html_handling: "auto-trailing-slash", not_found_handling: "none" });
    assert.deepEqual(c["ratelimits"], Object.values(FRENOS).map((f) => ({ name: f.binding, namespace_id: f.espacio, simple: { limit: f.pedidos, period: f.periodoS } })));
    assert.deepEqual(c["vars"], { [DEL_WORKER.funcion]: `https://${PROYECTO}.supabase.co/functions/v1/servicio`, [DEL_WORKER.region]: REGION, [DEL_WORKER.panel]: "app.coddvisor.test" });
    assert.ok(!JSON.stringify(c).includes(DEL_WORKER.secreto), "el secreto no va en la configuración");
  });

  it("el registro del Worker queda guardado, con cada línea que él anota y sin la línea que Cloudflare escribe por cada pedido", async () => {
    // Sin «observability», el registro solo se ve en vivo. La línea de cada pedido
    // lleva la dirección pedida (lo que alguien busca) y la guarda Cloudflare: no va.
    // Las trazas, apagadas por su nombre: anotarían cada pedido a la función, con su consulta.
    const esperado = { enabled: true, head_sampling_rate: 1, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } };
    assert.deepEqual((JSON.parse(await leer(armado.configuracion)) as Record<string, unknown>)["observability"], esperado);
    const otra = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-registro-"));
    try {
      const conComunidad = await armarElDespliegue({ salida: otra, proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: SITIO });
      assert.deepEqual((JSON.parse(await leer(conComunidad.configuracion)) as Record<string, unknown>)["observability"], esperado, "también con la comunidad: ahí anota el reloj");
    } finally {
      await rm(otra, { recursive: true, force: true });
    }
  });

  it("sin el origen de la comunidad, no hay nada de la comunidad en lo armado: ni su variable, ni el aislamiento, ni sus avisos", async () => {
    const c = JSON.parse(await leer(armado.configuracion)) as Record<string, unknown>;
    assert.equal((c["vars"] as Record<string, string>)[DEL_WORKER.comunidad], undefined);
    assert.deepEqual(c["triggers"], { crons: [] }, "sin la comunidad, el reloj se borra: Cloudflare solo lo borra con la lista vacía");
    assert.doesNotMatch(await leer(path.join(armado.paginas, "_headers")), /sandbox/);
    assert.ok(!armado.archivos.some((a) => a.includes("avisos")));
  });

  it("con el origen de la comunidad, el Worker recibe el nombre de su dirección, y las páginas de la oficina salen aisladas por ella", async () => {
    const otra = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-comunidad-"));
    try {
      const conComunidad = await armarElDespliegue({ salida: otra, proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: SITIO });
      const c = JSON.parse(await leer(conComunidad.configuracion)) as Record<string, unknown>;
      assert.equal((c["vars"] as Record<string, string>)[DEL_WORKER.comunidad], NOMBRE_DE_LA_COMUNIDAD);
      assert.equal((c["vars"] as Record<string, string>)[DEL_WORKER.panel], "app.coddvisor.test");
      // El reloj que despierta la copia de las guías; cada cuánto copia lo dice la base.
      assert.deepEqual(c["triggers"], { crons: [DESPLIEGUE.relojDeLaCopia] });
      const encabezados = await leer(path.join(conComunidad.paginas, "_headers"));
      for (const carpeta of ["comun", "pronto", "privacidad"]) {
        assert.ok(encabezados.includes(`https://${NOMBRE_DE_LA_COMUNIDAD}/${carpeta}/*\n  content-security-policy: sandbox\n  x-robots-tag: noindex\n`), carpeta);
      }
      // Lo de la comunidad no se aísla: son sus estilos, sus avisos, los colores y los logos.
      for (const carpeta of ["comunidad", "marca", "diseno"]) assert.ok(!encabezados.includes(`https://${NOMBRE_DE_LA_COMUNIDAD}/${carpeta}/*`), carpeta);
    } finally {
      await rm(otra, { recursive: true, force: true });
    }
  });

  it("la dirección de la comunidad sale del mismo origen que lee el servicio, leído como él lo lee: también en mayúsculas o con espacios", () => {
    assert.equal(VARIABLES.origenDeLaComunidad, VARIABLES_DE_LA_COMUNIDAD.origen);
    for (const escrito of [COMUNIDAD, " HTTPS://Comunidad.Coddvisor.TEST "]) {
      const vars = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: escrito, sitio: SITIO })["vars"] as Record<string, string>;
      assert.equal(vars[DEL_WORKER.comunidad], NOMBRE_DE_LA_COMUNIDAD, escrito);
    }
  });

  it("un origen de la comunidad mal escrito, uno que el Worker no puede atender, o el del panel o el del sitio, no se arma", () => {
    const malos = [
      // Lo que el servicio tampoco acepta.
      "comunidad.coddvisor.test", "http://comunidad.coddvisor.test", "https://comunidad.coddvisor.test/", "https://comunidad.coddvisor.test/hilo", "https://comunidad.coddvisor.test.",
      // Lo que el servicio acepta, pero no es una dirección que el Worker atienda: con puerto, o un nombre sin punto.
      "https://comunidad.coddvisor.test:8443", "https://comunidad",
      // La del panel (el panel dejaría de andar) o la del sitio.
      "https://app.coddvisor.test", "https://APP.coddvisor.test", "https://www.coddvisor.test",
    ];
    for (const malo of malos) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: malo, sitio: SITIO }), /CODDVISOR_COMUNIDAD_ORIGEN/, malo);
    }
  });

  it("el Worker recibe el nombre de la dirección del panel, que sale del origen que lee el servicio; sin él, o mal escrito, no se arma", () => {
    assert.equal(VARIABLES.origenDelPanel, DE_LA_FUNCION.origenDelPanel);
    for (const malo of ["", "app.coddvisor.test", "http://app.coddvisor.test", "https://app.coddvisor.test/", "https://app.coddvisor.test/panel", "https://App.Coddvisor.test", "https://app.coddvisor.test:8443", "https://localhost"]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: malo }), /CODDVISOR_ORIGEN/, malo);
    }
  });

  it("con la comunidad hace falta el origen del sitio, el mismo que lee el servicio, bien escrito: el pie de sus avisos lleva ahí", () => {
    assert.equal(VARIABLES.origenDelSitio, VARIABLES_DE_LA_COMUNIDAD.sitio);
    assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD }), /falta CODDVISOR_SITIO_ORIGEN/);
    for (const falta of [null, "", "  "]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: falta }), /falta CODDVISOR_SITIO_ORIGEN/, String(falta));
    }
    for (const malo of ["www.coddvisor.test", "https://www.coddvisor.test/", "http://www.coddvisor.test", "https://www.coddvisor.test."]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: malo }), /CODDVISOR_SITIO_ORIGEN/, malo);
    }
  });

  it("sin la comunidad, el origen del sitio ni se lee: mal escrito, no detiene el armado del panel", () => {
    for (const cualquiera of [null, "", "www.coddvisor.test", "https://www.coddvisor.test/", "https://WWW.Coddvisor.test", "http://www.coddvisor.test"]) {
      assert.doesNotThrow(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, sitio: cualquiera }), String(cualquiera));
      for (const comunidad of [null, "", "  "]) {
        const vars = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad, sitio: cualquiera })["vars"] as Record<string, string>;
        assert.equal(vars[DEL_WORKER.comunidad], undefined, `${String(cualquiera)} ${String(comunidad)}`);
      }
    }
  });

  it("sin un proyecto de Supabase con su forma, no se arma", () => {
    for (const malo of ["", "CAYLA", "abc", `${PROYECTO}x`, "abcdefghijklmnopqrs/"]) {
      assert.throws(() => revisarProyecto(malo), /SUPABASE_PROYECTO_REF/);
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: malo, region: REGION, panel: PANEL }), /SUPABASE_PROYECTO_REF/);
    }
  });

  it("sin una región con su forma, tampoco", () => {
    for (const mala of ["", "Sao Paulo", "sa-east", "sa-east-1/"]) {
      assert.throws(() => configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: mala, panel: PANEL }), /SUPABASE_REGION/);
    }
  });

  it("lee el proyecto y la región de las mismas variables que «Desplegar el servicio», y la dirección del mismo lugar", () => {
    assert.equal(VARIABLES.proyectoDeSupabase, DEL_ENTORNO.proyecto);
    assert.equal(VARIABLES.regionDeSupabase, DEL_ENTORNO.region);
    const vars = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, panel: PANEL })["vars"] as Record<string, string>;
    assert.equal(vars[DEL_WORKER.funcion], direccionDeLaFuncion(PROYECTO));
  });
});

describe("los avisos de la comunidad", () => {
  let salida = "";
  let armado: Awaited<ReturnType<typeof armarElDespliegue>>;
  const contexto = { textos: TEXTOS, idioma: IDIOMA, ahoraMs: 0, zona: null, origen: COMUNIDAD, sitio: SITIO };
  const aviso = (camino: string): Promise<string> => leer(path.join(armado.paginas, `${camino}.html`));
  before(async () => {
    salida = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-avisos-"));
    armado = await armarElDespliegue({ salida, proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: SITIO });
  });
  after(async () => {
    await rm(salida, { recursive: true, force: true });
  });

  it("se arma cada aviso que sirve el Worker, entre los archivos fijos de la comunidad (que no corren el Worker ni salen aislados)", () => {
    for (const camino of Object.values(AVISOS_DE_LA_COMUNIDAD)) {
      assert.ok(armado.archivos.includes(`${camino.slice(1)}.html`), camino);
      assert.ok(ARCHIVOS_DE_LA_COMUNIDAD.some((prefijo) => camino.startsWith(prefijo)), camino);
    }
  });

  it("el aviso de la falla es la misma página de «algo falló» del servicio, con su marco, su pie y su «no la guarde»", async () => {
    const interno = await aviso(AVISOS_DE_LA_COMUNIDAD.interno);
    assert.equal(interno, paginaDeError(contexto).seguro);
  });

  it("el aviso de lo que la comunidad no atiende es la misma página «no existe» que el servicio responde con su 405", async () => {
    const noExiste = await aviso(AVISOS_DE_LA_COMUNIDAD.noExiste);
    assert.equal(noExiste, paginaDeNoExiste(contexto).seguro);
  });

  it("el aviso del freno dice qué pasó y qué hacer con los textos del repartidor, en el mismo marco", async () => {
    const demasiados = await aviso(AVISOS_DE_LA_COMUNIDAD.demasiados);
    for (const clave of ["titulo-de-la-pagina", "titulo", "texto"]) {
      const texto = catalogo[`${CATALOGO.prefijo}demasiados.${clave}`] ?? "";
      assert.ok(texto !== "" && demasiados.includes(comoEnLaPagina(texto)), clave);
      assert.ok(!demasiados.includes(comoEnLaPagina(TEXTOS[`comunidad.error.${clave}` as keyof typeof TEXTOS])), `sin el texto de «algo falló»: ${clave}`);
    }
    // Lo demás es igual a la página del servicio: el mismo marco.
    const sinElAviso = (html: string): string => html.replace(/<title>[^<]*<\/title>/, "").replace(/<div class="encabezado">[\s\S]*?<\/div>/, "");
    assert.equal(sinElAviso(demasiados), sinElAviso(paginaDeError(contexto).seguro));
  });

  it("cada aviso: en el idioma del catálogo, sin programas, con solo lo de la comunidad, el pie del sitio y el pedido a Google de que no los guarde", async () => {
    for (const camino of Object.values(AVISOS_DE_LA_COMUNIDAD)) {
      const html = await aviso(camino);
      assert.ok(html.startsWith("<!doctype html>"), camino);
      assert.ok(html.includes(`<html lang="${IDIOMA}">`), camino);
      assert.match(html, /<meta name="robots" content="noindex">/, camino);
      assert.doesNotMatch(html, /<script\b|\son[a-z]+=|⟦/i, camino);
      for (const m of html.matchAll(/<link rel="(?:stylesheet|icon)" href="([^"]*)"/g)) assert.match(m[1] ?? "", /^\/(?!\/)/, camino);
      // Los enlaces legales del pie salen del catálogo del país (segunda revisión de la #130).
      for (const destino of [catalogo["comunidad.pie.libro.camino"], catalogo["comunidad.pie.privacidad.camino"], DEL_SITIO.guias]) {
        assert.ok(html.includes(`href="${SITIO}${destino ?? ""}"`), `${camino}: ${destino ?? ""}`);
      }
    }
  });

  it("todo texto del repartidor en el catálogo lo usa un aviso, y sin uno de ellos no se arma", () => {
    const delRepartidor = Object.keys(catalogo).filter((c) => c.startsWith(CATALOGO.prefijo)).sort();
    assert.deepEqual(delRepartidor, [`${CATALOGO.prefijo}demasiados.texto`, `${CATALOGO.prefijo}demasiados.titulo`, `${CATALOGO.prefijo}demasiados.titulo-de-la-pagina`]);
    for (const clave of delRepartidor) {
      const sinEl = Object.fromEntries(Object.entries(catalogo).filter(([c]) => c !== clave));
      assert.throws(() => avisosDeLaComunidad({ catalogo: sinEl, origen: COMUNIDAD, sitio: SITIO }), new RegExp(clave.replace(/\./g, "\\.")), clave);
    }
  });

  it("un aviso nunca pisa un archivo que ya está entre las páginas", async () => {
    const raiz = await mkdtemp(path.join(tmpdir(), "coddvisor-armado-pisa-"));
    try {
      // Un sistema de mentira con lo mínimo que se copia, y una página que ya ocupa el lugar de un aviso.
      const sistema = path.join(raiz, "sistema");
      await mkdir(path.join(sistema, "aplicaciones/oficina/comunidad/avisos"), { recursive: true });
      await writeFile(path.join(sistema, `aplicaciones/oficina${AVISOS_DE_LA_COMUNIDAD.demasiados}.html`), "<!doctype html>");
      await cp(path.join(SISTEMA, "diseno"), path.join(sistema, "diseno"), { recursive: true });
      await mkdir(path.join(raiz, "marca/logo"), { recursive: true });
      await assert.rejects(
        armarElDespliegue({ sistema, salida: path.join(raiz, "salida"), proyecto: PROYECTO, region: REGION, panel: PANEL, comunidad: COMUNIDAD, sitio: SITIO }),
        /ya está entre las páginas/,
      );
    } finally {
      await rm(raiz, { recursive: true, force: true });
    }
  });
});

interface Llamada {
  readonly programa: string;
  readonly argumentos: readonly string[];
  readonly entorno: Readonly<Record<string, string>>;
  readonly archivos: Readonly<Record<string, string>>;
}

/** Un corredor de mentira: anota cada llamada y lee los archivos que recibe, mientras existen. */
function corredor(fallaEn: string | null = null): { correr: Programa; llamadas: Llamada[]; archivos: () => string[] } {
  const llamadas: Llamada[] = [];
  const vistos: string[] = [];
  const correr: Programa = (programa, argumentos, entorno) => {
    const archivos: Record<string, string> = {};
    for (const bandera of ["--env-file", "--secrets-file"]) {
      const i = argumentos.indexOf(bandera);
      const archivo = i >= 0 ? argumentos[i + 1] : undefined;
      if (archivo !== undefined) {
        vistos.push(archivo);
        archivos[bandera] = readFileSync(archivo, "utf8");
      }
    }
    llamadas.push({ programa, argumentos, entorno, archivos });
    return programa === fallaEn ? { status: 1, stderr: `falló ${programa}` } : { status: 0, stderr: "" };
  };
  return { correr, llamadas, archivos: () => vistos };
}

const ENTORNO = {
  [VARIABLES.tokenDeCloudflare]: "token-de-cloudflare",
  [VARIABLES.cuentaDeCloudflare]: "cuenta",
  [VARIABLES.tokenDeSupabase]: "token-de-supabase",
  PATH: "/usr/bin",
};
const SECRETO = "x".repeat(43);

describe("publicar", () => {
  it("«conservar» solo publica el código, sin tocar Supabase ni ver su token", async () => {
    const c = corredor();
    const informado: string[] = [];
    await publicar({ modo: "conservar", configuracion: "/t/wrangler.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, informar: (m) => { informado.push(m); } });
    assert.equal(c.llamadas.length, 1);
    const [w] = c.llamadas;
    assert.ok(w);
    assert.equal(w.programa, "/t/wrangler");
    assert.deepEqual(w.argumentos, ["deploy", "--config", "/t/wrangler.json"]);
    assert.equal(w.entorno[VARIABLES.tokenDeSupabase], undefined);
    assert.equal(w.entorno[VARIABLES.tokenDeCloudflare], "token-de-cloudflare");
    assert.equal(w.entorno["WRANGLER_SEND_METRICS"], "false");
  });

  it("«nuevo» tapa el secreto, lo guarda primero en Supabase y después publica el Worker con el mismo, sin dejarlo en ningún archivo", async () => {
    const c = corredor();
    const tapado: string[] = [];
    await publicar({
      modo: "nuevo", configuracion: "/t/wrangler.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO,
      correr: c.correr, generar: () => SECRETO, enmascarar: (v) => { tapado.push(v); }, informar: () => undefined,
    });
    assert.deepEqual(tapado, [SECRETO]);
    assert.deepEqual(c.llamadas.map((l) => l.programa), ["supabase", "/t/wrangler"]);
    const [s, w] = c.llamadas;
    assert.ok(s && w);
    assert.deepEqual(s.argumentos.slice(0, 4), ["secrets", "set", "--project-ref", PROYECTO]);
    assert.equal(s.archivos["--env-file"], `${DEL_WORKER.secreto}="${SECRETO}"\n`);
    assert.equal(s.entorno[VARIABLES.tokenDeCloudflare], undefined);
    assert.deepEqual(w.argumentos.slice(0, 3), ["deploy", "--config", "/t/wrangler.json"]);
    assert.deepEqual(JSON.parse(w.archivos["--secrets-file"] ?? "{}"), { [DEL_WORKER.secreto]: SECRETO });
    assert.equal(w.entorno[VARIABLES.tokenDeSupabase], undefined);
    for (const l of c.llamadas) assert.ok(!l.argumentos.some((a) => a.includes(SECRETO)), "el secreto nunca va en la línea de órdenes");
    for (const archivo of c.archivos()) assert.ok(!existsSync(archivo), "los archivos del secreto se borran");
  });

  it("si Supabase falla, el Worker no se toca", async () => {
    const c = corredor("supabase");
    await assert.rejects(
      publicar({ modo: "nuevo", configuracion: "/t/w.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, generar: () => SECRETO, enmascarar: () => undefined, informar: () => undefined }),
      /nada cambió/,
    );
    assert.deepEqual(c.llamadas.map((l) => l.programa), ["supabase"]);
    for (const archivo of c.archivos()) assert.ok(!existsSync(archivo));
  });

  it("si Wrangler falla después, dice qué quedó y cómo arreglarlo", async () => {
    const c = corredor("/t/wrangler");
    await assert.rejects(
      publicar({ modo: "nuevo", configuracion: "/t/w.json", wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: c.correr, generar: () => SECRETO, enmascarar: () => undefined, informar: () => undefined }),
      /403[\s\S]*«nuevo»/,
    );
  });

  it("sin los tokens que necesita, no corre nada", async () => {
    const sinCloudflare = { ...ENTORNO, [VARIABLES.tokenDeCloudflare]: "" };
    const sinSupabase = { ...ENTORNO, [VARIABLES.tokenDeSupabase]: undefined };
    const c = corredor();
    await assert.rejects(publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinCloudflare, correr: c.correr }), /CLOUDFLARE_API_TOKEN/);
    await assert.rejects(publicar({ modo: "nuevo", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinSupabase, correr: c.correr }), /SUPABASE_ACCESS_TOKEN/);
    await assert.rejects(publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: "otro", entorno: ENTORNO, correr: c.correr }), /SUPABASE_PROYECTO_REF/);
    assert.equal(c.llamadas.length, 0);
    // «conservar» no necesita el token de Supabase.
    await publicar({ modo: "conservar", configuracion: "/c", wrangler: "/w", proyecto: PROYECTO, entorno: sinSupabase, correr: c.correr, informar: () => undefined });
    assert.equal(c.llamadas.length, 1);
  });

  it("el secreto nuevo son 32 bytes al azar en base64url", () => {
    const a = secretoNuevo();
    const b = secretoNuevo();
    assert.match(a, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(a, b);
  });
});

// El contrato con la función «servicio» (aplicaciones/servicio/rutas/puerta.ts):
// el mismo nombre en Supabase y en el Worker, los mismos encabezados, y un
// secreto recién generado que la función acepta al arrancar y reconoce en un pedido.
describe("el contrato con la función", () => {
  it("el secreto se guarda en Supabase con el nombre que lee la función, y los encabezados son los que ella revisa", () => {
    assert.equal(DEL_WORKER.secreto, DE_LA_FUNCION.secretoDelWorker);
    assert.equal(ENCABEZADOS.secreto, ENCABEZADOS_DEL_WORKER.secreto);
    assert.equal(ENCABEZADOS.ip, ENCABEZADOS_DEL_WORKER.ip);
  });

  it("la función arranca con un secreto nuevo y deja pasar el pedido que lo trae, con su IP", async () => {
    const secreto = secretoNuevo();
    const leida = leerConfiguracion({ [DE_LA_FUNCION.secretoDelWorker]: secreto });
    assert.ok(!leida.ok);
    assert.ok(!leida.error.some((f) => f.includes(DE_LA_FUNCION.secretoDelWorker)), leida.error.join("\n"));
    const puerta = puertaDelWorker(secreto);
    const entrada = await puerta(new Request("https://servicio.ejemplo.test/api/negocios", { headers: { [ENCABEZADOS.secreto]: secreto, [ENCABEZADOS.ip]: "203.0.113.7" } }));
    assert.deepEqual(entrada, { ip: "203.0.113.7" });
    assert.equal(await puerta(new Request("https://servicio.ejemplo.test/api/negocios", { headers: { [ENCABEZADOS.ip]: "203.0.113.7" } })), null);
  });

  // El Worker rechaza el secreto con algo que no es una letra visible de ASCII
  // (revisión de seguridad de la solicitud 651), pero, desde sus 43 letras,
  // ninguno que la función acepta: ni el que genera «nuevo» (base64url), ni uno en
  // base64 o en hex (las letras de la función, en herramientas/desplegar/LEEME.md).
  it("el Worker acepta, desde 43 letras, los secretos que acepta la función y se los manda tal cual: el nuevo, y uno en base64 o en hex", async () => {
    const enBase64 = Buffer.alloc(32, 0xfb).toString("base64");
    const enHex = Buffer.alloc(32, 0xab).toString("hex");
    assert.match(enBase64, /[+/=]/, "lleva las letras propias de base64");
    for (const secreto of [secretoNuevo(), enBase64, enHex]) {
      const llegaron: Request[] = [];
      const anotado: string[] = [];
      const freno = { limit: (): Promise<{ success: boolean }> => Promise.resolve({ success: true }) };
      const env = {
        [DEL_WORKER.paginas]: { fetch: (): Promise<Response> => Promise.resolve(new Response("")) },
        [DEL_WORKER.frenoDeLaApi]: freno,
        [DEL_WORKER.frenoDeBuscar]: freno,
        [DEL_WORKER.funcion]: "https://abcdefghijklmnopqrst.supabase.co/functions/v1/servicio",
        [DEL_WORKER.region]: "sa-east-1",
        [DEL_WORKER.secreto]: secreto,
        [DEL_WORKER.panel]: "app.ejemplo.test",
        [DEL_WORKER.comunidad]: "comunidad.ejemplo.test",
      };
      const r = await repartir(new Request("https://comunidad.ejemplo.test/hilo/abc", { headers: { [ENCABEZADOS.ipDeCloudflare]: "203.0.113.7" } }), env, {
        anotar: (mensaje) => { anotado.push(mensaje); },
        pedirALaFuncion: (p) => { llegaron.push(p); return Promise.resolve(new Response("<p>hilo</p>", { headers: { [ENCABEZADOS.tipo]: "html" } })); },
      });
      assert.equal(r.status, 200, anotado.join("\n"));
      const [llegado] = llegaron;
      assert.ok(llegado, "el pedido llegó a la función");
      assert.equal(llegado.headers.get(ENCABEZADOS.secreto), secreto);
      assert.deepEqual(await puertaDelWorker(secreto)(llegado), { ip: "203.0.113.7" });
    }
  });

  // Hasta el 11-dic-2026 dejaban cargar el script y el marco de Turnstile, que pedían las pantallas de entrar.
  it("las páginas del Worker no dejan cargar nada de otro sitio: tampoco el script ni el marco de Turnstile", () => {
    const politica = SEGURIDAD_DE_LAS_PAGINAS["content-security-policy"] ?? "";
    const directiva = (nombre: string): string | undefined => politica.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${nombre} `));
    assert.equal(directiva("default-src"), "default-src 'self'");
    assert.equal(directiva("script-src"), "script-src 'self'");
    assert.equal(directiva("frame-src"), undefined, "sin frame-src, el marco sigue a default-src");
    assert.doesNotMatch(politica, /https?:|challenges\.cloudflare\.com/);
  });
});

describe("el flujo de GitHub", () => {
  const RAIZ = path.resolve(SISTEMA, "..");
  const flujo = (nombre: string): Promise<string> => leer(path.join(RAIZ, ".github/workflows", nombre));

  it("corre al unir a main lo que publica, o a mano, desde main y en el entorno protegido", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const on = f.slice(f.indexOf("\non:"), f.indexOf("\npermissions:"));
    // La lista exacta: cualquier otro disparador correría con github.ref = main.
    assert.deepEqual([...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ["push", "workflow_dispatch"]);
    assert.match(on, /\n {2}push:\n {4}branches: \[main\]\n {4}paths:\n/, "al unir, solo en main y solo por sus archivos");
    assert.ok(on.includes("'sistema/herramientas/desplegar/supabase.ts'"), "publica si cambia la dirección de la función");
    // Lo que publica: el Worker y cada carpeta de las páginas (CARPETAS).
    for (const c of CARPETAS) {
      const camino = c.desde.startsWith("../") ? c.desde.slice(3).split("/")[0] : `sistema/${c.desde}`;
      assert.ok(on.includes(`'${camino}/**'`), `publica si cambia ${camino}`);
    }
    assert.ok(on.includes("'sistema/aplicaciones/repartidor/**'"));
    assert.ok(on.includes("'sistema/aplicaciones/servicio/comunidad/**'"), "publica si cambian las páginas de la comunidad: sus avisos se arman con ellas");
    assert.match(on, /'!\*\*\/\*\.md'\n/, "una guía sola no publica");
    assert.match(f, /environment: base-real/);
    assert.match(f, /npm run verificar/);
  });

  it("el paso que arma recibe de base-real cada dirección que lee construir.ts, y ningún secreto", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const pasos = f.slice(f.indexOf("\n  desplegar:\n"), f.indexOf("\n  anotar:\n")).split("\n      - ").slice(1);
    const armar = pasos.find((p) => p.includes("run: node herramientas/repartidor/construir.ts")) ?? "";
    assert.ok(armar !== "");
    for (const nombre of [VARIABLES.proyectoDeSupabase, VARIABLES.regionDeSupabase, VARIABLES.origenDelPanel, VARIABLES.origenDeLaComunidad, VARIABLES.origenDelSitio]) {
      assert.ok(armar.includes(`${nombre}: \${{ vars.${nombre} }}`), nombre);
    }
    assert.ok(!armar.includes("secrets."), "el armado no ve ningún secreto");
  });

  it("las direcciones que recibe el Worker no son variables de base-real: salen de los orígenes que lee también el servicio", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    for (const nombre of [DEL_WORKER.panel, DEL_WORKER.comunidad]) assert.ok(!f.includes(nombre), nombre);
    for (const nombre of [VARIABLES.origenDelPanel, VARIABLES.origenDeLaComunidad, VARIABLES.origenDelSitio]) {
      assert.ok([DE_LA_FUNCION.origenDelPanel, ...Object.values(VARIABLES_DE_LA_COMUNIDAD)].includes(nombre), nombre);
    }
  });

  it("al unir a main conserva el secreto, y el token de Supabase solo llega a la corrida a mano con «nuevo»", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    assert.match(f, /SECRETO: \$\{\{ inputs\.secreto \|\| 'conservar' \}\}/);
    assert.match(f, /default: conservar/);
    // Al unir no hay inputs: la expresión da vacío y el token no se carga.
    const conToken = [...f.matchAll(/^.*secrets\.SUPABASE_ACCESS_TOKEN.*$/gm)].map((m) => m[0].trim());
    assert.deepEqual(conToken, ["SUPABASE_ACCESS_TOKEN: ${{ inputs.secreto == 'nuevo' && secrets.SUPABASE_ACCESS_TOKEN || '' }}"]);
  });

  it("después de «Publicar», «Comprobar» mira lo publicado sin ningún secreto, y nada se comprueba antes de publicar", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const pasos = f.slice(f.indexOf("\n  desplegar:\n"), f.indexOf("\n  anotar:\n")).split("\n      - ").slice(1);
    const publicar = pasos.findIndex((p) => p.startsWith("name: Publicar\n"));
    const comprobar = pasos.findIndex((p) => p.startsWith("name: Comprobar\n"));
    assert.ok(publicar >= 0, "está «Publicar»");
    assert.equal(comprobar, pasos.length - 1, "«Comprobar» es el último paso");
    assert.ok(comprobar > publicar, "y va después de publicar");
    const paso = pasos[comprobar] ?? "";
    assert.ok(paso.includes('run: node herramientas/repartidor/comprobar.ts --config "$RUNNER_TEMP/repartidor/wrangler.json"'), paso);
    assert.ok(!paso.includes("secrets.") && !paso.includes("env:"), "no ve ningún secreto ni variable: lee lo que se publicó");
    assert.deepEqual(pasos.filter((p) => p.includes("comprobar.ts")), [paso], "una sola comprobación, la de después");
  });

  it("antes de tocar nada, se niega si después llegó a main otro cambio de lo que publica", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const desplegar = f.slice(f.indexOf("\n  desplegar:\n"), f.indexOf("\n  anotar:\n"));
    const pasos = desplegar.split("\n      - ").slice(1);
    const vigente = pasos.findIndex((p) => p.includes("run: node herramientas/desplegar/sigue-vigente.mjs desplegar-repartidor.yml\n"));
    assert.ok(vigente >= 0, "revisa con el archivo de este mismo flujo");
    assert.ok(vigente < pasos.findIndex((p) => p.includes("Instalar Wrangler")), "la revisión va primero");
    const paso = pasos[vigente] ?? "";
    assert.ok(!paso.includes("secrets.") && !paso.includes("env:"), "esa revisión no ve ningún secreto");
  });

  it("revisa en un trabajo sin secretos, y el que ve los tokens no instala nada del sistema", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const inicioRevisar = f.indexOf("\n  revisar:\n");
    const inicioDesplegar = f.indexOf("\n  desplegar:\n");
    assert.ok(inicioRevisar > 0 && inicioDesplegar > inicioRevisar, "dos trabajos: revisar y después desplegar");
    const revisar = f.slice(inicioRevisar, inicioDesplegar);
    const desplegar = f.slice(inicioDesplegar, f.indexOf("\n  anotar:\n"));
    for (const trabajo of [revisar, desplegar]) assert.match(trabajo, /if: github\.ref == 'refs\/heads\/main'/);
    assert.match(revisar, /npm ci --ignore-scripts\n/);
    assert.match(revisar, /npm run verificar/);
    assert.ok(!/environment:|secrets\.|vars\./.test(revisar), "revisar no ve el entorno ni sus secretos");
    assert.match(desplegar, /needs: \[revisar, esperar-al-servicio\]/, "desplegar espera también al servicio de la misma versión");
    assert.match(desplegar, /environment: base-real/);
    assert.ok(!desplegar.includes("npm run"), "desplegar no corre los programas del sistema");
    for (const linea of desplegar.split("\n").filter((l) => l.includes("npm ci"))) assert.match(linea, /--ignore-scripts .*--prefix "\$RUNNER_TEMP\/wrangler"/, "desplegar solo instala Wrangler, fuera del repositorio");
  });

  it("usa la misma CLI de Supabase y la misma acción que la ceremonia de la llave, fijadas por su huella", async () => {
    const f = await flujo("desplegar-repartidor.yml");
    const llave = await flujo("llave-del-portero.yml");
    const accion = /supabase\/setup-cli@[0-9a-f]{40}/;
    const version = /version: (\d+\.\d+\.\d+)/;
    assert.equal(accion.exec(f)?.[0], accion.exec(llave)?.[0]);
    assert.equal(version.exec(f)?.[1], version.exec(llave)?.[1]);
    for (const uso of f.matchAll(/uses: ([^\s#]+)/g)) assert.match(uso[1] ?? "", /@[0-9a-f]{40}$/, "toda acción va fijada por su huella");
  });

  it("Wrangler va en una versión exacta y su candado dice la misma", async () => {
    const carpeta = path.join(SISTEMA, "herramientas/repartidor/wrangler");
    const paquete = JSON.parse(await leer(path.join(carpeta, "package.json"))) as { dependencies: Record<string, string> };
    const candado = JSON.parse(await leer(path.join(carpeta, "package-lock.json"))) as { packages: Record<string, { version?: string; integrity?: string }> };
    const version = paquete.dependencies["wrangler"] ?? "";
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.equal(candado.packages["node_modules/wrangler"]?.version, version);
    assert.ok(candado.packages["node_modules/wrangler"]?.integrity);
    assert.deepEqual(await readdir(carpeta), ["package-lock.json", "package.json"]);
    assert.ok((await flujo("desplegar-repartidor.yml")).includes("npm ci --ignore-scripts --no-audit --no-fund --prefix"));
  });
});
