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
import { ARCHIVO_GENERADO, formatosDeLosPaises, juntarFormatos } from "./formatos-de-paises.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => JSON.parse(readFileSync(join(raiz, ruta), "utf8")) as unknown;

describe("EX-19: el formato del Perú, como dato", () => {
  it("EX-19: tiene la forma de un formato de país, con los valores del Perú", () => {
    const peru = leerFormatoDePais(leer("paquetes/paises/pe/formato.json"), "pe");
    assert.strictEqual(peru.separadorDeMiles, ",");
    assert.strictEqual(peru.separadorDecimal, ".");
    // Entre el símbolo y la cifra va un espacio de no cortar (U+00A0), como lo
    // escribe la web de hoy: «S/» no queda solo al final de una línea.
    assert.deepStrictEqual(peru.importe, {
      positivo: "{simbolo}\u00a0{numero}",
      negativo: "-{simbolo}\u00a0{numero}",
    });
    assert.strictEqual(peru.simbolos.PEN, "S/");
    assert.strictEqual(peru.simbolos.USD, "USD");
    assert.deepStrictEqual(peru.moneda, { codigo: "PEN", decimales: 2 });
    assert.deepStrictEqual(peru.fecha, { orden: ["dia", "mes", "anio"], separador: "/" });
    assert.strictEqual(peru.redondeo, "mitad-lejos-del-cero");
    // R36: con qué empieza el RUC de una empresa, para la vista previa de «Registre su negocio».
    assert.strictEqual(peru.prefijoDeEmpresa, "20");
  });

  it("FR-01, RF-TAL-07: un país que no dice con qué empieza el número de una empresa tampoco lo inventa", () => {
    const { prefijoDeEmpresa: _, ...sinDecirlo } = leer(
      "paquetes/paises/pe/formato.json",
    ) as Record<string, unknown>;
    assert.notProperty(leerFormatoDePais(sinDecirlo, "pe"), "prefijoDeEmpresa");
  });

  it("PL-04: un formato mal escrito frena, con el país en el error", () => {
    const bueno = leer("paquetes/paises/pe/formato.json") as Record<string, unknown>;
    for (const [campo, valor] of [
      ["separadorDeMiles", 1],
      ["separadorDecimal", ""],
      ["importe", { positivo: "{numero}", negativo: "-{simbolo} {numero}" }],
      ["simbolos", { soles: "S/" }],
      ["simbolos", {}],
      // R12, T64: la moneda en que paga el país tiene que tener su símbolo y sus decimales.
      ["moneda", { codigo: "CLP", decimales: 2 }],
      ["moneda", { codigo: "PEN", decimales: 2.5 }],
      ["moneda", "PEN"],
      // R36: se compara con las cifras que la persona escribe; con otra cosa, ninguna empresa lo sería.
      ["prefijoDeEmpresa", 20],
      ["prefijoDeEmpresa", ""],
      ["prefijoDeEmpresa", "RUC 20"],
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

describe("FR-01: lo generado de los países", () => {
  it("FR-01: lo generado es igual a su fuente, y Chile no está en el producto", () => {
    const fuente = juntarFormatos(formatosDeLosPaises(raiz));
    const enDisco = readFileSync(join(raiz, ARCHIVO_GENERADO), "utf8");
    assert.strictEqual(
      enDisco,
      fuente,
      `${ARCHIVO_GENERADO} no está al día: corra «node herramientas/formatos-de-paises.mjs»`,
    );
    const { paises } = JSON.parse(enDisco) as { paises: Record<string, unknown> };
    assert.include(Object.keys(paises), "PE");
    // Chile vive solo en las pruebas de textos: nunca en lo que llega a una dueña.
    assert.notInclude(Object.keys(paises), "CL");
  });

  it("PL-04: junta cada país por su código, en orden, y revisa cada formato", () => {
    const peru = readFileSync(join(raiz, "paquetes/paises/pe/formato.json"), "utf8");
    const junto = JSON.parse(
      juntarFormatos([
        { pais: "zz", texto: peru },
        { pais: "pe", texto: peru },
      ]),
    ) as { paises: Record<string, unknown> };
    assert.deepStrictEqual(Object.keys(junto.paises), ["PE", "ZZ"]);
    assert.throws(
      () => juntarFormatos([{ pais: "xx", texto: '{"redondeo":"truncar"}' }]),
      /formato del país «xx»/,
    );
  });
});
