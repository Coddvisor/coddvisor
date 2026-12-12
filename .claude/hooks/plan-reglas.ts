// Las reglas del candado «plan antes del código»: las del gancho
// (.claude/hooks/plan.mjs) y lo que comparte con la revisión de GitHub
// (herramientas/plan-en-la-solicitud.ts): qué carpetas están cerradas, qué es un
// plan, el candado de la transición y la marca que deja /implementar.
//
// Contrato del gancho (lo que promete y lo que asume):
//   - Promete: antes de que Claude escriba o edite un archivo dentro de
//     aplicaciones/, paquetes/ o modulos/ de una copia de Coddvisor (Edit,
//     Write, MultiEdit, NotebookEdit), lo niega salvo que la copia tenga un plan
//     en curso, completo en origin/main, que no esté en pausa y con alguna de
//     sus tareas en curso todavía pendiente en main, o una salida declarada en
//     la rama actual. El motivo dice el camino: /especificar o /implementar.
//     Lo que entra por una salida lo juzga quien aprueba la solicitud.
//   - Deja escribir pruebas a los subagentes de la revisión adversaria, que
//     demuestran un hallazgo con una prueba en su propia copia.
//   - Asume: la entrada de PreToolUse de Claude Code. Lo que no entiende, lo
//     niega. Si no puede leer main, niega.
//   - No cubre lo que se escribe con la terminal: eso lo frena la revisión
//     «Plan antes del código» de GitHub. Es una red, no el muro.
//
// Código puro: no lee archivos ni corre programas. plan.mjs hace eso y le pasa
// lo que encontró. El porqué: arquitectura/propuestas/siete-fases-antes-del-codigo.md.

import path from "node:path";
import {
  enPausa,
  type LugarDePlan,
  leerCasillas,
  numeroDeTarea,
} from "../../herramientas/funciones.ts";

export type { LugarDePlan };

/** Las carpetas del código del monorepo nuevo, que esperan a su plan. */
export const CERRADAS = ["aplicaciones/", "paquetes/", "modulos/"] as const;

/** Si una ruta (relativa a la raíz, con «/») está en una carpeta cerrada. El disco de una Mac no distingue mayúsculas. */
export function enCarpetaCerrada(ruta: string): boolean {
  const enMinusculas = ruta.toLowerCase();
  return CERRADAS.some((carpeta) => enMinusculas.startsWith(carpeta));
}

/** Las carpetas cerradas, para los mensajes. */
export const CERRADAS_EN_PALABRAS = `${CERRADAS.slice(0, -1).join(", ")} o ${CERRADAS.at(-1)}`;

/**
 * Un lugar donde vive un plan. Un solo formato, dos lugares: las funciones del
 * sistema y las rondas de Talento (arquitectura/propuestas/un-solo-formato-de-plan.md).
 * Cada lugar dice solo cómo se llama su carpeta y qué va arriba de ella; quién
 * aprueba lo dice su LEEME. Lo que un lugar necesita entra al formato común
 * para los dos, o no entra.
 */
