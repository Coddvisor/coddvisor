// RF-CAJ-09: las reglas puras de los pagos mensuales (plan de Gastos y compras,
// D4). Nada se genera por adelantado: los recordatorios se calculan con el hoy
// de la sede, que llega como dato. Un mes está pendiente si su día ya llegó y
// nadie lo decidió; cada mes usa la versión que regía ese mes.
import { assert, describe, it } from "vitest";
import {
  type DecisionDeMes,
  diaDelRecordatorio,
  mesDelCambio,
  recordatoriosPendientes,
  type VersionDeRepetido,
} from "../dominio/publico.ts";

const ALQUILER: VersionDeRepetido = {
  desde: "2026-10",
  dia: 5,
  importe: "600.00",
  categoriaId: "alquiler",
  medioId: "yape",
  activo: true,
};
/** Octubre y noviembre ya se decidieron: el alquiler se anotó el 5 de octubre. */
const PAGADOS: DecisionDeMes[] = [
  { mes: "2026-10", numero: 1, estado: "pagado", anulado: false },
  { mes: "2026-11", numero: 1, estado: "pagado", anulado: false },
];

const meses = (hoy: string, versiones = [ALQUILER], decisiones = PAGADOS) =>
  recordatoriosPendientes(versiones, decisiones, hoy).map((r) => r.mes);

describe("RF-CAJ-09: el día de cada mes", () => {
  it("RF-CAJ-09: el del 31 se recuerda el último día del mes, también en febrero", () => {
    assert.equal(diaDelRecordatorio("2026-12", 31), "2026-12-31");
    assert.equal(diaDelRecordatorio("2026-04", 31), "2026-04-30");
    assert.equal(diaDelRecordatorio("2026-02", 31), "2026-02-28");
    assert.equal(diaDelRecordatorio("2028-02", 30), "2028-02-29");
    assert.equal(diaDelRecordatorio("2026-12", 5), "2026-12-05");
  });
});

