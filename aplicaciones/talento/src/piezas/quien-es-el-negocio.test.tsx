// RF-TAL-65 y RF-TAL-54 (R58, T11): lo que «Quién es el negocio» dice de cómo responde. Es la misma pieza en el aviso y en
// la vista previa de Mi negocio.
import { texto } from "@coddvisor/textos";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type NegocioQueSeVe, QuienEsElNegocio } from "./quien-es-el-negocio.tsx";

const dice = (comoResponde: NegocioQueSeVe["comoResponde"], mas: Partial<NegocioQueSeVe> = {}) =>
  renderToStaticMarkup(
    <QuienEsElNegocio
      cat={{ giros: [], tamanos: [] }}
      negocio={{
        nombre: "Panadería Trigo Dorado",
        razonSocial: null,
        rucActivoYHabido: true,
        distrito: "Los Olivos",
        giro: null,
        desdeAnio: null,
        tamano: null,
        frase: null,
        comoResponde,
        ...mas,
      }}
    />,
  );
const RAPIDO = texto("talento.negocio.responde.rapido");

describe("RF-TAL-65: cómo responde el negocio", () => {
  it("RF-TAL-65: la cifra alta va con su etiqueta; la baja, sola", () => {
    const alta = dice({ porcentaje: 93, dias: 2, rapido: true });
    expect(alta).toContain("Responde al 93% en 2 días");
    expect(alta).toContain(RAPIDO);
    const baja = dice({ porcentaje: 40, dias: 6, rapido: false });
    expect(baja).toContain("Responde al 40% en 6 días");
    expect(baja).not.toContain(RAPIDO);
  });

  it("RF-TAL-65: un solo día va en singular, y sin nadie respondido no dice días", () => {
    expect(dice({ porcentaje: 80, dias: 1, rapido: true })).toContain("Responde al 80% en 1 día<");
    expect(dice({ porcentaje: 0, dias: null, rapido: false })).toContain("Responde al 0%<");
  });

  it("RF-TAL-65 y RF-TAL-04: de una persona, solo la etiqueta", () => {
    const html = dice({ porcentaje: null, dias: null, rapido: true }, { nombre: null });
    expect(html).toContain(RAPIDO);
    expect(html).not.toContain("Responde al");
  });

  it("RF-TAL-65 y RF-TAL-54: sin nada que decir, se ve como antes, sin hueco", () => {
    expect(dice(null)).not.toContain("Responde");
    expect(dice(null, { rucActivoYHabido: false, distrito: null })).not.toContain("<li");
  });
});
