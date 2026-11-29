// Las versiones publicadas del aviso de privacidad (aviso.ts). El servicio anota
// en cada cuenta nueva el aviso que la página dice que mostró, solo si es uno de
// esa lista. Aquí se revisa que la lista esté al día con lo que dice el aviso
// hoy, que tenga la forma que acepta la base, y que la página y el servicio
// hablen del mismo dato con el mismo nombre.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { AVISOS_PUBLICADOS, avisoPublicado } from "../aviso.ts";
import { LIMITES_DEL_SERVICIO } from "../configuracion.ts";
import { AVISO_EN_LA_IDA } from "../rutas/rutas.ts";

const SISTEMA = fileURLToPath(new URL("../../../", import.meta.url));
const OFICINA = path.join(SISTEMA, "aplicaciones/oficina");
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
const catalogoDe = (idioma: string): Record<string, string> => JSON.parse(leer(SISTEMA, "diseno/textos", `${idioma}.json`)) as Record<string, string>;

/** La misma forma que exige la base (control.cuenta.aviso_version). */
const FORMA = /^[a-z]{2}-[A-Z]{2}\/[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])([.][1-9][0-9]*)?$/;

/**
 * Las notas cortas que se leen en las pantallas que piden datos: son parte de
 * lo que se informa, aunque no estén en la página del aviso.
 */
const NOTAS_DE_LAS_PANTALLAS = ["comun.privacidad", "entrar.google-nota", "abrir.google.privacidad"];

/** Lo que dice el aviso de un catálogo: cada clave de la página, en su orden, con su texto, y las notas de las pantallas. */
function huellaDe(catalogo: Record<string, string>): string {
  const pagina = leer(OFICINA, "privacidad", "index.html").replace(/<!--[\s\S]*?-->/g, "");
  const claves = [...[...pagina.matchAll(/data-texto(?:-alt|-aria)?="([^"]*)"/g)].map((m) => m[1] ?? ""), ...NOTAS_DE_LAS_PANTALLAS];
  // La versión y su fecha también se leen: «Versión del 29 de noviembre de 2026».
  const loQueDice = [...claves, "privacidad.version", "privacidad.vigente"].map((clave) => [clave, catalogo[clave] ?? ""]);
  return createHash("sha256").update(JSON.stringify(loQueDice)).digest("hex");
}

describe("las versiones publicadas del aviso de privacidad", () => {
  const idioma = "es-PE";
  const catalogo = catalogoDe(idioma);
  const vigente = `${idioma}/${catalogo["privacidad.version"] ?? ""}`;

  it("la del catálogo está publicada, con la huella de lo que dice hoy: si el aviso cambia, sube su versión", () => {
    const huella = huellaDe(catalogo);
    assert.ok(Object.hasOwn(AVISOS_PUBLICADOS, vigente), `Falta «${vigente}» en AVISOS_PUBLICADOS (aplicaciones/servicio/aviso.ts), con la huella ${huella}.`);
    assert.equal(AVISOS_PUBLICADOS[vigente], huella, `Cambió lo que dice el aviso: suba privacidad.version y agregue en AVISOS_PUBLICADOS la versión nueva con la huella ${huella}. Las de antes no se tocan.`);
  });

  it("cada versión tiene la forma que acepta la base, su catálogo existe y su huella es distinta", () => {
    const huellas = Object.values(AVISOS_PUBLICADOS);
    assert.equal(new Set(huellas).size, huellas.length);
    for (const [aviso, huella] of Object.entries(AVISOS_PUBLICADOS)) {
      assert.match(aviso, FORMA, aviso);
      assert.match(huella, /^[0-9a-f]{64}$/, aviso);
      assert.ok(existsSync(path.join(SISTEMA, "diseno/textos", `${aviso.split("/")[0] ?? ""}.json`)), aviso);
    }
  });

  it("solo acepta un aviso publicado: lo demás deja la cuenta sin versión", () => {
    assert.equal(avisoPublicado(vigente), vigente);
    for (const otro of [null, undefined, "", "2026-11-29", `${idioma}/1999-01-01`, "toString", "__proto__", `${vigente} `]) {
      assert.equal(avisoPublicado(otro), null, String(otro));
    }
  });

  it("la página dice el aviso que mostró con el mismo nombre que lee el servicio, y antes de ir a Google", () => {
    const js = leer(OFICINA, "entrar", "abrir-con-google.js");
    assert.match(js, new RegExp(`irA\\(IR_A_GOOGLE, \\{ ${AVISO_EN_LA_IDA}: \`\\$\\{document\\.documentElement\\.lang\\}/\\$\\{texto\\("privacidad\\.version"\\)\\}\` \\}\\)`));
  });

  it("el aviso dice cuánto vale el permiso para abrir un negocio, en minutos", () => {
    const minutos = LIMITES_DEL_SERVICIO.duracionDelPermisoDeAltaS / 60;
    assert.ok(Number.isInteger(minutos));
    const palabras: Readonly<Record<number, string>> = { 5: "cinco", 10: "diez", 15: "quince" };
    assert.match(catalogo["privacidad.tiempo.3"] ?? "", new RegExp(`vence a los ${palabras[minutos] ?? String(minutos)} minutos`));
  });
});
