// RF-TAL-08 y RF-TAL-01 (R30, T4): el regreso de la entrada se arma solo con el número de un aviso. Cualquier
// otra cosa que llegue escrita termina en la cuenta, nunca en lo que venía.
import { assert, describe, it } from "vitest";
import { avisoPedido, entradaConAviso, regresoAlEntrar } from "./regreso-al-aviso.ts";

const AVISO = "0199b1c2-7a3e-7c11-9f00-2b7f7d1c0a55";

describe("RF-TAL-08, RF-TAL-01: a dónde vuelve quien entra para postular", () => {
  it("RF-TAL-08: con el número de un aviso, vuelve a ese aviso a seguir postulando", () => {
    assert.strictEqual(avisoPedido(AVISO), AVISO);
    assert.strictEqual(regresoAlEntrar(AVISO), `/trabajos/${AVISO}?postular=1`);
    assert.strictEqual(entradaConAviso(AVISO), `/entrar?aviso=${AVISO}`);
  });

  it("RF-TAL-01: con otra cosa que un número de aviso, el regreso es /cuenta", () => {
    for (const otro of [
      undefined,
      null,
      "",
      1,
      ["0199b1c2-7a3e-7c11-9f00-2b7f7d1c0a55"],
      "https://otro.example/",
      "//otro.example",
      "/equipo",
      `${AVISO}/../../equipo`,
      `${AVISO}?de=otro`,
      `${AVISO}\n`,
      ` ${AVISO}`,
      "------------------------------------",
      "0199b1c27a3e7c119f002b7f7d1c0a55",
    ]) {
      assert.isUndefined(avisoPedido(otro), JSON.stringify(otro));
      assert.strictEqual(regresoAlEntrar(otro), "/cuenta", JSON.stringify(otro));
      assert.strictEqual(entradaConAviso(otro), "/entrar", JSON.stringify(otro));
    }
  });
});
