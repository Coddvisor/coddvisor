// Las dos conexiones del servidor a la base: Better Auth con su propia
// credencial, cuyo rol solo es miembro de coddvisor_autenticacion (que solo
// toca sus tablas de control), y la aplicación, cada pedido en una
// transacción con el rol coddvisor_app, donde el portero abre la persona o el
// negocio. Nada va en la sesión de la conexión: así sirve detrás de un
// repartidor en modo transacción (PgBouncer, el de Supabase), que no la guarda.

import { esquema } from "@coddvisor/identidad/base";
import type { BaseDeLaApp, Transaccion } from "@coddvisor/identidad/servidor";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export interface Conexion extends BaseDeLaApp {
  /** Drizzle para Better Auth, con el rol coddvisor_autenticacion. */
  readonly autenticacion: ReturnType<typeof drizzlePGlite> | ReturnType<typeof drizzlePostgres>;
  cerrar(): Promise<void>;
}

/** Sobre PGlite (pruebas): una sola conexión, con su sesión en el rol de Better Auth. */
export async function conexionPGlite(pg: PGlite): Promise<Conexion> {
  await pg.exec("set role coddvisor_autenticacion");
  return {
    autenticacion: drizzlePGlite({ client: pg, schema: esquema }),
    enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      return pg.transaction(async (tx: Transaction) => {
        await tx.exec("set local role coddvisor_app");
        return fn({
          async consultar<F>(sql: string, params: readonly unknown[] = []) {
            return (await tx.query<F>(sql, [...params])).rows;
          },
        });
      });
    },
    async cerrar() {},
  };
}

/**
 * Sobre PostgreSQL: dos grupos de conexiones, cada uno con su credencial.
 * url: un rol que solo puede tomar coddvisor_app. urlAutenticacion: un rol
 * que hereda coddvisor_autenticacion y nada más.
 */
export async function conexionPostgres(url: string, urlAutenticacion: string): Promise<Conexion> {
  const opciones = { prepare: false, onnotice: () => {} } as const;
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
