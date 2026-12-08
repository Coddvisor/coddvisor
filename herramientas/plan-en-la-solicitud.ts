// La revisión de GitHub «Plan antes del código»: una solicitud que cambia
// código de aplicaciones/, paquetes/ o modulos/ nombra su plan, ya unido a
// main, o una salida a la vista. El porqué:
// arquitectura/propuestas/siete-fases-antes-del-codigo.md.
//
// Contrato (lo que promete y lo que asume):
//   - Promete: pasa o frena, con un motivo en palabras de quien abre la
//     solicitud. No juzga si el plan es bueno ni si «ordenar» de verdad no
//     cambia lo que hace el código: eso lo ve quien aprueba.
//   - Asume: la descripción tal como la manda GitHub (texto de cualquiera: se
//     lee como datos, nunca como orden), los archivos cambiados respecto de la
//     base, la base para buscar el plan, y las fechas AAAA-MM-DD.
//
// Código puro: plan-en-la-solicitud.mjs lee el evento y git y le pasa lo que
// encontró.

import { CERRADAS } from "../.claude/hooks/plan-reglas.ts";

export interface Candado {
  /** El día en que se encendió el candado. Una rama con commits de ese día o de antes entra en la transición. */
  readonly encendido: string;
  /** El último día en que vale la salida «empezado antes del candado». */
  readonly transicionHasta: string;
}

export interface Solicitud {
  /** Quién la abrió en GitHub (dependabot[bot] pasa). */
  readonly autor: string;
  readonly cuerpo: string;
  /** Las rutas que cambia, relativas a la raíz. */
  readonly cambiados: readonly string[];
  /** Hoy, AAAA-MM-DD. */
  readonly hoy: string;
  /** El día del commit más antiguo de la rama que no está en la base, o null. */
  readonly primerCommit: string | null;
}

export interface Base {
  /** Si la ruta existe en la base de la solicitud (main). */
  readonly tieneArchivo: (ruta: string) => boolean;
  /** Las líneas que la solicitud quita y agrega en un archivo, en orden. */
  readonly cambiosDe: (ruta: string) => {
    readonly quitadas: readonly string[];
    readonly agregadas: readonly string[];
  };
}

export interface Resultado {
  readonly pasa: boolean;
  readonly motivo: string;
}

const DEPENDABOT = "dependabot[bot]";
const CARPETA_DE_FUNCION = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ARCHIVOS_DEL_PLAN = ["especificacion.md", "plan.md", "tareas.md"] as const;
const LINEA_PLAN = /^Plan:\s*arquitectura\/funciones\/(\S+?)\/?\s*$/gm;
const LINEA_SALIDA = /^Sin plan:\s*(arreglo|dependencias|ordenar)\.(.*)$/gm;
const LINEA_TRANSICION = /^Sin plan:\s*empezado antes del candado\.?\s*$/m;
const PRUEBA = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const HECHA = / \(hecha por [A-Z]{2,3}, \d{4}-\d{2}-\d{2}\)$/;
const RAMA_DE_REA = /^rea\/al-dia-/;

const COMO = [
  "Escriba en la descripción, en una línea propia, una de estas:",
  "- Plan: arquitectura/funciones/<carpeta> (el plan ya unido a main; una línea por plan)",
  "- Sin plan: arreglo. <motivo> (con una prueba que reproduce el error)",
  "- Sin plan: dependencias. <motivo> (solo package.json y pnpm-lock.yaml)",
  "- Sin plan: ordenar. <motivo> (no cambia lo que hace el código)",
  "- Sin plan: empezado antes del candado (solo durante la transición)",
  "Si la función no tiene plan, empiece con /especificar (arquitectura/funciones/LEEME.md).",
].join("\n");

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

const pasa = (motivo: string): Resultado => ({ pasa: true, motivo });
const frena = (motivo: string): Resultado => ({ pasa: false, motivo });

/** Lo que la persona escribió: sin los comentarios de la plantilla y con saltos de línea comunes. */
function limpiar(cuerpo: string): string {
  return cuerpo.replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
}

