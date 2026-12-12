// El registro de tesorería: su nombre y su espacio de textos.
import { assert, describe, it } from "vitest";
import { registroDeTesoreria } from "../publico.ts";

describe("RF-CAJ-01: el módulo tesorería", () => {
  it("RF-CAJ-01: el registro se llama como el módulo y usa su propio espacio de textos", () => {
    assert.equal(registroDeTesoreria.modulo, "tesoreria");
    assert.equal(registroDeTesoreria.textos, registroDeTesoreria.modulo);
  });
});
