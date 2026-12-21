// La guardia contra el regreso de Zod a la web (RF-TAL-27). La web no nombra a
// Zod: le llega de rebote, por un contrato que arma sus esquemas al cargarse.
// Por eso aquí no se leen las importaciones escritas: se construye la web y se
// mira qué quedó de verdad dentro, y por dónde entró.
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, type Plugin, type Rolldown } from "vite";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const FUENTES_DE_LA_WEB = join(WEB, "src/");
const PROHIBIDOS = /\/node_modules\/(zod|@hono\/zod-openapi|@asteasolutions\/zod-to-openapi)\//;

/** Un archivo del repositorio que metió Zod en lo que la web baja. */
export interface EntradaDeZod {
  /** El archivo propio que importa a Zod: hoy, un contrato. */
  readonly porDonde: string;
  /** Los paquetes prohibidos que se alcanzan desde ese archivo. */
  readonly paquetes: readonly string[];
  /** Los archivos de la web desde los que se llega a él. */
  readonly desde: readonly string[];
}

/**
 * Sube por quienes importan cada módulo de partida y devuelve los primeros que
 * cumplen: desde ahí ya no sigue.
 */
function primerosQueImportan(
  salidas: readonly string[],
  importadores: (id: string) => readonly string[],
  cumple: (id: string) => boolean,
): string[] {
  const vistos = new Set(salidas);
  const pendientes = [...salidas];
  const hallados: string[] = [];
  for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
    if (cumple(id)) {
      hallados.push(id);
      continue;
    }
    for (const otro of importadores(id))
      if (!vistos.has(otro)) {
        vistos.add(otro);
        pendientes.push(otro);
      }
  }
  return hallados;
}

function entradasDe(
  dentro: readonly string[],
  informacion: (id: string) => Rolldown.ModuleInfo | null,
): EntradaDeZod[] {
  const importadores = (id: string) => {
    const info = informacion(id);
    return info ? [...info.importers, ...info.dynamicImporters] : [];
  };
  const propio = (id: string) => !id.includes("/node_modules/");
  const paquetesPorArchivo = new Map<string, Set<string>>();
  for (const id of dentro) {
    const paquete = PROHIBIDOS.exec(id)?.[1];
    if (paquete === undefined) continue;
    for (const archivo of primerosQueImportan([id], importadores, propio)) {
      const paquetes = paquetesPorArchivo.get(archivo) ?? new Set<string>();
      paquetesPorArchivo.set(archivo, paquetes.add(paquete));
    }
  }
  const deLaWeb = (id: string) => id.startsWith(FUENTES_DE_LA_WEB);
  // Desde la carpeta de la web, sin subir a la raíz: la memoria de Turbo no sabría qué se leyó.
  const corto = (id: string) => relative(WEB, id);
  return [...paquetesPorArchivo]
    .map(([archivo, paquetes]) => ({
      porDonde: corto(archivo),
      paquetes: [...paquetes].sort(),
      desde: primerosQueImportan([archivo], importadores, deLaWeb).map(corto).sort(),
    }))
    .sort((a, b) => a.porDonde.localeCompare(b.porDonde));
}

/**
 * Construye la web, sin escribir archivos, y devuelve por dónde entró Zod. Con
 * `entrada` construye solo ese código, como si fuera un archivo de la web: así
 * la prueba comprueba que la guardia sí lo ve.
 */
export async function zodEnLaWeb(entrada?: string): Promise<EntradaDeZod[]> {
  const archivoDeEntrada = join(FUENTES_DE_LA_WEB, "entrada-de-la-guardia.ts");
  let entradas: EntradaDeZod[] | null = null;
  const espia: Plugin = {
    name: "coddvisor-zod-en-la-web",
    enforce: "pre",
    resolveId: (id) => (entrada !== undefined && id === archivoDeEntrada ? id : null),
    load: (id) => (entrada !== undefined && id === archivoDeEntrada ? entrada : null),
    generateBundle(_opciones, piezas) {
      const dentro = Object.values(piezas).flatMap((pieza) =>
        pieza.type === "chunk"
          ? Object.entries(pieza.modules)
              .filter(([, modulo]) => modulo.renderedLength > 0)
              .map(([id]) => id)
          : [],
      );
      // Si la construcción no dijera qué entró, «no hay Zod» pasaría sola.
      if (dentro.length === 0) throw new Error("La construcción no dice qué módulos entraron.");
      entradas = entradasDe(dentro, (id) => this.getModuleInfo(id));
    },
  };
  // Vite respeta el NODE_ENV que ya venga puesto y vitest lo pone en «test»: sin
  // esto se revisaría la web de desarrollo, no la que baja el celular.
  const antes = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    await build({
      root: WEB,
      logLevel: "silent",
      plugins: [espia],
      build: {
        write: false,
        ...(entrada === undefined ? {} : { rolldownOptions: { input: archivoDeEntrada } }),
      },
    });
  } finally {
    // Asignar «undefined» dejaría el texto "undefined": si no había valor, se borra.
    if (antes === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = antes;
  }
  if (entradas === null) throw new Error("La construcción terminó sin revisar lo que entró.");
  return entradas;
}

/** Lo que dice la verificación cuando Zod volvió: el archivo de la web y por dónde. */
export function porDondeEntroZod(entradas: readonly EntradaDeZod[]): string {
  return entradas
    .map(
      (e) =>
        `${e.porDonde} trae ${e.paquetes.join(", ")} a la web, desde ${e.desde.join(", ")}. ` +
        "Lo que la web necesite de un contrato va en una entrada sin Zod, como @coddvisor/empleo/contratos/valores.",
    )
    .join("\n");
}
