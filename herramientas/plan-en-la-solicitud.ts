// La revisión de GitHub «Plan antes del código»: una solicitud que cambia
// código de aplicaciones/, paquetes/ o modulos/ nombra su plan, ya unido a
// main y que no esté en pausa, y marca como hechas tareas suyas; o una salida
// a la vista. Nombrar un plan en pausa frena, aunque haya también una salida. El porqué:
// arquitectura/propuestas/siete-fases-antes-del-codigo.md.
//
// Contrato (lo que promete y lo que asume):
//   - Promete: pasa o frena, con un motivo en palabras de quien abre la
//     solicitud. No juzga si el plan es bueno ni si «ordenar» de verdad no
//     cambia lo que hace el código: eso lo ve quien aprueba. Lo que la
//     solicitud trae idéntico a main no lo cuenta: ya pasó esta revisión al
//     entrar a main (así, poner al día una rama intermedia no frena).
//   - Asume: corre con el código de main (pull_request_target), nunca con el de
//     la solicitud; recibe la descripción tal como la manda GitHub (texto de
//     cualquiera: se lee como datos), los archivos cambiados (sin juntar los que
//     cambian de nombre), y cómo leer un archivo en la base, en la solicitud y
//     en el último main que la solicitud ya contiene.
//
// Código puro: plan-en-la-solicitud.mjs lee el evento y git y le pasa lo que
// encontró.

import {
  CANDADO,
  type Candado,
  CERRADAS_EN_PALABRAS,
  enCarpetaCerrada,
  enCarpetaDePlan,
  LUGARES_DE_PLAN,
  leerPlan,
  PLAN_EN_PAUSA,
  PRUEBA,
} from "../.claude/hooks/plan-reglas.ts";
import { enPausa, leerCasillas, sinCasillas } from "./funciones.ts";

export interface Solicitud {
  /** Quién la abrió en GitHub. */
  readonly autor: string;
  readonly cuerpo: string;
  /** Las rutas que cambia, relativas a la raíz. Un archivo que cambia de nombre trae las dos. */
  readonly cambiados: readonly string[];
  /** Hoy, AAAA-MM-DD. */
  readonly hoy: string;
  /** El día del commit más antiguo de la rama que no está en la base, o null. */
  readonly primerCommit: string | null;
}

export interface Base {
  /** El texto de la ruta en la base de la solicitud (casi siempre main), o null. */
  readonly leerEnBase: (ruta: string) => string | null;
  /** El texto de la ruta en la solicitud, o null. */
  readonly leerEnCabeza: (ruta: string) => string | null;
  /**
   * El texto de la ruta en el último main que la solicitud ya contiene, o null.
   * Difiere de la base cuando la solicitud va a otra rama.
   */
  readonly leerEnMain: (ruta: string) => string | null;
}

export interface Resultado {
  readonly pasa: boolean;
  readonly motivo: string;
}

/**
 * Lo que hace cumplir el candado. Con código, una solicitud no lo cambia: un
 * cambio al candado va en su propia solicitud, a la vista. Lo que termina en
 * «/» es una carpeta entera.
 */
export const PROTEGIDOS = [
  ".github/workflows/",
  "herramientas/plan-en-la-solicitud.ts",
  "herramientas/plan-en-la-solicitud.mjs",
  "herramientas/funciones.ts",
  ".claude/hooks/plan-reglas.ts",
  ".claude/hooks/plan.mjs",
  CANDADO,
] as const;

const DEPENDABOT = "dependabot[bot]";
const LINEA_PLAN = /^Plan:\s*(\S+?)\/?\s*$/gm;
const LINEA_SALIDA = /^Sin plan:\s*(arreglo|dependencias|ordenar)\.(.*)$/gm;
const LINEA_TRANSICION = /^Sin plan:\s*empezado antes del candado\.?\s*$/m;
const HECHA = / \(hecha por [A-Z]{2,3}, \d{4}-\d{2}-\d{2}\)$/;
const RAMA_DE_REA = /^rea\/al-dia-/;

/** Dónde y con qué nombre vive un plan, de la misma lista que el gancho y pnpm funciones. */
const FORMAS_DE_PLAN = LUGARES_DE_PLAN.map((lugar) => `${lugar.raiz}${lugar.forma}`).join(" o ");

const COMO = [
  "Escriba en la descripción, en una línea propia, una de estas:",
  `- Plan: ${FORMAS_DE_PLAN} (el plan ya unido a main; una línea por plan, y la solicitud marca como hechas sus tareas)`,
  "- Sin plan: arreglo. <motivo> (con una prueba que reproduce el error)",
  "- Sin plan: dependencias. <motivo> (solo package.json, pnpm-lock.yaml y pnpm-workspace.yaml)",
  "- Sin plan: ordenar. <motivo> (no cambia lo que hace el código)",
  "- Sin plan: empezado antes del candado (solo durante la transición)",
  "Si la función no tiene plan, empiece con /especificar (arquitectura/funciones/LEEME.md).",
].join("\n");

