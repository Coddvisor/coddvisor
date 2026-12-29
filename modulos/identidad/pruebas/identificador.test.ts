// RF-TAL-02 y RF-TAL-38 (R29, T1): revisar el identificador tributario con la
// regla del país del negocio. Regla pura: el país sale del dato, nunca del código.
import { assert, describe, it } from "vitest";
import type { ReglaDelIdentificadorTributario } from "../contratos/publico.ts";
import { esDePersonaNatural, revisarIdentificador } from "../dominio/publico.ts";

// Un país inventado cuyo identificador son tres letras seguidas de tres números.
const reglaDeJuguete: ReglaDelIdentificadorTributario = {
  revisar(escrito) {
    const identificador = escrito.replace(/[\s-]/g, "").toUpperCase();
    return /^[A-Z]{3}\d{3}$/.test(identificador) ? { pasa: true, identificador } : { pasa: false };
  },
  // Los que empiezan por P son de una persona.
  esDePersonaNatural: (identificador) => identificador.startsWith("P"),
};

describe("RF-TAL-02: revisar el identificador con la regla del país", () => {
  it("RF-TAL-02: usa la regla del país del negocio y devuelve el identificador limpio", () => {
    assert.deepEqual(revisarIdentificador({ XX: reglaDeJuguete }, "XX", "abc 123"), {
      pasa: true,
      identificador: "ABC123",
    });
  });

  it("RF-TAL-02: lo que la regla de su país no deja pasar, no pasa", () => {
    assert.deepEqual(revisarIdentificador({ XX: reglaDeJuguete }, "XX", "ab 123"), {
      pasa: false,
      motivo: "mal_escrito",
    });
  });

  it("RF-TAL-02: la regla de un país no vale para otro", () => {
    const reglas = { XX: reglaDeJuguete };
    assert.deepEqual(revisarIdentificador(reglas, "YY", "ABC123"), {
      pasa: false,
      motivo: "pais_sin_regla",
    });
  });

  it("RF-TAL-02: un país sin regla no abre negocios: cerrado por defecto, nunca pasa lo escrito tal cual", () => {
    assert.deepEqual(revisarIdentificador({}, "XX", "20131312955"), {
      pasa: false,
      motivo: "pais_sin_regla",
    });
    // Ni un nombre de la cadena de prototipos se toma por un país.
    assert.deepEqual(revisarIdentificador({}, "constructor", "x"), {
      pasa: false,
      motivo: "pais_sin_regla",
    });
  });
});

describe("RF-TAL-04: de quién es un identificador, con la regla del país", () => {
  it("RF-TAL-04: lo dice la regla de su país; un país sin regla se trata como de una persona", () => {
    const reglas = { XX: reglaDeJuguete };
    assert.isTrue(esDePersonaNatural(reglas, "XX", "PAB123"));
    assert.isFalse(esDePersonaNatural(reglas, "XX", "ABC123"));
    assert.isTrue(esDePersonaNatural(reglas, "ZZ", "ABC123"));
    assert.isTrue(esDePersonaNatural(reglas, "toString", "ABC123"));
  });
});
