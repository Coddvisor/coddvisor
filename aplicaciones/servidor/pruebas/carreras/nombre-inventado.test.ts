// El nombre de las migraciones que inventan las pruebas del migrador. El
// migrador exige que una nueva vaya después de todas las aplicadas: con una
// fecha escrita a mano, la prueba se rompía para todos el día que una migración
// real la pasaba.
import { describe, expect, it } from "vitest";
import { nombreDespuesDe } from "./a-la-vez-apoyo.ts";

describe("RNF-PRO-05: las migraciones inventadas van después de las reales", () => {
  it("tenga la última la fecha que tenga", () => {
    const reales = [
      { nombre: "20261231120000_una_real.sql" },
      { nombre: "20991231235959_la_ultima.sql" },
      { nombre: "20261227090000_otra_real.sql" },
    ];
    const a = nombreDespuesDe(reales, 1, "carrera_a");
    const b = nombreDespuesDe(reales, 2, "carrera_b");
    expect(a > "20991231235959_la_ultima.sql").toBe(true);
    expect(b > a).toBe(true);
    // La forma que exige el migrador (y la tabla de migraciones aplicadas).
    expect(a).toMatch(/^[0-9]{14}_carrera_a\.sql$/);
  });
});
