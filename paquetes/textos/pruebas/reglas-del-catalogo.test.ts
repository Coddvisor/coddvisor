// RF-TAL-19 y RF-TAL-01: las reglas del catálogo que pide la skill textos, con
// prueba (revisión adversaria de R1): toda clave usada existe, el catálogo no
// tiene claves huérfanas, ninguna frase pasa de 25 palabras ni lleva «·», y
// todo trata de usted.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { assert, describe, it } from "vitest";
import { leerDocumentos } from "../documentos.ts";
// La entrada de pruebas junta todos los espacios del catálogo: también el de la
// app (movil), que la entrada de la web no trae.
import { existe, todas } from "../pruebas.ts";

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

/**
 * Lo del código que tiene forma de clave, una sola vez: palabras unidas por puntos. Buscar aquí da lo mismo
 * que buscar en todo el código, porque una clave solo lleva letras, números, «_» y «.», y es 30 veces menos
 * texto: con el equipo cargado, buscar cada clave en todo el código pasaba de los 5 segundos de la prueba.
 */
const PARECE_CLAVE = [...new Set(codigo.match(/[a-z0-9_.]*\.[a-z0-9_.]+/g))].join("\n");
const huerfanas = (claves: readonly string[]): string[] =>
  claves.filter((clave) => !PARECE_CLAVE.includes(clave));

/** Una clave escrita entera entre comillas: tres partes o más, desde un espacio de nombres del catálogo. */
const CLAVE_USADA =
  /["'`]((?:configuracion|identidad|talento|tesoreria|formato|movil|entrada)(?:\.[a-z][a-z0-9_]*){2,})["'`]/g;

const oraciones = (frase: string): string[] => frase.split(/[.!?]\s+/);
const palabrasDe = (oracion: string): number => oracion.trim().split(/\s+/).filter(Boolean).length;

/** Las reglas de frases cortas (EX-02), sobre claves y frases del catálogo. */
function revisarLasFrases(frases: Readonly<Record<string, string>>) {
  for (const [clave, frase] of Object.entries(frases)) {
    assert.notInclude(frase, "·", clave);
    for (const oracion of oraciones(frase))
      assert.isAtMost(palabrasDe(oracion), 25, `${clave}: «${oracion}»`);
  }
}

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
    revisarLasFrases(todas());
  });

  it("RF-TAL-34: una frase larga pasa en un documento del abogado y falla en el catálogo", () => {
    // Los documentos de prueba traen a propósito una: documentos/ no pasa por este tope (EX-02).
    const larga = leerDocumentos(join(import.meta.dirname, "documentos-de-prueba"))
      .flatMap((d) => d.texto.split("\n").flatMap(oraciones))
      .find((o) => palabrasDe(o) > 25);
    assert.isDefined(larga);
    assert.throws(() => revisarLasFrases({ "talento.de_prueba.larga": larga as string }), /larga/);
  });

  it("RF-TAL-19: trata de usted, sin formas de tú", () => {
    const tuteo =
      /\b(tú|tu cuenta|tienes|puedes|quieres|entra a|escríbenos|inténtalo|revisa los)\b/i;
    for (const [clave, frase] of Object.entries(todas())) assert.notMatch(frase, tuteo, clave);
  });

  it("RF-TAL-19: el catálogo no tiene claves huérfanas: cada clave la usa el código o la base", () => {
    assert.deepStrictEqual(huerfanas(Object.keys(todas())), []);
  });

  it("RF-TAL-19: una clave que nadie usa sale como huérfana, también si se parece a una que sí se usa", () => {
    const usada = "formato.dato.falta";
    const sinUsar = ["talento.de_prueba.nadie_la_usa", `${usada}_nadie`];
    assert.deepStrictEqual(huerfanas([usada, ...sinUsar]), sinUsar);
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
