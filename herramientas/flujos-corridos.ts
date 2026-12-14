// Deja en .resultados/ lo que corrió Maestro (los flujos de la app en un
// emulador o un simulador), con la misma forma que pruebas-corridas.ts para
// Vitest: el nombre completo de cada flujo, cómo terminó y si se esperaba que
// fallara. Lo lee el informe por ola (requerimientos.mjs): solo cuenta un flujo
// que corrió y pasó.
//
// Promete: lee los informes JUnit que escribe «maestro test --format junit»
// (uno por corrida: el Perú, Chile, el Perú en otra zona) y escribe
// <carpeta>/.resultados/<nombre>-flujos.json, con
// { pruebas: [{ ruta, nombre, estado, seEsperaQueFalle }] }. <carpeta> es la de
// la app, y <nombre>, su ruta con «-», como en pruebas-corridas.ts; «-flujos»
// lo separa del archivo de sus pruebas con jest-expo y lo guarda la tarea
// «flujos» de Turbo. El nombre de cada flujo lleva delante el de su corrida
// (el «testsuite» de JUnit), para que las tres corridas no se confundan. Solo
// SUCCESS cuenta como pasado; WARNING, que es un paso opcional que falló, y
// ERROR, como fallados; lo que no terminó, como saltado. Lo de un comentario o un
// CDATA no cuenta. Borra el archivo al empezar y lo escribe solo si nadie lo
// escribió entretanto: si otro lo escribió, lo borra y frena.
// La forma del JUnit se comprobó en el código de Maestro el 12-dic-2026
// (maestro-cli, JUnitTestSuiteReporter.kt).

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));

/** Un flujo, con la misma forma que una prueba de pruebas-corridas.ts. */
export interface FlujoCorrido {
  ruta: string;
  nombre: string;
  estado: "passed" | "failed" | "skipped";
  seEsperaQueFalle: false;
}

/** El archivo de resultados de los flujos de una app. */
export function archivoDeFlujos(carpeta: string): string {
  const nombre = relative(raiz, carpeta).split(sep).join("-") || "raiz";
  return join(carpeta, ".resultados", `${nombre}-flujos.json`);
}

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function sinEntidades(texto: string): string {
  return texto.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (_, e: string) => {
    if (e.startsWith("#x") || e.startsWith("#X")) {
      return String.fromCodePoint(Number.parseInt(e.slice(2), 16));
    }
    if (e.startsWith("#")) return String.fromCodePoint(Number.parseInt(e.slice(1), 10));
    return ENTIDADES[e.toLowerCase()] ?? "";
  });
}

// Lo de adentro de una etiqueta, saltando lo que va entre comillas: un «>» o un
// «/» dentro de un atributo («total > 0») no la cierra.
const ETIQUETA = `(?:[^>"'/]|"[^"]*"|'[^']*'|/(?!>))*`;

function atributos(etiqueta: string): Record<string, string> {
  const leidos: Record<string, string> = {};
  for (const m of etiqueta.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const [, clave, doble, simple] = m;
    if (clave !== undefined) leidos[clave] = sinEntidades(doble ?? simple ?? "");
  }
  return leidos;
}

function estado(status: string): FlujoCorrido["estado"] {
  if (status === "SUCCESS") return "passed";
  if (status === "ERROR" || status === "WARNING") return "failed";
  return "skipped";
}

/** Los flujos de un informe JUnit de Maestro. «carpeta» es desde donde corrió Maestro. */
export function leerJUnitDeMaestro(junit: string, carpeta: string): FlujoCorrido[] {
  // Lo que va en un comentario o en un CDATA (el texto de una falla) no es un flujo.
  const texto = junit.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  if (!/<testsuites[\s>]/.test(texto)) {
    throw new Error("Lo que se le pasó no es un informe JUnit de Maestro: no tiene <testsuites>.");
  }
  const flujos: FlujoCorrido[] = [];
  // Una corrida sin flujos se cierra sola («<testsuite .../>»): no tiene casos y
  // no se queda con los de la siguiente.
  for (const suite of texto.matchAll(
    new RegExp(`<testsuite\\b(${ETIQUETA})(?:\\/>|>([\\s\\S]*?)<\\/testsuite>)`, "g"),
  )) {
    const corrida = atributos(suite[1] ?? "").name ?? "";
    for (const caso of (suite[2] ?? "").matchAll(
      new RegExp(`<testcase\\b(${ETIQUETA})\\/?>`, "g"),
    )) {
      const { name, status, file } = atributos(caso[1] ?? "");
      if (name === undefined || status === undefined) {
        throw new Error(
          `Un flujo del informe de Maestro no trae su nombre o su estado: <testcase${caso[1]}>.`,
        );
      }
      flujos.push({
        ruta: relative(raiz, file === undefined ? carpeta : resolve(carpeta, file))
          .split(sep)
          .join("/"),
        nombre: corrida === "" ? name : `${corrida} > ${name}`,
        estado: estado(status),
        seEsperaQueFalle: false,
      });
    }
  }
  return flujos;
}

/** Junta los informes JUnit de una app y deja su archivo -flujos.json. */
export function escribirFlujos(carpeta: string, informes: readonly string[]): void {
  // Borra al empezar, como reporter-jest.ts: el de una corrida anterior, o el que
  // devolvió la memoria de Turbo, no frena a esta.
  const archivo = archivoDeFlujos(carpeta);
  rmSync(archivo, { force: true });
  const pruebas = informes.flatMap((informe) =>
    leerJUnitDeMaestro(readFileSync(informe, "utf8"), carpeta),
  );
  mkdirSync(dirname(archivo), { recursive: true });
  try {
    writeFileSync(archivo, `${JSON.stringify({ pruebas }, null, 2)}\n`, { flag: "wx" });
  } catch (error) {
    // Lo que escribió otro no se queda: el informe por ola no lo debe creer.
    rmSync(archivo, { force: true });
    throw new Error(
      `${relative(raiz, archivo)} ya existía al convertir los flujos: algo lo escribió antes. Solo lo escribe herramientas/flujos-corridos.ts.`,
      { cause: error },
    );
  }
}
