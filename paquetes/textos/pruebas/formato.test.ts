// El formateador de importes y números («La app arranca», decisiones 2 y 3):
// escribe con el formato del país y la moneda, que le llegan como datos. El
// Perú sale de lo generado de paquetes/paises/pe; Chile es un dato de pruebas,
// que no llega al producto. Nada del formateador es fijo en un país.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Dinero, dineroDesdeTexto, type Moneda, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import { formatearImporte, formatearNumero, partesDelImporte } from "../formato.ts";
import { type FormatoDePais, leerFormatoDePais } from "../formato-de-pais.ts";

const aqui = import.meta.dirname;
const leer = (ruta: string) => JSON.parse(readFileSync(join(aqui, ruta), "utf8")) as unknown;

const PERU: FormatoDePais = leerFormatoDePais(
  (leer("../generado/formatos.json") as { paises: Record<string, unknown> }).paises.PE,
  "pe",
);
const CHILE: FormatoDePais = leerFormatoDePais(leer("formatos/cl.json"), "cl");

const NBSP = " ";
const SIN_DATO = "—";

const moneda = (codigo: string, decimales: number): Moneda => {
  const r = monedaDesdeCatalogo(codigo, decimales);
  if (!r.ok) assert.fail(r.error);
  return r.value;
};
const dinero = (texto: string, codigo: string): Dinero => {
  const r = dineroDesdeTexto(codigo, texto);
  if (!r.ok) assert.fail(r.error);
  return r.value;
};

const SOLES = moneda("PEN", 2);
const DOLARES = moneda("USD", 2);
const PESOS = moneda("CLP", 0);

const soles = (texto: string, formato = PERU) =>
  formatearImporte(dinero(texto, "PEN"), SOLES, formato, SIN_DATO);

describe("EX-19 y PL-04: el formateador de importes, el Perú", () => {
  it("EX-19: «S/ 1,234.50», «S/ 1,234,567.89» y «—» cuando falta el dato", () => {
    assert.strictEqual(soles("1234.5000"), `S/${NBSP}1,234.50`);
    assert.strictEqual(soles("1234567.8900"), `S/${NBSP}1,234,567.89`);
    assert.strictEqual(formatearImporte(null, SOLES, PERU, SIN_DATO), SIN_DATO);
    assert.strictEqual(formatearImporte(undefined, SOLES, PERU, SIN_DATO), SIN_DATO);
  });

  it("PL-04: -1.0050 se ve -S/ 1.01, y -0.0049 se ve S/ 0.00, sin signo", () => {
    assert.strictEqual(soles("-1.0050"), `-S/${NBSP}1.01`);
    assert.strictEqual(soles("1.0050"), `S/${NBSP}1.01`);
    assert.strictEqual(soles("1.0049"), `S/${NBSP}1.00`);
    assert.strictEqual(soles("-0.0049"), `S/${NBSP}0.00`);
    assert.strictEqual(soles("0.0000"), `S/${NBSP}0.00`);
  });

  it("EX-19: los dólares del Perú llevan su símbolo del par país y moneda", () => {
    assert.strictEqual(
      formatearImporte(dinero("1.5000", "USD"), DOLARES, PERU, SIN_DATO),
      `USD${NBSP}1.50`,
    );
  });

  it("PL-04: los decimales los dice la moneda, no el formato del país ni el código", () => {
    const tres = moneda("KWD", 3);
    const dinar = formatearImporte(dinero("1.2345", "KWD"), tres, PERU, SIN_DATO);
    assert.strictEqual(dinar, `KWD${NBSP}1.235`);
    assert.strictEqual(
      formatearImporte(dinero("1234567.0000", "CLP"), PESOS, PERU, SIN_DATO),
      `CLP${NBSP}1,234,567`,
    );
  });

  it("PL-04: mostrar redondea, pero un monto de otra moneda es un error de quien programa", () => {
    assert.throws(() => formatearImporte(dinero("1.0000", "USD"), SOLES, PERU, SIN_DATO));
  });
});

describe("EX-19 y PL-04: el mismo formateador con Chile, sin cambiar una línea", () => {
  it("EX-19: el peso chileno se ve «$1.234.567», sin decimales y con los miles con punto", () => {
    const pesos = (texto: string) => formatearImporte(dinero(texto, "CLP"), PESOS, CHILE, SIN_DATO);
    assert.strictEqual(pesos("1234567.0000"), "$1.234.567");
    assert.strictEqual(pesos("1234.5000"), "$1.235");
    assert.strictEqual(pesos("0.0000"), "$0");
  });

  it("EX-19: un importe en dólares se ve con coma decimal", () => {
    assert.strictEqual(
      formatearImporte(dinero("1234567.8900", "USD"), DOLARES, CHILE, SIN_DATO),
      "US$1.234.567,89",
    );
  });

  it("EX-19: un negativo se ve como lo escribe Chile, y el que redondea a cero, sin signo", () => {
    assert.strictEqual(
      formatearImporte(dinero("-1234.0000", "CLP"), PESOS, CHILE, SIN_DATO),
      "$-1.234",
    );
    assert.strictEqual(
      formatearImporte(dinero("-1.0050", "USD"), DOLARES, CHILE, SIN_DATO),
      "US$-1,01",
    );
    assert.strictEqual(formatearImporte(dinero("-0.4000", "CLP"), PESOS, CHILE, SIN_DATO), "$0");
  });

  it("EX-19: una moneda sin símbolo en el formato se ve con su código, separado de la cifra", () => {
    assert.strictEqual(
      formatearImporte(dinero("1234.5000", "PEN"), SOLES, CHILE, SIN_DATO),
      `PEN${NBSP}1.234,50`,
    );
    assert.strictEqual(
      formatearImporte(dinero("-1.5000", "PEN"), SOLES, CHILE, SIN_DATO),
      "PEN-1,50",
    );
  });
});

