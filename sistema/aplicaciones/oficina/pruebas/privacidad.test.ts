// El aviso de privacidad del sistema (arquitectura/propuestas/aviso-de-privacidad-del-sistema.md).
// Lo que se puede revisar solo: que las pantallas que piden datos lo enlacen,
// y que se pueda volver sin perder lo escrito; que diga lo mismo que el banco 4
// de la guía de inscripción (los receptores, sus países y la base del envío); y
// que el responsable sea el mismo del aviso del sitio. Que su versión suba
// cuando cambia lo que dice lo revisa aplicaciones/servicio/pruebas/aviso.test.ts,
// junto con las versiones publicadas. Cómo se escribe (catálogo, frases cortas,
// sin punto medio) lo revisa paginas.test.ts para todo el catálogo.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
// @ts-expect-error: la herramienta es JavaScript y no declara tipos.
import { carpetaDelSitio as carpetaSinTipos } from "../../../herramientas/sitio.mjs";

const OFICINA = fileURLToPath(new URL("../", import.meta.url));
const SISTEMA = path.resolve(OFICINA, "../..");
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
// La copia del sitio (Coddvisor/web): el responsable es un acuerdo con el sitio.
const carpetaDelSitio = carpetaSinTipos as (...partes: string[]) => string;
const catalogo = JSON.parse(leer(SISTEMA, "diseno/textos/es-PE.json")) as Record<string, string>;
const aviso = leer(OFICINA, "privacidad", "index.html");
const dice = (clave: string): string => catalogo[clave] ?? "";

/** Lo que dice el aviso, en el orden en que se lee: cada clave de la página con su texto. */
const loQueDice = [...aviso.replace(/<!--[\s\S]*?-->/g, "").matchAll(/data-texto(?:-alt|-aria)?="([^"]*)"/g)]
  .map((m) => m[1] ?? "")
  .map((clave) => [clave, dice(clave)]);

/** Las pantallas que piden datos, las de después de entrar, y el enlace que cada una lleva al aviso. */
const PANTALLAS = [["entrar", "index.html"], ["entrar", "abrir-con-google.html"], ["entrar", "abrir.html"], ["entrar", "negocios.html"], ["inicio", "index.html"]] as const;
const ENLACE = '<a class="enlace" href="/privacidad/" data-texto="comun.privacidad"></a>';

describe("el aviso de privacidad, a la mano antes de pedir datos", () => {
  it("«Entre a su negocio», «Abra su negocio con Google», las cuatro preguntas y las pantallas de después de entrar lo enlazan, en la misma pestaña", () => {
    for (const partes of PANTALLAS) assert.ok(leer(OFICINA, ...partes).includes(ENLACE), partes.join("/"));
    assert.equal(dice("comun.privacidad"), "Qué datos guardamos y para qué");
  });

  it("al volver del aviso no se pierde lo escrito: las pantallas lo guardan en la pestaña, y «Volver» regresa a ellas", () => {
    const google = leer(OFICINA, "entrar", "abrir-con-google.js");
    assert.match(google, /correo\.addEventListener\("input", \(\) => \{\s*guardarCorreo\(correo\.value\.trim\(\)\);/);
    assert.match(leer(OFICINA, "entrar", "abrir.js"), /window\.sessionStorage\.setItem\(DONDE_SE_GUARDA/);
    const js = leer(OFICINA, "privacidad", "privacidad.js");
    assert.match(aviso, /<a class="boton boton-secundario boton-ancho" id="volver" href="\/entrar\/" data-texto="privacidad.volver"><\/a>/);
    assert.match(js, /new URL\(document\.referrer\)\.origin === window\.location\.origin/);
    assert.match(js, /window\.history\.back\(\)/);
  });

  it("en «Abra su negocio con Google» dice en corto qué guarda, antes del botón que crea la cuenta", () => {
    const html = leer(OFICINA, "entrar", "abrir-con-google.html");
    const corto = html.indexOf('data-texto="abrir.google.privacidad"');
    const enlace = html.indexOf(ENLACE);
    const boton = html.indexOf('id="seguir"');
    assert.ok(corto > 0 && enlace > corto && boton > enlace);
    for (const dato of ["correo", "nombre", "foto"]) assert.match(dice("abrir.google.privacidad"), new RegExp(dato), dato);
  });

  it("lo que dice de Google es lo mismo en las pantallas y en el aviso: el nombre, el correo, el enlace a la foto y el número de la cuenta", () => {
    for (const clave of ["entrar.google-nota", "abrir.google.privacidad", "privacidad.cuenta.1"]) {
      for (const dato of ["nombre", "correo", "enlace a su foto", "número de su cuenta"]) assert.ok(dice(clave).includes(dato), `${clave}: ${dato}`);
      assert.doesNotMatch(dice(clave), /\bsolo su nombre\b/, clave);
    }
  });
});

describe("la versión del aviso", () => {
  it("tiene la forma del sitio: AAAA-MM-DD, con «.2» si cambió más de una vez ese día", () => {
    assert.match(dice("privacidad.version"), /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])([.][1-9][0-9]*)?$/);
  });

  it("la página dice qué versión es, con la fecha que escribe el formateador del idioma (EX-19)", () => {
    assert.match(aviso, /<p class="nota" id="vigente"><\/p>/);
    assert.match(dice("privacidad.vigente"), /\{fecha\}/);
    const js = leer(OFICINA, "privacidad", "privacidad.js");
    assert.match(js, /new Intl\.DateTimeFormat\(document\.documentElement\.lang/);
  });

  it("EX-19: la fecha de la versión va con día, mes y año en números, porque el aviso se lee otro día: «Versión del 29/11/2026.»", () => {
    const js = leer(OFICINA, "privacidad", "privacidad.js");
    const OPCIONES = '{ day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }';
    assert.ok(js.includes(`new Intl.DateTimeFormat(document.documentElement.lang, ${OPCIONES})`), "privacidad.js escribe la fecha con el día, el mes y el año en números");
    assert.doesNotMatch(js, /dateStyle|month: "long"/);
    // Lo que escribe la página con esas opciones, en el idioma del aviso: el día de la versión, sin correrse.
    const idioma = /<html lang="([^"]+)"/.exec(aviso)?.[1] ?? "";
    const [anio = 0, mes = 1, dia = 1] = dice("privacidad.version").slice(0, 10).split("-").map(Number);
    const fecha = new Intl.DateTimeFormat(idioma, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(anio, mes - 1, dia)));
    assert.equal(fecha, `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${String(anio)}`);
    assert.equal(dice("privacidad.vigente").replace("{fecha}", fecha), `Versión del ${fecha}.`);
  });
});

