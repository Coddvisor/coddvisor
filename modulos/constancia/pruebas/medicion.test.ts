// La medición (RF-CST-08), en el dominio: la ráfaga de ventas mínimas y la
// medida de la semana. Guardarlas y leerlas sin personas es de la base (T14,
// T18, T19 y T22).
import { type Dinero, dineroDesdeTexto } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import {
  type DiaDeLaSemana,
  detectarRafaga,
  evaluarSemana,
  medidaDeLaSemana,
  type ReglasDeLaRafaga,
} from "../dominio/publico.ts";

function soles(texto: string): Dinero {
  const r = dineroDesdeTexto("PEN", texto);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

const reglas: ReglasDeLaRafaga = {
  ventasMinimas: 10,
  segundosDeVentana: 60,
  importeMaximo: soles("1.0000"),
};
const inicio = Date.UTC(2026, 11, 15, 15, 0, 0);

function ventas(cantidad: number, total: string, cadaSegundos: number) {
  return Array.from({ length: cantidad }, (_, i) => ({
    instanteEquipo: inicio + i * cadaSegundos * 1000,
    total: soles(total),
  }));
}

describe("RF-CST-08: las medidas de alerta", () => {
  it("RF-CST-08: 12 ventas de S/ 0.10 en el mismo minuto en una caja dejan el día en las medidas de alerta", () => {
    const r = detectarRafaga(ventas(12, "0.1000", 4), reglas);
    assert.equal(r?.inicio, inicio);
    assert.isAtLeast(r?.cantidad ?? 0, 10);
  });

  it("RF-CST-08: 12 ventas de S/ 35 en el mismo minuto no dejan el día en alerta", () => {
    assert.isNull(detectarRafaga(ventas(12, "35.0000", 4), reglas));
  });

  it("RF-CST-08: 12 ventas de S/ 0.10 repartidas en una hora no dejan el día en alerta", () => {
    assert.isNull(detectarRafaga(ventas(12, "0.1000", 300), reglas));
  });

  it("RF-CST-08: una venta de S/ 1.00 justo no cuenta como mínima", () => {
    assert.isNull(detectarRafaga(ventas(12, "1.0000", 4), reglas));
  });
});

describe("RF-CST-08: la medida de la semana", () => {
  it("RF-CST-08: una semana con 5 días completos de 6 mide 5 de 6", () => {
    const dias: DiaDeLaSemana[] = Array.from({ length: 7 }, (_, i) => ({
      fecha: `2026-12-${String(14 + i).padStart(2, "0")}`,
      atiende: i < 6,
      feriado: false,
      cerrado: false,
      antesDelAlta: false,
      situacion: i < 5 ? "completa" : "sin_jornada",
    }));
    const semana = evaluarSemana(dias, { diasDeReserva: 1, diasMinimosParaEvaluar: 3 }, null);
    assert.deepEqual(medidaDeLaSemana(semana, 0), {
      completos: 5,
      diasDeAtencion: 6,
      diasEnAlerta: 0,
    });
  });
});