describe("EX-08, EX-19: un importe en sus partes, para escribir grande solo la cifra", () => {
  const enPartes = (d: Dinero, m: Moneda, f: FormatoDePais) =>
    partesDelImporte(d, m, f).map((p) => [p.tipo, p.texto]);

  it("EX-19: el símbolo, los enteros y los decimales van en el orden de su país, y el símbolo puede ir detrás", () => {
    assert.deepEqual(enPartes(dinero("1300.0000", "PEN"), SOLES, PERU), [
      ["simbolo", "S/"],
      ["espacio", NBSP],
      ["entero", "1,300"],
      ["fraccion", ".00"],
    ]);
    assert.deepEqual(enPartes(dinero("1234567.0000", "CLP"), PESOS, CHILE), [
      ["simbolo", "$"],
      ["entero", "1.234.567"],
    ]);
    const DETRAS: FormatoDePais = {
      ...CHILE,
      importe: { positivo: `{numero}${NBSP}{simbolo}`, negativo: `-{numero}${NBSP}{simbolo}` },
    };
    assert.deepEqual(enPartes(dinero("-1234.5000", "USD"), DOLARES, DETRAS), [
      ["signo", "-"],
      ["entero", "1.234"],
      ["fraccion", ",50"],
      ["espacio", NBSP],
      ["simbolo", "US$"],
    ]);
  });

  it("EX-19: las partes juntas son el importe de siempre, con todo monto, moneda y país", () => {
    for (const [texto, m] of [
      ["1234567.8900", SOLES],
      ["-1.0050", SOLES],
      ["-0.0049", SOLES],
      ["1.5000", DOLARES],
      ["-1234.0000", PESOS],
      ["1234.5000", moneda("KWD", 3)],
    ] as const)
      for (const f of [PERU, CHILE]) {
        const d = dinero(texto, m.codigo);
        assert.strictEqual(
          partesDelImporte(d, m, f)
            .map((p) => p.texto)
            .join(""),
          formatearImporte(d, m, f, SIN_DATO),
        );
      }
  });

  it("PL-04: un monto de otra moneda es un error de quien programa, también en partes", () => {
    assert.throws(() => partesDelImporte(dinero("1.0000", "USD"), SOLES, PERU));
  });
});

describe("EX-19: el formateador de números", () => {
  it("EX-19: un entero con los separadores de su país", () => {
    assert.strictEqual(formatearNumero(1234567, PERU), "1,234,567");
    assert.strictEqual(formatearNumero(1234567, CHILE), "1.234.567");
    assert.strictEqual(formatearNumero(1000, PERU), "1,000");
    assert.strictEqual(formatearNumero(999, PERU), "999");
    assert.strictEqual(formatearNumero(0, PERU), "0");
    assert.strictEqual(formatearNumero(-1234, PERU), "-1,234");
    assert.strictEqual(
      formatearNumero(BigInt("12345678901234567890"), PERU),
      "12,345,678,901,234,567,890",
    );
  });

  it("EX-19: lo que falta se ve «—», y un decimal es un error de quien programa", () => {
    assert.strictEqual(formatearNumero(null, PERU, SIN_DATO), SIN_DATO);
    assert.strictEqual(formatearNumero(undefined, PERU, SIN_DATO), SIN_DATO);
    assert.throws(() => formatearNumero(1.5, PERU), RangeError);
    assert.throws(() => formatearNumero(Number.NaN, PERU), RangeError);
  });
});

describe("RF-TAL-53: el código telefónico del país", () => {
  const conPrefijo = (prefijoTelefonico: unknown) => {
    const { paises } = leer("../generado/formatos.json") as {
      paises: Record<string, Record<string, unknown>>;
    };
    return leerFormatoDePais({ ...paises.PE, prefijoTelefonico }, "pe");
  };

  it("RF-TAL-53: es un dato del país, y uno que no lo dice tampoco lo inventa", () => {
    assert.strictEqual(PERU.prefijoTelefonico, "+51");
    assert.isUndefined(CHILE.prefijoTelefonico);
  });

  it("RF-TAL-53: lo que no es un + y cifras se rechaza al leer el formato", () => {
    for (const malo of ["51", "+", "+51 1", "+51234", 51])
      assert.throws(() => conPrefijo(malo), /código telefónico/);
  });
});

describe("RF-TAL-58: las horas del saludo de un país", () => {
  const del = (saludo: unknown) => () =>
    leerFormatoDePais(
      {
        ...(leer("formatos/cl.json") as Record<string, unknown>),
        ...(saludo === undefined ? {} : { saludo }),
      },
      "cl",
    );

  it("RF-TAL-58: el Perú saluda desde las 5, las 12 y las 19; un país puede no decirlas", () => {
    assert.deepEqual(PERU.saludo, { dia: 5, tarde: 12, noche: 19 });
    assert.isUndefined(del(undefined)().saludo);
  });

  it("RF-TAL-58: fuera de orden, fuera del día o a medias, se rechaza", () => {
    for (const saludo of [
      { dia: 12, tarde: 5, noche: 19 },
      { dia: 5, tarde: 12, noche: 12 },
      { dia: 5, tarde: 12, noche: 24 },
      { dia: 5.5, tarde: 12, noche: 19 },
      { dia: 5, tarde: 12 },
      null,
    ])
      assert.throws(del(saludo), /horas del saludo/);
  });
});
