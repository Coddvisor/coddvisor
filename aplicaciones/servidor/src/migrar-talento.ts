// RNF-PRO-05 (R9, T35): la entrada que migra la base de Talento. Lo que decide
// qué se aplica y en qué orden vive en paquetes/base/migrar.ts; esto solo lo
// conecta con una base de verdad (postgres.js), con el paquete del Perú y con
// lo que dice el entorno del flujo.
//
// - Sin --ensayo: la conexión tiene que ser la del proyecto de Talento
//   (TALENTO_SUPABASE_PROYECTO). Cualquier otra se niega sin tocar nada.
// - Con --ensayo: solo vale con una base de esta computadora (la imagen de
//   Supabase de un contenedor), nunca con una de afuera.
// - --solo-mirar: dice qué aplicaría y no toca la base.
//
// Si la base no responde, el flujo falla y no queda nada a medias: cada paso es
// una transacción entera (paquetes/base/migrar.ts). El registro de la corrida es
// público: ningún mensaje de aquí repite la conexión ni su clave.
import {
  confirmarProyecto,
  type Ejecutor,
  leerCandado,
  listarMigraciones,
  migrar,
} from "@coddvisor/base";
import { sembrarPeru } from "@coddvisor/pais-pe";
import type postgres from "postgres";

export interface Corrida {
  /** La conexión, de quien migra (el «postgres» del proyecto). Nunca se imprime. */
  readonly conexion: string;
  /** Una base de esta computadora, de ensayo (no se pide la marca del proyecto). */
  readonly ensayo: boolean;
  readonly soloMirar: boolean;
}

const OPCIONES = ["--solo-mirar", "--ensayo"];
const DE_ESTA_COMPUTADORA = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * Lee el entorno y las opciones, y se niega ante lo que no cuadra. Los mensajes
 * dicen qué variable falta, nunca su valor.
 */
export function leerEntorno(
  entorno: Readonly<Record<string, string | undefined>>,
  argumentos: readonly string[],
): Corrida {
  for (const a of argumentos)
    if (!OPCIONES.includes(a))
      throw new Error(
        `No conozco ${a}. Las opciones son ${OPCIONES.join(" y ")}. No se tocó la base.`,
      );
  const ensayo = argumentos.includes("--ensayo");
  const soloMirar = argumentos.includes("--solo-mirar");

  const conexion = entorno.TALENTO_MIGRAR_CONEXION?.trim();
  if (!conexion) throw new Error("Falta TALENTO_MIGRAR_CONEXION (la conexión de quien migra).");

  if (ensayo) {
    let servidor = "";
    try {
      servidor = new URL(conexion).hostname.replace(/^\[(.*)\]$/, "$1");
    } catch {
      throw new Error(
        "La conexión no es una cadena de conexión (postgresql://usuario:clave@servidor:puerto/base).",
      );
    }
    if (!DE_ESTA_COMPUTADORA.has(servidor))
      throw new Error(
        "El ensayo solo se hace con una base de esta computadora (la imagen de prueba): la conexión apunta a otra. No se tocó la base.",
      );
    return { conexion, ensayo, soloMirar };
  }

  const proyecto = entorno.TALENTO_SUPABASE_PROYECTO?.trim();
  if (!proyecto)
    throw new Error(
      "Falta TALENTO_SUPABASE_PROYECTO (la referencia del proyecto de Talento): sin ella no se sabe si la conexión es la de Talento.",
    );
  confirmarProyecto(conexion, proyecto);
  return { conexion, ensayo, soloMirar };
}

/** Una conexión de una sola sesión, sin sentencias preparadas (el repartidor en modo transacción no las admite). */
async function abrir(corrida: Corrida): Promise<postgres.Sql> {
  const { default: conectar } = await import("postgres");
  return conectar(corrida.conexion, {
    prepare: false,
    max: 1,
    ssl: corrida.ensayo ? false : "require",
    // Los avisos de la base (NOTICE) no van al registro público.
    onnotice: () => {},
  });
}

function ejecutorDe(sql: postgres.Sql): Ejecutor {
  return {
    async consultar(texto, params = []) {
      const filas = await sql.unsafe(texto, params as postgres.ParameterOrJSON<never>[]).values();
      return filas.map((fila) => fila.map((v: unknown) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await sql.unsafe(guion).simple();
      } catch (e) {
        // La conexión sigue abierta: sin esto, la transacción a medias seguiría viva.
        await sql.unsafe("rollback").simple();
        throw e;
      }
    },
  };
}

/** Migra la base de Talento. Devuelve los nombres que aplicó. */
export async function migrarTalento(
  corrida: Corrida,
  informar: (linea: string) => void = console.log,
): Promise<string[]> {
  const sql = await abrir(corrida);
  try {
    return await migrar({
      migraciones: await listarMigraciones(),
      candado: await leerCandado(),
      ejecutor: ejecutorDe(sql),
      soloMirar: corrida.soloMirar,
      sembrar: sembrarPeru,
      informar,
    });
  } finally {
    await sql.end();
  }
}

if (import.meta.main) {
  try {
    const corrida = leerEntorno(process.env, process.argv.slice(2));
    await migrarTalento(corrida);
  } catch (error) {
    // Solo el mensaje: la traza de un error de conexión puede traer la dirección.
    console.error(`✘ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
