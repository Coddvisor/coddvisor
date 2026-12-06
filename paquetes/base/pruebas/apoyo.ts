// Lo que comparten las pruebas de la base. PGlite corre como superusuario y se
// salta la seguridad por fila: toda prueba de permisos o de aislamiento pasa
// por comoRol(), que cambia a un rol de la aplicación dentro de la transacción.
import { PGlite } from "@electric-sql/pglite";
import { aplicarMigraciones, listarMigraciones } from "../publico.ts";

/** El rol que aplica las migraciones en las pruebas. Como el «postgres» de Supabase, no es superusuario. */
export const MIGRADOR = "prueba_migrador";

/** Una base nueva con todas las migraciones aplicadas por un rol sin superusuario. */
export async function baseMigrada(): Promise<PGlite> {
  const db = await PGlite.create();
  await crearMigrador(db);
  await aplicarMigraciones((sql) => db.exec(sql), await listarMigraciones(), MIGRADOR);
  return db;
}

export async function crearMigrador(db: PGlite): Promise<void> {
  await db.exec(
    `create role ${MIGRADOR} login createrole nosuperuser nobypassrls; grant create on database postgres to ${MIGRADOR};`,
  );
}

/** Corre fn dentro de una transacción que siempre se deshace: cada prueba deja la base como estaba. */
export async function enTransaccion<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    return await fn();
  } finally {
    await db.exec("rollback");
  }
}

/** Cambia de rol hasta el final de la transacción en curso. */
export async function comoRol(
  db: PGlite,
  rol: "coddvisor_app" | "coddvisor_libros" | typeof MIGRADOR,
): Promise<void> {
  await db.exec(`set local role ${rol}`);
}

/** Vuelve al superusuario de PGlite dentro de la transacción en curso. */
export async function comoSuperusuario(db: PGlite): Promise<void> {
  await db.exec("reset role");
}

/**
 * Corre una sentencia que debe fallar y devuelve su código (SQLSTATE o CVxxx),
 * o null si no falló. Usa un punto de guardado para que la transacción siga viva.
 */
export async function codigoDeError(
  db: PGlite,
  sql: string,
  params?: unknown[],
): Promise<string | null> {
  await db.exec("savepoint intento");
  try {
    await db.query(sql, params);
    await db.exec("release savepoint intento");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint intento");
    const codigo = (e as { code?: unknown }).code;
    if (typeof codigo !== "string") throw e;
    return codigo;
  }
}

/** Monedas de prueba: ninguna es de un país (el núcleo no conoce países). */
export async function monedasDePrueba(db: PGlite): Promise<void> {
  await db.exec(
    `insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2), ('XBB', 'B', 0)`,
  );
}

/** Una tabla de negocio con un importe, creada como la crearía un módulo. */
export async function tablaDeCobros(db: PGlite): Promise<void> {
  await db.exec(`
    create schema if not exists prueba;
    grant usage on schema prueba to coddvisor_app, coddvisor_libros;
    create table prueba.cobro (
      tenant_id uuid not null,
      id uuid not null,
      monto nucleo.importe not null,
      moneda_codigo text not null,
      moneda_decimales smallint not null,
      creado_en timestamptz not null,
      creado_por uuid,
      actualizado_en timestamptz not null,
      actualizado_por uuid,
      version integer not null,
      constraint cobro_pkey primary key (tenant_id, id)
    );
    select nucleo.preparar_tabla('prueba.cobro', 'negocio');
  `);
}

/** Dos identificadores nuevos en cada corrida: ninguna prueba depende de un id escrito a mano. */
export const UNO = crypto.randomUUID();
export const DOS = crypto.randomUUID();

/**
 * Una cuenta nueva, como la deja Better Auth al entrar: con su alta permitida
 * vigente y el correo verificado (sin eso la base no la deja nacer, RF-TAL-01).
 * Corre como el dueño de la base.
 */
export async function cuentaDePrueba(db: PGlite, correo?: string): Promise<string> {
  const id = crypto.randomUUID();
  const c = correo ?? `persona-${id}@example.com`;
  await db.query(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [c],
  );
  await db.query(
    "insert into control.cuenta (id, nombre, correo, correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, c],
  );
  return id;
}