describe("RF-CAJ-09: los recordatorios", () => {
  it("RF-CAJ-09: el 5 sale el alquiler de S/ 600; antes del 5, no", () => {
    assert.deepEqual(meses("2026-12-04"), []);
    const el5 = recordatoriosPendientes([ALQUILER], PAGADOS, "2026-12-05");
    assert.deepEqual(el5, [
      {
        mes: "2026-12",
        vence: "2026-12-05",
        importe: "600.00",
        categoriaId: "alquiler",
        medioId: "yape",
        nota: null,
      },
    ]);
  });

  it("RF-CAJ-09: sin confirmar no cuenta y sigue a la vista los días siguientes", () => {
    assert.deepEqual(meses("2026-12-05"), ["2026-12"]);
    assert.deepEqual(meses("2026-12-28"), ["2026-12"]);
  });

  it("RF-CAJ-09: si se juntan dos meses, salen los dos, el más viejo primero", () => {
    assert.deepEqual(meses("2027-01-05"), ["2026-12", "2027-01"]);
    assert.deepEqual(meses("2027-03-20"), ["2026-12", "2027-01", "2027-02", "2027-03"]);
  });

  it("RF-CAJ-09: el 2 de enero se confirma diciembre y enero no queda pagado", () => {
    const diciembre: DecisionDeMes[] = [
      ...PAGADOS,
      { mes: "2026-12", numero: 1, estado: "pagado", anulado: false },
    ];
    assert.deepEqual(meses("2027-01-02", [ALQUILER], diciembre), []);
    // Enero llega el 5 y sale por su cuenta.
    assert.deepEqual(meses("2027-01-05", [ALQUILER], diciembre), ["2027-01"]);
  });

  it("RF-CAJ-09: confirmar otro monto no cambia lo que recuerda el mes siguiente", () => {
    // La decisión de diciembre fue de S/ 650: el pago lo guarda su propio libro.
    const diciembre: DecisionDeMes[] = [
      ...PAGADOS,
      { mes: "2026-12", numero: 1, estado: "pagado", anulado: false },
    ];
    const enero = recordatoriosPendientes([ALQUILER], diciembre, "2027-01-05");
    assert.deepEqual(
      enero.map((r) => [r.mes, r.importe]),
      [["2027-01", "600.00"]],
    );
  });

  it("RF-CAJ-09: omitir este mes lo descarta, y no vuelve", () => {
    const omitido: DecisionDeMes[] = [
      ...PAGADOS,
      { mes: "2026-12", numero: 1, estado: "no_pagado", anulado: false },
    ];
    assert.deepEqual(meses("2026-12-20", [ALQUILER], omitido), []);
  });

  it("RF-CAJ-09: anular el gasto de un recordatorio lo vuelve a recordar", () => {
    const anulado: DecisionDeMes[] = [
      ...PAGADOS,
      { mes: "2026-12", numero: 1, estado: "pagado", anulado: true },
    ];
    assert.deepEqual(meses("2026-12-20", [ALQUILER], anulado), ["2026-12"]);
    // Y si después se vuelve a decidir, manda la última decisión del mes.
    const otraVez: DecisionDeMes[] = [
      ...anulado,
      { mes: "2026-12", numero: 2, estado: "pagado", anulado: false },
    ];
    assert.deepEqual(meses("2026-12-20", [ALQUILER], otraVez), []);
    const otraVezOmitida: DecisionDeMes[] = [
      ...anulado,
      { mes: "2026-12", numero: 2, estado: "no_pagado", anulado: false },
    ];
    assert.deepEqual(meses("2026-12-20", [ALQUILER], otraVezOmitida), []);
  });

  it("RF-CAJ-09: cada mes usa la versión que regía ese mes", () => {
    const cambiado: VersionDeRepetido = {
      ...ALQUILER,
      desde: "2027-01",
      dia: 10,
      importe: "650.00",
    };
    const r = recordatoriosPendientes([ALQUILER, cambiado], PAGADOS, "2027-01-10");
    assert.deepEqual(
      r.map((x) => [x.mes, x.vence, x.importe]),
      [
        ["2026-12", "2026-12-05", "600.00"],
        ["2027-01", "2027-01-10", "650.00"],
      ],
    );
    // El cambio de día no adelanta enero: el 9 todavía no llegó su día.
    assert.deepEqual(
      recordatoriosPendientes([ALQUILER, cambiado], PAGADOS, "2027-01-09").map((x) => x.mes),
      ["2026-12"],
    );
  });

  it("RF-CAJ-09: quitarlo deja de recordar, también lo que estaba pendiente", () => {
    const quitado: VersionDeRepetido = { ...ALQUILER, desde: "2027-01", activo: false };
    assert.deepEqual(meses("2027-02-20", [ALQUILER, quitado]), []);
    assert.deepEqual(meses("2026-12-20", [ALQUILER, quitado]), []);
  });

  it("RF-CAJ-09: un gasto que se repite el 31 sale el 30 en un mes de 30 días", () => {
    const el31: VersionDeRepetido = { ...ALQUILER, desde: "2026-03", dia: 31 };
    const decisiones: DecisionDeMes[] = [
      { mes: "2026-03", numero: 1, estado: "pagado", anulado: false },
    ];
    const abril = recordatoriosPendientes([el31], decisiones, "2026-04-30");
    assert.deepEqual(
      abril.map((r) => [r.mes, r.vence]),
      [["2026-04", "2026-04-30"]],
    );
    assert.deepEqual(recordatoriosPendientes([el31], decisiones, "2026-04-29"), []);
  });

  it("RF-CAJ-09: sin versiones no hay nada que recordar", () => {
    assert.deepEqual(recordatoriosPendientes([], [], "2026-12-05"), []);
  });
});

describe("RF-CAJ-09: desde qué mes rige un cambio", () => {
  it("RF-CAJ-09: un cambio rige desde el mes que todavía no venció", () => {
    // El recordatorio de este mes es el 5.
    assert.equal(mesDelCambio("2026-12-04", 5), "2026-12");
    assert.equal(mesDelCambio("2026-12-05", 5), "2027-01");
    assert.equal(mesDelCambio("2026-12-20", 5), "2027-01");
  });

  it("RF-CAJ-09: el día 31 en un mes corto vence el último día, y el año cambia en diciembre", () => {
    assert.equal(mesDelCambio("2026-04-29", 31), "2026-04");
    assert.equal(mesDelCambio("2026-04-30", 31), "2026-05");
    assert.equal(mesDelCambio("2026-12-31", 31), "2027-01");
  });
});
