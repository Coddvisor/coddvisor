// El registro de constancia: su nombre y su espacio de textos.
import { assert, describe, it } from "vitest";
import { registroDeConstancia } from "../publico.ts";

describe("RF-CST-02: el módulo constancia", () => {
  it("RF-CST-02: el registro se llama como el módulo y usa su propio espacio de textos", () => {
    assert.equal(registroDeConstancia.modulo, "constancia");
    assert.equal(registroDeConstancia.textos, registroDeConstancia.modulo);
  });
});
