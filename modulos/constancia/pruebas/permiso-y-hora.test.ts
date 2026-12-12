// Cuándo se pide el permiso para avisar y la hora de cierre que se aprende
// (RF-CST-06). El diálogo del sistema y el permiso provisional de iPhone se
// prueban en la app (T25).
import { assert, describe, it } from "vitest";
import {
  debePedirPermiso,
  type EstadoDelPermiso,
  horaDeCierreAprendida,
} from "../dominio/publico.ts";

const LIMA = -300;
function en(fecha: string, hora: string): number {
  const [a, m, d] = fecha.split("-").map(Number) as [number, number, number];
  const [h, min] = hora.split(":").map(Number) as [number, number];
  return Date.UTC(a, m - 1, d, h, min) - LIMA * 60_000;
}

const reglas = { ofertasDespuesDeNegar: 1 };
const nuevo: EstadoDelPermiso = {
  permiso: "sin_preguntar",
  llevaCaja: true,
  huboCierreDelNegocio: false,
  huboVentaDelNegocio: false,
  ofertasDespuesDeNegar: 0,
};

describe("RF-CST-06: cuándo se pide el permiso", () => {
  it("RF-CST-06: en una instalación nueva, el permiso no se pide hasta el primer cierre de caja", () => {
    assert.equal(debePedirPermiso(nuevo, reglas), "nada");
    assert.equal(debePedirPermiso({ ...nuevo, huboVentaDelNegocio: true }, reglas), "nada");
    assert.equal(debePedirPermiso({ ...nuevo, huboCierreDelNegocio: true }, reglas), "pedir");
  });

  it("RF-CST-06: un negocio que no lleva la caja pide el permiso después de la primera venta", () => {
    const sinCaja = { ...nuevo, llevaCaja: false };
    assert.equal(debePedirPermiso(sinCaja, reglas), "nada");
    assert.equal(debePedirPermiso({ ...sinCaja, huboVentaDelNegocio: true }, reglas), "pedir");
  });

  it("RF-CST-06: si la persona negó el permiso, se le ofrece una sola vez más", () => {
    const negado = { ...nuevo, permiso: "negado" as const, huboCierreDelNegocio: true };
    assert.equal(debePedirPermiso(negado, reglas), "ofrecer_otra_vez");
    assert.equal(debePedirPermiso({ ...negado, ofertasDespuesDeNegar: 1 }, reglas), "nada");
  });

  it("RF-CST-06: con el permiso dado, o el que iPhone entrega en silencio, no se vuelve a pedir", () => {
    const listo = { ...nuevo, huboCierreDelNegocio: true };
    assert.equal(debePedirPermiso({ ...listo, permiso: "concedido" }, reglas), "nada");
    assert.equal(debePedirPermiso({ ...listo, permiso: "provisional" }, reglas), "nada");
  });
});

describe("RF-CST-06: la hora de cierre que se aprende", () => {
  const aprender = { cierresParaAprender: 14, cierresMinimos: 3 };

  it("RF-CST-06: la hora aprendida es la mediana de los últimos cierres de la sede", () => {
    const cierres = [
      { fechaJornada: "2026-12-14", instante: en("2026-12-14", "19:50") },
      { fechaJornada: "2026-12-15", instante: en("2026-12-15", "20:10") },
      { fechaJornada: "2026-12-16", instante: en("2026-12-16", "20:00") },
    ];
    assert.equal(horaDeCierreAprendida(cierres, LIMA, aprender), 20 * 60);
  });

  it("RF-CST-06: un bar que cierra a la 1:00 aprende la 1:00 de la jornada, no la medianoche", () => {
    const cierres = [
      { fechaJornada: "2026-12-14", instante: en("2026-12-15", "00:50") },
      { fechaJornada: "2026-12-15", instante: en("2026-12-16", "01:00") },
      { fechaJornada: "2026-12-16", instante: en("2026-12-17", "01:10") },
    ];
    assert.equal(horaDeCierreAprendida(cierres, LIMA, aprender), 25 * 60);
  });

  it("RF-CST-06: con menos cierres que el mínimo no hay hora aprendida, y cuentan solo los últimos", () => {
    const dos = [
      { fechaJornada: "2026-12-14", instante: en("2026-12-14", "20:00") },
      { fechaJornada: "2026-12-15", instante: en("2026-12-15", "20:00") },
    ];
    assert.isNull(horaDeCierreAprendida(dos, LIMA, aprender));
    const viejos = Array.from({ length: 5 }, (_, i) => ({
      fechaJornada: `2026-11-0${i + 1}`,
      instante: en(`2026-11-0${i + 1}`, "18:00"),
    }));
    const nuevos = Array.from({ length: 3 }, (_, i) => ({
      fechaJornada: `2026-12-1${i + 4}`,
      instante: en(`2026-12-1${i + 4}`, "21:00"),
    }));
    assert.equal(
      horaDeCierreAprendida([...viejos, ...nuevos], LIMA, {
        cierresParaAprender: 3,
        cierresMinimos: 3,
      }),
      21 * 60,
    );
  });
});
