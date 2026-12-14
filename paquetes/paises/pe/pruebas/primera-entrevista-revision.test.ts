// Revisión adversaria de R15 (la primera entrevista por llamada): el país es
// cerrado por defecto también en la consulta. Lo que no es un RUC de persona
// jurídica cuenta como persona natural, aunque no sea válido.
import { describe, expect, it } from "vitest";
import { consultaFalsaDelRuc, digitoDelRuc } from "../publico.ts";

describe("RF-TAL-14: un RUC que no se reconoce cuenta como persona natural", () => {
  it("RF-TAL-14: un RUC 10 con el dígito mal escrito no sale como persona jurídica", async () => {
    const diez = "1012345678";
    const malEscrito = `${diez}${(digitoDelRuc(diez) + 1) % 10}`;
    const r = await consultaFalsaDelRuc().consultar(malEscrito);
    expect(r).toEqual({ situacion: "no_existe", personaNatural: true });
  });

  it("RF-TAL-14: un RUC con un prefijo que el catálogo no tiene nunca vuelve como persona jurídica", async () => {
    for (const diez of ["3012345678", "9912345678"]) {
      const ruc = `${diez}${digitoDelRuc(diez)}`;
      const r = await consultaFalsaDelRuc().consultar(ruc);
      expect(r?.personaNatural, ruc).toBe(true);
    }
  });
});
