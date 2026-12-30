// RF-TAL-55 (R47, T17): el correo que lleva el código para entrar a Talento.
import { describe, expect, it } from "vitest";
import { cartaDelCodigo, LOGO_DEL_CORREO } from "../src/correo-del-codigo.ts";
import { ORIGEN } from "./apoyo.ts";

const carta = cartaDelCodigo(ORIGEN, "482913", 10);

describe("RF-TAL-55: el correo del código", () => {
  it("RF-TAL-55: sin nombres ni enlaces, y dice qué hacer si no lo pidió", () => {
    expect(carta.html).not.toMatch(/<a\s|href=/);
    // La única dirección es la del logo; en texto, ninguna.
    expect(carta.html.match(/https?:\/\/[^"\s]+/g)).toEqual([`${ORIGEN}${LOGO_DEL_CORREO}`]);
    expect(carta.texto).not.toMatch(/https?:|www\.|@/);
    // No recibe de quién es: nada en él puede decirlo.
    expect(cartaDelCodigo.length).toBe(3);
    for (const version of [carta.html, carta.texto]) {
      expect(version).toContain("¿No lo pidió usted?");
      expect(version).toContain("No tiene que hacer nada");
      expect(version).toContain("No se lo dé a nadie, tampoco a quien diga ser de Coddvisor.");
    }
  });

  it("RF-TAL-55: el asunto no lleva el código, ni lo que el celular bloqueado muestra debajo", () => {
    expect(carta.asunto).toBe("Su código para entrar a Coddvisor Talento");
    const adelanto = /display:none[^>]*>([^<]*)</.exec(carta.html)?.[1] ?? "";
    expect(adelanto).toContain("Vale 10 minutos");
    expect(`${carta.asunto} ${adelanto}`).not.toContain("482913");
    expect(carta.asunto).not.toMatch(/\d/);
  });

  it("RF-TAL-55: una sola imagen, igual para todos", () => {
    const otra = cartaDelCodigo(ORIGEN, "000111", 10);
    const imagenes = (html: string) => html.match(/<img[^>]*>/g);
    expect(imagenes(carta.html)).toHaveLength(1);
    expect(imagenes(otra.html)).toEqual(imagenes(carta.html));
    expect(carta.html.replace("482", "").replace("913", "")).toBe(
      otra.html.replace("000", "").replace("111", ""),
    );
    expect(carta.html).not.toMatch(/background(-image)?:\s*url|<(script|link|iframe)/i);
  });

  it("RF-TAL-55: el código está en las dos versiones, y los minutos son los de la base", () => {
    expect(carta.texto.split("\n")).toContain("482913");
    expect(cartaDelCodigo(ORIGEN, "482913", 15).texto).toContain("Vale 15 minutos");
  });
});
