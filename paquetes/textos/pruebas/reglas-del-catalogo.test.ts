// RF-TAL-19 y RF-TAL-01: las reglas del catálogo que pide la skill textos, con
// prueba (revisión adversaria de R1): toda clave usada existe, el catálogo no
// tiene claves huérfanas, ninguna frase pasa de 25 palabras ni lleva «·», y
// todo trata de usted.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { assert, describe, it } from "vitest";
import * as cv from "../cv.ts";
import * as web from "../publico.ts";

/** Las frases de la web y las de la página del CV: las dos entradas con Talento. */
const existe = (clave: string) => web.existe(clave) || cv.existe(clave);
const todas = () => ({ ...web.todas(), ...cv.todas() });

const RAIZ = join(import.meta.dirname, "..", "..", "..");
// Además de los módulos y las aplicaciones, lo usa el propio paquete: la raya de
// lo que falta («formato.dato.falta») la pone el formateador de importes y de números.
// También el repartidor de Cloudflare, que vive en sistema/: el Worker de Talento
// responde con claves de este catálogo cuando no reenvía un pedido (R9, T37).
// Las migraciones viven en cuatro carpetas desde el paso 7 (lo despachado, lo
// común, lo de la base pública y lo del ERP): se recorren todas las
// paquetes/base/migraciones*, también una que se sume después.
const CARPETAS_DE_MIGRACIONES = readdirSync(join(RAIZ, "paquetes/base"))
  .filter((n) => /^migraciones/.test(n) && statSync(join(RAIZ, "paquetes/base", n)).isDirectory())
  .map((n) => `paquetes/base/${n}`);
const DONDE_SE_USAN = [
  "modulos",
  "aplicaciones",
  ...CARPETAS_DE_MIGRACIONES,
  "paquetes/textos",
  "sistema/aplicaciones/repartidor",
];

function archivos(dir: string): string[] {
  let salida: string[] = [];
  for (const nombre of readdirSync(dir)) {
    if (nombre === "node_modules" || nombre.startsWith(".")) continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida = salida.concat(archivos(ruta));
    else if (/\.(ts|tsx|sql)$/.test(nombre) && !/\.test\.tsx?$/.test(nombre)) salida.push(ruta);
  }
  return salida;
}

const codigo = DONDE_SE_USAN.flatMap((d) => archivos(join(RAIZ, d)))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

/** Una clave escrita entera entre comillas: tres partes o más, desde un espacio de nombres del catálogo. */
const CLAVE_USADA =
  /["'`]((?:configuracion|identidad|talento|tesoreria|formato|movil)(?:\.[a-z][a-z0-9_]*){2,})["'`]/g;

describe("textos: las reglas del catálogo", () => {
  it("BD-15: recorre las cuatro carpetas de migraciones", () => {
    for (const c of [
      "migraciones",
      "migraciones-comun",
      "migraciones-talento-comunidad",
      "migraciones-gestion",
    ])
      assert.include(CARPETAS_DE_MIGRACIONES, `paquetes/base/${c}`);
  });

  it("RF-TAL-19: ninguna frase pasa de 25 palabras ni lleva «·»", () => {
    for (const [clave, frase] of Object.entries(todas())) {
      assert.notInclude(frase, "·", clave);
      for (const oracion of frase.split(/[.!?]\s+/)) {
        const palabras = oracion.trim().split(/\s+/).filter(Boolean).length;
        assert.isAtMost(palabras, 25, `${clave}: «${oracion}»`);
      }
    }
  });

  it("RF-TAL-19: trata de usted, sin formas de tú", () => {
    const tuteo =
      /\b(tú|tu cuenta|tienes|puedes|quieres|entra a|escríbenos|inténtalo|revisa los)\b/i;
    for (const [clave, frase] of Object.entries(todas())) assert.notMatch(frase, tuteo, clave);
  });

  it("RF-TAL-19: el catálogo no tiene claves huérfanas: cada clave la usa el código o la base", () => {
    const huerfanas = Object.keys(todas()).filter((clave) => !codigo.includes(clave));
    assert.deepStrictEqual(huerfanas, []);
  });

  it("RF-TAL-19: toda clave que usa el código o la base existe en el catálogo", () => {
    const usadas = [...new Set([...codigo.matchAll(CLAVE_USADA)].map((m) => m[1] as string))];
    assert.isNotEmpty(usadas);
    assert.deepStrictEqual(
      usadas.filter((clave) => !existe(clave)),
      [],
    );
  });
});
