// Las dos conexiones del servidor a la base: Better Auth con su propia
// credencial, cuyo rol solo es miembro de coddvisor_autenticacion (que solo
// toca sus tablas de control), y la aplicación, cada pedido en una
// transacción con el rol coddvisor_app, donde el portero abre la persona o el
// negocio. Nada va en la sesión de la conexión: así sirve detrás de un
// repartidor en modo transacción (PgBouncer, el de Supabase), que no la guarda.

import { esquema } from "@coddvisor/identidad/base";
import type { BaseDeLaApp, Transaccion } from "@coddvisor/identidad/servidor";
import type { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";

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
 * postgres.js.
 */
export async function conexionPostgres(
  url: string,
  urlAutenticacion: string,
  { conexiones }: { conexiones?: number } = {},
): Promise<Conexion> {
  // onread: false, porque el motor de Supabase no implementa la lectura en un
  // búfer propio de node:net, que postgres.js usa si cree estar en Node o en
  // Deno. En Node no cambia lo que hace: solo lee como cualquier conexión (R9).
  const opciones = {
    prepare: false,
    onread: false,
    onnotice: () => {},
    ...(conexiones === undefined ? {} : { max: conexiones }),
  } as const;
  const deAutenticacion = postgres(urlAutenticacion, opciones);
  const deLaApp = postgres(url, opciones);
  return {
    autenticacion: drizzlePostgres({ client: deAutenticacion, schema: esquema }),
    async enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      const r = await deLaApp.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_app");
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
