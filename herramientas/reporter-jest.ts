// Deja en .resultados/ lo que corrió jest-expo (las pruebas de la app del
// teléfono), igual que pruebas-corridas.ts para Vitest: el nombre completo de
// cada prueba, cómo terminó y si se esperaba que fallara. Lo lee el informe por
// ola (requerimientos.mjs): solo cuenta una prueba que corrió y pasó.
//
// Promete: al terminar cada corrida, escribe <carpeta>/.resultados/<nombre>.json,
// con { pruebas: [{ ruta, nombre, estado, seEsperaQueFalle }] }. <carpeta> es el
// «rootDir» de la configuración de Jest, y <nombre>, el mismo que le pone
// pruebas-corridas.ts: su ruta con «-». Así la tarea «pruebas» de la app deja el
// archivo que el informe espera de cualquier paquete con esa tarea, y la memoria
// de Turbo lo guarda con sus pruebas (turbo.json). Los estados de Jest se dicen
// con las palabras de Vitest: «passed», «failed», y «skipped» para todo lo
// demás (saltada, pendiente, por hacer, desactivada). Lo borra al empezar cada
// corrida y lo escribe solo si nadie lo escribió entretanto: si otro lo
// escribió, lo borra y la corrida falla. Asume: se registra en «reporters» de la
// configuración de Jest de la app. No importa nada de Jest: recibe solo la parte
// de sus resultados que lee (ResultadosDeJest), así se prueba sin instalarlo.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivoDeResultados } from "./pruebas-corridas.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));

/** Lo que este reporter lee de los resultados que Jest le pasa al terminar. */
export interface ResultadosDeJest {
  readonly testResults: ReadonlyArray<{
    readonly testFilePath: string;
    readonly testResults: ReadonlyArray<{
      readonly fullName: string;
      readonly status: string;
      readonly failing?: boolean;
    }>;
  }>;
}

/** Cómo terminó una prueba, con las mismas palabras que usa Vitest. */
function estado(status: string): string {
  if (status === "passed" || status === "failed") return status;
  return "skipped";
}

export default class ReporterJest {
  private readonly archivo: string;

  constructor(configuracion: { readonly rootDir: string }) {
    this.archivo = archivoDeResultados(configuracion.rootDir);
  }

  onRunStart(): void {
    rmSync(this.archivo, { force: true });
  }

  onRunComplete(_contextos: unknown, resultados: ResultadosDeJest): void {
    const pruebas = resultados.testResults.flatMap((archivo) =>
      archivo.testResults.map((prueba) => ({
        ruta: relative(raiz, archivo.testFilePath),
        nombre: prueba.fullName,
        estado: estado(prueba.status),
        seEsperaQueFalle: prueba.failing === true,
      })),
    );
    mkdirSync(dirname(this.archivo), { recursive: true });
    try {
      writeFileSync(this.archivo, `${JSON.stringify({ pruebas }, null, 2)}\n`, { flag: "wx" });
    } catch (error) {
      // Lo que escribió otro no se queda: el informe por ola no lo debe creer.
      rmSync(this.archivo, { force: true });
      throw new Error(
        `${relative(raiz, this.archivo)} ya existía al terminar las pruebas: algo lo escribió mientras corrían. Solo lo escribe herramientas/reporter-jest.ts.`,
        { cause: error },
      );
    }
  }
}
