// RF-TAL-29 (R17, T2): las palabras del CV salen de su catálogo, no del código.
import { existe, texto } from "@coddvisor/textos/cv";
import { assert, describe, it } from "vitest";
import type { Motivo } from "./modelo.ts";
import { rotulosDelPdf, textoDelMotivo } from "./textos.ts";
import topes from "./topes.json" with { type: "json" };

const MOTIVOS_QUE_VE_LA_PERSONA: readonly Motivo[] = [
  "tope_de_trabajos",
  "tope_de_tareas",
  "tope_de_propias",
  "propia_muy_larga",
  "propia_vacia",
  "campo_muy_largo",
  "celular_invalido",
];

describe("RF-TAL-29: los textos del CV", () => {
  it("RF-TAL-29: cada título del PDF sale del catálogo y ninguno queda vacío", () => {
    const r = rotulosDelPdf(texto);
    for (const [campo, frase] of Object.entries(r)) assert.isNotEmpty(frase.trim(), campo);
    assert.strictEqual(r.celular, "Celular");
  });

  it("EX-04: cada motivo que ve la persona dice qué hacer, con el número que toca", () => {
    for (const m of MOTIVOS_QUE_VE_LA_PERSONA) assert.isNotEmpty(textoDelMotivo(m, texto), m);
    assert.include(textoDelMotivo("tope_de_trabajos", texto), String(topes.trabajos));
    assert.include(textoDelMotivo("tope_de_tareas", texto), String(topes.tareasPorTrabajo));
    assert.include(textoDelMotivo("propia_muy_larga", texto), String(topes.letrasPorPropia));
    assert.notMatch(textoDelMotivo("tope_de_tareas", texto), /\{\w+\}/);
  });

  it("EX-04: un motivo que la persona no puede causar usa la frase general, sin código", () => {
    const frase = textoDelMotivo("trabajo_inexistente", texto);
    assert.isTrue(existe("talento.cv.error.generico"));
    assert.strictEqual(frase, texto("talento.cv.error.generico"));
    assert.notMatch(frase, /trabajo_inexistente/);
  });
});
