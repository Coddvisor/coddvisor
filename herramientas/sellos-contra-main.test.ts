// RNF-PRO-05, CT-01: las migraciones de verdad, en cada base, contra main. Cómo
// se comparan lo dice paquetes/base/contra-main.ts, y sus casos (main avanzó, una
// migración editada, una rama apilada) los ensaya
// paquetes/base/pruebas/main-avanza.test.ts.
//
// Vive aquí y no en paquetes/base porque lo de aquí corre siempre, sin la memoria
// de Turbo. Lo que contesta depende de la historia de git: el mismo código está
// bien en una corrida vieja de main y mal en una rama que deshace las migraciones
// que entraron después. Con la memoria, la rama heredaría el resultado de main.
import { assert, describe, it } from "vitest";
import { NOMBRES_DE_BASES } from "../paquetes/base/bases.ts";
import { revisarContraMain } from "../paquetes/base/contra-main.ts";

describe("RNF-PRO-05: las migraciones de verdad, en cada base", () => {
  for (const base of NOMBRES_DE_BASES) {
    it(`RNF-PRO-05: ${base}: están selladas, solo agregan y la rama no cambia lo que ya está en main`, async () => {
      assert.deepStrictEqual(await revisarContraMain(base), []);
    });
  }
});