/** Por qué un plan no vale, o null si vale. */
function faltaDelPlan(carpeta: string, s: Solicitud, base: Base): string | null {
  if (!CARPETA_DE_FUNCION.test(carpeta))
    return `«${carpeta}» no es el nombre de una carpeta de función (AAAA-MM-DD-nombre).`;
  const raiz = `arquitectura/funciones/${carpeta}/`;
  const faltan = ARCHIVOS_DEL_PLAN.filter((archivo) => !base.tieneArchivo(`${raiz}${archivo}`));
  if (faltan.length > 0)
    return `el plan ${raiz} no está completo en main (falta ${faltan.join(", ")}). Primero se une la solicitud del plan.`;
  const tocados = s.cambiados.filter(
    (ruta) => ruta.startsWith(raiz) && ruta !== `${raiz}tareas.md`,
  );
  if (tocados.length > 0)
    return `esta solicitud cambia ${tocados.join(", ")}. Un cambio al plan va en su propia solicitud, antes del código (/especificar en modo cambio).`;
  if (s.cambiados.includes(`${raiz}tareas.md`)) {
    const { quitadas, agregadas } = base.cambiosDe(`${raiz}tareas.md`);
    const soloMarca =
      quitadas.length === agregadas.length &&
      quitadas.every((quitada, i) => {
        const agregada = agregadas[i] ?? "";
        return (
          quitada.startsWith("- [ ] ") &&
          HECHA.test(agregada) &&
          agregada.replace(HECHA, "") === quitada.replace("- [ ] ", "- [x] ")
        );
      });
    if (!soloMarca)
      return `en ${raiz}tareas.md solo se marcan tareas como hechas: «- [ ]» pasa a «- [x]» y se agrega «(hecha por XX, AAAA-MM-DD)», sin cambiar el texto.`;
  }
  return null;
}

/** Por qué una salida no vale, o null si vale. */
function faltaDeLaSalida(tipo: string, motivo: string, s: Solicitud): string | null {
  if (motivo.trim() === "") return `«Sin plan: ${tipo}.» lleva su motivo en la misma línea.`;
  if (
    tipo === "arreglo" &&
    !s.cambiados.some((ruta) => CERRADAS.some((c) => ruta.startsWith(c)) && PRUEBA.test(ruta))
  )
    return "un arreglo lleva la prueba que reproduce el error (un archivo .test o .spec en el código que cambia).";
  if (
    tipo === "dependencias" &&
    !s.cambiados.every(
      (ruta) =>
        ruta === "pnpm-lock.yaml" || ruta === "package.json" || ruta.endsWith("/package.json"),
    )
  )
    return "«dependencias» solo cambia package.json y pnpm-lock.yaml.";
  return null;
}

export function revisarSolicitud(s: Solicitud, base: Base, candado: Candado): Resultado {
  if (!s.cambiados.some((ruta) => CERRADAS.some((c) => ruta.startsWith(c))))
    return pasa("No cambia código de aplicaciones/, paquetes/ ni modulos/.");
  if (s.autor === DEPENDABOT) return pasa("La abrió Dependabot.");

  const cuerpo = limpiar(s.cuerpo);
  const planes = [...cuerpo.matchAll(LINEA_PLAN)].map((m) => m[1] ?? "");
  const salidas = [...cuerpo.matchAll(LINEA_SALIDA)].map((m) => ({
    tipo: m[1] ?? "",
    motivo: m[2] ?? "",
  }));
  const transicion = LINEA_TRANSICION.test(cuerpo);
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

/** Lanzada a mano (sin solicitud): solo pasa en la rama que abre «REA al día», que no cambia código. */
export function sinSolicitud(rama: string): Resultado {
  if (RAMA_DE_REA.test(rama))
    return pasa("Lanzada a mano para «REA al día», que no cambia código.");
  return frena(
    "Esta revisión se lanza a mano solo para «REA al día». En cualquier otra rama corre sola con la solicitud.",
  );
}
