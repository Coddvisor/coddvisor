import { assert, describe, it } from "vitest";
import { existe, texto, todas } from "../publico.ts";

describe("el catálogo de textos", () => {
  it("devuelve la frase de una clave y pone sus datos", () => {
    assert.strictEqual(texto("talento.marca.nombre"), "Coddvisor Talento");
    assert.isTrue(existe("identidad.errores.sin_sesion"));
  });

  it("una clave que no existe es un error, nunca se muestra la clave", () => {
    assert.isFalse(existe("identidad.no.existe"));
    assert.throws(() => texto("identidad.no.existe"), /no está en el catálogo/);
  });

  it("cada clave empieza por el espacio de nombres de su archivo", () => {
    for (const clave of Object.keys(todas())) {
      assert.match(clave, /^(identidad|talento)\.[a-z_]+(\.[a-z_]+)*$/, clave);
    }
  });
});
