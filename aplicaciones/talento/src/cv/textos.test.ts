// RF-TAL-29 (R17, T2): las palabras del CV salen de su catálogo, no del código.
import { existe, texto } from "@coddvisor/textos/cv";
import { assert, describe, it } from "vitest";
import type { Motivo } from "./modelo.ts";
import { arreglarLetras, rotulosDelPdf, textoDelMotivo } from "./textos.ts";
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

  it("RF-TAL-29, EX-04: un signo que el PDF no tiene se quita o se cambia, y se dice cuál", () => {
    const quitado = arreglarLetras("Rosa 🌹 Quispe", texto);
    assert.strictEqual(quitado.texto, "Rosa Quispe");
    assert.include(quitado.aviso ?? "", "🌹");
    const cambiado = arreglarLetras("Ōtsuka", texto);
    assert.strictEqual(cambiado.texto, "Otsuka");
    assert.include(cambiado.aviso ?? "", "Ō");
    // Si pasan las dos cosas, dice las dos.
    const { aviso } = arreglarLetras("Kafē 🌹", texto);
    assert.include(aviso ?? "", "🌹");
    assert.include(aviso ?? "", "ē");
    // Con muchos, nombra unos pocos: la frase se sigue leyendo.
    assert.notInclude(arreglarLetras("🍞🍗🍕🍰🌹", texto).aviso ?? "", "🌹");
  });

  it("RF-TAL-29: lo que se ve igual no se avisa: tildes, comillas del teléfono, espacios y guiones", () => {
    for (const escrito of [
      "José Núñez",
      "“Anita”",
      "Rosa\u00a0Quispe",
      "Pérez\u2011Díaz",
      "José".normalize("NFD"),
    ])
      assert.isNull(arreglarLetras(escrito, texto).aviso, escrito);
  });
});
