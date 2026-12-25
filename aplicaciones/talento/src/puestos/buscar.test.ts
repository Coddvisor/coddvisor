// RF-TAL-48 (R40, T6): el buscador de puestos, con la lista del Perú que baja la web.
import { assert, describe, it } from "vitest";
import { crearBuscadorDePuestos } from "./buscar.ts";
import peru from "./generado/PE.json" with { type: "json" };

const buscar = crearBuscadorDePuestos(peru);
const nombres = (texto: string) => buscar(texto).map((h) => h.puesto.nombre);

describe("RF-TAL-48: buscar un puesto al escribir", () => {
  it("RF-TAL-48: «caj» ofrece primero «Cajero»; en mayúsculas o con tilde, lo mismo", () => {
    assert.strictEqual(nombres("caj")[0], "Cajero");
    assert.deepStrictEqual(nombres("CAJ"), nombres("caj"));
    assert.deepStrictEqual(nombres("cáj"), nombres("caj"));
    assert.strictEqual(nombres("albanil")[0], "Albañil");
  });

  it("RF-TAL-48: también se halla por otro nombre", () => {
    assert.include(nombres("vendedora"), "Vendedor de tienda");
    assert.strictEqual(nombres("mozo")[0], "Atención en mesas");
    assert.strictEqual(nombres("niñera")[0], "Cuidado de niños");
    assert.strictEqual(nombres("secretaria")[0], "Asistente de secretaría");
  });

  it("RF-TAL-48: si salió por otro nombre, lo dice", () => {
    assert.strictEqual(buscar("mozo")[0]?.otroNombre, "Mozo");
    assert.isUndefined(buscar("cajero")[0]?.otroNombre);
  });

  it("RF-TAL-48: sin nada escrito, o sin parecido, no ofrece ninguno", () => {
    assert.deepStrictEqual(nombres("  "), []);
    assert.deepStrictEqual(nombres("astronauta"), []);
  });

  it("RF-TAL-48: ofrece pocos a la vez", () => {
    assert.isAtMost(nombres("a").length, 8);
  });
});
