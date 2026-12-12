// Revisión adversaria de R13, solicitud 2: de dónde llega una visita.
// Falla mientras siga abierto.

import { describe, expect, it } from "vitest";
import { origenDeLaVisita } from "../../../modulos/empleo/servidor/rutas.ts";

const ORIGENES = [
  { codigo: "directo", forma: "sin_enlace" as const, dominios: [], marca: null },
  { codigo: "otro_sitio", forma: "el_resto" as const, dominios: [], marca: null },
];

describe("RF-TAL-24: la propia web no es «otro sitio»", () => {
  it("RF-TAL-24: con la web en www., pasar de una página suya a otra no cuenta como otro sitio", () => {
    // El referente se compara sin «www.», y el origen de la web con él.
    expect(
      origenDeLaVisita(
        ORIGENES,
        "https://www.talento.test/avisos",
        null,
        "https://www.talento.test",
      ),
    ).toBe("directo");
  });
});
