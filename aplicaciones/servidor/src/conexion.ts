// Las dos conexiones del servidor a la base: Better Auth con su propia
// credencial, cuyo rol solo es miembro de coddvisor_autenticacion (que solo
// toca sus tablas de control), y la aplicación, cada pedido en una
// transacción con el rol coddvisor_app, donde el portero abre la persona o el
// negocio. Nada va en la sesión de la conexión: así sirve detrás de un
// repartidor en modo transacción (PgBouncer, el de Supabase), que no la guarda.

import { esquema } from "@coddvisor/identidad/base";
import {
  type BaseDeLaApp,
  CAMINO_DE_BUSQUEDA,
  ESPERA_POR_UN_CANDADO,
  type Transaccion,
} from "@coddvisor/identidad/servidor";
import type { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  ESPERA_POR_UNA_CONEXION_S,
  SEGUNDOS_POR_CONSULTA_POR_DEFECTO,
} from "./tiempos-de-la-base.ts";

export interface Conexion extends BaseDeLaApp {
  /** Drizzle para Better Auth, con el rol coddvisor_autenticacion. */
  readonly autenticacion: ReturnType<typeof drizzlePGlite> | ReturnType<typeof drizzlePostgres>;
  cerrar(): Promise<void>;
}

/**
 * Sobre PostgreSQL: dos grupos de conexiones, cada uno con su credencial.
 * url: un rol que solo puede tomar coddvisor_app. urlAutenticacion: un rol
 * que hereda coddvisor_autenticacion y nada más. conexiones: cuántas abre
 * cada grupo como máximo (BASE_DE_DATOS_CONEXIONES); si falta, las de
 * postgres.js. segundosPorConsulta: el tope de cada consulta de un pedido de
 * la aplicación (BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA); si falta, el de
 * fábrica, nunca sin tope. esperaPorUnaConexionS: lo más que un pedido espera
 * una conexión libre; si falta, ESPERA_POR_UNA_CONEXION_S. Solo las pruebas
 * de carrera lo acortan: el entorno no lo cambia.
 *
 * Cuando la base tarda, se degrada así: la consulta que pasa el tope se corta
 * (57014), la transacción se deshace entera, la conexión vuelve al grupo y el
 * pedido responde 503 «inténtelo de nuevo» si su ruta traduce los errores de
 * la base (problema.ts de empleo y tesorería, falloDeIdentidad). Un pedido
 * que espera una conexión libre más que esperaPorUnaConexionS se rinde sin
 * empezar (QUEUE_TIMEOUT) y esas mismas rutas también responden 503. Una ruta que
 * no los traduce (la de la cuenta, por ejemplo) todavía responde 500, como
 * cualquier error que llega a app.onError: traducir ahí los que se repiten
 * queda pendiente. En los dos casos no se pierde ni queda a medias ningún
 * dato, y repetirlo con el mismo op_id es seguro.
 *
 * El tope es por consulta, no por pedido: un pedido con n consultas puede
 * durar hasta n topes. El peor de hoy es la lista de negocios del panel del
 * equipo (rutaNegocios en modulos/empleo/servidor/rutas.ts): hasta 100 filas
 * por página y una consulta de zona horaria por fila, unas 103 consultas en
 * una transacción; con el tope de fábrica, en teoría más de 800 s, más que
 * los 150 s en que el motor corta la copia. En la práctica cada una tarda
 * milisegundos; el tope por pedido (transaction_timeout de PostgreSQL 17, o
 * esa lista en una sola consulta) queda pendiente.
 *
 * Better Auth (urlAutenticacion) no lleva este tope: sus consultas las arma
 * su propia librería, fuera de enTransaccion.
 */
export async function conexionPostgres(
  url: string,
  urlAutenticacion: string,
  {
    conexiones,
    segundosPorConsulta = SEGUNDOS_POR_CONSULTA_POR_DEFECTO,
    esperaPorUnaConexionS = ESPERA_POR_UNA_CONEXION_S,
  }: { conexiones?: number; segundosPorConsulta?: number; esperaPorUnaConexionS?: number } = {},
): Promise<Conexion> {
  // En el motor de Supabase, postgres.js no lee por node:net sino por las
  // conexiones de Deno (src/edge/enchufes-de-deno.ts): eso lo decide el
  // paquete del motor, no este archivo.
  const opciones = {
    prepare: false,
    onnotice: () => {},
    queue_timeout: esperaPorUnaConexionS,
    ...(conexiones === undefined ? {} : { max: conexiones }),
  } as const;
  // Un número entero de segundos y nada más: va pegado al SQL de cada pedido.
  // Esta guarda solo cuida el SQL; el rango que tiene sentido (más que el
  // candado, menos que la espera por una conexión) lo exige el entorno
  // (BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA), no esta función.
  if (!Number.isInteger(segundosPorConsulta) || segundosPorConsulta < 1)
    throw new Error("El tope por consulta tiene que ser un número entero de segundos, desde 1");
  const tope = `${segundosPorConsulta}s`;
  const deAutenticacion = postgres(urlAutenticacion, opciones);
  const deLaApp = postgres(url, opciones);
  return {
    autenticacion: drizzlePostgres({ client: deAutenticacion, schema: esquema }),
    async enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      const r = await deLaApp.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_app");
        await tx.unsafe(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
        await tx.unsafe(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`);
        await tx.unsafe(`set local statement_timeout = '${tope}'`);
        return fn({
          async consultar<F>(sql: string, params: readonly unknown[] = []) {
            return (await tx.unsafe(sql, [...params] as never[])) as unknown as F[];
          },
        });
      });
      return r as T;
    },
    async cerrar() {
      await Promise.all([deAutenticacion.end(), deLaApp.end()]);
    },
  };
}
