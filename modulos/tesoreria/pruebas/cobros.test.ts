// Lo que se ofrece al cobrar y lo que suma el cierre, con fotos de cobros: cada
// cobro guarda el nombre de su medio y dónde cayó su dinero ese día.
import {
  type Dinero,
  dineroATexto,
  dineroDesdePantalla,
  monedaDesdeCatalogo,
  type Result,
} from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import {
  esperadoEnCaja,
  type FotoDeCobro,
  fotoDeCobro,
  type MedioDeCobro,
  mediosAlCobrar,
  resumenPorMedio,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
// Una moneda inventada para el caso: en el sistema sale de nucleo.moneda.
const MONEDA = valor(monedaDesdeCatalogo("PEN", 2));
const OTRA_MONEDA = valor(monedaDesdeCatalogo("USD", 2));
const d = (texto: string, moneda = MONEDA): Dinero => valor(dineroDesdePantalla(moneda, texto));
const monto = (r: Result<Dinero, unknown>): string => dineroATexto(valor(r));

const EFECTIVO: MedioDeCobro = {
  id: "m1",
  nombre: "Efectivo",
  destino: "caja",
  orden: 1,
  estado: "activo",
  siempreEsta: true,
};
const YAPE: MedioDeCobro = {
  ...EFECTIVO,
  id: "m2",
  nombre: "Yape",
  destino: "cuenta",
  orden: 2,
  siempreEsta: false,
};
const PLIN: MedioDeCobro = { ...YAPE, id: "m3", nombre: "Plin", orden: 3 };
const PLIN_APAGADO: MedioDeCobro = { ...PLIN, estado: "inactivo" };

const nombres = (medios: readonly MedioDeCobro[]): string[] =>
  mediosAlCobrar(medios).map((m) => m.nombre);
const resumen = (cobros: readonly FotoDeCobro[]): string[] =>
  valor(resumenPorMedio(MONEDA, cobros)).map(
    (r) => `${r.nombre}, ${r.destino}: ${dineroATexto(r.total)}`,
  );

describe("RF-CAJ-01: los medios al cobrar", () => {
  it("RF-CAJ-01: salen los prendidos en su orden, sin importar cómo lleguen", () => {
    const llegada = [PLIN, EFECTIVO, YAPE];
    assert.deepEqual(nombres(llegada), ["Efectivo", "Yape", "Plin"]);
    assert.deepEqual(llegada, [PLIN, EFECTIVO, YAPE], "la lista que llega no se toca");
  });

  it("RF-CAJ-01: dos medios en el mismo lugar salen siempre igual", () => {
    const junto = { ...PLIN, orden: YAPE.orden };
    assert.deepEqual(nombres([junto, YAPE]), ["Yape", "Plin"]);
    assert.deepEqual(nombres([YAPE, junto]), ["Yape", "Plin"]);
  });

  it("RF-CAJ-01: Yape puesto primero sale primero", () => {
    assert.deepEqual(nombres([EFECTIVO, { ...YAPE, orden: 0 }, PLIN]), [
      "Yape",
      "Efectivo",
      "Plin",
    ]);
  });

  it("RF-CAJ-01: Plin apagado o eliminado no sale, y prendido de nuevo vuelve a su lugar", () => {
    assert.deepEqual(nombres([EFECTIVO, PLIN_APAGADO, YAPE]), ["Efectivo", "Yape"]);
    assert.deepEqual(nombres([EFECTIVO, { ...PLIN, estado: "eliminado" }]), ["Efectivo"]);
    assert.deepEqual(nombres([EFECTIVO, PLIN, YAPE]), ["Efectivo", "Yape", "Plin"]);
  });
});

describe("RF-CAJ-01: lo esperado en la caja", () => {
  it("RF-CAJ-01: Yape, que cae en una cuenta, no suma al efectivo", () => {
    const cobros = [fotoDeCobro(EFECTIVO, d("20.10")), fotoDeCobro(YAPE, d("50"))];
    assert.equal(monto(esperadoEnCaja(MONEDA, cobros)), "20.1000");
  });

  it("RF-CAJ-01: «Vales», que cae en la caja, sube lo esperado en S/ 30", () => {
    const vales: MedioDeCobro = { ...YAPE, id: "m4", nombre: "Vales", destino: "caja", orden: 4 };
    const antes = [fotoDeCobro(EFECTIVO, d("20"))];
    assert.equal(monto(esperadoEnCaja(MONEDA, antes)), "20.0000");
    assert.equal(monto(esperadoEnCaja(MONEDA, [...antes, fotoDeCobro(vales, d("30"))])), "50.0000");
  });

  it("RF-CAJ-01: sin cobros da cero, y los céntimos suman exacto", () => {
    assert.equal(monto(esperadoEnCaja(MONEDA, [])), "0.0000");
    const diez = Array.from({ length: 10 }, () => fotoDeCobro(EFECTIVO, d("0.10")));
    assert.equal(monto(esperadoEnCaja(MONEDA, diez)), "1.0000");
  });

  it("RF-CAJ-01: un cobro en otra moneda no se suma en silencio, aunque no caiga en la caja", () => {
    const mezcla = [fotoDeCobro(EFECTIVO, d("20")), fotoDeCobro(YAPE, d("5", OTRA_MONEDA))];
    assert.deepEqual(esperadoEnCaja(MONEDA, mezcla), { ok: false, error: "monedas_distintas" });
    assert.deepEqual(resumenPorMedio(MONEDA, mezcla), { ok: false, error: "monedas_distintas" });
  });
});

describe("RF-CAJ-01: el cierre dice lo que se cobró con cada medio", () => {
  it("RF-CAJ-01: Plin apagado con S/ 30 ya cobrados sigue en el cierre con S/ 30", () => {
    const cobros = [fotoDeCobro(EFECTIVO, d("10")), fotoDeCobro(PLIN, d("30"))];
    assert.deepEqual(nombres([EFECTIVO, YAPE, PLIN_APAGADO]), ["Efectivo", "Yape"]);
    assert.deepEqual(resumen(cobros), ["Efectivo, caja: 10.0000", "Plin, cuenta: 30.0000"]);
  });

  it("RF-CAJ-01: varios cobros con el mismo medio salen en una sola línea", () => {
    const cobros = [
      fotoDeCobro(YAPE, d("10.50")),
      fotoDeCobro(PLIN, d("1")),
      fotoDeCobro(YAPE, d("4.50")),
    ];
    assert.deepEqual(resumen(cobros), ["Yape, cuenta: 15.0000", "Plin, cuenta: 1.0000"]);
  });

  it("RF-CAJ-01: una venta que sube sin red se queda con su medio, aunque hoy esté apagado", () => {
    assert.deepEqual(resumen([fotoDeCobro(PLIN_APAGADO, d("30"))]), ["Plin, cuenta: 30.0000"]);
  });
});

describe("RNF-CFG-02: un cambio rige desde ese momento", () => {
  it("RF-CAJ-01, RNF-CFG-02: pasar Yape a la caja no cambia lo que ya se cobró", () => {
    const antes = [fotoDeCobro(YAPE, d("30"))];
    const despues = [...antes, fotoDeCobro({ ...YAPE, destino: "caja" }, d("5"))];
    assert.equal(monto(esperadoEnCaja(MONEDA, antes)), "0.0000");
    assert.equal(monto(esperadoEnCaja(MONEDA, despues)), "5.0000");
    assert.deepEqual(resumen(despues), ["Yape, cuenta: 30.0000", "Yape, caja: 5.0000"]);
  });

  it("RF-CAJ-01, RNF-CFG-02: renombrar Plin deja las ventas de antes con «Plin»", () => {
    const cobros = [
      fotoDeCobro(PLIN, d("30")),
      fotoDeCobro({ ...PLIN, nombre: "Plin del negocio" }, d("8")),
    ];
    assert.deepEqual(resumen(cobros), [
      "Plin, cuenta: 30.0000",
      "Plin del negocio, cuenta: 8.0000",
    ]);
  });
});
