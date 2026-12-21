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

  it("lo que deshizo después de un envío sin respuesta no vuelve", () => {
    const antes = perfil(1, { distrito: "Comas", presentacion: "" }, ["cocina"]);
    // Lo envió, el servidor lo guardó y la respuesta se perdió; después volvió todo a como estaba.
    const enviado = perfil(1, { distrito: "Ate", presentacion: "Soy puntual." }, ["ventas"]);
    const escrito = perfil(1, { distrito: "Comas", presentacion: "" }, ["cocina"]);
    const ultimo = perfil(2, { distrito: "Ate", presentacion: "Soy puntual." }, ["ventas"]);
    expect(sobreLoUltimo({ ...antes, sinRespuesta: [enviado] }, escrito, ultimo)).toEqual({
      version: 2,
      valores: { distrito: "Comas", presentacion: "" },
      oficios: ["cocina"],
    });
  });

  it("si el perfil guardado ya es otro, lo escrito no pasa a él", () => {
    const antes = perfil(1, { nombre: "Rosa" }, ["cocina"]);
    const escrito = perfil(1, { nombre: "Rosa Quispe" }, ["limpieza"]);
    const ultimo = perfil(4, { nombre: "Luis" }, ["ventas"], "perfil-de-luis");
    expect(sobreLoUltimo(antes, escrito, ultimo)).toEqual({
      version: 4,
      valores: { nombre: "Luis" },
      oficios: ["ventas"],
    });
  });
});
