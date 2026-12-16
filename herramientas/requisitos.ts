// Decide si la computadora tiene lo que pide herramientas/equipo.json.
//
// Es código puro: no lee archivos ni corre programas. preparar.mjs hace eso y le
// pasa lo que encontró. Así se prueba sin depender de la computadora.

/** Cómo se escribe una herramienta en equipo.json. */
export interface Herramienta {
  readonly id: string;
  readonly nombre: string;
  readonly para: string;
  readonly orden: readonly string[];
  /** De dónde sale la versión que se pide. Sin esto, basta con que exista. */
  readonly version?: {
    readonly de: "package.json";
    readonly campo: "engines.node" | "packageManager";
  };
  /** La capa del stack a la que sirve: F0 a F6. Las fases son capas, no el calendario. */
  readonly capa: string;
  /**
   * La carpeta que la vuelve necesaria: se pide desde que existe, por ejemplo
   * aplicaciones/movil para Maestro. Sin esto, se pide desde el principio.
   */
  readonly carpeta?: string;
  readonly obligatoria: boolean;
  readonly instalar: string;
}

/** Lo que importa de package.json para leer las versiones. */
export interface Paquete {
  readonly packageManager?: string;
  readonly engines?: { readonly node?: string };
}

export type Estado = "bien" | "falta" | "no-responde" | "otra-version" | "mas-adelante";

/**
 * Lo que dio cada programa: su salida; null si no existe; o, si existe pero
 * salió con error, lo primero que contestó (por ejemplo, que falta aceptar la
 * licencia de Xcode).
 */
export type Salida = string | null | { readonly noResponde: string };

export interface Resultado {
  readonly herramienta: Herramienta;
  readonly estado: Estado;
  /** La versión que se encontró, o null si no se encontró el programa. */
  readonly encontrada: string | null;
  /** Lo que contestó un programa que está pero no responde; null en los demás casos. */
  readonly motivo: string | null;
  /** La regla de versión: «>=26.13.1», «12.23.0», o null si basta con que exista. */
  readonly regla: string | null;
  /** Si este resultado no deja seguir. */
  readonly frena: boolean;
}

/** Saca la primera versión de la salida de un programa: «git version 2.39.5» da «2.39.5». */
export function leerVersion(texto: string): string | null {
  const encontrada = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(texto);
  if (!encontrada) return null;
  return `${encontrada[1]}.${encontrada[2]}.${encontrada[3] ?? "0"}`;
}

function partes(version: string): [number, number, number] {
  const leida = leerVersion(version);
  if (!leida) throw new Error(`No es una versión: «${version}»`);
  const [mayor = 0, menor = 0, parche = 0] = leida.split(".").map(Number);
  return [mayor, menor, parche];
}

/** Negativo si a es anterior a b, cero si son iguales y positivo si a es posterior. */
export function compararVersiones(a: string, b: string): number {
  const pa = partes(a);
  const pb = partes(b);
  for (let i = 0; i < 3; i++) {
    const diferencia = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diferencia !== 0) return diferencia;
  }
  return 0;
}

/** Solo se aceptan dos formas: «>=X.Y.Z» (esa o más nueva) y «X.Y.Z» (exacta). */
export function cumple(version: string, regla: string): boolean {
  const limpia = regla.trim();
  if (limpia.startsWith(">=")) return compararVersiones(version, limpia.slice(2)) >= 0;
  if (/^\d+\.\d+\.\d+$/.test(limpia)) return compararVersiones(version, limpia) === 0;
  throw new Error(`Regla de versión que no se entiende: «${regla}». Use «>=X.Y.Z» o «X.Y.Z».`);
}

/** «pnpm@12.23.0+sha512.…» da «12.23.0». */
export function versionDePackageManager(campo: string): string {
  const encontrada = /^pnpm@(\d+\.\d+\.\d+)(\+.*)?$/.exec(campo);
  if (!encontrada?.[1]) throw new Error(`packageManager debe ser «pnpm@X.Y.Z»: dice «${campo}»`);
  return encontrada[1];
}

/** La regla de versión de una herramienta, leída de package.json. */
export function reglaDe(herramienta: Herramienta, paquete: Paquete): string | null {
  const version = herramienta.version;
  if (!version) return null;
  if (version.campo === "engines.node") {
    const regla = paquete.engines?.node;
    if (!regla) throw new Error("package.json no dice engines.node");
    return regla;
  }
  if (!paquete.packageManager) throw new Error("package.json no dice packageManager");
  return versionDePackageManager(paquete.packageManager);
}

/** «F4» da 4. */
export function numeroDeFase(fase: string): number {
  const encontrada = /^F(\d+)$/.exec(fase);
  if (!encontrada) throw new Error(`Fase que no se entiende: «${fase}». Se escribe F0, F1, F2…`);
  return Number(encontrada[1]);
}

/**
 * Revisa cada herramienta contra lo encontrado. `encontradas` tiene, por id, la
 * salida del programa o null si no se pudo correr. `carpetas` son las carpetas
 * de las herramientas que ya existen en el repositorio.
 */
export function revisar(
  herramientas: readonly Herramienta[],
  paquete: Paquete,
  encontradas: ReadonlyMap<string, Salida>,
  carpetas: ReadonlySet<string>,
): Resultado[] {
  return herramientas.map((herramienta): Resultado => {
    numeroDeFase(herramienta.capa);
    const regla = reglaDe(herramienta, paquete);
    if (herramienta.carpeta !== undefined && !carpetas.has(herramienta.carpeta)) {
      return {
        herramienta,
        estado: "mas-adelante",
        encontrada: null,
        motivo: null,
        regla,
        frena: false,
      };
    }
    const salida = encontradas.get(herramienta.id) ?? null;
    if (salida !== null && typeof salida !== "string") {
      return {
        herramienta,
        estado: "no-responde",
        encontrada: null,
        motivo: salida.noResponde,
        regla,
        frena: herramienta.obligatoria,
      };
    }
    const encontrada = salida === null ? null : leerVersion(salida);
    let estado: Estado = "bien";
    if (encontrada === null) estado = "falta";
    else if (regla !== null && !cumple(encontrada, regla)) estado = "otra-version";
    return {
      herramienta,
      estado,
      encontrada,
      motivo: null,
      regla,
      frena: estado !== "bien" && herramienta.obligatoria,
    };
  });
}

/** Las líneas que preparar.mjs muestra por una herramienta. */
export function lineasDe(resultado: Resultado): string[] {
  const h = resultado.herramienta;
  const pide = resultado.regla ? ` (pide ${resultado.regla})` : "";
  if (resultado.estado === "bien") return [`  ✓ ${h.nombre} ${resultado.encontrada}${pide}`];
  if (resultado.estado === "mas-adelante") {
    return [`    ${h.nombre}: hace falta cuando exista ${h.carpeta}/ (capa ${h.capa}).`];
  }
  const marca = resultado.frena ? "✗" : "!";
  const tipo = h.obligatoria ? "Obligatoria" : "Recomendada";
  if (resultado.estado === "no-responde") {
    return [
      `  ${marca} ${h.nombre}: está, pero no responde. ${tipo}: ${h.para}.`,
      `    Contestó: «${resultado.motivo}»`,
      "    Cómo: haga lo que pide ese mensaje y corra de nuevo.",
    ];
  }
  const que = resultado.estado === "falta" ? "no se encontró" : `tiene ${resultado.encontrada}`;
  return [`  ${marca} ${h.nombre}: ${que}${pide}. ${tipo}: ${h.para}.`, `    Cómo: ${h.instalar}`];
}
