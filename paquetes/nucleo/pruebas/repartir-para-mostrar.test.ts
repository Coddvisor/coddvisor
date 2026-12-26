// Las filas de una tabla se muestran redondeadas de modo que sumen el total que
// se ve («El tema y los primeros componentes de la app», decisión 6): un lote de
// S/ 100.00 en tres prendas se ve 33.34 + 33.33 + 33.33, nunca 99.99. Solo es
// para mostrar: lo guardado no cambia.
import { assert, describe, it } from "vitest";
import {
  type Dinero,
  dineroATexto,
  dineroDesdeTexto,
  dineroEnSuMoneda,
  type FilaParaRepartir,
  MODOS_DE_REDONDEO,
  type ModoDeRedondeo,
  type Moneda,
  monedaDesdeCatalogo,
  partesParaMostrar,
  type Result,
  repartirParaMostrar,
  sumarTodos,
} from "../publico.ts";

const valor = <T>(r: Result<T, unknown>): T => {
  if (!r.ok) assert.fail(String(r.error));
  return r.value;
};
const moneda = (codigo: string, decimales: number): Moneda =>
  valor(monedaDesdeCatalogo(codigo, decimales));
const PEN = moneda("PEN", 2);
const d = (texto: string, codigo = "PEN"): Dinero => valor(dineroDesdeTexto(codigo, texto));
const e4 = (x: Dinero): bigint => BigInt(dineroATexto(x).replace(".", ""));
const deE4 = (n: bigint, codigo = "PEN"): Dinero => {
  const cifras = (n < 0n ? -n : n).toString().padStart(5, "0");
  return d(`${n < 0n ? "-" : ""}${cifras.slice(0, -4)}.${cifras.slice(-4)}`, codigo);
};
const fila = (texto: string, anulada = false): FilaParaRepartir => ({ importe: d(texto), anulada });
const total = (m: Moneda, filas: readonly FilaParaRepartir[]): Dinero =>
  valor(
    sumarTodos(
      m,
      filas.filter((f) => f.anulada !== true).map((f) => f.importe),
    ),
  );

/** Cómo se ve cada fila, en su moneda y exacta: «33.34». Falla si no se puede escribir exacta. */
const vistas = (filas: readonly Dinero[], m: Moneda = PEN): string[] =>
  filas.map((f) => valor(dineroEnSuMoneda(f, m)));

/** Lo que da redondear un importe solo, con el modo: lo que hace hoy el formateador. */
function solo(monto: Dinero, m: Moneda, modo: ModoDeRedondeo): string {
  const p = valor(partesParaMostrar(monto, m, modo));
  return `${p.negativo ? "-" : ""}${p.enteros}${p.fraccion === "" ? "" : `.${p.fraccion}`}`;
}

