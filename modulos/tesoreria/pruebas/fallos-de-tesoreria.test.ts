// Lo que la base responde a mitad de un pedido de tesorería y no es una falla
// del servidor: dos operaciones que se cruzaron, o una consulta que la base
// cortó por su tope de tiempo. La transacción se deshizo entera y se repite
// con el mismo op_id.
import { describe, expect, it } from "vitest";
import { falloDeLaBase } from "../servidor/problema.ts";

describe("RNF-DIS-03: lo que se puede repetir en tesorería no es un 500", () => {
  it("RNF-DIS-03: un cruce (40P01, 55P03, 40001) o una consulta cortada por su tope (57014) responden 503 intente_de_nuevo", () => {
    for (const code of ["40P01", "55P03", "40001", "57014"])
      expect(falloDeLaBase({ code }), code).toEqual({
        status: 503,
        clave: "identidad.errores.intente_de_nuevo",
      });
  });
});
