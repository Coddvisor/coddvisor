// Quién puede crear su cuenta: una regla pura, sin reloj ni base.
import { assert, describe, it } from "vitest";
import { puedeDarseDeAlta } from "../dominio/publico.ts";

const ahora = new Date("2026-12-06T15:00:00Z");
const antes = new Date("2026-12-01T00:00:00Z");
const despues = new Date("2026-12-31T00:00:00Z");

describe("RF-TAL-01: el alta permitida", () => {
  it("RF-TAL-01: sin alta permitida vigente a la fecha y con el correo verificado, no nace la cuenta", () => {
    // Con el correo verificado y un alta vigente, sí.
    assert.isTrue(
      puedeDarseDeAlta({ correoVerificado: true, altas: [{ desde: antes, hasta: null }], ahora }),
    );
    assert.isTrue(
      puedeDarseDeAlta({
        correoVerificado: true,
        altas: [{ desde: antes, hasta: despues }],
        ahora,
      }),
    );
    // Sin ninguna alta.
    assert.isFalse(puedeDarseDeAlta({ correoVerificado: true, altas: [], ahora }));
    // Con un alta que ya venció o que todavía no empieza.
    assert.isFalse(
      puedeDarseDeAlta({ correoVerificado: true, altas: [{ desde: antes, hasta: ahora }], ahora }),
    );
    assert.isFalse(
      puedeDarseDeAlta({ correoVerificado: true, altas: [{ desde: despues, hasta: null }], ahora }),
    );
    // Con un alta vigente pero el correo sin verificar.
    assert.isFalse(
      puedeDarseDeAlta({ correoVerificado: false, altas: [{ desde: antes, hasta: null }], ahora }),
    );
  });
});
