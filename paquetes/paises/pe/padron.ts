// El padrón reducido de la SUNAT (R9; plan de R9, decisiones 7 y 8). Lo del
// Perú que la carga y la consulta necesitan: leer una línea, traducir su
// estado y su condición a los 2 bits que guarda la base, y cuántos días vale un
// padrón. La base guarda bits sin saber de qué país son.
//
// Contrato:
// - Una línea se lee como «RUC|nombre|estado|condición|…», con 16 columnas y la
//   última vacía. Un «|» de más corre las columnas: dentro del nombre, el estado
//   se toma contando desde el final; dentro de la dirección, desde el principio.
//   El nombre lo lee aparte leerRazonSocialDelPadron, y la carga lo pide solo
//   para las empresas con negocio (R29); el de una persona natural, nunca.
// - Una línea partida, cortada o pegada a la siguiente está rota: la carga las
//   cuenta y, si son muchas, no entra.
// - Cerrado por defecto: solo «ACTIVO» y «HABIDO» publican. Un estado que el
//   paquete no conoce queda como de baja y marcado, para contarlo en la carga.
// - El RUC que no está bien escrito (prefijo o dígito) no entra: la consulta
//   revisa el dígito antes de mirar, así que nunca podría preguntarse por él.
import { esRucValido } from "./ruc.ts";

/** Los 4 estados que guarda el mapa, en 2 bits por número de RUC. */
export const ESTADOS_EN_PADRON = {
  noExiste: 0,
  activoYHabido: 1,
  noHabido: 2,
  deBaja: 3,
} as const;

export type EstadoEnPadron = (typeof ESTADOS_EN_PADRON)[Exclude<
  keyof typeof ESTADOS_EN_PADRON,
  "noExiste"
>];

/**
 * Los días que puede tener el padrón antes de que la consulta cuente como que
 * no responde (RF-TAL-04). Es un dato del país con fecha: lo siembra este
 * paquete como parámetro (semillas.ts).
 */
export const DIAS_DE_VIGENCIA_DEL_PADRON = 3;

/**
 * Los RUC que todo padrón trae activos y habidos: el de la propia SUNAT. La
 * carga se niega si no vienen así, porque el archivo no es el que se espera.
 */
export const RUC_QUE_SIEMPRE_ESTAN: readonly string[] = ["20131312955"];

/** El estado del contribuyente que puede publicar (si además está habido). */
const ACTIVO = "ACTIVO";
const HABIDO = "HABIDO";

/**
 * Los estados que ya se vieron en el padrón, cortados a 20 letras como los
 * entrega la SUNAT (medidos por R9, T21, el 15-dic-2026). Ninguno publica
 * salvo ACTIVO; uno nuevo tampoco, y la carga lo cuenta para mirarlo.
 */
const ESTADOS_CONOCIDOS: ReadonlySet<string> = new Set([
  ACTIVO,
  "BAJA DE OFICIO",
  "BAJA DEFINITIVA",
  "BAJA PROVISIONAL",
  "BAJA PROV. POR OFICI",
  "BAJA NO ACTIV. SISEV",
  "BAJA MULT.INSCR. Y O",
  "SUSPENSION TEMPORAL",
  "NUM. INTERNO IDENTIF",
  "INHABILITADO-VENT.UN",
  "OTROS OBLIGADOS",
  "ANULACION - ERROR SU",
  "ANULACION - ACTO ILI",
  "ANUL.PROVI.-ACTO ILI",
  "PENDIENTE DE INI. DE",
]);

/** Cuántas columnas tiene una línea del padrón reducido (la última, vacía). */
const COLUMNAS = 16;

export interface RucEnPadron {
  /** El prefijo del RUC: el tramo del mapa. */
  readonly tramo: string;
  /** Las ocho cifras entre el prefijo y el dígito. */
  readonly numero: number;
}

export interface LineaDelPadron extends RucEnPadron {
  readonly estado: EstadoEnPadron;
  /** Falso cuando el estado del contribuyente no está entre los conocidos. */
  readonly conocido: boolean;
}

/** Dónde cae un RUC en el mapa, o null si no está bien escrito. */
export function rucEnPadron(ruc: string): RucEnPadron | null {
  if (!esRucValido(ruc)) return null;
  return { tramo: ruc.slice(0, 2), numero: Number(ruc.slice(2, 10)) };
}

/** Si la primera línea del archivo es la del padrón reducido de la SUNAT. */
export function esEncabezadoDelPadron(linea: string): boolean {
  const c = linea.split("|");
  return (
    c.length === COLUMNAS &&
    c[0] === "RUC" &&
    (c[2] ?? "").startsWith("ESTADO") &&
    (c[3] ?? "").startsWith("CONDICI")
  );
}

/** Lo que dice la línea si el estado empieza en esa columna. */
function leerDesde(c: readonly string[], columna: number) {
  const estado = c[columna] ?? "";
  const conocido = ESTADOS_CONOCIDOS.has(estado);
  return {
    conocido,
    estado:
      estado !== ACTIVO
        ? ESTADOS_EN_PADRON.deBaja
        : c[columna + 1] === HABIDO
          ? ESTADOS_EN_PADRON.activoYHabido
          : ESTADOS_EN_PADRON.noHabido,
  };
}

/** Dos líneas sin su salto suman 31 columnas o más. */
const estanPegadas = (columnas: number) => columnas >= 2 * COLUMNAS - 1;

/** Lee una línea del padrón. Null si no es la línea de un RUC bien escrito. */
export function leerLineaDelPadron(linea: string): LineaDelPadron | null {
  const c = linea.split("|");
  if (c.length < COLUMNAS) return null;
  const donde = rucEnPadron(c[0] ?? "");
  if (!donde) return null;
  const sobran = c.length - COLUMNAS;
  // El estado está en su columna, o corrido por los «|» del nombre. En una
  // línea pegada, contar desde el final leería el estado del RUC siguiente.
  const lecturas = [leerDesde(c, 2)];
  if (sobran > 0 && !estanPegadas(c.length)) lecturas.push(leerDesde(c, 2 + sobran));
  // Si las dos se entienden, manda la que menos deja publicar.
  const entendidas = lecturas.filter((l) => l.conocido);
  const [primera] = (entendidas.length ? entendidas : lecturas).sort((a, b) => b.estado - a.estado);
  return { ...donde, ...(primera ?? { conocido: false, estado: ESTADOS_EN_PADRON.deBaja }) };
}

/**
 * Si la línea está dañada: no empieza con once cifras, le faltan columnas o
 * trae pegada la siguiente. Un RUC con el dígito mal no la daña.
 */
export function esLineaRota(linea: string): boolean {
  if (linea === "") return false;
  const c = linea.split("|");
  return c.length < COLUMNAS || estanPegadas(c.length) || !/^\d{11}$/.test(c[0] ?? "");
}

/**
 * El RUC de una línea sin partirla entera: la carga lo mira en cada línea del
 * archivo antes de decidir si le importa el nombre.
 */
export const rucDeLaLinea = (linea: string): string => linea.slice(0, linea.indexOf("|"));

/**
 * La razón social de la línea, o null si no se sabe dónde termina: con un «|»
 * de más no se distingue el nombre de lo que sigue.
 */
export function leerRazonSocialDelPadron(linea: string): string | null {
  const c = linea.split("|");
  return c.length === COLUMNAS ? c[1]?.trim() || null : null;
}
