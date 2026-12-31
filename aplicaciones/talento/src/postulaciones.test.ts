// RF-TAL-23: cada situación de una postulación tiene su texto y su tono, para la
// persona y para el negocio, y cada paso de la línea de tiempo dice el suyo. Un
// aviso que se cierra deja postulaciones en aviso_cerrado: sin texto, la lista
// de quien recibió el cierre se vería rota.
import { texto } from "@coddvisor/textos/pruebas";
import { describe, expect, it } from "vitest";
import { PARA_EL_NEGOCIO, PARA_LA_PERSONA, pasoDeLaLinea, TONO } from "./postulaciones.ts";

describe("RF-TAL-23: lo que se lee cuando el aviso terminó", () => {
  it.each(["aviso_cerrado", "aviso_vencido"] as const)(
    "RF-TAL-23: %s se dice a la persona y al negocio, con el tono de lo terminado",
    (situacion) => {
      expect(TONO[situacion]).toBe("cerrado");
      for (const clave of [
        PARA_LA_PERSONA[situacion],
        PARA_EL_NEGOCIO[situacion],
        pasoDeLaLinea({ hacia: situacion, quien: "aviso" }, "persona"),
        pasoDeLaLinea({ hacia: situacion, quien: "aviso" }, "negocio"),
      ])
        expect(texto(clave)).toMatch(/aviso/);
    },
  );

  it("RF-TAL-23: la persona lee quién lo cerró, sin el motivo", () => {
    expect(texto(PARA_LA_PERSONA.aviso_cerrado)).toBe("El negocio cerró este aviso");
    expect(texto(PARA_LA_PERSONA.aviso_vencido)).toBe("Este aviso terminó su plazo");
  });
});
