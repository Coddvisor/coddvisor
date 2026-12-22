// RF-TAL-02 y RF-TAL-38 (R29, T1): la regla del RUC como puerto del país. Quita
// lo que la persona escribe de más (espacios y guiones) y dice si el RUC pasa:
// once números, un prefijo del catálogo y su dígito. Corre sin consultar a nadie.
import { describe, expect, it } from "vitest";
import { normalizarRuc, RUC_DE_PRUEBA, reglaDelRuc, revisarRuc } from "../publico.ts";

describe("RF-TAL-02: la regla del RUC del Perú, como puerto", () => {
  it('RF-TAL-02: "20 131312955" se limpia a once números', () => {
    expect(normalizarRuc("20 131312955")).toBe("20131312955");
    expect(revisarRuc("20 131312955")).toEqual({ pasa: true, identificador: "20131312955" });
  });

  it("RF-TAL-02: quita espacios, guiones y saltos de línea, también los de los extremos", () => {
    expect(normalizarRuc(" 20-13131295-5\n")).toBe("20131312955");
    expect(normalizarRuc("2013 1312 955")).toBe("20131312955");
    // El espacio que no corta, que pega el teléfono, y la raya larga.
    expect(normalizarRuc("20\u00a0131312955")).toBe("20131312955");
    expect(normalizarRuc("20\u2013131312955")).toBe("20131312955");
  });

  it("RF-TAL-02: los signos que no se ven y que pega copiar de una página o un PDF también se quitan", () => {
    // Espacio de ancho cero, marca de izquierda a derecha, guion blando y unión de palabras:
    // la persona no los ve, y no puede corregir lo que no ve.
    expect(normalizarRuc("20\u200b131312955")).toBe("20131312955");
    expect(normalizarRuc("\u200e20131312955\u200f")).toBe("20131312955");
    expect(normalizarRuc("2013\u00ad1312955")).toBe("20131312955");
    expect(normalizarRuc("20\u2060131312955\u200d")).toBe("20131312955");
    expect(revisarRuc("20\u200b131312955")).toEqual({ pasa: true, identificador: "20131312955" });
    // Y quitarlos no vuelve válido a un RUC que no lo es.
    expect(revisarRuc("20\u200b131312956")).toEqual({ pasa: false });
  });

  it("RF-TAL-02: un dígito cambiado no pasa", () => {
    expect(revisarRuc("20131312956")).toEqual({ pasa: false });
    expect(revisarRuc("20 131312954")).toEqual({ pasa: false });
  });

  it("RF-TAL-02: un prefijo desconocido no pasa aunque su dígito cierre", () => {
    // Prefijo 30: el dígito 1 sí cierra la cuenta, pero la SUNAT no da ese prefijo.
    expect(revisarRuc("30131312951")).toEqual({ pasa: false });
  });

  it("RF-TAL-02: diez o doce números, letras o nada no pasan", () => {
    for (const escrito of [
      "2013131295",
      "201313129555",
      "2013131295x",
      "RUC 20131312955",
      "",
      "  ",
    ])
      expect(revisarRuc(escrito), escrito).toEqual({ pasa: false });
  });

  it("RF-TAL-02: los RUC de prueba pasan y devuelven lo mismo que entró", () => {
    for (const ruc of Object.values(RUC_DE_PRUEBA))
      expect(revisarRuc(ruc), ruc).toEqual({ pasa: true, identificador: ruc });
  });

  it("RF-TAL-38: la regla del país da la misma respuesta por su puerta", () => {
    expect(reglaDelRuc.revisar("20 131312955")).toEqual(revisarRuc("20 131312955"));
    expect(reglaDelRuc.revisar("20131312956")).toEqual({ pasa: false });
  });
});
