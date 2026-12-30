// La vista previa de «Registre su negocio» dice lo mismo que dirá el aviso (RF-TAL-07): con un RUC de una
// persona, «Negocio de una persona con RUC» y no el nombre. La regla de verdad vive en @coddvisor/pais-pe, que
// no baja a la web; aquí se mide que el dato del formato del país no se separe de ella.
import { CLASES_DEL_RUC, esDePersonaNatural, normalizarRuc, rucDePrueba } from "@coddvisor/pais-pe";
import { describe, expect, it } from "vitest";
import { esElMismoRuc, esRucDePersona, prefijoDeEmpresa, prefijoTelefonico } from "./pais.ts";

const PREFIJO = prefijoDeEmpresa();

describe("RF-TAL-07: de quién es el RUC que se está escribiendo", () => {
  it("RF-TAL-07: dice lo mismo que el servidor con cada prefijo del RUC", () => {
    expect(CLASES_DEL_RUC.length).toBeGreaterThan(1);
    for (const { prefijo } of CLASES_DEL_RUC) {
      const ruc = `${prefijo}123456789`;
      expect(esRucDePersona(ruc, PREFIJO), prefijo).toBe(esDePersonaNatural(ruc));
    }
    expect(esRucDePersona(rucDePrueba(), PREFIJO)).toBe(false);
    expect(esRucDePersona(rucDePrueba("personaNatural"), PREFIJO)).toBe(true);
  });

  it("RF-TAL-07: mientras no se sabe, muestra el nombre", () => {
    for (const escrito of ["", " ", "1", "2", "RUC"])
      expect(esRucDePersona(escrito, PREFIJO), escrito).toBe(false);
  });

  it("RF-TAL-07: los espacios y los guiones de un número copiado no cambian la respuesta", () => {
    expect(esRucDePersona(" 2 0-123456789", PREFIJO)).toBe(false);
    expect(esRucDePersona("1 0-123456789", PREFIJO)).toBe(true);
  });

  it("RF-TAL-07, FR-01: en un país que no dice cómo empieza el de una empresa, no se cambia ningún nombre", () => {
    for (const ruc of [rucDePrueba(), rucDePrueba("personaNatural")])
      expect(esRucDePersona(ruc, undefined), ruc).toBe(false);
  });
});

describe("RF-TAL-02: si el RUC escrito es el de su propio negocio", () => {
  it("RF-TAL-02: lo reconoce como lo pega un teléfono, igual que el servidor lo guarda", () => {
    const ruc = rucDePrueba();
    const [a, b] = [ruc.slice(0, 2), ruc.slice(2)];
    for (const escrito of [
      ruc,
      ` ${a} ${b} `,
      `${a}-${b}`,
      `${a}\u2013${b}`,
      `\u200b${a}\u00a0${b}`,
    ])
      expect(esElMismoRuc(escrito, normalizarRuc(escrito)), JSON.stringify(escrito)).toBe(true);
  });

  it("RF-TAL-02: otro número es de otro negocio, y uno vacío no es de nadie", () => {
    const ruc = rucDePrueba();
    expect(esElMismoRuc(`${ruc.slice(0, 10)}${(Number(ruc[10]) + 1) % 10}`, ruc)).toBe(false);
    expect(esElMismoRuc("", ruc)).toBe(false);
  });

  it("RF-TAL-02, FR-01: donde el identificador lleva letras, también cuentan", () => {
    expect(esElMismoRuc("abc-010203 xy1", "ABC010203XY1")).toBe(true);
    expect(esElMismoRuc("ABD010203XY1", "ABC010203XY1")).toBe(false);
  });
});

describe("RF-TAL-53: el código del país delante del celular", () => {
  it("RF-TAL-53: sale del formato del país, con su +", () => {
    expect(prefijoTelefonico()).toMatch(/^\+\d{1,4}$/);
  });
});
