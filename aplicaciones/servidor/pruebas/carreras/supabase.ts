// Lo que comparten las pruebas de carreras: la imagen de Supabase (PostgreSQL
// 17, la de la base real) en Docker, migrada por su «postgres» como la base
// real (sin superusuario, se salta la seguridad por fila), con la llave del
// portero puesta y un rol de entrada para el servidor.
import { createHash } from "node:crypto";
import { aplicarMigraciones, type Migracion, migracionesDe } from "@coddvisor/base";
import postgres from "postgres";
import {
  GenericContainer,
  type StartedNetwork,
  type StartedTestContainer,
  Wait,
} from "testcontainers";
import type { Entorno, EntornoDelSistema } from "../../src/entorno.ts";

/**
 * La versión de la base real, la misma que el ensayo en Supabase y las copias
 * de respaldo (.github/workflows/ensayo-en-supabase.yml): fijada por su
 * huella y bajada del registro de GitHub, que no frena a quien baja sin cuenta
 * como el de Amazon (R9, T8).
 */
export const IMAGEN =
  "ghcr.io/supabase/postgres:17.12.0.005@sha256:df59ef0172dec80053ea186542ba12c8719bb5ca38abbecffd6b7cd6b4075994";

export async function conectar(url: string): Promise<postgres.Sql> {
  for (let i = 0; i < 60; i++) {
    const sql = postgres(url, { prepare: false, onnotice: () => {} });
    try {
      await sql`select 1`;
      return sql;
    } catch {
      await sql.end().catch(() => {});
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error("La base no respondió");
}

export interface BaseDeSupabase {
  contenedor: StartedTestContainer;
  /** El superusuario de la imagen (supabase_admin), para preparar y mirar. El dueño de la base es postgres, que migra. */
  dueno: postgres.Sql;
  /** host:puerto/postgres, sin usuario. */
  base: string;
}

/**
 * Levanta la imagen de Supabase, aplica las migraciones con su «postgres»
 * (entra desde fuera del contenedor y migra, medido en R10 T9), pone la llave
 * del portero y crea los dos roles de entrada del servidor: prueba_servidor
 * (coddvisor_app) y prueba_autenticacion (coddvisor_autenticacion). La llave es
 * la de Talento o, con el entorno del sistema, la del sistema. Sin
 * migraciones, es la base pública entera. Con migraciones, aplica solo esas:
 * las de la base del ERP (sistema-en-supabase.ts), o las de antes de una
 * migración, y la prueba aplica el resto con migrarComoPostgres.
 */
export async function baseDeSupabase(
  entorno: Entorno | EntornoDelSistema,
  red?: StartedNetwork,
  migraciones?: readonly Migracion[],
): Promise<BaseDeSupabase> {
  let imagen = new GenericContainer(IMAGEN)
    .withEnvironment({ POSTGRES_PASSWORD: "postgres" })
    .withExposedPorts(5432)
    .withCommand(["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"])
    .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/, 2))
    .withStartupTimeout(180_000);
  if (red) imagen = imagen.withNetwork(red).withNetworkAliases("base");
  const contenedor = await imagen.start();
  const base = `${contenedor.getHost()}:${contenedor.getMappedPort(5432)}/postgres`;
  const dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
  await migrarComoPostgres(base, migraciones ?? (await migracionesDe("talento-comunidad")));
  const resumen = (llave: string) => createHash("sha256").update(llave).digest("hex");
  if ("GESTION_PORTERO_LLAVE" in entorno)
    await dueno.unsafe("select portero.poner_llave_de($1, 'sistema')", [
      resumen(entorno.GESTION_PORTERO_LLAVE),
    ]);
  else await dueno.unsafe("select portero.poner_llave($1)", [resumen(entorno.PORTERO_LLAVE)]);
  await dueno.unsafe(
    "create role prueba_servidor login password 'prueba' nosuperuser nobypassrls; grant coddvisor_app to prueba_servidor",
  );
  await dueno.unsafe(
    "create role prueba_autenticacion login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_autenticacion to prueba_autenticacion",
  );
  return { contenedor, dueno, base };
}

/** Aplica esas migraciones como el «postgres» de Supabase, que no es superusuario. */
export async function migrarComoPostgres(
  base: string,
  migraciones: readonly Migracion[],
): Promise<void> {
  const migrar = postgres(`postgres://postgres:postgres@${base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  try {
    await aplicarMigraciones((sql) => migrar.unsafe(sql), migraciones, "postgres");
  } finally {
    await migrar.end();
  }
}
