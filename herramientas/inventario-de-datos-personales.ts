// Los lugares fuera de la base en el inventario de datos personales
// (RNF-PRI-06; plan de R21, filas 13 y 15). El inventario vive en
// arquitectura/consultas/datos-personales.json; las columnas de la base las
// compara paquetes/base/inventario.ts.
//
// Promete: revisarLugares devuelve una falta por línea, que empieza por el
// lugar (o el flujo, el archivo o la empresa) y dice qué le falta; vacío si
// todo cuadra. Revisa solo lo que la máquina puede ver (decisión 11 del plan
// de R21): que cada lugar esté completo; un lugar por cada base, y la región de
// la encendida contra REGIONES_DE_LOS_DATOS; un lugar por cada flujo de GitHub
// que recibe la conexión a una base real;
// el registro del servidor; y el cruce con destinatarios.json en los dos
// sentidos. Lo que no ve (un servicio que se enciende en un panel) lo pregunta
// 06-antes-de-unir.md.
// Asume: el contexto (la lista de quién recibe datos, las regiones, las
// políticas sembradas y los flujos) lo arma quien llama, leído del
// repositorio y de la base migrada.
import { faltaDelPlazo, type Plazo } from "../paquetes/base/inventario.ts";

/** Un lugar fuera de la base: una copia, un registro, un servicio o un flujo. */
export interface Lugar {
  readonly lugar: string;
  readonly que: string;
  readonly para: string;
  readonly plazo: Plazo;
  /** El país donde queda; si sale del Perú, adónde va. */
  readonly pais: string;
  /** La empresa que lo recibe, como la nombra destinatarios.json. */
  readonly empresa: string;
  readonly encendido: boolean;
  /** Con qué se enciende, o con qué condición corre. Obligatoria si está apagado. */
  readonly condicion?: string;
  /** El archivo del repositorio que lo prueba. */
  readonly archivo: string;
  /** Si es un flujo de GitHub: su archivo en .github/workflows/. */
  readonly flujo?: string;
  /** Si es un flujo: si la máquina de GitHub ve datos personales. */
  readonly ve_datos_personales?: boolean;
  /** Si es una base: su proyecto de Supabase, como lo nombra paquetes/base/bases.ts. */
  readonly base?: string;
  /** Si es una base: la región del proyecto de Supabase. Obligatoria si está encendida. */
  readonly region?: string;
}

/** Lo que rodea a los lugares: lo arma quien llama. */
export interface Contexto {
  /** Las empresas de arquitectura/consultas/destinatarios.json. */
  readonly empresas: readonly string[];
  /** Los proyectos de las bases de paquetes/base/bases.ts: cada una tiene su lugar. */
  readonly bases: readonly string[];
  /** REGIONES_DE_LOS_DATOS, importada, no copiada. */
  readonly regiones: readonly string[];
  /** Las claves sembradas en empleo.politica. */
  readonly politicas: readonly string[];
  /** Los archivos de .github/workflows/. */
  readonly flujos: readonly string[];
  /** Los que se conectan a una base real (flujosConBaseReal). */
  readonly flujosConBaseReal: readonly string[];
  /** Si existe un archivo (no una carpeta) del repositorio, por su ruta desde la raíz. */
  readonly existe: (ruta: string) => boolean;
}

/**
 * El archivo donde el servidor arma lo que escribe en su registro. En el motor
 * de Supabase, ese registro lo guarda Supabase, y olvidar a una persona no
 * llega ahí (su cabecera lo dice): por eso es un lugar.
 */
export const REGISTRO_DEL_SERVIDOR = "modulos/identidad/servidor/registro.ts";

const LISTA = "arquitectura/consultas/destinatarios.json";
const TEXTOS = ["lugar", "que", "para", "pais", "empresa", "archivo"] as const;

/**
 * Cómo un flujo recibe la conexión a una base real:
 * - un secreto cuyo nombre lo dice (CONEXION, BASE_DE_DATOS_URL), en
 *   mayúsculas o minúsculas, porque GitHub no las distingue en los secretos;
 * - un secreto cuyo nombre se arma en la corrida (secrets[...]), como en las
 *   copias de respaldo;
 * - todos los secretos a la vez: toJSON(secrets), o secrets: inherit al
 *   llamar a otro flujo;
 * - la dirección de un proyecto de Supabase escrita en el flujo (db.….supabase.co
 *   o el pooler de supabase.com), con la clave en un secreto de otro nombre.
 * Otra dirección escrita en el flujo es la de una base dentro de la máquina,
 * no una real; una llave de la cuenta de Supabase no es una conexión a la base.
 */
