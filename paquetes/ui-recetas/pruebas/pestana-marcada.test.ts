// El menú siempre marca dónde está la persona, también en el celular (EX-26).
// En la barra de abajo hay siempre una pestaña marcada, y solo una: la de la
// fila o la de su grupo; «Más» si ni la fila ni su grupo tienen pestaña; y, en
// una pantalla sin fila, la cuenta si la barra la tiene, o «Más» si no.
import { assert, describe, it } from "vitest";
import {
  type BarraDeAbajo,
  type FilaDelMenu,
  type PestanaDeLaBarra,
  pestanaMarcada,
  pestanasDeLaBarra,
} from "../publico.ts";

// El menú de una tienda de ropa, como el de la maqueta: algunas filas van en un grupo.
const FILAS: readonly FilaDelMenu[] = [
  { codigo: "inicio" },
  { codigo: "vender", grupo: "ventas" },
  { codigo: "historial", grupo: "ventas" },
  { codigo: "compras" },
  { codigo: "productos" },
  { codigo: "stock", grupo: "inventario" },
  { codigo: "traslados", grupo: "inventario" },
  { codigo: "reportes" },
  { codigo: "ajustes" },
  { codigo: "ayuda" },
];
const PESTANAS = ["inicio", "ventas", "compras", "productos"];
const barra = (conCuenta: boolean, pestanas: readonly string[] = PESTANAS): BarraDeAbajo => ({
  pestanas,
  conCuenta,
});

/** Una pantalla que no es de ninguna fila: la cuenta, elegir negocio. */
const SIN_FILA = null;
/** Cada lugar donde puede estar la persona: cada fila, una pantalla sin fila y un código que no existe. */
const LUGARES: readonly (string | null)[] = [...FILAS.map((f) => f.codigo), SIN_FILA, "no-existe"];

type Dibujar = typeof pestanasDeLaBarra;

/** Los lugares donde la barra no tiene una pestaña marcada, y solo una. Sin nada, la regla se cumple. */
function faltas(dibujar: Dibujar, filas: readonly FilaDelMenu[], barras: readonly BarraDeAbajo[]) {
  const lista: string[] = [];
  for (const unaBarra of barras) {
    for (const aqui of [...filas.map((f) => f.codigo), SIN_FILA, "no-existe"]) {
      const marcadas = dibujar(unaBarra, filas, aqui).filter((p) => p.marcada).length;
      if (marcadas !== 1) {
        lista.push(
          `${aqui ?? "sin fila"}, ${unaBarra.conCuenta ? "con" : "sin"} cuenta: ${marcadas}`,
        );
      }
    }
  }
  return lista;
}

/** Un caso de control: la misma barra, sin la marca de una de sus pestañas. */
const sinLaMarcaDe =
  (cual: PestanaDeLaBarra["cual"]): Dibujar =>
  (unaBarra, filas, aqui) =>
    pestanasDeLaBarra(unaBarra, filas, aqui).map((p) =>
      p.cual === cual ? { ...p, marcada: false } : p,
    );

const marcada = (conCuenta: boolean, aqui: string | null, pestanas?: readonly string[]) => {
  const [una, ...otras] = pestanasDeLaBarra(barra(conCuenta, pestanas), FILAS, aqui).filter(
    (p) => p.marcada,
  );
  assert.lengthOf(otras, 0);
  return una?.cual === "pestana" ? una.codigo : una?.cual;
};

