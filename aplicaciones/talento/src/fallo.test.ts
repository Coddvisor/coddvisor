// RF-TAL-53, EX-04: al pasarse de un tope del perfil se dice cuál es y su máximo.
import { texto } from "@coddvisor/textos";
import { assert, describe, it } from "vitest";
import { textoDelFallo } from "./fallo.ts";

const clave = "talento.errores.tope_del_perfil";

describe("RF-TAL-53: el tope del perfil que se pasó", () => {
  it("RF-TAL-53: cada tope dice su número", () => {
    for (const [campo, numero] of [
      ["oficios", "5"],
      ["trabajosAnteriores", "3"],
      ["distritos", "4"],
    ] as const)
      assert.include(textoDelFallo({ clave, detalle: [campo, numero] }), `hasta ${numero} `, campo);
  });

  it("RF-TAL-53: con uno que esta página no conoce, dice lo general", () => {
    assert.equal(textoDelFallo({ clave, detalle: ["otro", "9"] }), texto(clave));
    assert.equal(textoDelFallo({ clave }), texto(clave));
  });
});