const pasa = (motivo: string): Resultado => ({ pasa: true, motivo });
const frena = (motivo: string): Resultado => ({ pasa: false, motivo });

/** Lo que la persona escribió: sin los comentarios de la plantilla y con saltos de línea comunes. */
function limpiar(cuerpo: string): string {
  return cuerpo.replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
}

function esProtegido(ruta: string): boolean {
  return PROTEGIDOS.some((p) => (p.endsWith("/") ? ruta.startsWith(p) : ruta === p));
}

function soloDependencias(cambiados: readonly string[]): boolean {
  return cambiados.every(
    (ruta) =>
      ruta === "pnpm-lock.yaml" ||
      ruta === "pnpm-workspace.yaml" ||
      ruta === "package.json" ||
      ruta.endsWith("/package.json"),
  );
}

/**
 * Cuántas tareas marca la solicitud como hechas, o null si cambia algo más:
 * una tarea solo pasa de «- [ ]» a «- [x]», con o sin «(hecha por XX,
 * AAAA-MM-DD)» al final; todo lo demás queda igual. Lee las tareas con la misma
 * función que pnpm funciones.
 */
function tareasMarcadas(enLaBase: string, enLaCabeza: string): number | null {
  const antes = leerCasillas(enLaBase);
  const despues = leerCasillas(enLaCabeza);
  if (antes.length !== despues.length) return null;
  if (sinCasillas(enLaBase).join("\n") !== sinCasillas(enLaCabeza).join("\n")) return null;
  let marcadas = 0;
  for (const [i, antesDe] of antes.entries()) {
    const despuesDe = despues[i];
    if (despuesDe === undefined) return null;
    if ("ilegible" in antesDe || "ilegible" in despuesDe) {
      if (
        !(
          "ilegible" in antesDe &&
          "ilegible" in despuesDe &&
          antesDe.ilegible === despuesDe.ilegible
        )
      )
        return null;
      continue;
    }
    if (antesDe.hecha === despuesDe.hecha && antesDe.texto === despuesDe.texto) continue;
    const mismoTexto =
      despuesDe.texto === antesDe.texto || despuesDe.texto.replace(HECHA, "") === antesDe.texto;
    if (!antesDe.hecha && despuesDe.hecha && mismoTexto) marcadas += 1;
    else return null;
  }
  return marcadas;
}

/** Por qué un plan no vale para esta solicitud, o null si vale. */
function faltaDelPlan(ruta: string, s: Solicitud, base: Base): string | null {
  const plan = leerPlan(ruta);
  if (plan === null) return `«${ruta}» no es la carpeta de un plan (${FORMAS_DE_PLAN}).`;
  const faltan = plan.archivos.filter((archivo) => base.leerEnBase(archivo) === null);
  if (faltan.length > 0)
    return `el plan ${plan.carpeta} no está completo en main (falta ${faltan.join(", ")}). Primero se une la solicitud del plan.`;
  const enLaBase = base.leerEnBase(plan.tareas) ?? "";
  const enLaCabeza = s.cambiados.includes(plan.tareas)
    ? (base.leerEnCabeza(plan.tareas) ?? "")
    : enLaBase;
  const marcadas = tareasMarcadas(enLaBase, enLaCabeza);
  if (marcadas === null)
    return `en ${plan.tareas} solo se marcan tareas como hechas: «- [ ]» pasa a «- [x]» y se agrega «(hecha por XX, AAAA-MM-DD)» al final de la tarea, sin cambiar nada más.`;
  if (marcadas === 0)
    return `esta solicitud no marca ninguna tarea de ${plan.tareas} como hecha. El código de un plan avanza alguna de sus tareas (/implementar).`;
  return null;
}

/** Por qué una salida no vale, o null si vale. */
function faltaDeLaSalida(tipo: string, motivo: string, s: Solicitud): string | null {
  if (motivo.trim() === "") return `«Sin plan: ${tipo}.» lleva su motivo en la misma línea.`;
  if (
    tipo === "arreglo" &&
    !s.cambiados.some((ruta) => enCarpetaCerrada(ruta) && PRUEBA.test(ruta))
  )
    return "un arreglo lleva la prueba que reproduce el error (un archivo .test, .spec o .e2e en el código que cambia).";
  if (tipo === "dependencias" && !soloDependencias(s.cambiados))
    return "«dependencias» solo cambia package.json, pnpm-lock.yaml y pnpm-workspace.yaml.";
  return null;
}

export function revisarSolicitud(s: Solicitud, base: Base, candado: Candado): Resultado {
  // Una rama intermedia (la integración de un rediseño) se pone al día con main
  // por solicitud. Contra su base, trae como nuevo lo que main ya revisó: eso
  // no cuenta. Lo que difiere de main se revisa igual que siempre.
  const nuevos = s.cambiados.filter((ruta) => base.leerEnCabeza(ruta) !== base.leerEnMain(ruta));
  const iguales = s.cambiados.length - nuevos.length;
  const r = revisarLoNuevo({ ...s, cambiados: nuevos }, base, candado);
  if (iguales === 0) return r;
  const cuantos = iguales === 1 ? "1 archivo igual" : `${iguales} archivos iguales`;
  return {
    ...r,
    motivo: `${r.motivo}\nNo cuenta ${cuantos} a main: ya pasaron esta revisión allí.`,
  };
}