const SECRETO_DE_CONEXION = [
  /secrets\s*(?:\.\s*[A-Z0-9_]*(?:CONEXION|BASE_DE_DATOS_URL)|\[)/i,
  /toJSON\s*\(\s*secrets\s*\)/i,
  /^\s*secrets\s*:\s*inherit\b/im,
  /\b(?:db\.[a-z0-9]+\.supabase\.co|[a-z0-9.-]*pooler\.supabase\.com)\b/i,
];

/** Los flujos que reciben la conexión a una base real. */
export function flujosConBaseReal(
  flujos: readonly { readonly nombre: string; readonly texto: string }[],
): string[] {
  return flujos
    .filter((f) => SECRETO_DE_CONEXION.some((patron) => patron.test(f.texto)))
    .map((f) => f.nombre);
}

/** Revisa los lugares del inventario. Vacío si todo cuadra. */
export function revisarLugares(lugares: readonly Lugar[], c: Contexto): string[] {
  const faltas: string[] = [];
  const vistos = new Set<string>();
  for (const l of lugares) {
    const nombre = l.lugar?.trim() || "(un lugar sin nombre)";
    if (vistos.has(nombre)) faltas.push(`${nombre}: está más de una vez en el inventario`);
    vistos.add(nombre);
    for (const campo of TEXTOS)
      if (typeof l[campo] !== "string" || l[campo].trim() === "")
        faltas.push(`${nombre}: le falta ${campo}`);
    if (typeof l.encendido !== "boolean")
      faltas.push(`${nombre}: no dice si está encendido (encendido: true o false)`);
    else if (!l.encendido && !(l.condicion ?? "").trim())
      faltas.push(`${nombre}: está apagado y no dice con qué condición se enciende`);
    const plazo = faltaDelPlazo(l.plazo, c.politicas);
    if (plazo) faltas.push(`${nombre}: ${plazo}`);
    if (l.archivo?.trim()) {
      if (l.archivo.startsWith("/") || l.archivo.split("/").includes(".."))
        faltas.push(
          `${nombre}: el archivo que lo prueba, ${l.archivo}, no es una ruta dentro del repositorio`,
        );
      else if (!c.existe(l.archivo))
        faltas.push(`${nombre}: el archivo que lo prueba, ${l.archivo}, no existe`);
    }
    if (l.empresa?.trim() && !c.empresas.includes(l.empresa))
      faltas.push(
        l.encendido === true
          ? `${nombre}: está encendido y su empresa, ${l.empresa}, no está en ${LISTA}`
          : `${nombre}: nombra a ${l.empresa}, que no está en ${LISTA}`,
      );
    if (l.base !== undefined && !c.bases.includes(l.base))
      faltas.push(`${nombre}: nombra la base ${l.base}, que no está en paquetes/base/bases.ts`);
    if (l.base !== undefined && l.encendido === true && l.region === undefined)
      faltas.push(`${nombre}: es una base encendida y no dice su región («region»)`);
    if (l.base === undefined && l.region !== undefined)
      faltas.push(`${nombre}: dice una región y no nombra su base («base»)`);
    if (l.region !== undefined && !c.regiones.includes(l.region))
      faltas.push(
        `${nombre}: dice la región ${l.region}, y los datos solo pueden vivir en ${c.regiones.join(", ")} (REGIONES_DE_LOS_DATOS)`,
      );
    if (l.flujo !== undefined) {
      if (!c.flujos.includes(l.flujo))
        faltas.push(`${nombre}: nombra el flujo ${l.flujo}, que no existe`);
      if (typeof l.ve_datos_personales !== "boolean")
        faltas.push(
          `${nombre}: es un flujo y no dice si ve datos personales (ve_datos_personales)`,
        );
    }
  }
  for (const b of c.bases) {
    const suyos = lugares.filter((l) => l.base === b).length;
    if (suyos === 0)
      faltas.push(`${b}: está en paquetes/base/bases.ts y ningún lugar la nombra («base»)`);
    if (suyos > 1) faltas.push(`${b}: la nombra más de un lugar («base»)`);
  }
  const flujos = lugares.flatMap((l) => (l.flujo === undefined ? [] : [l.flujo]));
  for (const [i, f] of flujos.entries())
    if (flujos.indexOf(f) !== i) faltas.push(`.github/workflows/${f}: lo nombra más de un lugar`);
  for (const r of c.regiones)
    if (!lugares.some((l) => l.region === r))
      faltas.push(`ningún lugar dice la región ${r}, que REGIONES_DE_LOS_DATOS permite`);
  for (const f of c.flujosConBaseReal)
    if (!lugares.some((l) => l.flujo === f))
      faltas.push(`.github/workflows/${f}: se conecta a una base real y ningún lugar lo nombra`);
  if (!lugares.some((l) => l.archivo === REGISTRO_DEL_SERVIDOR))
    faltas.push(
      `${REGISTRO_DEL_SERVIDOR}: el servidor escribe ahí su registro, que guarda Supabase, y ningún lugar lo nombra`,
    );
  for (const e of c.empresas)
    if (!lugares.some((l) => l.empresa === e))
      faltas.push(`${e}: está en ${LISTA} y ningún lugar del inventario la nombra`);
  return faltas;
}
