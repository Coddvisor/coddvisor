// La migración de R11 de Talento sobre una base que ya tiene postulaciones
// (RNF-SEG-01): llena el negocio de cada fila que ya existe, y no se aplica a
// medias. Migra con el camino real: todas las migraciones de antes, los datos
// con las puertas de antes, y después esta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, listarMigraciones } from "../publico.ts";
import { baseVacia, crearMigrador, MIGRADOR } from "./apoyo.ts";
import { dosNegocios } from "./salida.ts";
import { equipo, sembrarTalento } from "./talento.ts";

const ESTA = "20261216090000_puerta_del_negocio.sql";

/** Las cinco tablas que guardan el negocio de su postulación. */
const CON_NEGOCIO = [
  "postulacion",
  "mensaje",
  "entrevista",
  "postulacion_evento",
  "celular_visto",
] as const;

let db: PGlite;
let antes: Map<string, number>;
beforeAll(async () => {
  const todas = await listarMigraciones();
  assert.isTrue(
    todas.some((m) => m.nombre === ESTA),
    `no está ${ESTA}`,
  );
  db = await baseVacia();
  await crearMigrador(db);
  await aplicarMigraciones(
    (sql) => db.exec(sql),
    todas.filter((m) => m.nombre < ESTA),
    MIGRADOR,
  );
  await sembrarTalento(db);
  await dosNegocios(db, await equipo(db));
  antes = await versiones();
  await aplicarMigraciones(
    (sql) => db.exec(sql),
    todas.filter((m) => m.nombre >= ESTA),
    MIGRADOR,
  );
}, 300_000);
afterAll(async () => {
  await db.close();
});

/** La versión de cada fila de las cinco tablas, por tabla e id. */
async function versiones(): Promise<Map<string, number>> {
  const v = new Map<string, number>();
  for (const tabla of CON_NEGOCIO) {
    const filas = await db.query<{ id: string; version: number }>(
      `select id, version from empleo.${tabla}`,
    );
    for (const f of filas.rows) v.set(`${tabla} ${f.id}`, f.version);
  }
  return v;
}

describe("RNF-SEG-01: la migración llena el negocio de lo que ya existe", () => {
  it("RNF-SEG-01: cada postulación que ya existía y lo que cuelga de ella quedan con el negocio del dueño del aviso", async () => {
    for (const tabla of CON_NEGOCIO) {
      const desde =
        tabla === "postulacion"
          ? "empleo.postulacion h join empleo.postulacion p on p.id = h.id"
          : `empleo.${tabla} h join empleo.postulacion p on p.id = h.postulacion_id`;
      const r = await db.query<{ mal: number; todas: number }>(
        `select count(*) filter (where h.negocio_id is distinct from d.negocio_id)::int as mal, count(*)::int as todas
           from ${desde} join control.aviso_publicado_de d on d.aviso_publicado_id = p.aviso_publicado_id`,
      );
      assert.isAbove(r.rows[0]?.todas ?? 0, 0, `no había filas en ${tabla}`);
      assert.strictEqual(r.rows[0]?.mal, 0, `${tabla} quedó con filas de otro negocio`);
    }
  });

  it("RNF-SEG-01: llenar el negocio es un cambio de la fila: su versión sube una vez", async () => {
    const despues = await versiones();
    assert.strictEqual(despues.size, antes.size);
    for (const [fila, v] of antes) assert.strictEqual(despues.get(fila), v + 1, fila);
  });
});
