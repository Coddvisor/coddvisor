// RNF-SEG-01, R9 T37: el Worker de Talento (sistema/aplicaciones/repartidor)
// responde con claves de texto cuando no reenvía un pedido: «falla de nuestro
// lado» y «demasiados pedidos». La web arma la frase desde el catálogo de
// Talento. Si una clave no está, la persona vería la clave y no una frase.
// Se lee la configuración como texto: el Worker vive en sistema/, que usa npm,
// y esta prueba corre en la raíz.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const configuracion = readFileSync(
  join(raiz, "sistema/aplicaciones/repartidor/configuracion.ts"),
  "utf8",
);
const carpeta = join(raiz, "paquetes/textos/catalogo/es-PE");
const catalogo: Record<string, string> = {};
for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".json")))
  Object.assign(catalogo, JSON.parse(readFileSync(join(carpeta, archivo), "utf8")));

const bloque =
  /export const ERRORES_DE_TALENTO = \{([\s\S]*?)\} as const;/.exec(configuracion)?.[1] ?? "";
const claves = [...bloque.matchAll(/:\s*"([a-z_.]+)"/g)].map((m) => m[1] ?? "");

describe("RNF-SEG-01: los textos del Worker de Talento", () => {
  it("RNF-SEG-01: el Worker nombra dos claves de texto", () => {
    assert.strictEqual(claves.length, 2);
  });

  it("RNF-SEG-01: cada clave que pone el Worker tiene su frase en el catálogo", () => {
    for (const clave of claves) {
      assert.isString(catalogo[clave], `falta ${clave} en paquetes/textos/catalogo/es-PE`);
      assert.notStrictEqual(catalogo[clave], "");
    }
  });
});
