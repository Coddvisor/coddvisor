// RNF-PRO-05 (paso 7, D12): la huella de los sellos de las migraciones en la
// memoria de las pruebas. Se lee como texto: cada prueba busca lo que el plan
// pide (arquitectura/funciones/2026-12-20-cada-migracion-dice-su-base/).
//
// Desde el 23-dic-2026 las migraciones de verdad se comparan con main en
// sellos-contra-main.test.ts, que corre siempre, sin la memoria de Turbo: ninguna
// prueba de paquetes/base lee ya origin/main. CANDADO_DE_MAIN sobra desde ese día
// y se quita en su propia solicitud, porque una que cambia código no toca los
// flujos de GitHub. Ese día cambia también memoria-de-pruebas.test.ts, que pide
// una variable a todo paquete que nombra a git: las pruebas de la base lo usan
// solo en repositorios temporales. Mientras esté, sigue entera: cimientos.yml la
// llena con la huella de todos los sellos de main y turbo.json la suma a la de
// esas pruebas.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { BASES, NOMBRES_DE_BASES } from "../paquetes/base/bases.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

/** El bloque de un trabajo: desde «  nombre:» hasta el trabajo siguiente. */
function trabajo(flujo: string, nombre: string): string {
  const lineas = flujo.split("\n");
  const desde = lineas.indexOf(`  ${nombre}:`);
  if (desde < 0) return "";
  const hasta = lineas.findIndex((l, i) => i > desde && /^ {2}[\w-]+:\s*$/.test(l));
  return lineas.slice(desde, hasta < 0 ? undefined : hasta).join("\n");
}

const flujo = leer(".github/workflows/cimientos.yml");
const turbo = JSON.parse(leer("turbo.json")) as {
  tasks: Record<string, { env?: string[] }>;
};

/**
 * Todos los sellos sueltos en paquetes/base de main, con la huella de cada
 * uno. Uno que todavía no está en main (el del ERP, en la primera solicitud)
 * no hace fallar la línea: solo no entra.
 */
const LINEA = `echo "CANDADO_DE_MAIN=$(git ls-tree origin/main -- paquetes/base/ | grep 'candado.json' | git hash-object --stdin)" >> "$GITHUB_ENV"`;

describe("RNF-PRO-05: CANDADO_DE_MAIN toma todos los sellos (paso 7, D12)", () => {
  it("RNF-PRO-05: las pruebas de paquetes/base llevan CANDADO_DE_MAIN en su huella", () => {
    assert.include(turbo.tasks["@coddvisor/base#pruebas"]?.env ?? [], "CANDADO_DE_MAIN");
  });

  it("RNF-PRO-05: las partes y la app en Android lo llenan con la huella de todos los sellos, no con la de un solo archivo", () => {
    for (const nombre of ["partes", "app-en-android"]) {
      const bloque = trabajo(flujo, nombre);
      assert.notStrictEqual(bloque, "", `cimientos.yml no tiene el trabajo ${nombre}`);
      assert.include(
        bloque.split("\n").map((l) => l.trim()),
        LINEA,
        `${nombre}: CANDADO_DE_MAIN no toma todos los sellos de paquetes/base`,
      );
    }
    // Y ningún otro lugar lo llena de otra forma: con «git rev-parse» de un
    // archivo, la primera solicitud del ERP falla porque su sello no está en main.
    const todas = flujo.split("\n").filter((l) => l.includes("CANDADO_DE_MAIN="));
    assert.isNotEmpty(todas);
    for (const linea of todas) assert.strictEqual(linea.trim(), LINEA);
  });

  it("RNF-PRO-05: cada sello de bases.ts vive suelto en paquetes/base y termina en .candado.json: la línea lo encuentra", () => {
    assert.isNotEmpty(NOMBRES_DE_BASES);
    for (const base of NOMBRES_DE_BASES) {
      const { sello } = BASES[base];
      // git ls-tree, sin -r, no entra en las subcarpetas de paquetes/base.
      assert.notInclude(sello, "/", `${base}: el sello vive en una subcarpeta y la línea no lo ve`);
      assert.match(sello, /\.candado\.json$/, `${base}: el sello no termina en .candado.json`);
      assert.isTrue(existsSync(join(raiz, "paquetes/base", sello)), `falta paquetes/base/${sello}`);
    }
  });
});
