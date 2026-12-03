// Las reglas del gancho «formato al editar» (.claude/hooks/formato.mjs).
//
// Después de cada Edit, Write o MultiEdit de Claude, Biome ordena el archivo con
// la configuración de la raíz (biome.json). Biome decide qué archivos son suyos:
// los de sistema/ y los que no sabe leer los deja como están. Si quedan avisos
// que no arregla solo, se los muestra a Claude, que sigue trabajando.
//
// Código puro: no lee archivos ni corre programas. formato.mjs hace eso y le
// pasa lo que encontró. Aprobado por el fundador el 3-dic-2026.

import path from "node:path";

/** Lo que el gancho necesita saber de la computadora. */
export interface AmbienteFormato {
  /** La carpeta de arriba del repositorio git donde está `dir`, o null. */
  readonly raizDe: (dir: string) => string | null;
  readonly existe: (ruta: string) => boolean;
}

export type PlanFormato =
  | { readonly accion: "nada" }
  | {
      readonly accion: "correr";
      readonly raiz: string;
      readonly archivo: string;
      /** Lo que se corre con node, desde la raíz. */
      readonly orden: readonly string[];
    };

/** El Biome de cada copia, el mismo que usa pnpm verificar. */
export const BIOME = "node_modules/@biomejs/biome/bin/biome";

const EDITAN = new Set(["Edit", "Write", "MultiEdit"]);
const NADA: PlanFormato = { accion: "nada" };
const LINEAS = 40;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

/**
 * Biome pinta su salida y le pone enlaces aunque no haya terminal. Claude lee
 * texto: se quitan los colores (ESC [ ... m) y los enlaces (ESC ] ... ESC \),
 * y queda el texto del enlace.
 */
export function sinColores(texto: string): string {
  return (
    texto
      // biome-ignore lint/suspicious/noControlCharactersInRegex: los enlaces de la terminal empiezan con ESC.
      .replace(/\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g, "")
      // biome-ignore lint/suspicious/noControlCharactersInRegex: los colores de la terminal empiezan con ESC.
      .replace(/\u001b\[[0-9;?]*[A-Za-z]/g, "")
  );
}

export function planearFormato(entrada: unknown, ambiente: AmbienteFormato): PlanFormato {
  if (!esObjeto(entrada) || typeof entrada.tool_name !== "string" || !EDITAN.has(entrada.tool_name))
    return NADA;
  const datos = entrada.tool_input;
  if (!esObjeto(datos) || typeof datos.file_path !== "string" || datos.file_path === "")
    return NADA;
  let archivo = datos.file_path;
  if (!path.isAbsolute(archivo)) {
    if (typeof entrada.cwd !== "string" || !path.isAbsolute(entrada.cwd)) return NADA;
    archivo = path.resolve(entrada.cwd, archivo);
  }
  const raiz = ambiente.raizDe(path.dirname(archivo));
  if (raiz === null) return NADA;
  const relativo = path.relative(raiz, archivo);
  if (
    relativo === "" ||
    relativo === ".." ||
    relativo.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativo)
  ) {
    return NADA;
  }
  const biome = path.join(raiz, BIOME);
  if (!ambiente.existe(biome)) return NADA;
  return {
    accion: "correr",
    raiz,
    archivo,
    orden: [
      biome,
      "check",
      "--write",
      "--no-errors-on-unmatched",
      "--files-ignore-unknown=true",
      archivo,
    ],
  };
}

/**
 * Qué le dice el gancho a Claude. El código 2 de PostToolUse no deshace nada:
 * solo le muestra el mensaje a Claude.
 */
export function responderFormato(
  archivo: string,
  resultado: { readonly codigo: number | null; readonly salida: string },
): { readonly codigo: 0 | 2; readonly mensaje: string } {
  if (resultado.codigo === 0) return { codigo: 0, mensaje: "" };
  if (resultado.codigo === null) {
    return {
      codigo: 2,
      mensaje: `Biome no pudo revisar ${archivo}. Corra pnpm formato y vea qué dice.`,
    };
  }
  const lineas = sinColores(resultado.salida).trim().split("\n");
  const recorte = lineas.slice(0, LINEAS).join("\n");
  const faltan =
    lineas.length > LINEAS ? `\n(${lineas.length - LINEAS} líneas más: corra pnpm formato)` : "";
  return {
    codigo: 2,
    mensaje: `Biome ordenó ${archivo}, pero quedan avisos que no arregla solo. Corríjalos antes de seguir:\n${recorte}${faltan}`,
  };
}