/** Los lugares de los planes. La leen el gancho, la revisión de GitHub y pnpm funciones. */
export const LUGARES_DE_PLAN: readonly LugarDePlan[] = [
  {
    raiz: "arquitectura/funciones/",
    nombre: /^(?<fecha>\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$/,
    forma: "AAAA-MM-DD-nombre-corto",
    arriba: ["LEEME.md", "equipo.json", "candado.json"],
  },
  {
    raiz: "arquitectura/talento/rondas/",
    nombre: /^r(?<numero>\d+)(?:-[a-z0-9]+)*$/,
    forma: "rN-nombre-corto (r9-avisos-sin-discriminar)",
    arriba: ["LEEME.md"],
  },
];

/** Por qué no se construye un plan en pausa, y cómo se retoma. Lo dicen el gancho y GitHub. */
export const PLAN_EN_PAUSA = (carpeta: string, dia: string) =>
  `el plan ${carpeta} está en pausa desde el ${dia}: no se construye mientras tanto. Se retoma con /especificar en modo cambio, que quita la pausa en su propia solicitud.`;

/** Los documentos de todo plan, en cualquier lugar; después van sus tareas. */
export const DOCUMENTOS_DEL_PLAN = ["especificacion.md", "plan.md"] as const;
export const TAREAS_DEL_PLAN = "tareas.md";

export interface Plan {
  /** La carpeta, sin «/» al final: arquitectura/funciones/2026-12-09-cobro. */
  readonly carpeta: string;
  /** Sus documentos (especificación y plan), con su ruta. */
  readonly documentos: readonly string[];
  /** Su lista de tareas, con su ruta. */
  readonly tareas: string;
  /** Todo lo que tiene que estar en main: los documentos y las tareas. */
  readonly archivos: readonly string[];
}

/** El plan de una carpeta, o null si no es la carpeta de un plan. */
export function leerPlan(ruta: string): Plan | null {
  const limpia = ruta.replace(/\/+$/, "");
  for (const lugar of LUGARES_DE_PLAN) {
    if (!limpia.startsWith(lugar.raiz)) continue;
    const nombre = limpia.slice(lugar.raiz.length);
    if (!lugar.nombre.test(nombre)) return null;
    const documentos = DOCUMENTOS_DEL_PLAN.map((d) => `${limpia}/${d}`);
    const tareas = `${limpia}/${TAREAS_DEL_PLAN}`;
    return { carpeta: limpia, documentos, tareas, archivos: [...documentos, tareas] };
  }
  return null;
}

/** Si una ruta está dentro de la carpeta de algún plan (también de uno que no existe todavía). */
export function enCarpetaDePlan(ruta: string): boolean {
  return LUGARES_DE_PLAN.some((lugar) => {
    if (!ruta.startsWith(lugar.raiz)) return false;
    const [nombre, ...resto] = ruta.slice(lugar.raiz.length).split("/");
    return resto.length > 0 && lugar.nombre.test(nombre ?? "");
  });
}

/** Dónde vive el candado de la transición. Se lee de main. */
export const CANDADO = "arquitectura/funciones/candado.json";

export interface Candado {
  /** El día en que se encendió. Una rama con commits de ese día o de antes entra en la transición. */
  readonly encendido: string;
  /** El último día en que vale la salida «empezado antes del candado». */
  readonly transicionHasta: string;
}

function esFecha(texto: unknown): texto is string {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const dia = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === texto;
}

export function leerCandado(texto: string): Candado {
  const datos: unknown = JSON.parse(texto);
  const { encendido, transicion_hasta } = (
    typeof datos === "object" && datos !== null ? datos : {}
  ) as Record<string, unknown>;
  if (!esFecha(encendido) || !esFecha(transicion_hasta))
    throw new Error(
      'candado.json: se espera { "encendido": "AAAA-MM-DD", "transicion_hasta": "AAAA-MM-DD" }.',
    );
  if (transicion_hasta < encendido)
    throw new Error("candado.json: la transición no puede terminar antes del encendido.");
  return { encendido, transicionHasta: transicion_hasta };
}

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

/** Un archivo de pruebas, de Vitest o de Playwright. */
export const PRUEBA = /\.(?:test|spec|e2e)\.[cm]?[jt]sx?$/;

export const SALIDAS = [
  "arreglo",
  "dependencias",
  "ordenar",
  "empezado antes del candado",
] as const;
export type Salida = (typeof SALIDAS)[number];

export type EnCurso =
  | { readonly plan: string; readonly tareas: readonly string[]; readonly autor: string }
  | {
      readonly salida: Salida;
      readonly motivo: string;
      readonly autor: string;
      readonly rama: string;
    };

export interface AmbientePlan {
  /** La raíz de la copia (la carpeta de arriba que tiene .git) que contiene `dir`, o null. */
  readonly raizDe: (dir: string) => string | null;
  /** La ruta como la ve el sistema: con los enlaces resueltos y las mayúsculas del disco. */
  readonly real: (ruta: string) => string;
  /** El texto de un archivo, o null si no existe. */
  readonly leer: (ruta: string) => string | null;
  /** El texto de `ruta` (relativa a la raíz) en origin/main de esa copia, o null si no está o no se puede leer. */
  readonly leerEnMain: (raiz: string, ruta: string) => string | null;
  /** La rama de la copia, o null si no se sabe. */
  readonly rama: (raiz: string) => string | null;
  /** Hoy, AAAA-MM-DD. */
  readonly hoy: () => string;
}

export type DecisionPlan =
  | { readonly decision: "seguir" }
  | { readonly decision: "negar"; readonly motivo: string };

const SEGUIR: DecisionPlan = { decision: "seguir" };
const negar = (motivo: string): DecisionPlan => ({ decision: "negar", motivo });

const HERRAMIENTAS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const TAREA = /^T\d+$/;
const INICIALES = /^[A-Z]{2,3}$/;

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
    const { salida, motivo, rama } = datos;
    if (!(SALIDAS as readonly unknown[]).includes(salida)) return null;
    if (typeof rama !== "string" || rama === "") return null;
    if (
      typeof motivo !== "string" ||
      (salida !== "empezado antes del candado" && motivo.trim() === "")
    )
      return null;
    return { salida: salida as Salida, motivo, autor, rama };
  }
  const { plan: carpeta, tareas } = datos;
  if (typeof carpeta !== "string" || leerPlan(carpeta) === null) return null;
  if (
    !Array.isArray(tareas) ||
    tareas.length === 0 ||
    !tareas.every((t) => typeof t === "string" && TAREA.test(t))
  )
    return null;
  return { plan: carpeta, tareas: tareas as string[], autor };
}

