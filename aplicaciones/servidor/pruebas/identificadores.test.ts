// RF-TAL-02 y RF-TAL-38 (R29, T1): el servidor conecta la regla del identificador
// de cada país, por código de país, como conecta la consulta del padrón.
import { revisarIdentificador } from "@coddvisor/identidad/dominio";
import { describe, expect, it } from "vitest";
import { identificadoresPorPais } from "../src/identificadores.ts";
import { PADRON } from "../src/paises.ts";

describe("RF-TAL-02: las reglas de identificador que conecta el servidor", () => {
  it("RF-TAL-02: el país del padrón tiene su regla, con el código que da su paquete", () => {
    const reglas = identificadoresPorPais();
    expect(Object.keys(reglas)).toEqual([PADRON.pais]);
    expect(revisarIdentificador(reglas, PADRON.pais, "20 131312955")).toEqual({
      pasa: true,
      identificador: "20131312955",
    });
    expect(revisarIdentificador(reglas, PADRON.pais, "20131312956")).toEqual({
      pasa: false,
      motivo: "mal_escrito",
    });
  });

  it("RF-TAL-02: un país que ningún paquete conecta no tiene regla", () => {
    expect(revisarIdentificador(identificadoresPorPais(), "ZZ", "20131312955")).toEqual({
      pasa: false,
      motivo: "pais_sin_regla",
    });
  });
});
