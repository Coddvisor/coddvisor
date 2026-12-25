// Lo que comparten las pruebas del sistema (la gestión del negocio, no
// Talento): la llave del portero del sistema y el acceso de un negocio, que
// todavía nadie de la aplicación escribe («Dar acceso por invitación» pone esa
// puerta). Aquí lo escribe la prueba como dueña de la base.
import type { PGlite } from "@electric-sql/pglite";
import { LLAVE, resumen } from "./talento.ts";

/** La llave del portero del servidor del sistema: distinta de la de Talento. */
export const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;

/**
 * La llave del servidor de un sistema: el portero del equipo abre a la persona
 * solo en el sistema de su llave. La de Talento, para cualquier otro.
 */
export function llaveDe(sistema: string): string {
  return sistema === "sistema" ? LLAVE_DEL_SISTEMA : LLAVE;
}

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

/** Corre fn como la aplicación del sistema, con el negocio abierto por su portero, y confirma. */
export async function enNegocioDelSistema<T>(
  db: PGlite,
  negocio: string,
  cuenta: string,
  fn: () => Promise<T>,
): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
      LLAVE_DEL_SISTEMA,
      cuenta,
      negocio,
    ]);
    if (r.rows[0]?.ok !== true) throw new Error("el portero del sistema no abrió el negocio");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Una sesión del sistema de la cuenta, como la crea Better Auth al entrar con Google: nace con su vencimiento. Devuelve su id. */
export async function sesionDelSistema(db: PGlite, cuenta: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo, entro_con) values ($1, $2, $3, now() + interval '60 days', 'sistema', 'google')",
    [id, cuenta, resumen(id)],
  );
  return id;
}
