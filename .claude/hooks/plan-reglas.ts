// Las reglas del gancho «plan antes del código» (.claude/hooks/plan.mjs).
//
// Contrato (lo que promete y lo que asume):
//   - Promete: antes de que Claude escriba o edite un archivo dentro de
//     aplicaciones/, paquetes/ o modulos/ de una copia de Coddvisor (Edit,
//     Write, MultiEdit, NotebookEdit), lo niega salvo que la copia tenga una
//     función en curso con su plan completo en origin/main, o una salida
//     declarada. El motivo dice el camino: /especificar o /implementar.
//   - Deja escribir a los revisores de la revisión adversaria, que demuestran
//     un hallazgo con una prueba en su propia copia.
//   - Asume: la entrada de PreToolUse de Claude Code. Lo que no entiende, lo
//     niega.
//   - No cubre lo que se escribe con la terminal: eso lo frena la revisión
//     «Plan antes del código» de GitHub. Es una red, no el muro.
//
// Código puro: no lee archivos ni corre programas. plan.mjs hace eso y le pasa
// lo que encontró. El porqué: arquitectura/propuestas/siete-fases-antes-del-codigo.md.

import path from "node:path";

/** Las carpetas del código del monorepo nuevo, que esperan a su plan. */
export const CERRADAS = ["aplicaciones/", "paquetes/", "modulos/"] as const;

/** Lo que deja /implementar en la raíz de la copia (git lo ignora). */
export const MARCA = ".funcion-en-curso.json";

/** Lo que dice que una copia es de Coddvisor con las siete fases. */
export const SENAL = "arquitectura/funciones/LEEME.md";

/** Los subagentes de la revisión adversaria que escriben pruebas para demostrar un hallazgo. */
export const REVISORES = [
  "revisor-concurrencia",
  "revisor-de-base",
  "revisor-estados-imposibles",
  "revisor-privacidad",
  "revisor-reglas-del-proyecto",
] as const;

export const SALIDAS = [
  "arreglo",
  "dependencias",
  "ordenar",
  "empezado antes del candado",
] as const;
export type Salida = (typeof SALIDAS)[number];

export type EnCurso =
  | { readonly funcion: string; readonly tareas: readonly string[]; readonly autor: string }
  | { readonly salida: Salida; readonly motivo: string; readonly autor: string };

export interface AmbientePlan {
  /** La carpeta de arriba del repositorio git que contiene `dir` (la carpeta existente más cercana), o null. */
  readonly raizDe: (dir: string) => string | null;
  /** La ruta como la ve el sistema: con los enlaces resueltos y las mayúsculas del disco. */
  readonly real: (ruta: string) => string;
  /** El texto de un archivo, o null si no existe. */
  readonly leer: (ruta: string) => string | null;
  /** Si `ruta` (relativa a la raíz) existe en origin/main de esa copia. */
  readonly enMain: (raiz: string, ruta: string) => boolean;
}

export type DecisionPlan =
  | { readonly decision: "seguir" }
  | { readonly decision: "negar"; readonly motivo: string };

const SEGUIR: DecisionPlan = { decision: "seguir" };
const negar = (motivo: string): DecisionPlan => ({ decision: "negar", motivo });

const HERRAMIENTAS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const CARPETA_DE_FUNCION = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TAREA = /^T\d+$/;
const INICIALES = /^[A-Z]{2,3}$/;
const ARCHIVOS_DEL_PLAN = ["especificacion.md", "plan.md", "tareas.md"] as const;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

export function leerEnCurso(texto: string): EnCurso | null {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!esObjeto(datos) || typeof datos.autor !== "string" || !INICIALES.test(datos.autor))
    return null;
  const { autor } = datos;
  if ("salida" in datos) {
    const { salida, motivo } = datos;
    if (!(SALIDAS as readonly unknown[]).includes(salida)) return null;
    if (
      typeof motivo !== "string" ||
      (salida !== "empezado antes del candado" && motivo.trim() === "")
    )
      return null;
    return { salida: salida as Salida, motivo, autor };
  }
  const { funcion, tareas } = datos;
  if (typeof funcion !== "string" || !CARPETA_DE_FUNCION.test(funcion)) return null;
  if (
    !Array.isArray(tareas) ||
    tareas.length === 0 ||
    !tareas.every((t) => typeof t === "string" && TAREA.test(t))
  )
    return null;
  return { funcion, tareas: tareas as string[], autor };
}

const SIN_PLAN = (ruta: string) =>
  `aquí no se escribe código sin un plan aprobado (${ruta}). Si la función es nueva, empiece con /especificar. Si su plan ya está unido a main, use /implementar, que deja la función en curso. Un arreglo, una actualización de dependencias u ordenar código también se declaran con /implementar.`;
const MARCA_ILEGIBLE = `${MARCA} no se entiende. Vuelva a /implementar para dejarlo bien.`;
const PLAN_NO_EN_MAIN = (funcion: string) =>
  `el plan de ${funcion} todavía no está completo en main (especificacion.md, plan.md y tareas.md). Si un administrador ya unió su solicitud, corra git fetch origin main y vuelva a intentar; si no, pídale que la una.`;

export function decidirPlan(entrada: unknown, ambiente: AmbientePlan): DecisionPlan {
  if (!esObjeto(entrada)) return negar("el gancho recibió una entrada que no entiende.");
  if (typeof entrada.tool_name !== "string" || !HERRAMIENTAS.has(entrada.tool_name)) return SEGUIR;

  const datos = esObjeto(entrada.tool_input) ? entrada.tool_input : {};
  const archivo = entrada.tool_name === "NotebookEdit" ? datos.notebook_path : datos.file_path;
  if (typeof archivo !== "string" || archivo === "") return negar("no dice qué archivo escribe.");
  const cwd = typeof entrada.cwd === "string" ? entrada.cwd : "";
  if (!path.isAbsolute(archivo) && cwd === "")
    return negar("no se sabe en qué carpeta está el archivo.");

  const absoluto = ambiente.real(path.resolve(cwd, archivo));
  const raiz = ambiente.raizDe(path.dirname(absoluto));
  if (raiz === null || ambiente.leer(path.join(raiz, SENAL)) === null) return SEGUIR;

  const relativa = path.relative(raiz, absoluto).split(path.sep).join("/");
  if (relativa.startsWith("../")) return SEGUIR;
  // El disco de una Mac no distingue mayúsculas: MODULOS/ es modulos/.
  const enMinusculas = relativa.toLowerCase();
  if (!CERRADAS.some((carpeta) => enMinusculas.startsWith(carpeta))) return SEGUIR;

  if (
    typeof entrada.agent_type === "string" &&
    (REVISORES as readonly string[]).includes(entrada.agent_type)
  )
    return SEGUIR;

  const marca = ambiente.leer(path.join(raiz, MARCA));
  if (marca === null) return negar(SIN_PLAN(relativa));
  const enCurso = leerEnCurso(marca);
  if (enCurso === null) return negar(MARCA_ILEGIBLE);
  if ("salida" in enCurso) return SEGUIR;

  const completo = ARCHIVOS_DEL_PLAN.every((nombre) =>
    ambiente.enMain(raiz, `arquitectura/funciones/${enCurso.funcion}/${nombre}`),
  );
  return completo ? SEGUIR : negar(PLAN_NO_EN_MAIN(enCurso.funcion));
}
