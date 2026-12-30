// RF-TAL-25: qué pedidos nacieron en otra página, según el navegador.
import { assert, describe, it } from "vitest";
import { nacioEnOtraPagina } from "../publico.ts";

describe("RF-TAL-25: de qué página nació un pedido", () => {
  it("RF-TAL-25: de otro sitio o de otra dirección de Coddvisor, sí; de la propia web o a mano, no", () => {
    for (const valor of ["cross-site", "same-site"]) assert.isTrue(nacioEnOtraPagina(valor), valor);
    for (const valor of ["same-origin", "none", "", null, undefined])
      assert.isFalse(nacioEnOtraPagina(valor), String(valor));
  });
});
