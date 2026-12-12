// El reporter de jest-expo (la app del teléfono) deja sus resultados con la
// misma forma y en el mismo lugar que el de Vitest, y solo una prueba que pasó
// queda como pasada.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, assert, describe, it } from "vitest";
import { archivoDeResultados } from "./pruebas-corridas.ts";
import ReporterJest, { type ResultadosDeJest } from "./reporter-jest.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "aplicaciones", "de-prueba-del-reporter-jest");
const archivo = archivoDeResultados(carpeta);

const corrida = (
  pruebas: ReadonlyArray<{ titulo: string; status: string; failing?: boolean }>,
): ResultadosDeJest => ({
  testResults: [
    {
      testFilePath: join(carpeta, "src", "muestra.test.tsx"),
      testResults: pruebas.map(({ titulo, status, failing }) => ({
        fullName: `la muestra ${titulo}`,
        status,
        ...(failing === undefined ? {} : { failing }),
      })),
    },
  ],
});

// La carpeta es de mentira: se borra entera, para no dejar una aplicación vacía.
afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

describe("RNF-PRO-08: reporter-jest", () => {
  it("RNF-PRO-08: el reporter de jest deja el mismo archivo que el de Vitest", () => {
    const r = new ReporterJest({ rootDir: carpeta });
    r.onRunStart();
    r.onRunComplete(
      new Set(),
      corrida([
        { titulo: "pasa", status: "passed" },
        { titulo: "saltada", status: "skipped" },
        { titulo: "falla", status: "failed" },
      ]),
    );
    const { pruebas } = JSON.parse(readFileSync(archivo, "utf8")) as {
      pruebas: { ruta: string; nombre: string; estado: string; seEsperaQueFalle: boolean }[];
    };
    assert.deepStrictEqual(pruebas, [
      {
        ruta: "aplicaciones/de-prueba-del-reporter-jest/src/muestra.test.tsx",
        nombre: "la muestra pasa",
        estado: "passed",
        seEsperaQueFalle: false,
      },
      {
        ruta: "aplicaciones/de-prueba-del-reporter-jest/src/muestra.test.tsx",
        nombre: "la muestra saltada",
        estado: "skipped",
        seEsperaQueFalle: false,
      },
      {
        ruta: "aplicaciones/de-prueba-del-reporter-jest/src/muestra.test.tsx",
        nombre: "la muestra falla",
        estado: "failed",
        seEsperaQueFalle: false,
      },
    ]);
  });

  it("RNF-PRO-08: pendiente, por hacer o desactivada queda como saltada, y test.failing se espera que falle", () => {
    const r = new ReporterJest({ rootDir: carpeta });
    r.onRunStart();
    r.onRunComplete(
      new Set(),
      corrida([
        { titulo: "pendiente", status: "pending" },
        { titulo: "por hacer", status: "todo" },
        { titulo: "desactivada", status: "disabled" },
        { titulo: "se espera que falle", status: "passed", failing: true },
      ]),
    );
    const { pruebas } = JSON.parse(readFileSync(archivo, "utf8")) as {
      pruebas: { estado: string; seEsperaQueFalle: boolean }[];
    };
    assert.deepStrictEqual(
      pruebas.map((p) => [p.estado, p.seEsperaQueFalle]),
      [
        ["skipped", false],
        ["skipped", false],
        ["skipped", false],
        ["passed", true],
      ],
    );
  });

  it("RNF-PRO-08: borra su archivo al empezar", () => {
    const r = new ReporterJest({ rootDir: carpeta });
    r.onRunStart();
    r.onRunComplete(new Set(), corrida([{ titulo: "pasa", status: "passed" }]));
    assert.isTrue(existsSync(archivo));
    new ReporterJest({ rootDir: carpeta }).onRunStart();
    assert.isFalse(existsSync(archivo));
  });

  it("RNF-PRO-08: borra lo que otro escribió mientras corrían y frena", () => {
    const r = new ReporterJest({ rootDir: carpeta });
    r.onRunStart();
    r.onRunComplete(new Set(), corrida([]));
    assert.throws(() => r.onRunComplete(new Set(), corrida([])), /ya existía/);
    assert.isFalse(existsSync(archivo));
  });
});
