// Las reglas del gancho «verificar al terminar» (.claude/hooks/verificar-al-terminar.mjs).
//
// Cuando Claude termina un turno y la copia tiene cambios en el monorepo nuevo
// (sin guardar, o en la rama y todavía no en main), corre pnpm verificar. Si
// falla, Claude sigue trabajando con el error a la vista. El tope es una vuelta:
// si en la vuelta siguiente vuelve a fallar, el turno termina y la persona ve el
// aviso de que el cambio no está terminado. Así nunca queda en un bucle.
//
// Código puro: no lee archivos ni corre programas. verificar-al-terminar.mjs hace
// eso y le pasa lo que encontró. Aprobado por el fundador el 3-dic-2026.

import { sinColores } from "./formato-reglas.ts";

/** Las carpetas del monorepo nuevo y lo que revisan Biome y los tipos. */
export const CARPETAS = ["aplicaciones/", "paquetes/", "modulos/", "herramientas/"] as const;

/** Los ganchos del monorepo nuevo: los revisan los tipos y sus pruebas. */
export const GANCHOS = /^\.claude\/hooks\/[^/]+\.ts$/;

/** Los archivos de la raíz que cambian cómo se instala o se revisa el monorepo. */
export const ARCHIVOS_DE_LA_RAIZ = [
  "package.json",
  "pnpm-workspace.yaml",
  "pnpm-lock.yaml",
  "biome.json",
  "turbo.json",
  "tsconfig.json",
  "vitest.config.mjs",
  ".nvmrc",
] as const;

/** Lo de fuera del monorepo que leen sus pruebas y pnpm verificar: los colores
 * de la marca (paquetes/tokens exige que digan lo mismo) y los requerimientos
 * de cada ola (herramientas/requerimientos), los de Talento en su propia
 * carpeta. Lo que termina en «/» es una carpeta entera. */
export const LEIDOS_DE_FUERA = [
  "marca/colores.css",
  "arquitectura/requerimientos/",
  "arquitectura/talento/RF-TAL.md",
] as const;

/** Lo que espera el corredor a pnpm verificar. El ajuste le da un poco más al gancho. */
export const TIEMPO_MAXIMO_MS = 280_000;

const LINEAS = 60;

export interface AmbienteVerificar {
  /** La carpeta de arriba del repositorio git donde está `dir`, o null. */
  readonly raizDe: (dir: string) => string | null;
  /** Si el package.json de esa raíz tiene el script «verificar». */
  readonly tieneVerificar: (raiz: string) => boolean;
  /** Las rutas cambiadas, relativas a la raíz: sin guardar, nuevas y en la rama desde main. */
  readonly cambiados: (raiz: string) => readonly string[];
}

export type PlanVerificar =
  | { readonly accion: "nada" }
  | { readonly accion: "correr"; readonly raiz: string };

const NADA: PlanVerificar = { accion: "nada" };

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

export function tocaElMonorepo(rutas: readonly string[]): boolean {
  return rutas.some(
    (ruta) =>
      (ARCHIVOS_DE_LA_RAIZ as readonly string[]).includes(ruta) ||
      LEIDOS_DE_FUERA.some((leido) =>
        leido.endsWith("/") ? ruta.startsWith(leido) : ruta === leido,
      ) ||
      CARPETAS.some((carpeta) => ruta.startsWith(carpeta)) ||
      GANCHOS.test(ruta),
  );
}

export function planearVerificar(entrada: unknown, ambiente: AmbienteVerificar): PlanVerificar {
  if (!esObjeto(entrada) || typeof entrada.cwd !== "string" || entrada.cwd === "") return NADA;
  const raiz = ambiente.raizDe(entrada.cwd);
  if (raiz === null || !ambiente.tieneVerificar(raiz)) return NADA;
  return tocaElMonorepo(ambiente.cambiados(raiz)) ? { accion: "correr", raiz } : NADA;
}

export interface Proceso {
  readonly pid: number;
  readonly ppid: number;
  readonly pgid: number;
}

/**
 * Los procesos que arrancó `raiz`, contándola: lo que el gancho corta si se pasa
 * de tiempo. Es suyo el hijo de uno suyo y el que está en un grupo que encabeza
 * uno suyo, y así aparece también el huérfano, que ya no tiene padre. Turbo y el
 * navegador de las pruebas abren sus propios grupos: cortar uno solo no alcanza.
 *
 * No ve al que quedó sin padre y además en un grupo cuyo líder ya terminó (lo
 * que un paso anidado dejó corriendo antes de acabar): macOS no dice de dónde
 * salió, y cortarlo por suposición podría cortar algo ajeno.
 */
export function arrancadosPor(tabla: readonly Proceso[], raiz: number): number[] {
  const suyos = new Set([raiz]);
  let antes = 0;
  while (suyos.size > antes) {
    antes = suyos.size;
    for (const { pid, ppid, pgid } of tabla) {
      if (suyos.has(ppid) || suyos.has(pgid)) suyos.add(pid);
    }
  }
  return tabla.filter(({ pid }) => suyos.has(pid)).map(({ pid }) => pid);
}

/**
 * Lo que el gancho escribe para Claude Code: nada si pasó; si falló, la orden
 * de seguir trabajando o, en la segunda vuelta, el aviso para la persona.
 */
export function responderVerificar(
  resultado: { readonly codigo: number | null; readonly salida: string; readonly agotado: boolean },
  entrada: unknown,
): string {
  if (resultado.codigo === 0 && !resultado.agotado) return "";
  const que = resultado.agotado
    ? `pnpm verificar no terminó en ${Math.round(TIEMPO_MAXIMO_MS / 60_000)} minutos`
    : "pnpm verificar falló";
  const segundaVuelta = esObjeto(entrada) && entrada.stop_hook_active === true;
  if (segundaVuelta) {
    return JSON.stringify({
      systemMessage: `${que} otra vez. El cambio no está terminado: no lo dé por listo hasta que pase.`,
    });
  }
  const lineas = sinColores(resultado.salida).trim().split("\n");
  const cola = lineas.slice(-LINEAS).join("\n");
  return JSON.stringify({
    decision: "block",
    reason: `${que}: el cambio no está terminado. Arréglelo y corra pnpm verificar otra vez. Si no se puede en este turno, dígale a la persona qué falla. Lo último que dijo:\n${cola}`,
  });
}
