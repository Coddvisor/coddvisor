// RNF-PRO-05 (R9, T35 y T40): qué conexión acepta cada entrada que toca la
// base de Talento (migrar y preparar). Una sola regla, escrita una vez:
//
// - Sin ensayo: la conexión tiene que ser la del proyecto de Talento
//   (TALENTO_SUPABASE_PROYECTO). Cualquier otra se niega sin tocar nada.
// - Con ensayo: solo vale una base de esta computadora (la imagen de Supabase
//   de un contenedor), nunca una de afuera.
//
// Fuera de esta computadora la conexión va con TLS y comprueba con quién habla:
// el certificado, contra la raíz de Supabase que guarda el repositorio, y el
// nombre del servidor. Lo que diga «sslmode» en la dirección no cambia esto.
//
// Los mensajes dicen qué variable falta, nunca su valor: el registro de la
// corrida es público.
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { confirmarProyecto, type Ejecutor } from "@coddvisor/base";
import type postgres from "postgres";

const DE_ESTA_COMPUTADORA = new Set(["localhost", "127.0.0.1", "::1"]);

export type Entorno = Readonly<Record<string, string | undefined>>;

// El controlador toma estos valores de la dirección por encima de lo que se
// lee del servidor: con «?host=otro» se conectaría a otro servidor aunque el
// servidor escrito sea el correcto. No se aceptan.
const PARAMETROS_QUE_CAMBIAN_EL_DESTINO = [
  "host",
  "hostaddr",
  "port",
  "user",
  "password",
  "dbname",
  "database",
  "service",
  "options",
];

function sinCaminosAlternos(conexion: string): void {
  let url: URL;
  try {
    url = new URL(conexion);
  } catch {
    throw new Error(
      "La conexión no es una cadena de conexión (postgresql://usuario:clave@servidor:puerto/base).",
    );
  }
  for (const nombre of url.searchParams.keys())
    if (PARAMETROS_QUE_CAMBIAN_EL_DESTINO.includes(nombre.toLowerCase()))
      throw new Error(
        "La conexión trae un parámetro que cambia a dónde se conecta (por ejemplo host o port). Use solo usuario, clave, servidor, puerto y base. No se tocó la base.",
      );
}

/** En el repartidor de Supabase, el puerto del modo transacción: por ahí entra el servidor. */
export const PUERTO_DEL_MODO_TRANSACCION = "6543";

/** Devuelve la conexión si cuadra con el modo; si no, lanza sin repetirla. */
export function conexionDeTalento(entorno: Entorno, ensayo: boolean): string {
  const conexion = entorno.TALENTO_MIGRAR_CONEXION?.trim();
  if (!conexion) throw new Error("Falta TALENTO_MIGRAR_CONEXION (la conexión de quien migra).");
  sinCaminosAlternos(conexion);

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

  // Quien migra y prepara toma un candado de la sesión: por el modo transacción
  // del repartidor cada sentencia puede caer en otra sesión y quedaría tomado.
  if (new URL(conexion).port === PUERTO_DEL_MODO_TRANSACCION)
    throw new Error(
      "La conexión para migrar va por el modo transacción del repartidor (puerto 6543). Use la del «Session pooler» (puerto 5432). No se tocó la base.",
    );

  const proyecto = entorno.TALENTO_SUPABASE_PROYECTO?.trim();
  if (!proyecto)
    throw new Error(
      "Falta TALENTO_SUPABASE_PROYECTO (la referencia del proyecto de Talento): sin ella no se sabe si la conexión es la de Talento.",
    );
  confirmarProyecto(conexion, proyecto);
  return conexion;
}

/**
 * La raíz con que Supabase firma los certificados de sus bases y de su
 * repartidor («prod-ca-2021.crt», del panel: Database, Settings, SSL
 * Configuration). Es pública: no es una llave.
 */
export function certificadoDeSupabase(): string {
  return readFileSync(new URL("../supabase/prod-ca-2021.crt", import.meta.url), "utf8");
}

// Con un texto vacío como raíz, Node no falla: vuelve a sus raíces de fábrica.
function exigirCertificado(texto: string): string {
  try {
    new X509Certificate(texto);
  } catch {
    throw new Error(
      "El certificado de Supabase del repositorio está vacío o no es un certificado. No se tocó la base.",
    );
  }
  return texto;
}

/**
 * Una conexión de una sola sesión, sin sentencias preparadas (el repartidor en
 * modo transacción no las admite). Con el servidor en esta computadora va sin
 * cifrar; con cualquier otro, comprueba su certificado y su nombre.
 */
export async function abrirConexion(
  corrida: { readonly conexion: string; readonly ensayo: boolean },
  certificado?: string,
  // Cómo leer y escribir algún tipo de la base, distinto de como lo hace el controlador.
  tipos?: Record<string, postgres.PostgresType>,
): Promise<postgres.Sql> {
  const { default: conectar } = await import("postgres");
  // Los servidores como los va a leer el controlador, que mira «?host=» antes
  // que la dirección. Crear el cliente no abre ninguna conexión.
  const deAqui = conectar(corrida.conexion).options.host.every((s) => DE_ESTA_COMPUTADORA.has(s));
  if (corrida.ensayo && !deAqui)
    throw new Error(
      "El ensayo solo se hace con una base de esta computadora (la imagen de prueba): la conexión apunta a otra. No se tocó la base.",
    );
  return conectar(corrida.conexion, {
    prepare: false,
    max: 1,
    ssl: deAqui
      ? false
      : {
          ca: exigirCertificado(certificado ?? certificadoDeSupabase()),
          rejectUnauthorized: true,
        },
    // Los avisos de la base (NOTICE) no van al registro público.
    onnotice: () => {},
    ...(tipos ? { types: tipos } : {}),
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
