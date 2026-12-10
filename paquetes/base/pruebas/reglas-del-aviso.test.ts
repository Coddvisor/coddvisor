// R10, solicitud 3 (T12): las dos reglas del aviso son reglas de la tabla.
// Un aviso rechazado dice con qué motivo, y uno publicado o pausado tiene sus
// dos fechas, aunque el camino que lo escribe se equivoque. Se prueba escribiendo
// directo en la tabla, sin pasar por las puertas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoSuperusuario } from "./apoyo.ts";
import { enNegocio, negocioNuevo, type Negocio, sembrarTalento } from "./talento.ts";

let db: PGlite;
let g: Negocio;
let borrador: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  g = await negocioNuevo(db);
  borrador = crypto.randomUUID();
  const opciones = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), borrador, g.local, opciones],
    );
  });
}, 120_000);

afterAll(async () => {
  await db?.close();
});

/** Corre una sentencia como el dueño de las tablas y deshace todo: la prueba no deja huella. */
async function conDueno(sql: string, params: unknown[] = []): Promise<string | null> {
  await db.exec("begin");
  try {
    await comoSuperusuario(db);
    return await codigoDeError(db, sql, params);
  } finally {
    await db.exec("rollback");
  }
}

describe("RF-TAL-06: un aviso rechazado dice con qué motivo", () => {
  it("RF-TAL-06: pasar un aviso a rechazado sin motivo del equipo lo rechaza la tabla", async () => {
    const codigo = await conDueno("update empleo.aviso set situacion = 'rechazado' where id = $1", [
      borrador,
    ]);
    assert.equal(codigo, "23514");
  });

  it("RF-TAL-06: con un motivo de la lista, rechazar sí se puede", async () => {
    const motivo = (
      await db.query<{ codigo: string }>(
        "select codigo from empleo.motivo_del_equipo where estado = 'activo' limit 1",
      )
    ).rows[0]?.codigo;
    assert.isDefined(motivo, "la base no trae motivos del equipo");
    const codigo = await conDueno(
      "update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = $2 where id = $1",
      [borrador, motivo],
    );
    assert.isNull(codigo);
  });
});

describe("RF-TAL-07: un aviso publicado o pausado tiene sus dos fechas", () => {
  for (const situacion of ["publicado", "pausado"]) {
    it(`RF-TAL-07: pasar un aviso a ${situacion} sin fechas lo rechaza la tabla`, async () => {
      const codigo = await conDueno("update empleo.aviso set situacion = $2 where id = $1", [
        borrador,
        situacion,
      ]);
      assert.equal(codigo, "23514");
    });

    it(`RF-TAL-07: ${situacion} con solo una de las dos fechas también se rechaza`, async () => {
      const codigo = await conDueno(
        "update empleo.aviso set situacion = $2, publicado_en = now() where id = $1",
        [borrador, situacion],
      );
      assert.equal(codigo, "23514");
    });

    it(`RF-TAL-07: ${situacion} con sus dos fechas sí se puede`, async () => {
      const codigo = await conDueno(
        "update empleo.aviso set situacion = $2, publicado_en = now(), vence_en = now() + interval '30 days' where id = $1",
        [borrador, situacion],
      );
      assert.isNull(codigo);
    });
  }
});
