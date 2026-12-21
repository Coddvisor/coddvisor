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

describe("RF-TAL-03: dos guardados del mismo aviso nuevo a la vez", () => {
  it("RF-TAL-03: quien choca con la clave del aviso recibe «el aviso cambió», no un error del servidor", () => {
    const cambio = { status: 409, clave: "talento.errores.aviso_cambio" };
    expect(falloDeLaBase({ code: "23505", constraint_name: "aviso_pkey" })).toEqual(cambio);
    expect(falloDeLaBase({ code: "23505", constraint: "aviso_pkey" })).toEqual(cambio);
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

describe("RF-TAL-14: la primera entrevista por llamada, en palabras del dueño", () => {
  it("RF-TAL-14: CV170, CV171 y CV172 salen 422 con su texto", () => {
    expect(falloDeLaBase({ code: "CV170" })).toEqual({
      status: 422,
      clave: "talento.errores.primera_entrevista_por_llamada",
    });
    expect(falloDeLaBase({ code: "CV171" })).toEqual({
      status: 422,
      clave: "talento.errores.direccion_sin_verificar",
    });
    expect(falloDeLaBase({ code: "CV172" })).toEqual({
      status: 422,
      clave: "talento.errores.direccion_de_persona_natural",
    });
  });

  it("RF-TAL-25: CV173 (la dirección cambió desde que el equipo la vio) sale 409 con su texto", () => {
    expect(falloDeLaBase({ code: "CV173" })).toEqual({
      status: 409,
      clave: "talento.errores.direccion_cambio",
    });
  });
});
