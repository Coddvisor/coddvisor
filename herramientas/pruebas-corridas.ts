// Deja en .resultados/ lo que corrió Vitest: el nombre completo de cada prueba,
// cómo terminó y si se esperaba que fallara. Lo lee el informe por ola
// (requerimientos.mjs), y así solo cuenta una prueba que corrió y pasó: una
// comentada, saltada, pendiente o en una carpeta que nadie corre no llega aquí
// como pasada.
//
// Promete: al terminar cada corrida, escribe .resultados/<carpeta>.json en la
// raíz del repositorio, con { pruebas: [{ ruta, nombre, estado, seEsperaQueFalle }] }.
// <carpeta> es la carpeta desde donde corrió Vitest («raiz» para la raíz), para
// que cada paquete deje su propio archivo. Lo borra al empezar cada corrida y lo
// escribe solo si nadie lo escribió entretanto: si una prueba lo escribió, lo
// borra y la corrida falla. Asume: se registra en la configuración de Vitest de quien corre
// las pruebas (vitest.config.mjs).

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Reporter, TestModule, Vitest } from "vitest/node";

const raiz = fileURLToPath(new URL("../", import.meta.url));

export default class PruebasCorridas implements Reporter {
  private archivo = join(raiz, ".resultados", "raiz.json");

  onInit(vitest: Vitest): void {
    const nombre = relative(raiz, vitest.config.root).split(sep).join("-") || "raiz";
    this.archivo = join(raiz, ".resultados", `${nombre}.json`);
  }

  onTestRunStart(): void {
    rmSync(this.archivo, { force: true });
  }

  onTestRunEnd(modulos: ReadonlyArray<TestModule>): void {
    const pruebas = modulos.flatMap((modulo) =>
      [...modulo.children.allTests()].map((prueba) => ({
        ruta: relative(raiz, prueba.module.moduleId),
        nombre: prueba.fullName,
        estado: prueba.result().state,
        seEsperaQueFalle: prueba.options.fails === true,
      })),
    );
    mkdirSync(dirname(this.archivo), { recursive: true });
    try {
      writeFileSync(this.archivo, `${JSON.stringify({ pruebas }, null, 2)}\n`, { flag: "wx" });
    } catch (error) {
      // Lo que escribió otro no se queda: el informe por ola no lo debe creer.
      rmSync(this.archivo, { force: true });
      throw new Error(
        `${relative(raiz, this.archivo)} ya existía al terminar las pruebas: algo lo escribió mientras corrían. Solo lo escribe herramientas/pruebas-corridas.ts.`,
        { cause: error },
      );
    }
  }
}
