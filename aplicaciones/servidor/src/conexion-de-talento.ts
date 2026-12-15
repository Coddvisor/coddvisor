// RNF-PRO-05 (R9, T35 y T40): qué conexión acepta cada entrada que toca la
// base de Talento (migrar y preparar). Una sola regla, escrita una vez:
//
// - Sin ensayo: la conexión tiene que ser la del proyecto de Talento
//   (TALENTO_SUPABASE_PROYECTO). Cualquier otra se niega sin tocar nada.
// - Con ensayo: solo vale una base de esta computadora (la imagen de Supabase
//   de un contenedor), nunca una de afuera.
//
// Los mensajes dicen qué variable falta, nunca su valor: el registro de la
// corrida es público.
import { confirmarProyecto, type Ejecutor } from "@coddvisor/base";
import type postgres from "postgres";

const DE_ESTA_COMPUTADORA = new Set(["localhost", "127.0.0.1", "::1"]);

export type Entorno = Readonly<Record<string, string | undefined>>;

/** Devuelve la conexión si cuadra con el modo; si no, lanza sin repetirla. */
export function conexionDeTalento(entorno: Entorno, ensayo: boolean): string {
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
    return conexion;
  }

  const proyecto = entorno.TALENTO_SUPABASE_PROYECTO?.trim();
  if (!proyecto)
    throw new Error(
      "Falta TALENTO_SUPABASE_PROYECTO (la referencia del proyecto de Talento): sin ella no se sabe si la conexión es la de Talento.",
    );
  confirmarProyecto(conexion, proyecto);
  return conexion;
}

/** Una conexión de una sola sesión, sin sentencias preparadas (el repartidor en modo transacción no las admite). */
export async function abrirConexion(corrida: {
  readonly conexion: string;
  readonly ensayo: boolean;
}): Promise<postgres.Sql> {
  const { default: conectar } = await import("postgres");
  return conectar(corrida.conexion, {
    prepare: false,
    max: 1,
    ssl: corrida.ensayo ? false : "require",
    // Los avisos de la base (NOTICE) no van al registro público.
    onnotice: () => {},
  });
}

/** Lo que el migrador y el preparador necesitan de una base, sobre postgres.js. */
export function ejecutorDe(sql: postgres.Sql): Ejecutor {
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
