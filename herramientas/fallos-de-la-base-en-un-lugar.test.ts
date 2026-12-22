// RNF-DIS-03 y EX-04: los cinco fallos de la base que se pueden repetir (40P01,
// 40001, 55P03, 57014 y QUEUE_TIMEOUT) se nombran en un solo lugar,
// modulos/identidad/servidor/fallos-de-la-base.ts, y los traduce un solo
// lugar, alFallar. Si otro módulo vuelve a nombrarlos, de cualquier forma
// (un case, un ===, un Set), esta revisión falla.
//
// Vive aquí, y no en las pruebas de identidad, porque recorre todo el
// repositorio: en una solicitud que solo cambie tesorería, Turbo repetiría el
// resultado guardado de identidad y la revisión no correría
// (memoria-de-pruebas.test.ts).
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../", import.meta.url);
const CINCO = ["40P01", "40001", "55P03", "57014", "QUEUE_TIMEOUT"] as const;
/** El único archivo que puede nombrarlos. */
const LA_LISTA = "modulos/identidad/servidor/fallos-de-la-base.ts";
const FUERA = new Set(["node_modules", "dist", "pruebas", "generado"]);

/** Los .ts de una carpeta y sus subcarpetas, sin pruebas. */
function archivos(carpeta: string): string[] {
  let entradas: import("node:fs").Dirent[];
  try {
    entradas = readdirSync(new URL(`${carpeta}/`, RAIZ), { withFileTypes: true });
  } catch {
    return [];
  }
  return entradas.flatMap((e) => {
    if (FUERA.has(e.name)) return [];
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return archivos(ruta);
    if (!/\.tsx?$/.test(e.name) || /\.test\.tsx?$/.test(e.name)) return [];
    return [ruta];
  });
}

/** El código sin sus comentarios: un comentario puede nombrar un código sin traducirlo. */
function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** Los cinco códigos que un texto nombra entre comillas. */
export function nombrados(codigo: string): string[] {
  const limpio = sinComentarios(codigo);
  return CINCO.filter((c) => new RegExp(`["'\`]${c}["'\`]`).test(limpio));
}

describe("RNF-DIS-03: la lista de los fallos que se repiten vive en un solo lugar", () => {
  it("RNF-DIS-03: la revisión ve un traductor repetido escrito de cualquier forma", () => {
    expect(nombrados(`if (error.code === "57014") return { status: 503 };`)).toEqual(["57014"]);
    expect(nombrados(`const s = new Set(['40P01', '40001']);`)).toEqual(["40P01", "40001"]);
    expect(nombrados(`case "QUEUE_TIMEOUT":`)).toEqual(["QUEUE_TIMEOUT"]);
    // En un comentario no traduce nada.
    expect(nombrados(`// el 57014 lo traduce alFallar ("57014")`)).toEqual([]);
  });

  it("RNF-DIS-03: ningún módulo ni el servidor nombra los cinco códigos: solo fallos-de-la-base.ts", () => {
    const modulos = readdirSync(new URL("modulos/", RAIZ)).map((m) => `modulos/${m}/servidor`);
    const repiten = [...modulos, "aplicaciones/servidor/src"]
      .flatMap(archivos)
      .filter((ruta) => ruta !== LA_LISTA)
      .flatMap((ruta) =>
        nombrados(readFileSync(new URL(ruta, RAIZ), "utf8")).map((c) => `${ruta}: ${c}`),
      );
    expect(repiten).toEqual([]);
  });

  it("RNF-DIS-03: la lista sigue donde esta revisión la busca", () => {
    expect(nombrados(readFileSync(new URL(LA_LISTA, RAIZ), "utf8"))).toEqual([...CINCO]);
  });

  it("EX-04: el texto de Talento para el 503 se retiró: queda uno solo, el de identidad", () => {
    const catalogo = new URL("paquetes/textos/catalogo/es-PE/", RAIZ);
    const leer = (archivo: string) =>
      JSON.parse(readFileSync(new URL(archivo, catalogo), "utf8")) as Record<string, string>;
    expect(leer("talento.json")).not.toHaveProperty(["talento.errores.intente_de_nuevo"]);
    expect(leer("identidad.json")).toHaveProperty(["identidad.errores.intente_de_nuevo"]);
  });
});
