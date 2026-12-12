// El registro de tesorería: su nombre y su espacio de textos.
import { assert, describe, it } from "vitest";
import { registroDeTesoreria } from "../publico.ts";

describe("RF-CAJ-01: el módulo tesorería", () => {
  it("RF-CAJ-01: el registro se llama como el módulo y usa su propio espacio de textos", () => {
    assert.equal(registroDeTesoreria.modulo, "tesoreria");
    assert.equal(registroDeTesoreria.textos, registroDeTesoreria.modulo);
  });

  it("RF-NEG-05: cambiar los medios de cobro pide su permiso, que empieza con el nombre del módulo", () => {
    assert.deepEqual(Object.keys(registroDeTesoreria.permisos), ["tesoreria.medios_de_cobro"]);
  });
});
