// El formato de cada país como dato («La app arranca», decisión 2): cada país
// escribe en su paquete, en JSON, cómo se ve un importe y una fecha. El
// formateador de paquetes/textos lo lee como dato y nunca importa el paquete de
// un país (FR-01). Esta prueba vive en la raíz: así corre cuando cambia un país,
// aunque textos no cambie.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerFormatoDePais } from "../paquetes/textos/formato-de-pais.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => JSON.parse(readFileSync(join(raiz, ruta), "utf8")) as unknown;

describe("EX-19: el formato del Perú, como dato", () => {
  it("EX-19: tiene la forma de un formato de país, con los valores del Perú", () => {
    const peru = leerFormatoDePais(leer("paquetes/paises/pe/formato.json"), "pe");
    assert.strictEqual(peru.separadorDeMiles, ",");
    assert.strictEqual(peru.separadorDecimal, ".");
    assert.deepStrictEqual(peru.importe, {
      positivo: "{simbolo} {numero}",
      negativo: "-{simbolo} {numero}",
    });
    assert.strictEqual(peru.simbolos.PEN, "S/");
    assert.strictEqual(peru.simbolos.USD, "USD");
    assert.deepStrictEqual(peru.fecha, { orden: ["dia", "mes", "anio"], separador: "/" });
    assert.strictEqual(peru.redondeo, "mitad-lejos-del-cero");
  });

  it("PL-04: un formato mal escrito frena, con el país en el error", () => {
    const bueno = leer("paquetes/paises/pe/formato.json") as Record<string, unknown>;
    for (const [campo, valor] of [
      ["separadorDeMiles", 1],
      ["separadorDecimal", ""],
      ["importe", { positivo: "{numero}", negativo: "-{simbolo} {numero}" }],
      ["simbolos", { soles: "S/" }],
      ["simbolos", {}],
      ["fecha", { orden: ["dia", "mes"], separador: "/" }],
      ["fecha", { orden: ["dia", "dia", "anio"], separador: "/" }],
      ["redondeo", "truncar"],
    ] as const) {
      assert.throws(
        () => leerFormatoDePais({ ...bueno, [campo]: valor }, "pe"),
        /formato del país «pe»/,
        `${campo}: ${JSON.stringify(valor)}`,
      );
    }
    // Los mismos separadores de miles y decimal se confundirían al leer.
    assert.throws(
      () => leerFormatoDePais({ ...bueno, separadorDecimal: "," }, "pe"),
      /formato del país «pe»/,
    );
  });
});
