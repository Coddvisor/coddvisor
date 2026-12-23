// RF-TAL-03: el sueldo de una opción se escribe como siempre, y el formateador
// compartido de @coddvisor/textos no cambia lo que muestra Talento («La app
// arranca», T23): cada función conserva su nombre y su resultado. La referencia es
// lo que escribe Intl con el idioma del catálogo, que es lo que la web mostraba
// antes de usar el formateador compartido.
import { IDIOMA } from "@coddvisor/textos";
import { assert, describe, it } from "vitest";
import {
  dia,
  fecha,
  frase,
  hoy,
  lista,
  momento,
  monto,
  numero,
  partesDelMonto,
} from "./formato.ts";
import { cifraDelSueldo } from "./opciones.ts";

const ZONA = "America/Lima";

describe("RF-TAL-03: lo que muestra Talento no cambia", () => {
  it("RF-TAL-03: un monto sale como lo escribe Intl, con los decimales de su moneda", () => {
    const intl = (valor: string, moneda: string) =>
      new Intl.NumberFormat(IDIOMA, { style: "currency", currency: moneda }).format(
        valor as unknown as number,
      );
    for (const [valor, moneda] of [
      ["1300.00", "PEN"],
      ["5.13", "PEN"],
      ["1234567.89", "PEN"],
      ["0.00", "PEN"],
      ["-1.01", "PEN"],
      ["1500.50", "USD"],
      ["1300", "CLP"],
    ] as const) {
      assert.strictEqual(monto(valor, moneda), intl(valor, moneda), `${valor} ${moneda}`);
    }
    assert.strictEqual(monto("1300.00", "PEN"), "S/ 1,300.00");
  });

  it("RF-TAL-03, EX-08: el sueldo en partes dice lo mismo que escrito entero, con su unidad", () => {
    for (const [valor, moneda] of [
      ["1300.00", "PEN"],
      ["1234567.89", "PEN"],
      ["1300", "CLP"],
    ] as const)
      assert.strictEqual(
        partesDelMonto(valor, moneda)
          .map((p) => p.texto)
          .join(""),
        monto(valor, moneda),
      );
    const opcion = {
      sueldo: "1300.00",
      moneda: "PEN",
      unidad: "mes",
      horasPorSemana: 48,
      personas: 1,
    };
    assert.deepEqual(cifraDelSueldo(opcion), {
      numero: partesDelMonto("1300.00", "PEN"),
      unidad: "al mes",
    });
    assert.isNull(cifraDelSueldo({ ...opcion, sueldo: null }));
  });

  it("RF-TAL-03: un número sale con los separadores de su país", () => {
    for (const n of [0, 7, 999, 1000, 1234567]) {
      assert.strictEqual(numero(n), new Intl.NumberFormat(IDIOMA).format(n), String(n));
    }
    assert.strictEqual(numero(1000), "1,000");
  });

  it("RF-TAL-03: las fechas conservan su nombre y escriben día/mes/año en la zona del local", () => {
    assert.strictEqual(fecha("2026-12-09T15:00:00Z", ZONA), "09/12/2026");
    assert.strictEqual(dia("2020-01-05T15:00:00Z", ZONA), "05/01/2020");
    assert.strictEqual(momento("2020-01-05T22:15:00Z", ZONA), "05/01/2020, 17:15");
    assert.match(hoy(ZONA), /^\d{4}-\d{2}-\d{2}$/);
    assert.strictEqual(
      frase(
        { hoy: "talento.fecha.hoy", otro: "talento.fecha.otro" },
        "2020-01-05T15:00:00Z",
        {},
        ZONA,
      ),
      "05/01/2020",
    );
  });

  it("RF-TAL-03: la lista de nombres sigue siendo de la web", () => {
    assert.strictEqual(lista(["Cocina", "Caja", "Reparto"]), "Cocina, Caja y Reparto");
  });
});

describe("RF-TAL-03: un error de formato no lleva el sueldo de la persona", () => {
  it("RF-TAL-03: un monto que no es válido falla sin escribir su valor", () => {
    let mensaje = "";
    try {
      monto("7345.5x", "PEN");
    } catch (e) {
      mensaje = (e as Error).message;
    }
    assert.notEqual(mensaje, "", "debía fallar");
    assert.notInclude(mensaje, "7345");
  });
});
