// R8 de Talento, decisión 12: la base hace cumplir los pasos de la
// postulación. Cada prueba escribe directo en la tabla, como el dueño de la
// base, sin pasar por ninguna puerta: lo que la tabla acepta así, lo acepta de
// cualquier puerta futura que se olvide de revisar el catálogo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  equipo,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

/** Corre una sentencia como dueño de la base en una transacción que se deshace, y devuelve su código de error. */
async function intentar(sql: string, params: unknown[]): Promise<string | null> {
  await db.exec("begin");
  try {
    return await codigoDeError(db, sql, params);
  } finally {
    await db.exec("rollback");
  }
}

describe("RF-TAL-12: un paso que el catálogo no permite no entra a la tabla", () => {
  it("RF-TAL-12: de Esta vez no a enviada se rechaza en la tabla", async () => {
    const { id } = await postulacionCon(db, t, "esta_vez_no");
    const codigo = await intentar(
      "update empleo.postulacion set situacion = 'enviada' where id = $1",
      [id],
    );
    assert.strictEqual(
      codigo,
      "23514",
      "la tabla aceptó volver de Esta vez no a Esperando respuesta",
    );
  });

  it("RF-TAL-12: Esta vez no sin motivo se rechaza", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, await personaConPerfil(db), aviso);
    const codigo = await intentar(
      "update empleo.postulacion set situacion = 'esta_vez_no', motivo_codigo = null where id = $1",
      [id],
    );
    assert.strictEqual(codigo, "23514", "la tabla aceptó Esta vez no sin su motivo");
    // Con su motivo, el mismo paso entra: la regla no frena lo permitido.
    const conMotivo = await intentar(
      "update empleo.postulacion set situacion = 'esta_vez_no', motivo_codigo = 'otra_persona' where id = $1",
      [id],
    );
    assert.isNull(conMotivo, "la tabla rechazó un paso que el catálogo permite");
  });

  it("RF-TAL-12: el disparador está encendido siempre, también en una carga con réplica", async () => {
    const r = await db.query<{ habilitado: string }>(
      `select t.tgenabled as habilitado from pg_catalog.pg_trigger t
        where t.tgrelid = 'empleo.postulacion'::regclass and t.tgname = 'pasos_del_catalogo'`,
    );
    assert.strictEqual(
      r.rows[0]?.habilitado,
      "A",
      "el disparador de los pasos no está encendido siempre",
    );
  });
});
