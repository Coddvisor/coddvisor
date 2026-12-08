// RF-TAL-14: lo que empleo traduce sin la base. Si dos propuestas pasaran la
// revisión a la vez, el índice entrevista_una_vigente frena la segunda con
// 23505: sale como CV075, con su texto; otra unicidad sigue siendo del servidor.
import { describe, expect, it } from "vitest";
import { falloDeLaBase } from "../servidor/problema.ts";

describe("RF-TAL-14: el respaldo del índice de la entrevista vigente", () => {
  it("RF-TAL-14: 23505 sobre entrevista_una_vigente es CV075, con el nombre de postgres.js o de PGlite", () => {
    const vigente = { status: 409, clave: "talento.errores.entrevista_vigente" };
    expect(falloDeLaBase({ code: "23505", constraint_name: "entrevista_una_vigente" })).toEqual(
      vigente,
    );
    expect(falloDeLaBase({ code: "23505", constraint: "entrevista_una_vigente" })).toEqual(vigente);
    expect(falloDeLaBase({ code: "CV075" })).toEqual(vigente);
    expect(falloDeLaBase({ code: "23505", constraint_name: "otra_unicidad" })).toBeNull();
  });
});

describe("RF-TAL-20: un cruce con los trabajos de fondo se puede repetir", () => {
  it("RF-TAL-20: un bloqueo mutuo, un candado que no esperó o una serialización salen 503 intente_de_nuevo", () => {
    for (const code of ["40P01", "55P03", "40001"])
      expect(falloDeLaBase({ code }), code).toEqual({
        status: 503,
        clave: "talento.errores.intente_de_nuevo",
      });
  });
});
