import { describe, expect, it } from "vitest";
import { type Guardado, sobreLoUltimo } from "./perfil-escrito.ts";

const perfil = (
  version: number | null,
  valores: Record<string, string>,
  oficios: string[] = [],
  id: string | null = version === null ? null : "perfil-de-rosa",
): Guardado => ({ id, version, valores, oficios });

describe("RF-TAL-08, EX-12: lo escrito en Mi perfil, sobre lo último que se guardó", () => {
  it("lo que la persona cambió se queda; lo que no tocó toma lo último", () => {
    const antes = perfil(1, { nombre: "Rosa", distrito: "Comas" });
    const escrito = perfil(1, { nombre: "Rosa", distrito: "Ate" });
    const ultimo = perfil(2, { nombre: "Rosa Quispe", distrito: "Comas" });
    expect(sobreLoUltimo(antes, escrito, ultimo)).toEqual({
      version: 2,
      valores: { nombre: "Rosa Quispe", distrito: "Ate" },
      oficios: [],
    });
  });

  it("el primer guardado llegó sin respuesta y ella corrigió una letra: queda la corrección", () => {
    const antes = perfil(null, { nombre: "", distrito: "" });
    const escrito = perfil(null, { nombre: "Rosa Quispe", distrito: "Ate" });
    const ultimo = perfil(1, { nombre: "Rosa Quispi", distrito: "Ate" });
    expect(sobreLoUltimo(antes, escrito, ultimo).valores).toEqual({
      nombre: "Rosa Quispe",
      distrito: "Ate",
    });
  });

  it("los oficios sin tocar toman lo último, aunque vengan en otro orden; los tocados se quedan", () => {
    const antes = perfil(1, {}, ["cocina", "limpieza"]);
    const ultimo = perfil(2, {}, ["ventas"]);
    expect(sobreLoUltimo(antes, perfil(1, {}, ["limpieza", "cocina"]), ultimo).oficios).toEqual([
      "ventas",
    ]);
    expect(sobreLoUltimo(antes, perfil(1, {}, ["cocina"]), ultimo).oficios).toEqual(["cocina"]);
  });

  it("si el perfil guardado ya es otro, lo escrito no pasa a él", () => {
    const antes = perfil(1, { nombre: "Rosa" });
    const escrito = perfil(1, { nombre: "Rosa Quispe" });
    const ultimo = perfil(4, { nombre: "Luis" }, [], "perfil-de-luis");
    expect(sobreLoUltimo(antes, escrito, ultimo)).toEqual({
      version: 4,
      valores: { nombre: "Luis" },
      oficios: [],
    });
  });
});
