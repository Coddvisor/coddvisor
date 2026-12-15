// La ruta de un archivo sale de su URL con fileURLToPath, nunca con «.pathname». La
// URL guarda la ruta codificada: en una computadora donde la carpeta del repositorio
// tiene un espacio («Proyectos /coddvisor»), «.pathname» deja «%20» y node:fs no
// encuentra la carpeta. En GitHub la ruta no tiene espacios y el error no se ve: lo
// que pasó con pantallas-sin-estilos.test.ts (R12 T18, commit a2a8daaa). Esta prueba
// frena la forma directa, «.pathname» pegado a una URL armada con import.meta.url.
// Lo que no alcanza a ver: la URL guardada antes en una variable y leída después con
// «.pathname». Para eso, la regla de la casa: a node:fs se le pasa la URL tal cual o
// la ruta de fileURLToPath.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const CARPETAS = ["aplicaciones", "paquetes", "modulos", "herramientas", ".claude/hooks"];

/** Las líneas (desde 1) donde una URL armada con import.meta.url se lee con «.pathname». */
export function lineasConPathname(codigo: string): number[] {
  return [...codigo.matchAll(/import\.meta\.url\s*\)\s*\??\.\s*pathname\b/g)].map(
    (encontrado) => codigo.slice(0, encontrado.index).split("\n").length,
  );
}

/** El código del monorepo nuevo, el que sigue Git y el nuevo que aún no sigue. */
function delCodigo(): string[] {
  return execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "--", ...CARPETAS],
    { cwd: RAIZ, encoding: "utf8" },
  )
    .split("\n")
    .filter((ruta) => /\.[cm]?[jt]sx?$/.test(ruta));
}

describe("la ruta de un archivo sale de fileURLToPath", () => {
  it("atrapa «.pathname» sobre una URL armada con import.meta.url", () => {
    const url = "import.meta.url";
    expect(lineasConPathname(`const R = new URL("../", ${url}).pathname;`)).toEqual([1]);
    expect(lineasConPathname(`x;\nconst R = new URL(${url}).pathname;`)).toEqual([2]);
    expect(lineasConPathname(`const R = new URL("../", ${url})\n  .pathname;`)).toEqual([1]);
  });

  it("deja pasar fileURLToPath, la URL tal cual y «.pathname» de una dirección web", () => {
    const url = "import.meta.url";
    expect(lineasConPathname(`const R = fileURLToPath(new URL("../", ${url}));`)).toEqual([]);
    expect(lineasConPathname(`readFileSync(new URL("x.json", ${url}), "utf8");`)).toEqual([]);
    expect(lineasConPathname(`expect(new URL(r.url).pathname).toBe("/entrar");`)).toEqual([]);
  });

  it("ningún archivo del monorepo nuevo lee con «.pathname» una URL de import.meta.url", () => {
    const encontrados = delCodigo().flatMap((ruta) =>
      lineasConPathname(readFileSync(join(RAIZ, ruta), "utf8")).map(
        (linea) => `${ruta}:${linea}: use fileURLToPath (de node:url) en vez de .pathname`,
      ),
    );
    expect(encontrados).toEqual([]);
  });
});
