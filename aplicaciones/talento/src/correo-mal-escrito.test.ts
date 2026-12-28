// RF-TAL-55: el correo que parece mal escrito se pregunta, y lo demás se deja como está.
import { correoCompleto } from "@coddvisor/identidad/contratos/valores";
import { texto } from "@coddvisor/textos";
import { describe, expect, it } from "vitest";
import { correoQueQuiso } from "./correo-mal-escrito.ts";

describe("RF-TAL-55: el correo mal escrito", () => {
  it.each([
    ["rosa@gmial.com", "rosa@gmail.com"],
    [" rosa@GMIAL.com ", "rosa@gmail.com"],
    ["rosa.q@hotmail.con", "rosa.q@hotmail.com"],
  ])("RF-TAL-55: «%s» quizás quiso ser «%s»", (escrito, quiso) => {
    expect(correoQueQuiso(escrito)).toBe(quiso);
  });
  it.each(["rosa@gmail.com", "rosa@polleria.pe", "rosa@", "@gmial.com", "a@b@gmial.com", ""])(
    "RF-TAL-55: «%s» no se pregunta",
    (escrito) => expect(correoQueQuiso(escrito)).toBeNull(),
  );
  it("RF-TAL-55: cada par del catálogo lleva de un dominio a otro que ya no es un error", () => {
    const pares = texto("talento.entrar.correos_mal_escritos")
      .split(",")
      .map((p) => p.trim().split(" "));
    for (const par of pares) {
      expect(par).toHaveLength(2);
      const bien = `rosa@${par[1]}`;
      expect(correoCompleto(bien)).toBe(bien);
      expect(correoQueQuiso(bien)).toBeNull();
    }
  });
});