describe("dice lo mismo que el banco 4 de la guía de inscripción", () => {
  const todo = loQueDice.map(([, texto]) => texto).join(" ");

  it("los dos receptores, con el nombre de sus contratos y su país: Supabase en Brasil y Cloudflare en Estados Unidos", () => {
    assert.match(dice("privacidad.quien.supabase"), /^Supabase Pte\. Ltd\. .*São Paulo, Brasil\.$/);
    assert.match(dice("privacidad.quien.cloudflare"), /^Cloudflare, Inc\., en Estados Unidos,/);
    // Ninguno más en la lista: lo que se agregue aquí se agrega también en el banco 4 del SIPDP.
    assert.equal((aviso.match(/<li data-texto="privacidad\.quien\.[a-z]+"><\/li>/g) ?? []).length, 2);
  });

  // La guía del banco 4 deja la excepción del contrato (Ley 29733, art. 15.4)
  // para cuando el sistema tenga condiciones del servicio, que hoy no existen.
  // Hasta entonces, el envío se sostiene solo en la garantía del contrato con
  // cada proveedor. Citar el 15.4 sin su requisito sería afirmar algo que no es.
  it("la base del envío: la garantía del contrato con cada proveedor (art. 20.1), y todavía no la excepción del contrato (art. 15.4)", () => {
    assert.match(todo, /reglamento de la Ley 29733, art\. 20\.1/);
    assert.doesNotMatch(todo, /15\.4/);
  });

  it("dice que Cloudflare usa por su cuenta las señales del navegador para su revisión de que es una persona", () => {
    assert.match(dice("privacidad.quien.turnstile"), /Cloudflare usa también, por su cuenta, las señales de su navegador/);
  });

  it("la denominación del banco: «Clientes»", () => {
    assert.match(dice("privacidad.banco"), /«Clientes»/);
  });

  it("lo que cada negocio guarda de sus clientes y su equipo no es de este banco: Coddvisor lo guarda por su encargo", () => {
    assert.match(dice("privacidad.corto.3"), /por su encargo/);
  });
});

describe("el responsable es el mismo del aviso del sitio", async () => {
  type Titular = { nombre: string; razon_social: string; ruc: string; domicilio: string; correo: string };
  const { titular, nombreLegal } = (await import(pathToFileURL(carpetaDelSitio("servidor/titular.js")).href)) as { titular: Titular; nombreLegal: (t?: Titular) => string };

  it("su nombre legal, su RUC y su domicilio si el sitio ya los tiene, y su correo", () => {
    const responsable = dice("privacidad.responsable");
    assert.ok(responsable.startsWith(`${nombreLegal(titular)}.`), responsable);
    for (const dato of [titular.ruc, titular.domicilio, titular.correo].filter((d) => d !== "")) assert.ok(responsable.includes(dato), dato);
    assert.equal(dice("privacidad.correo"), titular.correo);
  });
});
