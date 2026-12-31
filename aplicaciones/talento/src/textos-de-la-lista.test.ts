// RF-TAL-07: la lista pública es igual para todos y va por fecha: no recibe
// ningún lugar. Mientras sea así, los textos que hablan de ella no prometen
// cercanía. Cuando la lista filtre por distrito, esta prueba cambia con ella.
import { texto } from "@coddvisor/textos/pruebas";
import { describe, expect, it } from "vitest";

describe("RF-TAL-07: lo que se dice de la lista pública es verdad", () => {
  it.each([
    "talento.publico.titulo",
    "talento.avisos.vacio_texto",
    "talento.mis_postulaciones.vacio_texto",
  ])("RF-TAL-07: %s no promete avisos cercanos, porque la lista no filtra por lugar", (clave) => {
    expect(texto(clave)).not.toMatch(/\b(cerca|cercan\w+)\b/i);
  });
});
