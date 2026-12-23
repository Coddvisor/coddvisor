// La migración de R8 de Talento que le da su local a cada entrevista, sobre una
// base que ya tiene entrevistas (RF-TAL-11, T23). Migra con el camino real:
// todas las migraciones de antes, los datos con las puertas de antes, y
// después esta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseVacia, codigoDeError, crearMigrador, MIGRADOR } from "./apoyo.ts";
import { dosNegocios } from "./salida.ts";
import { equipo, sembrarTalento } from "./talento.ts";

const ESTA = "20270110100000_el_proceso_sigue.sql";

type Fila = Record<string, unknown> & { id: string; version: number };
let db: PGlite;
let antes: Fila[];
let despues: Fila[];

const entrevistas = async () =>
  (await db.query<Fila>("select * from empleo.entrevista order by id")).rows;

beforeAll(async () => {
  const todas = await migracionesDe("talento-comunidad");
  assert.isTrue(
    todas.some((m) => m.nombre === ESTA),
    `no está ${ESTA}`,
  );
  const aplicar = (cuales: (nombre: string) => boolean) =>
    aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => cuales(m.nombre)),
      MIGRADOR,
    );
  db = await baseVacia();
  await crearMigrador(db);
  await aplicar((n) => n < ESTA);
  await sembrarTalento(db);
  await dosNegocios(db, await equipo(db));
  antes = await entrevistas();
  await aplicar((n) => n === ESTA);
  despues = await entrevistas();
}, 300_000);
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-11: cada entrevista que ya existía queda con el local de su aviso", () => {
  it("RF-TAL-11: toma el local del aviso, sube su versión una vez y no cambia nada más", async () => {
    assert.isNotEmpty(antes, "no había entrevistas que rellenar");
    const locales = await db.query<{ id: string; local: string }>(
      `select e.id, a.establecimiento_id as local from empleo.entrevista e
         join empleo.postulacion p on p.id = e.postulacion_id
         join empleo.aviso a on a.tenant_id = p.negocio_id and a.id = p.aviso_publicado_id`,
    );
    const local = new Map(locales.rows.map((f) => [f.id, f.local]));
    const sinSellos = ({ version: _v, actualizado_en: _e, actualizado_por: _p, ...resto }: Fila) =>
      resto;
    assert.deepStrictEqual(
      despues.map((f) => f.version),
      antes.map((f) => f.version + 1),
    );
    assert.deepStrictEqual(
      despues.map(sinSellos),
      antes.map((f) => ({ ...sinSellos(f), establecimiento_id: local.get(f.id) })),
    );
  });

  it("RF-TAL-11: el local de una entrevista no cambia después", async () => {
    await db.exec("begin");
    assert.strictEqual(
      await codigoDeError(
        db,
        "update empleo.entrevista set establecimiento_id = nucleo.uuid_nuevo() where id = $1",
        [despues[0]?.id],
      ),
      "CV001",
    );
    await db.exec("rollback");
  });
});
