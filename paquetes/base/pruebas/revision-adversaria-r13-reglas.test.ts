// Revisión adversaria de la solicitud 1 de R13 de Talento: pruebas que fallan.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import { avisoVisible, type Equipo, equipo, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let lucia: Equipo;
let caso: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  lucia = await equipo(db);
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, lucia);
  caso = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    )
  ).rows[0]?.id as string;
});

afterAll(async () => {
  await db?.close();
});

describe("RF-TAL-25: R13, revisión adversaria de las reglas", () => {
  it("RF-TAL-25 (A3): un caso resuelto no cambia de quién lo resolvió", async () => {
    const otra = await cuentaDePrueba(db);
    await db.exec("begin");
    try {
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.revision_del_equipo set resuelto_por = $1 where id = $2",
          [otra, caso],
        ),
        "el caso aprobado por Lucía ahora dice que lo resolvió otra cuenta",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-25 (A4): un caso aprobado no pasa a rechazado sin decir quién", async () => {
    const motivo = (
      await db.query<{ codigo: string }>("select codigo from empleo.motivo_del_equipo limit 1")
    ).rows[0]?.codigo;
    await db.exec("begin");
    try {
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.revision_del_equipo set situacion = 'rechazada', motivo_codigo = $1, resuelto_por = null where id = $2",
          [motivo, caso],
        ),
        "un caso resuelto cambió de decisión y quedó sin quién",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-25 (A5, RF-TAL-06): la puerta de empleo no vacía el nombre de una decisión de hoy", async () => {
    const fila = (
      await db.query<{ id: string }>(
        "select id from control.lectura_del_equipo where revision_id = $1 and puerta = 'decision'",
        [caso],
      )
    ).rows[0]?.id;
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_puertas_empleo");
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.lectura_del_equipo set cuenta_id = null where id = $1",
          [fila],
        ),
        "quien decidió hoy se borró antes del plazo de la política",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});
