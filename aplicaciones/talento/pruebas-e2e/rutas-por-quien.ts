// Quién mira cada ruta del enrutador, para marco-en-todas-las-rutas.e2e.ts (RF-TAL-19, EX-18, EX-26).
//
// Es un archivo sin Vite ni React, para que lo lean las dos pruebas que lo necesitan: la de punta a punta
// (que abre cada ruta con quien le toca) y la de vitest `src/rutas-por-quien.test.ts` (que compara esta tabla
// con el enrutador de verdad). Así una ruta nueva sin declarar quién la ve frena la prueba de vitest con el
// nombre de la ruta, y la de punta a punta no necesita leer el código del enrutador (que no puede importar:
// Playwright no sabe cargar las imágenes de Vite).

export type Quien = "visita" | "persona" | "duena" | "equipo";

/** Lo que la siembra deja: los identificadores que piden las rutas con parámetros. */
export interface Datos {
  readonly aviso: string;
  readonly postulacion: string;
  readonly caso: string;
  readonly mensaje: string;
  readonly cambioDeFicha: string;
}

/** Cada ruta con un parámetro (`$id`), y de qué cosa es lo que se pone en su lugar. */
export const IDENTIFICADOR: Readonly<Record<string, (d: Datos) => string>> = {
  "/trabajos/$id": (d) => d.aviso,
  // La ficha acepta la dirección o el identificador del aviso (RF-TAL-31).
  "/aviso/$direccion": (d) => d.aviso,
  "/avisos/$id": (d) => d.aviso,
  "/avisos/$id/postulaciones": (d) => d.aviso,
  "/avisos/$id/postulaciones/$postulacion": (d) => d.aviso,
  "/postulaciones/$id": (d) => d.postulacion,
  "/mis-postulaciones/$id": (d) => d.postulacion,
  "/equipo/$id": (d) => d.caso,
  "/equipo/mensaje/$id": (d) => d.mensaje,
  "/equipo/ficha/$id": (d) => d.cambioDeFicha,
};

interface Entrada {
  /** Quién mira la ruta. Puede mirarla más de una persona: se muestra distinta. */
  readonly quien: readonly Quien[];
  /**
   * La ruta es una dirección vieja que lleva a otra (una redirección de la web): quien la abre termina en
   * una dirección que empieza con esto, o se queda en ella si el enrutador todavía no tiene la nueva.
   */
  readonly llevaA?: string;
  /** La página pone su portada oscura, con la franja al pie; en las demás, la franja es la de la cabecera. */
  readonly portada?: true;
}

/** Cada ruta del enrutador. Una ruta que falte aquí frena `src/rutas-por-quien.test.ts`. */
export const DONDE: Readonly<Record<string, Entrada>> = {
  "/": { quien: ["visita", "persona"], portada: true },
  "/entrar": { quien: ["visita"] },
  "/para-negocios": { quien: ["visita"] },
  "/invitacion": { quien: ["visita"] },
  // Sin su código dice que el enlace está incompleto. Con él, la mira invitacion-al-equipo.e2e.ts en cada caso.
  "/equipo/invitacion": { quien: ["visita"] },
  // #552 la deja como redirección a /aviso/$direccion (la ficha por su dirección, RF-TAL-31).
  "/aviso/$direccion": { quien: ["visita", "persona"], portada: true },
  "/trabajos/$id": { quien: ["visita", "persona"], llevaA: "/aviso/" },
  "/cuenta": { quien: ["persona", "duena"] },
  "/abrir-negocio": { quien: ["persona"], portada: true },
  // Con un aviso ya enviado, el RUC no se corrige y lleva a Mi negocio. La página abierta la revisa
  // corregir-el-ruc.e2e.ts.
  "/corregir-ruc": { quien: ["duena"], llevaA: "/negocio" },
  "/perfil": { quien: ["persona"] },
  "/mis-postulaciones": { quien: ["persona"] },
  "/novedades": { quien: ["persona"] },
  "/mis-postulaciones/$id": { quien: ["persona"] },
  "/avisos": { quien: ["duena"] },
  "/avisos/nuevo": { quien: ["duena"] },
  "/avisos/$id": { quien: ["duena"] },
  "/avisos/$id/postulaciones": { quien: ["duena"], portada: true },
  "/avisos/$id/postulaciones/$postulacion": { quien: ["duena"], portada: true },
  "/postulantes": { quien: ["duena"], llevaA: "/avisos" },
  "/postulaciones/$id": { quien: ["duena"], llevaA: "/avisos/" },
  "/negocio": { quien: ["duena"] },
  "/negocio/inicio": { quien: ["duena"] },
  "/negocio/equipo": { quien: ["duena"] },
  "/equipo": { quien: ["equipo"] },
  "/equipo/cifras": { quien: ["equipo"] },
  "/equipo/personas": { quien: ["equipo"] },
  "/equipo/$id": { quien: ["equipo"] },
  "/equipo/mensaje/$id": { quien: ["equipo"] },
  "/equipo/ficha/$id": { quien: ["equipo"] },
};

/**
 * Lo que falta o sobra entre las rutas del enrutador y esta tabla. Vacío si coinciden. Cada falta dice qué
 * hacer, para que quien agrega una ruta sepa dónde.
 */
export function faltasDeLaTabla(
  caminosDelEnrutador: readonly string[],
  /** Los que ponen su portada, según lo que declara cada ruta. */
  conPortada: readonly string[] = Object.keys(DONDE).filter((c) => DONDE[c]?.portada),
): string[] {
  const sinDeclarar = caminosDelEnrutador
    .filter((c) => !(c in DONDE))
    .map(
      (c) =>
        `${c}: ruta del enrutador sin declarar quién la ve; súmela a DONDE en pruebas-e2e/rutas-por-quien.ts` +
        (c.includes("$") && !(c in IDENTIFICADOR) ? " y a IDENTIFICADOR" : ""),
    );
  const sobran = Object.keys(DONDE)
    .filter((c) => !caminosDelEnrutador.includes(c))
    .map((c) => `${c}: está en DONDE y el enrutador ya no la tiene; quítela`);
  const sobranIdentificadores = Object.keys(IDENTIFICADOR)
    .filter((c) => !caminosDelEnrutador.includes(c))
    .map((c) => `${c}: está en IDENTIFICADOR y el enrutador ya no la tiene; quítela`);
  const sinParametro = caminosDelEnrutador
    .filter((c) => c in DONDE && c.includes("$") && !(c in IDENTIFICADOR))
    .map((c) => `${c}: lleva un parámetro y no está en IDENTIFICADOR`);
  const portadas = caminosDelEnrutador
    .filter((c) => c in DONDE && conPortada.includes(c) !== (DONDE[c]?.portada === true))
    .map((c) => `${c}: su portada en DONDE no es la que declara la ruta`);
  return [...sinDeclarar, ...sobran, ...sobranIdentificadores, ...sinParametro, ...portadas];
}
