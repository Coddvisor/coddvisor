// Lo que comparten las pruebas del sistema (la gestión del negocio, no
// Talento): la llave del portero del sistema y el acceso de un negocio, que
// todavía nadie de la aplicación escribe («Dar acceso por invitación» pone esa
// puerta). Aquí lo escribe la prueba como dueña de la base.
import type { PGlite } from "@electric-sql/pglite";
import { resumen } from "./talento.ts";

/** La llave del portero del servidor del sistema: distinta de la de Talento. */
export const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;

/** Anota la llave del servidor del sistema. */
export async function sembrarElSistema(db: PGlite): Promise<void> {
  await db.query("select portero.poner_llave_de($1, 'sistema')", [resumen(LLAVE_DEL_SISTEMA)]);
}

/**
 * Le da el sistema a un negocio, desde hace un minuto y sin fin, o con las
 * fechas dadas como expresiones de SQL. Devuelve el id de la fila.
 */
export async function darElSistema(
  db: PGlite,
  negocio: string,
  { desde = "now() - interval '1 minute'", hasta = "null" } = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde, vigente_hasta)
     values ($1, $2, 'sistema', ${desde}, ${hasta})`,
    [id, negocio],
  );
  return id;
}
