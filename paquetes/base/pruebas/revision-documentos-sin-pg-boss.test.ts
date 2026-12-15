// Revisión adversaria (R9, T18, RNF-PRO-05): un documento vivo no dice que
// pg-boss lleva hoy los trabajos. Solo vale como historia («hasta», «antes»,
// «reemplaz», «se quitó», «descart», «ya no»).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { assert, describe, it } from "vitest";

const RAIZ = resolve(import.meta.dirname, "../../..");
const VIVOS = ["arquitectura/modulos/empleo.md", "arquitectura/bases/02-base-de-datos.md"];
const HISTORIA = /hasta|antes|reemplaz|se quit|quitó|descart|ya no|sellada|de pg-boss, que/i;

describe("RNF-PRO-05: los documentos vivos no dejan a pg-boss como lo actual", () => {
  for (const ruta of VIVOS)
    it(`RNF-PRO-05: ${ruta} nombra pg-boss solo como historia`, () => {
      const lineas = readFileSync(resolve(RAIZ, ruta), "utf8").split("\n");
      const sueltas = lineas
        .map((l, i) => ({ l, n: i + 1 }))
        .filter(({ l }) => /pg-boss/i.test(l) && !HISTORIA.test(l));
      assert.deepEqual(
        sueltas.map((s) => `${ruta}:${s.n}`),
        [],
      );
    });
});
