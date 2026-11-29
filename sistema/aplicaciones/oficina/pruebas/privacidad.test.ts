// El aviso de privacidad del sistema (arquitectura/propuestas/aviso-de-privacidad-del-sistema.md).
// Lo que se puede revisar solo: que las tres pantallas que piden datos lo
// enlacen antes de pedirlos, sin perder lo escrito; que su versión suba cuando
// cambia lo que dice; que diga lo mismo que el banco 4 de la guía de
// inscripción (los receptores, sus países y la base del envío); y que el
// responsable sea el mismo del aviso del sitio. Cómo se escribe (catálogo,
// frases cortas, sin punto medio) lo revisa paginas.test.ts para todo el catálogo.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const OFICINA = fileURLToPath(new URL("../", import.meta.url));
const SISTEMA = path.resolve(OFICINA, "../..");
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
const catalogo = JSON.parse(leer(SISTEMA, "diseno/textos/es-PE.json")) as Record<string, string>;
const aviso = leer(OFICINA, "privacidad", "index.html");
const dice = (clave: string): string => catalogo[clave] ?? "";

/** Lo que dice el aviso, en el orden en que se lee: cada clave de la página con su texto. */
const loQueDice = [...aviso.replace(/<!--[\s\S]*?-->/g, "").matchAll(/data-texto(?:-alt|-aria)?="([^"]*)"/g)]
  .map((m) => m[1] ?? "")
  .map((clave) => [clave, dice(clave)]);
const huella = createHash("sha256").update(JSON.stringify(loQueDice)).digest("hex");

/**
 * La huella de lo que dice cada versión del aviso. Si cambia lo que dice, cambia
 * su huella: se sube privacidad.version (y su copia en el servicio,
 * aplicaciones/servicio/aviso.ts) y se agrega aquí la versión nueva con su
 * huella. Las de antes no se tocan: son lo que se le mostró a cada cuenta.
 */
const HUELLAS: Readonly<Record<string, string>> = {
  "2026-11-29": "d412c3bbf8d47bb691ff8cf39525733fd6c5529978548edde1977a43da787f6f",
};

/** Las tres pantallas que piden datos, y el enlace que cada una lleva al aviso. */
const PANTALLAS = ["index.html", "abrir-con-google.html", "abrir.html"];
const ENLACE = '<a class="enlace" href="/privacidad/" target="_blank" rel="noopener" data-texto="comun.privacidad"></a>';

describe("el aviso de privacidad, a la mano antes de pedir datos", () => {
  it("«Entre a su negocio», «Abra su negocio con Google» y las cuatro preguntas lo enlazan en otra pestaña, así no se pierde lo escrito", () => {
    for (const nombre of PANTALLAS) assert.ok(leer(OFICINA, "entrar", nombre).includes(ENLACE), nombre);
    assert.equal(dice("comun.privacidad"), "Qué datos guardamos y para qué");
  });

  it("en «Abra su negocio con Google» dice en corto qué guarda, antes del botón que crea la cuenta", () => {
    const html = leer(OFICINA, "entrar", "abrir-con-google.html");
    const corto = html.indexOf('data-texto="abrir.google.privacidad"');
    const enlace = html.indexOf(ENLACE);
    const boton = html.indexOf('id="seguir"');
    assert.ok(corto > 0 && enlace > corto && boton > enlace);
    for (const dato of ["correo", "nombre", "foto"]) assert.match(dice("abrir.google.privacidad"), new RegExp(dato), dato);
  });

  it("lo que dice de Google es lo mismo en las pantallas y en el aviso: el nombre, el correo y el enlace a la foto", () => {
    for (const clave of ["entrar.google-nota", "abrir.google.privacidad", "privacidad.cuenta.1"]) {
      assert.match(dice(clave), /enlace a su foto/, clave);
      assert.doesNotMatch(dice(clave), /\bsolo su nombre\b/, clave);
    }
  });
});

describe("la versión del aviso", () => {
  const version = dice("privacidad.version");

  it("tiene la forma del sitio y de la base: AAAA-MM-DD, con «.2» si cambió más de una vez ese día", () => {
    assert.match(version, /^[0-9]{4}-[0-9]{2}-[0-9]{2}([.][0-9]+)?$/);
  });

  it("sube cuando cambia lo que dice el aviso", () => {
    assert.ok(version in HUELLAS, `Falta la huella de la versión ${version} en HUELLAS: «"${version}": "${huella}"».`);
    assert.equal(HUELLAS[version], huella, `Cambió lo que dice el aviso: suba privacidad.version y su copia en aplicaciones/servicio/aviso.ts, y anote en HUELLAS la versión nueva con la huella ${huella}.`);
  });

  it("la página dice desde cuándo rige, con la fecha que escribe el formateador del idioma (EX-19)", () => {
    assert.match(aviso, /<p class="nota" id="vigente"><\/p>/);
    assert.match(dice("privacidad.vigente"), /\{fecha\}/);
    const js = leer(OFICINA, "privacidad", "privacidad.js");
    assert.match(js, /new Intl\.DateTimeFormat\(document\.documentElement\.lang/);
  });
});

describe("dice lo mismo que el banco 4 de la guía de inscripción", () => {
  const todo = loQueDice.map(([, texto]) => texto).join(" ");

  it("los dos receptores, con su país: Supabase en Brasil y Cloudflare en Estados Unidos", () => {
    assert.match(dice("privacidad.quien.supabase"), /^Supabase .*São Paulo, Brasil/);
    assert.match(dice("privacidad.quien.cloudflare"), /^Cloudflare, en Estados Unidos/);
    // Ninguno más: lo que se agregue aquí se agrega también en el banco 4 del SIPDP.
    assert.equal((aviso.match(/data-texto="privacidad\.quien\.(?!titulo|1|2|3|google)[a-z]+"/g) ?? []).length, 2);
  });

  it("la base del envío: la garantía del contrato (art. 20.1) y, con cuenta, lo necesario para el servicio (art. 15.4)", () => {
    assert.match(todo, /reglamento de la Ley 29733, art\. 20\.1/);
    assert.match(todo, /Ley 29733, art\. 15\.4/);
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
  const { titular, nombreLegal } = (await import(pathToFileURL(path.join(SISTEMA, "../web/servidor/titular.js")).href)) as { titular: Titular; nombreLegal: (t?: Titular) => string };

  it("su nombre legal, su RUC y su domicilio si el sitio ya los tiene, y su correo", () => {
    const responsable = dice("privacidad.responsable");
    assert.ok(responsable.startsWith(`${nombreLegal(titular)}.`), responsable);
    for (const dato of [titular.ruc, titular.domicilio, titular.correo].filter((d) => d !== "")) assert.ok(responsable.includes(dato), dato);
    assert.equal(dice("privacidad.correo"), titular.correo);
  });
});
