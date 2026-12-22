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
import { leerCandado, migracionesDe, migrar } from "@coddvisor/base";
import { sembrarPeru } from "@coddvisor/pais-pe";
import { abrirConexion, conexionDeTalento, ejecutorDe } from "./conexion-de-talento.ts";

export interface Corrida {
  /** La conexión, de quien migra (el «postgres» del proyecto). Nunca se imprime. */
  readonly conexion: string;
  /** Una base de esta computadora, de ensayo (no se pide la marca del proyecto). */
  readonly ensayo: boolean;
  readonly soloMirar: boolean;
}

const OPCIONES = ["--solo-mirar", "--ensayo"];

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

  return { conexion: conexionDeTalento(entorno, ensayo), ensayo, soloMirar };
}

/** Migra la base de Talento. Devuelve los nombres que aplicó. */
export async function migrarTalento(
  corrida: Corrida,
  informar: (linea: string) => void = console.log,
): Promise<string[]> {
  const sql = await abrirConexion(corrida);
  try {
    return await migrar({
      migraciones: await migracionesDe("talento-comunidad"),
      candado: await leerCandado("talento-comunidad"),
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
