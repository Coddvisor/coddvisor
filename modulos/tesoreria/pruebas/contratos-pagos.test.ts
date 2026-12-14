// RF-CAJ-08, RF-CAJ-10 y RNF-INT-03: lo que entra al registrar un pago. El
// importe viaja como texto exacto, nunca como número: un número de JavaScript
// no guarda los centavos de cualquier monto.
import { assert, describe, it } from "vitest";
import { AnularPago, CrearCategoria, PeriodoDePagos, RegistrarPago } from "../contratos/publico.ts";

const PAGO = {
  opId: "0193b9a0-0000-7000-8000-000000000001",
  id: "0193b9a0-0000-7000-8000-000000000002",
  negocioId: "0193b9a0-0000-7000-8000-000000000003",
  tipo: "gasto",
  categoriaId: "0193b9a0-0000-7000-8000-000000000004",
  importe: "35.50",
  medioId: "0193b9a0-0000-7000-8000-000000000005",
  fecha: "2026-12-12",
};

const sin = (campo: keyof typeof PAGO) => {
  const { [campo]: _, ...resto } = PAGO;
  return resto;
};

describe("RF-CAJ-08: el contrato de un pago", () => {
  it("RF-CAJ-08: un pago completo pasa, con lo opcional o sin ello", () => {
    assert.isTrue(RegistrarPago.safeParse(PAGO).success);
    const completo = {
      ...PAGO,
      tipo: "compra",
      proveedor: "Doña Rosa",
      nota: "recibo de noviembre",
      especificado: "Hilos",
      categoriaNueva: { nombre: "Hilos", guardar: true },
      mensual: false,
    };
    assert.isTrue(RegistrarPago.safeParse(completo).success);
  });

  it("RF-CAJ-08: sin monto, sin categoría o sin op_id no pasa", () => {
    for (const campo of ["importe", "categoriaId", "opId"] as const) {
      assert.isFalse(RegistrarPago.safeParse(sin(campo)).success, campo);
    }
  });

  it("RNF-INT-03: el importe como número no pasa, ni un texto que no es un monto exacto", () => {
    for (const importe of [35.5, "35,50", "S/ 35.50", "abc", "-5", "1e3", "0035"]) {
      assert.isFalse(RegistrarPago.safeParse({ ...PAGO, importe }).success, String(importe));
    }
  });

  it("RF-CAJ-10: el tipo es gasto o compra, y la fecha un día", () => {
    assert.isFalse(RegistrarPago.safeParse({ ...PAGO, tipo: "venta" }).success);
    assert.isFalse(RegistrarPago.safeParse({ ...PAGO, fecha: "12/12/2026" }).success);
  });

  it("RF-CAJ-08: anular pide su motivo, y crear una categoría su nombre", () => {
    const base = { opId: PAGO.opId, negocioId: PAGO.negocioId };
    assert.isTrue(AnularPago.safeParse({ ...base, motivo: "Se anotó dos veces" }).success);
    assert.isFalse(AnularPago.safeParse({ ...base, motivo: "" }).success);
    assert.isTrue(CrearCategoria.safeParse({ ...base, tipo: "gasto", nombre: "Hilos" }).success);
    assert.isFalse(CrearCategoria.safeParse({ ...base, tipo: "gasto" }).success);
  });

  it("RF-CAJ-08: el período es uno de los cinco, y «Fechas» pide desde y hasta", () => {
    assert.isTrue(PeriodoDePagos.safeParse({ periodo: "mes" }).success);
    assert.isFalse(PeriodoDePagos.safeParse({ periodo: "anio" }).success);
    assert.isFalse(PeriodoDePagos.safeParse({ periodo: "fechas" }).success);
    assert.isTrue(
      PeriodoDePagos.safeParse({ periodo: "fechas", desde: "2026-12-01", hasta: "2026-12-12" })
        .success,
    );
  });
});