/** Números al azar que se repiten con la misma semilla (mulberry32). */
function azar(semilla: number): () => number {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("EX-29: las filas de una tabla se ven de modo que sumen el total que se ve", () => {
  it("EX-29: S/ 100.00 en tres se ve 33.34 + 33.33 + 33.33", () => {
    // El lote repartido a cuatro decimales, como se guarda.
    const guardadas = [fila("33.3334"), fila("33.3333"), fila("33.3333")];
    const r = valor(repartirParaMostrar(guardadas, d("100.0000"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(r.filas), ["33.34", "33.33", "33.33"]);
    assert.strictEqual(valor(dineroEnSuMoneda(r.total, PEN)), "100.00");

    // Tres filas iguales: redondeadas una por una se verían 99.99.
    const iguales = [fila("33.3333"), fila("33.3333"), fila("33.3333")];
    const s = valor(repartirParaMostrar(iguales, d("99.9999"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(s.filas), ["33.34", "33.33", "33.33"]);
    assert.strictEqual(valor(dineroEnSuMoneda(s.total, PEN)), "100.00");
  });

  it("EX-29: lo guardado no cambia", () => {
    const guardadas = [fila("33.3334"), fila("33.3333"), fila("33.3333")];
    const antes = guardadas.map((f) => dineroATexto(f.importe));
    valor(repartirParaMostrar(guardadas, d("100.0000"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(
      guardadas.map((f) => dineroATexto(f.importe)),
      antes,
    );
  });

  it("EX-29: la unidad que falta va a la fila que más cerca estaba de recibirla, y entre iguales, a la primera", () => {
    // 10.0040 + 10.0049 + 10.0011 = 30.0100: una por una se verían 30.00.
    const filas = [fila("10.0040"), fila("10.0049"), fila("10.0011")];
    const r = valor(repartirParaMostrar(filas, total(PEN, filas), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(r.filas), ["10.00", "10.01", "10.00"]);
    assert.strictEqual(valor(dineroEnSuMoneda(r.total, PEN)), "30.01");
  });

  it("EX-29: la unidad que sobra sale de la fila que más había subido, y entre iguales, de la primera", () => {
    // 0.0050 + 0.0050 = 0.0100: lejos del cero, una por una se verían 0.01 + 0.01.
    const filas = [fila("0.0050"), fila("0.0050")];
    const lejos = valor(repartirParaMostrar(filas, d("0.0100"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(lejos.filas), ["0.00", "0.01"]);
    // Al par, una por una se verían 0.00 + 0.00.
    const alPar = valor(repartirParaMostrar(filas, d("0.0100"), PEN, "mitad-al-par"));
    assert.deepStrictEqual(vistas(alPar.filas), ["0.01", "0.00"]);
    assert.strictEqual(valor(dineroEnSuMoneda(alPar.total, PEN)), "0.01");
  });

  it("EX-29: una devolución se reparte igual, con su signo", () => {
    const filas = [fila("-33.3333"), fila("-33.3333"), fila("-33.3333")];
    const r = valor(repartirParaMostrar(filas, d("-99.9999"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(r.filas), ["-33.34", "-33.33", "-33.33"]);
    assert.strictEqual(valor(dineroEnSuMoneda(r.total, PEN)), "-100.00");
  });

  it("EX-29: una fila que ya es exacta se ve como es", () => {
    const filas = [fila("50.0000"), fila("25.0050"), fila("24.9950")];
    const r = valor(repartirParaMostrar(filas, d("100.0000"), PEN, "mitad-lejos-del-cero"));
    assert.strictEqual(vistas(r.filas)[0], "50.00");
    assert.strictEqual(valor(dineroEnSuMoneda(r.total, PEN)), "100.00");
  });

  it("EX-29: lo anulado se ve con su propio redondeo y el total no lo cuenta", () => {
    const filas = [fila("33.3333"), fila("50.0050", true), fila("33.3333"), fila("33.3333")];
    const r = valor(repartirParaMostrar(filas, d("99.9999"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(r.filas), ["33.34", "50.01", "33.33", "33.33"]);
    assert.strictEqual(valor(dineroEnSuMoneda(r.total, PEN)), "100.00");
    // Contando lo anulado, el total ya no sale de las filas.
    const conLoAnulado = repartirParaMostrar(filas, d("150.0049"), PEN, "mitad-lejos-del-cero");
    assert.deepStrictEqual(conLoAnulado, { ok: false, error: "total_no_sale_de_las_filas" });
  });

  it("EX-29: un total que no sale de las filas es un error con nombre, nunca un arreglo callado", () => {
    const filas = [fila("33.3333"), fila("33.3333"), fila("33.3333")];
    for (const malo of ["100.0000", "100.0200", "99.9998", "0.0000", "-99.9999"]) {
      assert.deepStrictEqual(
        repartirParaMostrar(filas, d(malo), PEN, "mitad-lejos-del-cero"),
        { ok: false, error: "total_no_sale_de_las_filas" },
        malo,
      );
    }
    // Sin filas, el único total que sale es cero.
    assert.deepStrictEqual(repartirParaMostrar([], d("1.0000"), PEN, "mitad-lejos-del-cero"), {
      ok: false,
      error: "total_no_sale_de_las_filas",
    });
    const vacia = valor(repartirParaMostrar([], d("0.0000"), PEN, "mitad-lejos-del-cero"));
    assert.deepStrictEqual(vistas(vacia.filas), []);
    assert.strictEqual(valor(dineroEnSuMoneda(vacia.total, PEN)), "0.00");
  });

  it("EX-29: las monedas no se mezclan, tampoco en una fila anulada", () => {
    const enDolares = { importe: d("1.0000", "USD"), anulada: true };
    assert.deepStrictEqual(
      repartirParaMostrar([fila("1.0000"), enDolares], d("1.0000"), PEN, "mitad-lejos-del-cero"),
      { ok: false, error: "monedas_distintas" },
    );
    assert.deepStrictEqual(
      repartirParaMostrar([fila("1.0000")], d("1.0000", "USD"), PEN, "mitad-lejos-del-cero"),
      { ok: false, error: "monedas_distintas" },
    );
  });

  it("EX-29: un modo que no es de la lista o una fila que no es una fila se lanza, como error de quien programa", () => {
    assert.throws(() =>
      repartirParaMostrar([fila("1.0000")], d("1.0000"), PEN, "hacia-abajo" as ModoDeRedondeo),
    );
    assert.throws(() =>
      repartirParaMostrar(
        [{ importe: 1 as unknown as Dinero }],
        d("1.0000"),
        PEN,
        "mitad-lejos-del-cero",
      ),
    );
    assert.throws(() =>
      repartirParaMostrar(
        [{ importe: d("1.0000"), anulada: "no" as unknown as boolean }],
        d("1.0000"),
        PEN,
        "mitad-lejos-del-cero",
      ),
    );
  });

  it("PL-04: mil repartos al azar, con 0, 2 y 4 decimales, los tres modos, negativos y signos mezclados: las filas suman el total que se ve y ninguna se aleja una unidad de su importe", () => {
    const siguiente = azar(20261226);
    const entero = (hasta: number): number => Math.floor(siguiente() * hasta);
    const signos = ["positivos", "negativos", "mezclados"] as const;
    for (let caso = 0; caso < 1000; caso++) {
      const decimales = [0, 2, 4][caso % 3] ?? 2;
      const modo = MODOS_DE_REDONDEO[Math.floor(caso / 3) % MODOS_DE_REDONDEO.length];
      if (modo === undefined) assert.fail("falta el modo");
      const signo = signos[Math.floor(caso / 9) % signos.length];
      const m = moneda("PEN", decimales);
      const unidad = 10n ** BigInt(4 - decimales);

      const filas: FilaParaRepartir[] = [];
      const cuantas = 1 + entero(12);
      for (let i = 0; i < cuantas; i++) {
        // Hasta mil enteros con cuatro decimales; una de cada cinco cae justo en la mitad.
        let n = BigInt(entero(10_000_000));
        if (entero(5) === 0) n = (n / unidad) * unidad + unidad / 2n;
        const negativa = signo === "negativos" || (signo === "mezclados" && entero(2) === 0);
        filas.push({ importe: deE4(negativa ? -n : n), anulada: entero(6) === 0 });
      }
      const exacto = total(m, filas);
      const pista = `caso ${caso}: ${decimales} decimales, ${modo}, ${signo}`;

      const r = repartirParaMostrar(filas, exacto, m, modo);
      if (!r.ok) assert.fail(`${pista}: ${r.error}`);
      assert.strictEqual(r.value.filas.length, filas.length, pista);

      // El total que se ve es el que da redondear el total exacto, solo.
      assert.strictEqual(valor(dineroEnSuMoneda(r.value.total, m)), solo(exacto, m, modo), pista);

      let suma = 0n;
      r.value.filas.forEach((vista, i) => {
        const guardada = filas[i];
        if (guardada === undefined) assert.fail(pista);
        // Cada fila se puede escribir exacta en su moneda.
        assert.strictEqual(e4(vista) % unidad, 0n, pista);
        if (guardada.anulada === true) {
          // Lo anulado, con su propio redondeo.
          assert.strictEqual(
            valor(dineroEnSuMoneda(vista, m)),
            solo(guardada.importe, m, modo),
            pista,
          );
          return;
        }
        suma += e4(vista);
        const lejos = e4(vista) - e4(guardada.importe);
        assert.isTrue((lejos < 0n ? -lejos : lejos) < unidad, `${pista}, fila ${i}`);
      });
      assert.strictEqual(suma, e4(r.value.total), pista);
    }
  });
});
