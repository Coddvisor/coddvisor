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

export interface Conexion extends BaseDeLaApp {
  /** Drizzle para Better Auth, con el rol coddvisor_autenticacion. */
  readonly autenticacion: ReturnType<typeof drizzlePGlite> | ReturnType<typeof drizzlePostgres>;
  cerrar(): Promise<void>;
}

/**
 * Lo más que espera un pedido por una conexión libre de su grupo. Con las
 * esperas por un candado cortas (ESPERA_POR_UN_CANDADO), una conexión se
 * suelta pronto; si igual no hay, el pedido falla y se puede repetir, en vez
 * de esperar hasta que el motor corta la copia a los 150 s.
 */
const ESPERA_POR_UNA_CONEXION_S = 10;

/**
 * Sobre PostgreSQL: dos grupos de conexiones, cada uno con su credencial.
 * url: un rol que solo puede tomar coddvisor_app. urlAutenticacion: un rol
 * que hereda coddvisor_autenticacion y nada más. conexiones: cuántas abre
 * cada grupo como máximo (BASE_DE_DATOS_CONEXIONES); si falta, las de
 * postgres.js.
 */
export async function conexionPostgres(
  url: string,
  urlAutenticacion: string,
  { conexiones }: { conexiones?: number } = {},
): Promise<Conexion> {
  // En el motor de Supabase, postgres.js no lee por node:net sino por las
  // conexiones de Deno (src/edge/enchufes-de-deno.ts): eso lo decide el
  // paquete del motor, no este archivo.
  const opciones = {
    prepare: false,
    onnotice: () => {},
    queue_timeout: ESPERA_POR_UNA_CONEXION_S,
    ...(conexiones === undefined ? {} : { max: conexiones }),
  } as const;
  const deAutenticacion = postgres(urlAutenticacion, opciones);
  const deLaApp = postgres(url, opciones);
  return {
    autenticacion: drizzlePostgres({ client: deAutenticacion, schema: esquema }),
    async enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      const r = await deLaApp.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_app");
        await tx.unsafe(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
        await tx.unsafe(`set local lock_timeout = '${ESPERA_POR_UN_CANDADO}'`);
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
