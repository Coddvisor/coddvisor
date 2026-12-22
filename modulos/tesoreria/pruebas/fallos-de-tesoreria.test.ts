// Lo que la base responde a mitad de un pedido de tesorería y no es una falla
// del servidor: dos operaciones que se cruzaron, una consulta que la base
// cortó por su tope de tiempo, o un pedido que no alcanzó una conexión libre.
// La transacción se deshizo entera y se repite con el mismo op_id.
//
// Desde 2026-12-20 (RNF-DIS-03, «Los errores de la base se traducen en un solo
// lugar») tesorería no traduce esos cinco: falloDeLaBase devuelve null, el
// error sube y alFallar, en el servidor, responde 503 intente_de_nuevo. Lo
// propio de tesorería, CV055, sigue en 503.
import { describe, expect, it } from "vitest";
import { falloDeLaBase } from "../servidor/problema.ts";

describe("RNF-DIS-03: lo que se puede repetir en tesorería no es un 500", () => {
  it("RNF-DIS-03: un cruce (40P01, 55P03, 40001) una consulta cortada por su tope (57014) o un pedido que esperó demasiado una conexión (QUEUE_TIMEOUT) no los traduce tesorería: suben a alFallar, que responde 503", () => {
    for (const code of ["40P01", "55P03", "40001", "57014", "QUEUE_TIMEOUT"])
      expect(falloDeLaBase({ code }), code).toBeNull();
  });

  it("RNF-DIS-03: CV055 sigue en 503 intente_de_nuevo", () => {
    expect(falloDeLaBase({ code: "CV055" })).toEqual({
      status: 503,
      clave: "identidad.errores.intente_de_nuevo",
    });
  });
});
