// Las pruebas del Dinero. Las que llevan RNF-INT-03 en el nombre cumplen su
// primer caso: los repartos y las sumas cuadran al céntimo. El segundo (la base
// rechaza una fracción que la moneda no tiene) llega con paquetes/base.
//
// Las demás vienen de sistema/nucleo/pruebas/dinero.test.ts, pasadas a Vitest.
import { assert, describe, it } from "vitest";
import {
  cero,
  comparar,
  type Dinero,
  decimalesUsados,
  dineroATexto,
  dineroDesdeBase,
  dineroDesdePantalla,
  dineroDesdeTexto,
  dineroEnSuMoneda,
  esIgual,
  esNegativo,
  type Moneda,
  monedaDesdeCatalogo,
  type Result,
  repartir,
  restar,
  sumar,
  sumarTodos,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const moneda = (codigo: string, decimales: number): Moneda =>
  valor(monedaDesdeCatalogo(codigo, decimales));
// Filas inventadas para el caso: en el sistema salen de nucleo.moneda.
const DOS = moneda("PEN", 2);
const OTRA = moneda("USD", 2);
const CERO_DECIMALES = moneda("CLP", 0);
const TRES = moneda("KWD", 3);
const CUATRO = moneda("CLF", 4);
const d = (texto: string, codigo = "PEN"): Dinero => valor(dineroDesdeTexto(codigo, texto));
const textos = (lista: readonly Dinero[]): string[] => lista.map(dineroATexto);

// El núcleo no conoce el navegador ni Node: structuredClone se pide por su forma.
const clonar = (globalThis as unknown as { structuredClone: <T>(v: T) => T }).structuredClone;

// Azar repetible: si una prueba falla, falla siempre igual.
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
describe("moneda", () => {
  it("nace solo de una fila válida del catálogo", () => {
    for (const malo of ["pen", "PE", "PENN", "", "P3N"])
      assert.deepEqual(monedaDesdeCatalogo(malo, 2), { ok: false, error: "codigo_invalido" });
    for (const malo of [-1, 5, 1.5, Number.NaN, "2" as unknown as number])
      assert.deepEqual(monedaDesdeCatalogo("PEN", malo), {
        ok: false,
        error: "decimales_invalidos",
      });
  });
});

describe("dinero: una sola escritura por monto", () => {
  it("acepta exactamente cuatro decimales y los devuelve igual", () => {
    for (const t of [
      "0.0000",
      "7.5000",
      "-7.5000",
      "0.0001",
      "1500.0000",
      "922337203685477.5807",
      "-922337203685477.5807",
    ])
      assert.equal(dineroATexto(d(t)), t);
  });
  it("rechaza toda otra escritura", () => {
    for (const t of [
      "7.5",
      "7.50",
      "7.50000",
      "07.5000",
      "7,5000",
      "1e2",
      "+7.5000",
      "-0.0000",
      "",
      " 7.5000",
      "7.5000 ",
      ".5000",
      "7.",
      "NaN",
      "Infinity",
      "٧.5000",
    ]) {
      assert.deepEqual(dineroDesdeTexto("PEN", t), { ok: false, error: "formato_invalido" }, t);
    }
  });
  it("rechaza lo que no es texto, aunque se parezca", () => {
    for (const malo of [
      7.5,
      750n,
      null,
      undefined,
      ["7.5000"],
      { toString: () => "7.5000" },
      Number.NaN,
    ]) {
      assert.equal(dineroDesdeTexto("PEN", malo as string).ok, false);
      assert.equal(dineroDesdeBase("PEN", malo as string).ok, false);
      assert.equal(dineroDesdePantalla(DOS, malo as string).ok, false);
    }
  });
  it("el tope es el de un entero de 64 bits", () => {
    assert.deepEqual(dineroDesdeTexto("PEN", "922337203685477.5808"), {
      ok: false,
      error: "fuera_de_rango",
    });
    assert.deepEqual(dineroDesdeBase("PEN", "99999999999999999999"), {
      ok: false,
      error: "fuera_de_rango",
    });
    assert.deepEqual(dineroDesdeBase("PEN", "9".repeat(41)), {
      ok: false,
      error: "formato_invalido",
    });
  });
});

describe("dinero: lo que entrega la base", () => {
  it("lee cualquier decimal exacto y nunca redondea", () => {
    const casos: readonly (readonly [string, string])[] = [
      ["7.5000", "7.5000"],
      ["7.50", "7.5000"],
      ["15.0000000000", "15.0000"],
      ["5350", "5350.0000"],
      ["-0.0100", "-0.0100"],
      ["007", "7.0000"],
      ["0", "0.0000"],
      ["-0.0000", "0.0000"],
    ];
    for (const [de, a] of casos)
      assert.equal(dineroATexto(valor(dineroDesdeBase("PEN", de))), a, de);
  });
  it("lo que no cabe en cuatro decimales es un error, no un redondeo", () => {
    for (const t of ["7.47505", "0.00001", "1.00000000001"])
      assert.deepEqual(
        dineroDesdeBase("PEN", t),
        { ok: false, error: "fraccion_no_representable" },
        t,
      );
  });
});

describe("dinero: lo que escribe y ve una persona", () => {
  it("admite los decimales de su moneda y ni uno más", () => {
    assert.equal(dineroATexto(valor(dineroDesdePantalla(DOS, "7.5"))), "7.5000");
    assert.equal(dineroATexto(valor(dineroDesdePantalla(DOS, "100.00"))), "100.0000");
    assert.equal(dineroATexto(valor(dineroDesdePantalla(CERO_DECIMALES, "1500"))), "1500.0000");
    assert.deepEqual(dineroDesdePantalla(DOS, "7.475"), {
      ok: false,
      error: "fraccion_no_representable",
    });
    assert.deepEqual(dineroDesdePantalla(CERO_DECIMALES, "1500.0"), {
      ok: false,
      error: "fraccion_no_representable",
    });
    for (const t of ["7,50", "1 000", "1,000.00", "-0", "-0.00", "", "07"])
      assert.deepEqual(dineroDesdePantalla(DOS, t), { ok: false, error: "formato_invalido" }, t);
  });
  it("muestra con los decimales de la moneda, o dice que no se puede", () => {
    assert.deepEqual(dineroEnSuMoneda(d("7.5000"), DOS), { ok: true, value: "7.50" });
    assert.deepEqual(dineroEnSuMoneda(d("-7.5000"), DOS), { ok: true, value: "-7.50" });
    assert.deepEqual(dineroEnSuMoneda(d("1500.0000", "CLP"), CERO_DECIMALES), {
      ok: true,
      value: "1500",
    });
    assert.deepEqual(dineroEnSuMoneda(d("1.2550", "KWD"), TRES), { ok: true, value: "1.255" });
    assert.deepEqual(dineroEnSuMoneda(d("1.2345", "CLF"), CUATRO), { ok: true, value: "1.2345" });
    assert.deepEqual(dineroEnSuMoneda(d("7.4750"), DOS), {
      ok: false,
      error: "fraccion_no_representable",
    });
    assert.deepEqual(dineroEnSuMoneda(d("7.5000"), OTRA), {
      ok: false,
      error: "monedas_distintas",
    });
  });
  it("cuenta los decimales que usa de verdad", () => {
    const casos: readonly (readonly [string, number])[] = [
      ["7.0000", 0],
      ["7.5000", 1],
      ["7.0500", 2],
      ["7.4750", 3],
      ["0.0001", 4],
      ["0.0000", 0],
    ];
    for (const [t, n] of casos) assert.equal(decimalesUsados(d(t)), n, t);
  });
});

describe("dinero: las cuentas", () => {
  it("nunca mezcla monedas", () => {
    const soles = d("7.5000");
    const dolares = d("7.5000", "USD");
    assert.deepEqual(sumar(soles, dolares), { ok: false, error: "monedas_distintas" });
    assert.deepEqual(restar(soles, dolares), { ok: false, error: "monedas_distintas" });
    assert.deepEqual(comparar(soles, dolares), { ok: false, error: "monedas_distintas" });
    assert.equal(esIgual(soles, dolares), false);
  });
  it("la suma que no cabe es un error", () => {
    assert.deepEqual(sumar(d("922337203685477.5807"), d("0.0001")), {
      ok: false,
      error: "fuera_de_rango",
    });
    assert.deepEqual(restar(d("-922337203685477.5807"), d("0.0001")), {
      ok: false,
      error: "fuera_de_rango",
    });
  });
  it("cumple las leyes de la suma en diez mil casos", () => {
    const r = azar(20261125);
    const uno = (): Dinero => {
      const enteros = Math.floor(r() * 1_000_000_000).toString();
      const fraccion = Math.floor(r() * 10_000)
        .toString()
        .padStart(4, "0");
      const texto = `${r() < 0.5 ? "-" : ""}${enteros}.${fraccion}`;
      return d(texto === "-0.0000" ? "0.0000" : texto);
    };
    for (let i = 0; i < 10_000; i++) {
      const [a, b, c] = [uno(), uno(), uno()];
      assert.ok(esIgual(valor(sumar(a, b)), valor(sumar(b, a))));
      assert.ok(esIgual(valor(sumar(valor(sumar(a, b)), c)), valor(sumar(a, valor(sumar(b, c))))));
      assert.ok(esIgual(valor(restar(valor(sumar(a, b)), b)), a));
      assert.ok(esIgual(valor(sumar(a, cero(DOS))), a));
      assert.ok(esIgual(d(dineroATexto(a)), a));
      const orden = valor(comparar(a, b));
      assert.equal(orden === -1, esNegativo(valor(restar(a, b))));
      assert.equal(orden === 0, esIgual(a, b));
    }
  });
});

describe("dinero: lo que no es dinero no entra", () => {
  it("un objeto armado a mano lanza, no calcula", () => {
    const falsos: readonly unknown[] = [
      { moneda: "PEN" },
      { moneda: "PEN", e4: 750 },
      { moneda: "PEN", e4: "750" },
      { moneda: "pen", e4: 750n },
      7.5,
      null,
      undefined,
    ];
    for (const f of falsos) {
      const falso = f as Dinero;
      for (const usar of [
        () => dineroATexto(falso),
        () => sumar(falso, d("1.0000")),
        () => sumar(d("1.0000"), falso),
        () => comparar(d("1.0000"), falso),
        () => esIgual(falso, falso),
        () => esNegativo(falso),
        () => dineroEnSuMoneda(falso, DOS),
      ]) {
        assert.throws(usar, TypeError);
      }
    }
    assert.throws(() => cero({ codigo: "PEN", decimales: 9 } as unknown as Moneda), TypeError);
  });
  it("está congelado, se puede copiar y no sale por descuido en un JSON", () => {
    const a = d("7.5000");
    assert.ok(Object.isFrozen(a));
    assert.ok(esIgual(clonar(a), a));
    assert.throws(() => JSON.stringify(a), TypeError);
  });
});

describe("RNF-INT-03: los repartos cuadran al céntimo", () => {
  it("reparte cien soles en tres cuotas sin perder ni crear un céntimo", () => {
    assert.deepEqual(textos(valor(repartir(d("100.0000"), [1n, 1n, 1n], DOS))), [
      "33.3400",
      "33.3300",
      "33.3300",
    ]);
  });
  it("reparte en la unidad de cada moneda", () => {
    assert.deepEqual(textos(valor(repartir(d("1000.0000", "CLP"), [1n, 1n, 1n], CERO_DECIMALES))), [
      "334.0000",
      "333.0000",
      "333.0000",
    ]);
    assert.deepEqual(textos(valor(repartir(d("1.0000", "KWD"), [1n, 1n, 1n], TRES))), [
      "0.3340",
      "0.3330",
      "0.3330",
    ]);
    assert.deepEqual(textos(valor(repartir(d("1.0000", "CLF"), [1n, 1n, 1n], CUATRO))), [
      "0.3334",
      "0.3333",
      "0.3333",
    ]);
  });
  it("el céntimo que sobra va a la parte que más se acercaba, no a la primera", () => {
    // 0.07 en partes de 1 y 5: lo exacto es 0.0116... y 0.0583...
    assert.deepEqual(textos(valor(repartir(d("0.0700"), [1n, 5n], DOS))), ["0.0100", "0.0600"]);
  });
  it("con un solo céntimo, lo recibe una parte y las demás quedan en cero", () => {
    assert.deepEqual(textos(valor(repartir(d("0.0100"), [1n, 1n, 1n], DOS))), [
      "0.0100",
      "0.0000",
      "0.0000",
    ]);
  });
  it("una parte de peso cero no recibe nada", () => {
    assert.deepEqual(textos(valor(repartir(d("10.0000"), [0n, 1n, 2n], DOS))), [
      "0.0000",
      "3.3300",
      "6.6700",
    ]);
  });
  it("un monto negativo se reparte igual, con su signo", () => {
    assert.deepEqual(textos(valor(repartir(d("-100.0000"), [1n, 1n, 1n], DOS))), [
      "-33.3400",
      "-33.3300",
      "-33.3300",
    ]);
  });
  it("un monto que la moneda no puede cobrar no se reparte", () => {
    assert.deepEqual(repartir(d("10.0050"), [1n, 1n], DOS), {
      ok: false,
      error: "fraccion_no_representable",
    });
  });
  it("no mezcla monedas", () => {
    assert.deepEqual(repartir(d("10.0000"), [1n, 1n], OTRA), {
      ok: false,
      error: "monedas_distintas",
    });
  });
  it("sin partes, con un peso negativo o con todos en cero no hay reparto", () => {
    for (const pesos of [[], [0n, 0n], [-1n, 2n]]) {
      assert.deepEqual(repartir(d("10.0000"), pesos, DOS), { ok: false, error: "pesos_invalidos" });
    }
  });
  it("un peso que no es un entero exacto lanza: es un error de quien programa", () => {
    assert.throws(() => repartir(d("10.0000"), [1 as unknown as bigint], DOS), TypeError);
  });
  it("un arreglo de pesos con huecos lanza con su motivo, no a mitad del reparto", () => {
    // biome-ignore lint/suspicious/noSparseArray: el hueco es justamente lo que se prueba.
    const conHueco = [1n, , 1n] as unknown as bigint[];
    assert.throws(() => repartir(d("0.0100"), conHueco, DOS), TypeError, /enteros exactos/);
    assert.throws(() => repartir(d("0.0200"), conHueco, DOS), TypeError, /enteros exactos/);
  });
  it("en diez mil casos, las partes suman el total y ninguna se aleja un céntimo de lo justo", () => {
    const r = azar(20261205);
    for (let i = 0; i < 10_000; i++) {
      const soles = Math.floor(r() * 100_000_000);
      const texto = `${r() < 0.2 ? "-" : ""}${Math.floor(soles / 100)}.${(soles % 100).toString().padStart(2, "0")}00`;
      const total = d(texto === "-0.0000" ? "0.0000" : texto);
      const pesos = Array.from({ length: 1 + Math.floor(r() * 7) }, () =>
        BigInt(Math.floor(r() * 50)),
      );
      if (!pesos.some((p) => p !== 0n)) pesos[0] = 1n;
      const partes = valor(repartir(total, pesos, DOS));
      assert.equal(partes.length, pesos.length);
      assert.isTrue(esIgual(valor(sumarTodos(DOS, partes)), total), texto);
      const suma = pesos.reduce((a, b) => a + b, 0n);
      partes.forEach((parte, j) => {
        valor(dineroEnSuMoneda(parte, DOS)); // cada parte se puede cobrar
        // |parte × suma − total × peso| < un céntimo × suma, en diezmilésimas.
        const enE4 = (x: Dinero) => BigInt(dineroATexto(x).replace(".", ""));
        const diferencia = enE4(parte) * suma - enE4(total) * (pesos[j] ?? 0n);
        assert.isTrue((diferencia < 0n ? -diferencia : diferencia) < 100n * suma, texto);
      });
    }
  });
});

describe("RNF-INT-03: las sumas cuadran al céntimo", () => {
  it("mil ventas de diez céntimos suman cien soles exactos", () => {
    const ventas = Array.from({ length: 1000 }, () => d("0.1000"));
    assert.equal(dineroATexto(valor(sumarTodos(DOS, ventas))), "100.0000");
  });
  it("sin nada que sumar, da cero en su moneda", () => {
    assert.isTrue(esIgual(valor(sumarTodos(DOS, [])), cero(DOS)));
  });
  it("no mezcla monedas", () => {
    assert.deepEqual(sumarTodos(DOS, [d("1.0000"), d("1.0000", "USD")]), {
      ok: false,
      error: "monedas_distintas",
    });
    assert.deepEqual(sumarTodos(OTRA, [d("1.0000")]), { ok: false, error: "monedas_distintas" });
  });
  it("un total que no cabe es un error", () => {
    assert.deepEqual(sumarTodos(DOS, [d("922337203685477.5807"), d("0.0001")]), {
      ok: false,
      error: "fuera_de_rango",
    });
  });
  it("da lo mismo que sumar de a dos, en mil listas al azar", () => {
    const r = azar(20261206);
    for (let i = 0; i < 1000; i++) {
      const lista = Array.from({ length: Math.floor(r() * 30) }, () => {
        const e4 = Math.floor(r() * 100_000_000);
        return d(`${Math.floor(e4 / 10_000)}.${(e4 % 10_000).toString().padStart(4, "0")}`);
      });
      const deADos = lista.reduce((a, b) => valor(sumar(a, b)), cero(DOS));
      assert.isTrue(esIgual(valor(sumarTodos(DOS, lista)), deADos));
    }
  });
});
