// RF-CON-01 y RNF-DIS-02: lo que la persona lee cuando la contabilidad o los
// proveedores rechazan un pago. El código de la base (CVxxx) se traduce a un
// estado y a la clave de su texto; el mensaje de la base nunca sale. Nada
// queda a medias: el pago y su asiento se guardan juntos o no se guarda nada.
import { assert, describe, it } from "vitest";
import { falloDeLaBase } from "../servidor/problema.ts";

const fallo = (code: string, detail?: string) => falloDeLaBase({ code, detail });

describe("RF-CON-01: los errores de la contabilidad", () => {
  it("RF-CON-01: un país sin regla de asiento o con una cuenta que no rige es un 409 con su texto", () => {
    assert.deepEqual(fallo("CV151"), { status: 409, clave: "contabilidad.errores.sin_regla" });
    assert.deepEqual(fallo("CV152"), { status: 409, clave: "contabilidad.errores.sin_cuenta" });
  });

  it("RNF-INT-01: un asiento que no cuadra se puede repetir: nada se guardó", () => {
    assert.deepEqual(fallo("CV150"), { status: 503, clave: "contabilidad.errores.no_cuadra" });
  });

  it("RNF-DIS-02: el mismo pago con otro monto es un 409, no una repetición", () => {
    assert.deepEqual(fallo("CV154"), { status: 409, clave: "contabilidad.errores.otro_monto" });
  });

  it("RF-CON-01: anular antes de la fecha del pago es un 400; revertir lo que no es de este negocio, un 404", () => {
    assert.deepEqual(fallo("CV156"), {
      status: 400,
      clave: "contabilidad.errores.anulacion_antes",
    });
    assert.deepEqual(fallo("CV153"), { status: 404, clave: "identidad.errores.no_encontrado" });
  });

  it("RNF-INT-03: una moneda que no existe son datos inválidos", () => {
    assert.deepEqual(fallo("CV155"), { status: 400, clave: "identidad.errores.datos_invalidos" });
  });
});

describe("RNF-PRI-01: el error del proveedor", () => {
  it("RNF-PRI-01: un nombre de proveedor que no sirve es un 400 con su texto, sin el nombre", () => {
    const f = falloDeLaBase({ code: "CV160", detail: "Doña Rosa" });
    assert.deepEqual(f, { status: 400, clave: "tesoreria.pago.errores.proveedor" });
    assert.notInclude(JSON.stringify(f), "Rosa");
  });
});