describe("EX-26: la barra de abajo siempre marca dónde está la persona", () => {
  it("EX-26: siempre hay una pestaña marcada, y solo una, con la cuenta en la barra y sin ella", () => {
    assert.deepStrictEqual(faltas(pestanasDeLaBarra, FILAS, [barra(true), barra(false)]), []);
    // También con un menú corto, que entra entero en la barra, y con una barra sin pestañas.
    const corto: readonly FilaDelMenu[] = [{ codigo: "inicio" }, { codigo: "ventas" }];
    const delCorto = [
      { pestanas: ["inicio", "ventas"], conCuenta: true },
      { pestanas: ["inicio", "ventas"], conCuenta: false },
      { pestanas: [], conCuenta: true },
      { pestanas: [], conCuenta: false },
    ];
    assert.deepStrictEqual(faltas(pestanasDeLaBarra, corto, delCorto), []);
  });

  it("EX-26: un control que quita la marca de «Más» hace fallar la regla", () => {
    const lista = faltas(sinLaMarcaDe("mas"), FILAS, [barra(true), barra(false)]);
    // Traslados es de un grupo sin pestaña: sin la marca de «Más» no queda ninguna.
    assert.include(lista, "traslados, con cuenta: 0");
    assert.include(lista, "ajustes, sin cuenta: 0");
  });

  it("EX-26: un control que quita la marca de la cuenta en una pantalla sin fila hace fallar la regla", () => {
    const lista = faltas(sinLaMarcaDe("cuenta"), FILAS, [barra(true), barra(false)]);
    assert.deepStrictEqual(lista, ["sin fila, con cuenta: 0", "no-existe, con cuenta: 0"]);
  });

  it("EX-26: marca la pestaña de la fila, o la de su grupo", () => {
    for (const conCuenta of [true, false]) {
      assert.strictEqual(marcada(conCuenta, "inicio"), "inicio");
      assert.strictEqual(marcada(conCuenta, "compras"), "compras");
      // Vender e Historial no tienen pestaña propia: marcan la de su grupo.
      assert.strictEqual(marcada(conCuenta, "vender"), "ventas");
      assert.strictEqual(marcada(conCuenta, "historial"), "ventas");
    }
  });

  it("EX-26: una fila o un grupo sin pestaña marcan «Más»", () => {
    for (const conCuenta of [true, false]) {
      assert.strictEqual(marcada(conCuenta, "traslados"), "mas");
      assert.strictEqual(marcada(conCuenta, "reportes"), "mas");
      // Ajustes y Ayuda, cuando no caben en la barra.
      assert.strictEqual(marcada(conCuenta, "ajustes"), "mas");
      assert.strictEqual(marcada(conCuenta, "ayuda"), "mas");
    }
    // Cuando Ajustes sí tiene su pestaña, marca la suya.
    assert.strictEqual(marcada(true, "ajustes", ["inicio", "ventas", "ajustes"]), "ajustes");
  });

  it("EX-26: una pantalla sin fila marca la cuenta si la barra la tiene, y «Más» si no", () => {
    assert.strictEqual(marcada(true, SIN_FILA), "cuenta");
    assert.strictEqual(marcada(false, SIN_FILA), "mas");
    // Un código que no es de ninguna fila es una pantalla sin fila.
    assert.strictEqual(marcada(true, "no-existe"), "cuenta");
    assert.strictEqual(marcada(false, "no-existe"), "mas");
    assert.deepStrictEqual(pestanaMarcada(barra(true), FILAS, SIN_FILA), { cual: "cuenta" });
    assert.deepStrictEqual(pestanaMarcada(barra(false), FILAS, SIN_FILA), { cual: "mas" });
  });

  it("EX-26: la barra lleva sus pestañas en su orden, «Más» solo si hace falta, y la cuenta al final", () => {
    const cuales = (dibujadas: readonly PestanaDeLaBarra[]) =>
      dibujadas.map((p) => (p.cual === "pestana" ? p.codigo : p.cual));
    assert.deepStrictEqual(cuales(pestanasDeLaBarra(barra(true), FILAS, "inicio")), [
      ...PESTANAS,
      "mas",
      "cuenta",
    ]);
    assert.deepStrictEqual(cuales(pestanasDeLaBarra(barra(false), FILAS, "inicio")), [
      ...PESTANAS,
      "mas",
    ]);
    // Un menú que entra entero no lleva «Más»...
    const corto: readonly FilaDelMenu[] = [{ codigo: "inicio" }, { codigo: "ventas" }];
    const entero = { pestanas: ["inicio", "ventas"], conCuenta: true };
    assert.deepStrictEqual(cuales(pestanasDeLaBarra(entero, corto, "ventas")), [
      "inicio",
      "ventas",
      "cuenta",
    ]);
    // ...salvo que sea lo único que puede quedar marcado: sin cuenta, en una pantalla sin fila.
    const sinCuenta = { pestanas: ["inicio", "ventas"], conCuenta: false };
    assert.deepStrictEqual(cuales(pestanasDeLaBarra(sinCuenta, corto, "ventas")), [
      "inicio",
      "ventas",
    ]);
    assert.deepStrictEqual(cuales(pestanasDeLaBarra(sinCuenta, corto, SIN_FILA)), [
      "inicio",
      "ventas",
      "mas",
    ]);
  });

  it("EX-26: una pestaña repetida se dibuja una sola vez", () => {
    const repetida = { pestanas: ["inicio", "ventas", "inicio"], conCuenta: true };
    for (const aqui of LUGARES) {
      const dibujadas = pestanasDeLaBarra(repetida, FILAS, aqui);
      assert.lengthOf(
        dibujadas.filter((p) => p.cual === "pestana" && p.codigo === "inicio"),
        1,
      );
      assert.lengthOf(
        dibujadas.filter((p) => p.marcada),
        1,
        String(aqui),
      );
    }
  });
});
