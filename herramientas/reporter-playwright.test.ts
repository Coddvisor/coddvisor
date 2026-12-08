// El reporter de Playwright deja sus resultados con la misma forma que el de
// Vitest, y solo una prueba que pasó queda como pasada.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FullConfig, Suite, TestCase } from "@playwright/test/reporter";
import { afterEach, assert, describe, it } from "vitest";
import ReporterPlaywright, { archivoDeResultados } from "./reporter-playwright.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "aplicaciones", "de-prueba-del-reporter");
const configuracion = join(carpeta, "playwright.config.ts");
const archivo = archivoDeResultados(configuracion);

const prueba = (titulo: string, status: string | undefined, esperado = "passed"): TestCase =>
  ({
    location: { file: join(raiz, "aplicaciones", "de-prueba-del-reporter", "a.e2e.ts") },
    titlePath: () => ["", "chromium", "a.e2e.ts", titulo],
    results: status ? [{ status }] : [],
    expectedStatus: esperado,
  }) as unknown as TestCase;

// La carpeta es de mentira: se borra entera, para no dejar una aplicación vacía.
afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

describe("reporter-playwright", () => {
  it("se llama como la carpeta de la configuración, con -e2e", () => {
    assert.match(archivo, /\.resultados[/\\]aplicaciones-de-prueba-del-reporter-e2e\.json$/);
  });

  it("queda dentro de la carpeta de la configuración, donde la memoria de Turbo la guarda", () => {
    assert.strictEqual(
      archivo,
      join(carpeta, ".resultados", "aplicaciones-de-prueba-del-reporter-e2e.json"),
    );
  });

  it("escribe cada prueba con su ruta, su nombre completo y cómo terminó", () => {
    const r = new ReporterPlaywright();
    const suite = {
      allTests: () => [
        prueba("RF-TAL-19: pasa", "passed"),
        prueba("RF-TAL-01: falla", "failed"),
        prueba("RF-TAL-01: se pasa de tiempo", "timedOut"),
        prueba("RF-TAL-01: saltada", "skipped"),
        prueba("RF-TAL-01: no corrió", undefined),
        prueba("RF-TAL-01: se espera que falle", "passed", "failed"),
      ],
    } as unknown as Suite;
    r.onBegin({ configFile: configuracion, rootDir: raiz } as FullConfig, suite);
    r.onEnd();
    const { pruebas } = JSON.parse(readFileSync(archivo, "utf8")) as {
      pruebas: { ruta: string; nombre: string; estado: string; seEsperaQueFalle: boolean }[];
    };
    assert.deepStrictEqual(
      pruebas.map((p) => [p.nombre, p.estado, p.seEsperaQueFalle]),
      [
        ["chromium a.e2e.ts RF-TAL-19: pasa", "passed", false],
        ["chromium a.e2e.ts RF-TAL-01: falla", "failed", false],
        ["chromium a.e2e.ts RF-TAL-01: se pasa de tiempo", "failed", false],
        ["chromium a.e2e.ts RF-TAL-01: saltada", "skipped", false],
        ["chromium a.e2e.ts RF-TAL-01: no corrió", "skipped", false],
        ["chromium a.e2e.ts RF-TAL-01: se espera que falle", "passed", true],
      ],
    );
    assert.strictEqual(pruebas[0]?.ruta, "aplicaciones/de-prueba-del-reporter/a.e2e.ts");
  });

  it("borra lo que otro escribió mientras corrían y frena", () => {
    const r = new ReporterPlaywright();
    r.onBegin(
      { configFile: configuracion, rootDir: raiz } as FullConfig,
      {
        allTests: () => [],
      } as unknown as Suite,
    );
    r.onEnd();
    assert.throws(() => r.onEnd(), /ya existía/);
    assert.isFalse(existsSync(archivo));
  });
});
