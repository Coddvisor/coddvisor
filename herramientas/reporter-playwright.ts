// Deja en .resultados/ lo que corrió Playwright, igual que
// pruebas-corridas.ts para Vitest: el nombre completo de cada prueba, cómo
// terminó y si se esperaba que fallara. Lo lee el informe por ola
// (requerimientos.mjs): solo cuenta una prueba de punta a punta que corrió y pasó.
//
// Promete: al terminar, escribe <carpeta>/.resultados/<nombre>-e2e.json, con
// { pruebas: [{ ruta, nombre, estado, seEsperaQueFalle }] }. <carpeta> es la de
// playwright.config.ts, y <nombre>, su ruta con «-» («aplicaciones-talento»):
// queda dentro de su paquete, donde la memoria de Turbo lo guarda (turbo.json).
// El nombre lleva «-e2e» para no chocar con el de Vitest de la misma carpeta, y
// para que cada tarea de Turbo guarde solo el suyo. Lo borra al empezar y lo
// escribe solo si nadie lo escribió entretanto. Si corre un trozo (--shard),
// escribe <nombre>-e2e.trozo-<n>.json, y e2e-en-trozos.ts los junta. Asume: se
// registra en «reporter» de playwright.config.ts.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { FullConfig, Reporter, Suite } from "@playwright/test/reporter";

const raiz = fileURLToPath(new URL("../", import.meta.url));

/** El nombre del archivo de resultados de una configuración de Playwright, o el de uno de sus trozos. */
export function archivoDeResultados(configuracion: string, trozo?: number): string {
  const carpeta = dirname(configuracion);
  const nombre = relative(raiz, carpeta).split(sep).join("-") || "raiz";
  return join(carpeta, ".resultados", `${nombre}-e2e${trozo ? `.trozo-${trozo}` : ""}.json`);
}

/** Cómo terminó una prueba, con las mismas palabras que usa Vitest. */
function estado(ultimo: string | undefined): string {
  if (ultimo === "passed") return "passed";
  if (ultimo === "skipped" || ultimo === undefined) return "skipped";
  return "failed";
}

export default class ReporterPlaywright implements Reporter {
  private archivo = "";
  private suite: Suite | undefined;

  onBegin(config: FullConfig, suite: Suite): void {
    this.archivo = archivoDeResultados(
      config.configFile ?? join(config.rootDir, "x"),
      config.shard?.current,
    );
    this.suite = suite;
    rmSync(this.archivo, { force: true });
  }

  onEnd(): void {
    const pruebas = (this.suite?.allTests() ?? []).map((prueba) => ({
      ruta: relative(raiz, prueba.location.file),
      nombre: prueba.titlePath().filter(Boolean).join(" "),
      estado: estado(prueba.results.at(-1)?.status),
      seEsperaQueFalle: prueba.expectedStatus === "failed",
    }));
    mkdirSync(dirname(this.archivo), { recursive: true });
    try {
      writeFileSync(this.archivo, `${JSON.stringify({ pruebas }, null, 2)}\n`, { flag: "wx" });
    } catch (error) {
      rmSync(this.archivo, { force: true });
      throw new Error(
        `${relative(raiz, this.archivo)} ya existía al terminar las pruebas: algo lo escribió mientras corrían. Solo lo escribe herramientas/reporter-playwright.ts.`,
        { cause: error },
      );
    }
  }

  printsToStdio(): boolean {
    return false;
  }
}
