// La conexión del servidor sobre PGlite, para las pruebas y el ensayo de la
// web en el navegador de pruebas. Vive aparte de conexion.ts para que el
// servidor que se publica no cargue PGlite (R9, T4: el paquete del motor).

import { esquema } from "@coddvisor/identidad/base";
import { CAMINO_DE_BUSQUEDA, type Transaccion } from "@coddvisor/identidad/servidor";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { drizzle as drizzlePGlite } from "drizzle-orm/pglite";
import type { Conexion } from "./conexion.ts";

/** Sobre PGlite (pruebas): una sola conexión, con su sesión en el rol de Better Auth. */
export async function conexionPGlite(pg: PGlite): Promise<Conexion> {
  await pg.exec("set role coddvisor_autenticacion");
  return {
    autenticacion: drizzlePGlite({ client: pg, schema: esquema }),
    enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      return pg.transaction(async (tx: Transaction) => {
        await tx.exec("set local role coddvisor_app");
        await tx.exec(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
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
