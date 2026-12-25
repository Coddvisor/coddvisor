// Lo que comparten las pruebas de la app de códigos (RF-NEG-15): sesiones, la
// prueba de quién es como la anota la entrada, y apps en cada situación.
import type { PGlite } from "@electric-sql/pglite";
import { codigoDeError } from "./apoyo.ts";
import { enPersona, resumen } from "./talento.ts";

/** Una sesión viva de la cuenta, de hace un rato si se pide. */
export async function sesionDe(
  db: PGlite,
  cuenta: string,
  { sistema = "talento", negocio = null as string | null } = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo, negocio_activo_id) values ($1, $2, $3, now() + interval '7 days', $4, $5)",
    [id, cuenta, resumen(id), sistema, negocio],
  );
  return id;
}

/** Corre fn con el rol de la entrada (Better Auth), y confirma. */
export async function comoLaEntrada<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin; set local role coddvisor_autenticacion");
  try {
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Prueba otra vez quién es: nace una sesión, se cierra la de antes y queda la prueba. */
export async function probarQuienEs(
  db: PGlite,
  cuenta: string,
  deAntes: string,
  motivo = "preparar_app",
): Promise<string> {
  const nueva = await sesionDe(db, cuenta);
  await comoLaEntrada(db, () =>
    db.query("select identidad.anotar_prueba($1, $2, $3)", [nueva, deAntes, motivo]),
  );
  return nueva;
}

/**
 * Una sesión que acaba de probar quién es, escrita directo y sin el papel de la
 * entrada: la comprobación de aislamiento contra la base real siembra con quien
 * migra, que no lo tiene.
 */
export async function sesionQueProbo(db: PGlite, cuenta: string): Promise<string> {
  const deAntes = await sesionDe(db, cuenta);
  const nueva = await sesionDe(db, cuenta);
  await db.query("update control.sesion set estado = 'eliminado' where id = $1", [deAntes]);
  await db.query(
    `insert into control.prueba_de_quien_es (id, cuenta_id, sesion_id, sesion_de_antes_id, motivo, vence_en)
       values (gen_random_uuid(), $1, $2, $3, 'preparar_app', now() + interval '10 minutes')`,
    [cuenta, nueva, deAntes],
  );
  return nueva;
}

/** El código de error de una llamada con la persona abierta, o null si pasó. */
export async function fallaEnPersona(
  db: PGlite,
  cuenta: string,
  sql: string,
  p: unknown[],
): Promise<string | null> {
  return enPersona(db, cuenta, () => codigoDeError(db, sql, p));
}

export interface MiApp {
  app_id: string | null;
  situacion: string;
  preparada_en: Date | null;
  vale_desde: Date | null;
  aviso_hasta: Date | null;
  bloqueada: boolean;
  otra_desde: Date | null;
  otra_hasta: Date | null;
}
/** Lo que lee la pantalla de su app. */
export const miApp = (db: PGlite, cuenta: string): Promise<MiApp> =>
  enPersona(
    db,
    cuenta,
    async () => (await db.query<MiApp>("select * from identidad.mi_app()")).rows[0] as MiApp,
  );

/**
 * Una app escrita directo en la situación que se pida: «vale» desde hace un mes,
 * «espera» con su fecha por venir, o «sin_fecha», de quien todavía no da accesos.
 */
export async function appEn(
  db: PGlite,
  cuenta: string,
  situacion: "vale" | "espera" | "sin_fecha" = "vale",
): Promise<string> {
  const id = crypto.randomUUID();
  const vale =
    situacion === "vale"
      ? "now() - interval '28 days'"
      : situacion === "espera"
        ? "now() + interval '47 hours'"
        : "null";
  const desde = situacion === "vale" ? "now() - interval '30 days'" : "now() - interval '1 hour'";
  await db.query(
    `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
       values ($1, $2, 'cifrado', 'activo', 1, ${desde}, ${vale}, now() + interval '7 days')`,
    [id, cuenta],
  );
  return id;
}

/** Quita la app viva de la cuenta, escrito directo: sus sesiones siguen como estaban. */
export async function quitarSuApp(db: PGlite, cuenta: string): Promise<void> {
  await db.query(
    "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'administrador' where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );
}

/** La cuenta cambia su app por una nueva, que todavía espera; su código de la sesión sigue dado. */
export async function ponerEnEspera(db: PGlite, cuenta: string): Promise<void> {
  await quitarSuApp(db, cuenta);
  await appEn(db, cuenta, "espera");
}