function revisarLoNuevo(s: Solicitud, base: Base, candado: Candado): Resultado {
  if (!s.cambiados.some(enCarpetaCerrada))
    return pasa(`No cambia código de ${CERRADAS_EN_PALABRAS}.`);

  const protegidos = s.cambiados.filter(esProtegido);
  if (protegidos.length > 0)
    return frena(
      `Esta solicitud cambia código y también el candado (${protegidos.join(", ")}). Un cambio al candado va en su propia solicitud, a la vista.`,
    );

  if (s.autor === DEPENDABOT)
    return soloDependencias(s.cambiados)
      ? pasa("La abrió Dependabot y solo cambia dependencias.")
      : frena(
          "La abrió Dependabot, pero cambia más que package.json, pnpm-lock.yaml y pnpm-workspace.yaml.",
        );

  const cuerpo = limpiar(s.cuerpo);
  const planes = [...cuerpo.matchAll(LINEA_PLAN)].map((m) => m[1] ?? "");
  const salidas = [...cuerpo.matchAll(LINEA_SALIDA)].map((m) => ({
    tipo: m[1] ?? "",
    motivo: m[2] ?? "",
  }));
  const transicion = LINEA_TRANSICION.test(cuerpo);

  // Con código, ninguna especificación, alcance o plan cambia ni nace aquí: van
  // en su propia solicitud. Solo se marcan las tareas de los planes nombrados.
  const tareasNombradas = new Set(
    planes.map((p) => leerPlan(p)?.tareas).filter((t) => t !== undefined),
  );
  const deOtroPlan = s.cambiados.filter(
    (ruta) => enCarpetaDePlan(ruta) && !tareasNombradas.has(ruta),
  );
  if (deOtroPlan.length > 0)
    return frena(
      `Esta solicitud cambia código y también ${deOtroPlan.join(", ")}. Una especificación, un alcance o un plan nuevo o cambiado va en su propia solicitud, antes del código (/especificar).`,
    );

  // Un plan en pausa no se construye: nombrarlo frena, aunque haya una salida.
  const enPausaHoy = planes.flatMap((p) => {
    const plan = leerPlan(p);
    const pausa = plan && enPausa(base.leerEnBase(plan.documentos[0] ?? "") ?? "");
    return plan && pausa !== null && pausa !== undefined
      ? [PLAN_EN_PAUSA(plan.carpeta, pausa)]
      : [];
  });
  if (enPausaHoy.length > 0) return frena(enPausaHoy.map((f) => `- ${f}`).join("\n"));

  const faltas: string[] = [];
  if (planes.length > 0) {
    const faltasDelPlan = planes
      .map((p) => faltaDelPlan(p, s, base))
      .filter((f): f is string => f !== null);
    if (faltasDelPlan.length === 0) return pasa(`Cumple su plan: ${planes.join(", ")}.`);
    faltas.push(...faltasDelPlan);
  }
  for (const { tipo, motivo } of salidas) {
    const falta = faltaDeLaSalida(tipo, motivo, s);
    if (falta === null) return pasa(`Sin plan, a la vista: ${tipo}.${motivo}`);
    faltas.push(falta);
  }
  if (transicion) {
    if (
      s.primerCommit !== null &&
      s.primerCommit <= candado.encendido &&
      s.hoy <= candado.transicionHasta
    )
      return pasa("Empezada antes del candado, dentro de la transición.");
    faltas.push(
      s.hoy > candado.transicionHasta
        ? `la transición terminó el ${candado.transicionHasta}: esta rama necesita su plan.`
        : `esta rama empezó después del encendido (${candado.encendido}): necesita su plan.`,
    );
  }

  if (faltas.length === 0) return frena(`Esta solicitud cambia código y no dice su plan.\n${COMO}`);
  return frena(`${faltas.map((f) => `- ${f}`).join("\n")}\n\n${COMO}`);
}

/**
 * Lanzada a mano (sin solicitud): solo pasa en la rama que abre «REA al día», y
 * solo si esa rama no cambia código. En cualquier otra corre sola con la solicitud.
 */
export function sinSolicitud(rama: string, cambiados: readonly string[]): Resultado {
  if (!RAMA_DE_REA.test(rama))
    return frena(
      "Esta revisión se lanza a mano solo para «REA al día». En cualquier otra rama corre sola con la solicitud.",
    );
  if (cambiados.some(enCarpetaCerrada))
    return frena(
      `La rama ${rama} cambia código de ${CERRADAS_EN_PALABRAS}: necesita su solicitud y su plan.`,
    );
  return pasa("Lanzada a mano para «REA al día», que no cambia código.");
}
