// Los colores de un correo (generado/correo.ts). Un correo no lee variables CSS:
// lleva el color escrito, y por eso sale ya resuelto de la misma fuente que las
// pantallas. Va siempre en claro: cada programa de correo oscurece a su manera.
import { assert, describe, it } from "vitest";
import { coloresDelCorreo } from "../publico.ts";
import { contraste, hex, tokens } from "./apoyo.ts";

describe("los colores del correo", () => {
  it("RNF-USA-01: cada uno es el de su papel, en claro", async () => {
    const claro = await tokens();
    const papeles = Object.entries(coloresDelCorreo);
    assert.isAbove(papeles.length, 0);
    for (const [papel, color] of papeles) assert.equal(color, hex(claro, `color.${papel}`), papel);
  });

  it("EX-18: lo que se lee llega a 4.5 a 1 sobre lo que tiene debajo", () => {
    const c = coloresDelCorreo;
    const parejas: readonly (readonly [string, string, string])[] = [
      ["el título, sobre la tarjeta", c.foreground, c.card],
      ["el texto, sobre la tarjeta", c["subtle-foreground"], c.card],
      ["las notas, sobre la tarjeta", c["muted-foreground"], c.card],
      ["el rótulo, sobre la tarjeta", c.emphasis, c.card],
      ["el código, sobre su cuadro", c.foreground, c.secondary],
      ["el botón", c["primary-foreground"], c.primary],
      ["el pie, sobre el fondo", c["muted-foreground"], c.muted],
      ["la marca, sobre su banda", c.card, c["brand-stripe-1"]],
    ];
    for (const [cual, texto, fondo] of parejas)
      assert.isAtLeast(contraste(texto, fondo), 4.5, cual);
  });
});
