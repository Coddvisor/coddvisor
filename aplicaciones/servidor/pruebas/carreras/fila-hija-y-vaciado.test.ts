// Una fila que cuelga de una postulación tiene la cuenta de su postulación o
// ninguna, también si la postulación se vacía en ese momento (RNF-SEG-01,
// RF-TAL-16; 02, «La octava clase»). Lo encontró la revisión adversaria de
// R11: el disparador negocio copiaba la cuenta con un select sin candado, y
// la clave foránea traba en modo «key share», que no choca con vaciar. Ahora
// el disparador lee la postulación «for share»: espera al vaciado y copia lo
// que quedó, aunque la puerta que inserta no la haya trabado antes. Necesita
// dos conexiones a la vez: PostgreSQL 17 de verdad en Docker (Testcontainers).
import { createHash } from "node:crypto";
import { aplicarMigraciones, migracionesDe } from "@coddvisor/base";
import { MIGRADOR, sqlDelMigrador } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { postulante } from "../../../../paquetes/base/pruebas/salida.ts";
import {
  avisoVisible,
  equipo,
  negocioNuevo,
  postularComo,
  sembrarTalento,
} from "../../../../paquetes/base/pruebas/talento.ts";

let contenedor: StartedPostgreSqlContainer;
let dueno: postgres.Sql;
/** La postulación de Ana, con su cuenta. */
let postulacion: string;
let cuentaDeAna: string;

/**
 * Las ayudas de paquetes/base sobre una conexión de PostgreSQL de verdad:
 * hablan con query y exec, como PGlite. Una sola conexión, para que sus
 * begin, set local role y commit caigan en la misma sesión.
 */
function comoPGlite(c: postgres.ReservedSql): PGlite {
  return {
    query: async (sql: string, params?: unknown[]) => ({
      rows: [...(await c.unsafe(sql, (params ?? []) as never[]))],
    }),
    exec: async (sql: string) => {
      await c.unsafe(sql);
      return [];
    },
  } as unknown as PGlite;
}

beforeAll(async () => {
  contenedor = await new PostgreSqlContainer("postgres:17.12").start();
  // Las ayudas mandan el jsonb ya escrito como texto, como lo recibe PGlite.
  const jsonb = (to: number) => ({
    to,
    from: [to],
    serialize: (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v)),
    parse: (s: string) => JSON.parse(s),
  });
  dueno = postgres(contenedor.getConnectionUri(), {
    prepare: false,
    onnotice: () => {},
    types: { json: jsonb(114), jsonb: jsonb(3802) },
  });
  await dueno.unsafe(sqlDelMigrador("test"));
  const migrar = postgres(contenedor.getConnectionUri(), {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });
  await aplicarMigraciones(
    (sql) => migrar.unsafe(sql),
    await migracionesDe("talento-comunidad"),
    MIGRADOR,
  );
  await migrar.end();
  const c = await dueno.reserve();
  try {
    const db = comoPGlite(c);
    await sembrarTalento(db);
    const t = await equipo(db);
    const a = await negocioNuevo(db);
    const aviso = await avisoVisible(db, a, t);
    cuentaDeAna = (await postulante(db)).cuenta;
    postulacion = await postularComo(db, cuentaDeAna, aviso);
  } finally {
    c.release();
  }
}, 300_000);
afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

/** Vacía la postulación en una transacción y, antes de confirmar, otra le inserta un mensaje sin trabarla. */
async function carrera(id: string) {
  const texto = `Mensaje ${createHash("sha256").update(id).digest("hex").slice(0, 8)}`;
  const vacia = await dueno.reserve();
  const escribe = await dueno.reserve();
  try {
    // 1. Se vacía la postulación (lo que hace olvidar), sin confirmar todavía.
    await vacia.unsafe("begin");
    await vacia.unsafe("select empleo.vaciar_postulacion($1)", [id]);
    // 2. Otra transacción le inserta un mensaje sin trabar antes la postulación.
    await escribe.unsafe("begin");
    await escribe.unsafe("set local lock_timeout = '10s'");
    const insertar = escribe
      .unsafe(
        `insert into empleo.mensaje (id, postulacion_id, cuenta_id, quien, texto, escrito_en)
         values (gen_random_uuid(), $1, null, 'negocio', $2, clock_timestamp())`,
        [id, texto],
      )
      .then(
        () => null,
        (e: { code?: string }) => e.code ?? "error",
      );
    // Si la base la hace esperar al vaciado, sigue esperando hasta aquí.
    await new Promise((r) => setTimeout(r, 1000));
    await vacia.unsafe("commit");
    const error = await insertar;
    await escribe.unsafe(error === null ? "commit" : "rollback");
    const filas = await dueno.unsafe<{ cuenta: string | null; de_la_postulacion: string | null }[]>(
      `select m.cuenta_id as cuenta, p.cuenta_id as de_la_postulacion
         from empleo.mensaje m join empleo.postulacion p on p.id = m.postulacion_id
        where m.texto = $1`,
      [texto],
    );
    return { error, filas };
  } finally {
    vacia.release();
    escribe.release();
  }
}

describe("RF-TAL-16: la cuenta de una fila hija no se copia de una postulación que se está vaciando", () => {
  it("RF-TAL-16: si la postulación se vacía mientras otra transacción le inserta un mensaje sin trabarla, el mensaje espera al vaciado y la base lo rechaza", async () => {
    const { error, filas } = await carrera(postulacion);
    expect(
      filas,
      `el mensaje quedó con la cuenta ${filas[0]?.cuenta} (Ana es ${cuentaDeAna}) y su postulación con ${filas[0]?.de_la_postulacion}`,
    ).toEqual([]);
    // Sin cuenta, el mensaje no puede llevar texto: lo rechaza el check del olvido.
    expect(error).toBe("23514");
  });
});