const SIN_PLAN = (ruta: string) =>
  `aquí no se escribe código sin un plan aprobado (${ruta}). Si la función es nueva, empiece con /especificar. Si su plan ya está unido a main, use /implementar, que deja el plan en curso. Un arreglo, una actualización de dependencias u ordenar código también se declaran con /implementar.`;
const MARCA_ILEGIBLE = `${MARCA} no se entiende. Vuelva a /implementar para dejarlo bien.`;
const PLAN_NO_EN_MAIN = (plan: string) =>
  `el plan ${plan} todavía no está completo en main. Si un administrador ya unió su solicitud, corra git fetch origin main y vuelva a intentar; si no, pídale que la una.`;

function decidirSalida(
  enCurso: Extract<EnCurso, { salida: Salida }>,
  raiz: string,
  ambiente: AmbientePlan,
): DecisionPlan {
  const rama = ambiente.rama(raiz);
  if (rama === null || rama !== enCurso.rama)
    return negar(
      `la salida «${enCurso.salida}» se declaró en la rama ${enCurso.rama}, no en esta. Declare la de esta rama con /implementar.`,
    );
  if (enCurso.salida !== "empezado antes del candado") return SEGUIR;
  const texto = ambiente.leerEnMain(raiz, CANDADO);
  let candado: Candado;
  try {
    if (texto === null) throw new Error("no está");
    candado = leerCandado(texto);
  } catch {
    return negar(`no se pudo leer ${CANDADO} en main: corra git fetch origin main.`);
  }
  if (ambiente.hoy() > candado.transicionHasta)
    return negar(
      `la transición terminó el ${candado.transicionHasta}: esta rama necesita su plan (/especificar).`,
    );
  return SEGUIR;
}

function decidirPlanEnCurso(
  enCurso: Extract<EnCurso, { plan: string }>,
  raiz: string,
  ambiente: AmbientePlan,
): DecisionPlan {
  const plan = leerPlan(enCurso.plan);
  if (plan === null) return negar(MARCA_ILEGIBLE);
  const textos = plan.archivos.map((archivo) => ambiente.leerEnMain(raiz, archivo));
  const tareasEnMain = textos.at(-1);
  if (textos.some((t) => t === null) || tareasEnMain === null || tareasEnMain === undefined)
    return negar(PLAN_NO_EN_MAIN(plan.carpeta));
  const pausa = enPausa(textos[0] ?? "");
  if (pausa !== null)
    return negar(
      `${PLAN_EN_PAUSA(plan.carpeta, pausa)} Si la pausa ya se quitó en main, corra git fetch origin main.`,
    );
  const casillas = leerCasillas(tareasEnMain);
  const estado = enCurso.tareas.map((t) => {
    const casilla = casillas.find(
      (c) => !("ilegible" in c) && numeroDeTarea(c.texto) === Number(t.slice(1)),
    );
    return casilla === undefined || "ilegible" in casilla ? null : casilla.hecha;
  });
  if (estado.some((e) => e === null))
    return negar(
      `alguna de las tareas en curso (${enCurso.tareas.join(", ")}) no está en ${plan.tareas}. Vuelva a /implementar.`,
    );
  if (estado.every((hecha) => hecha === true))
    return negar(
      `las tareas en curso (${enCurso.tareas.join(", ")}) ya están hechas en main. Elija otras con /implementar.`,
    );
  return SEGUIR;
}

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
  if (relativa.startsWith("../") || !enCarpetaCerrada(relativa)) return SEGUIR;

  // Un subagente de la revisión adversaria (con agent_id: no una sesión entera
  // abierta con --agent) escribe la prueba que demuestra un hallazgo.
  if (
    typeof entrada.agent_id === "string" &&
    typeof entrada.agent_type === "string" &&
    (REVISORES as readonly string[]).includes(entrada.agent_type) &&
    PRUEBA.test(relativa)
  )
    return SEGUIR;

  const marca = ambiente.leer(path.join(raiz, MARCA));
  if (marca === null) return negar(SIN_PLAN(relativa));
  const enCurso = leerEnCurso(marca);
  if (enCurso === null) return negar(MARCA_ILEGIBLE);
  return "salida" in enCurso
    ? decidirSalida(enCurso, raiz, ambiente)
    : decidirPlanEnCurso(enCurso, raiz, ambiente);
}
