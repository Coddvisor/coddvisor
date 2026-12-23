// La migración de R11 de Talento sobre una base que ya tiene postulaciones
// (RNF-SEG-01): llena el negocio de cada fila que ya existe, y no se aplica a
// medias. Migra con el camino real: todas las migraciones de antes, los datos
// con las puertas de antes, y después esta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseVacia, crearMigrador, cuentaDePrueba, MIGRADOR } from "./apoyo.ts";
import { dosNegocios, postulante } from "./salida.ts";
import { avisoVisible, equipo, negocioNuevo, postularComo, sembrarTalento } from "./talento.ts";

const ESTA = "20261216090000_puerta_del_negocio.sql";

/** Las cinco tablas que guardan el negocio de su postulación. */
const CON_NEGOCIO = [
  "postulacion",
  "mensaje",
  "entrevista",
  "postulacion_evento",
  "celular_visto",
] as const;

/** Una base con todas las migraciones de antes de esta. */
async function baseDeAntes(): Promise<PGlite> {
  const todas = await migracionesDe("talento-comunidad");
  assert.isTrue(
    todas.some((m) => m.nombre === ESTA),
    `no está ${ESTA}`,
  );
  const base = await baseVacia();
  await crearMigrador(base);
  await aplicarMigraciones(
    (sql) => base.exec(sql),
    todas.filter((m) => m.nombre < ESTA),
    MIGRADOR,
  );
  return base;
}

/** Aplica esta migración sola, o las que siguen. */
async function aplicar(base: PGlite, cuales: "esta" | "las que siguen"): Promise<void> {
  const todas = await migracionesDe("talento-comunidad");
  await aplicarMigraciones(
    (sql) => base.exec(sql),
    todas.filter((m) => (cuales === "esta" ? m.nombre === ESTA : m.nombre > ESTA)),
    MIGRADOR,
  );
}

/** Aplica esta migración y las que siguen. */
async function aplicarEsta(base: PGlite): Promise<void> {
  await aplicar(base, "esta");
  await aplicar(base, "las que siguen");
}

let db: PGlite;
let antes: Map<string, number>;
/** Con esta sola: una migración que siga puede rellenar otra columna y subir la versión otra vez. */
let despues: Map<string, number>;
beforeAll(async () => {
  db = await baseDeAntes();
  await sembrarTalento(db);
  await dosNegocios(db, await equipo(db));
  antes = await versiones();
  await aplicar(db, "esta");
  despues = await versiones();
  await aplicar(db, "las que siguen");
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
    assert.strictEqual(despues.size, antes.size);
    for (const [fila, v] of antes) assert.strictEqual(despues.get(fila), v + 1, fila);
  });
});

describe("RNF-SEG-01: la migración no se aplica a medias", () => {
  it("RNF-SEG-01: si una fila hija tiene otra cuenta que su postulación, la migración no se aplica y no deja nada", async () => {
    const base = await baseDeAntes();
    try {
      await sembrarTalento(base);
      const g = await negocioNuevo(base);
      const aviso = await avisoVisible(base, g, await equipo(base));
      const p = await postulante(base);
      const id = await postularComo(base, p.cuenta, aviso);
      const otra = await cuentaDePrueba(base);
      // Una fila que hoy ninguna puerta escribe: se pone a mano, sin disparadores.
      await base.exec("begin");
      await base.exec("set local session_replication_role = replica");
      await base.query(
        "update empleo.postulacion_evento set cuenta_id = $2 where postulacion_id = $1",
        [id, otra],
      );
      await base.exec("commit");

      let error: unknown = null;
      try {
        await aplicarEsta(base);
      } catch (e) {
        error = e;
      }
      assert.instanceOf(error, Error, "la migración se aplicó");
      assert.strictEqual(((error as Error).cause as { code?: string }).code, "23514");
      const columna = await base.query(
        "select 1 from pg_catalog.pg_attribute where attrelid = 'empleo.postulacion'::regclass and attname = 'negocio_id'",
      );
      assert.isEmpty(columna.rows, "quedó la columna nueva");
    } finally {
      await base.close();
    }
  }, 300_000);
});
