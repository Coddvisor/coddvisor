// R56, T1 y T2 (RF-TAL-63, RF-TAL-59, RF-TAL-16): hasta qué novedad vio cada cuenta, una fecha por lado, y su olvido.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { enNegocio, enPersona, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const marcar = (hasta: string | null) =>
  db.query("select empleo.marcar_novedades_vistas($1::timestamptz)", [hasta]);
/** Lo guardado de una cuenta, con sus microsegundos: el lado de la persona va con el negocio vacío. */
const guardado = async (cuenta: string) =>
  (
    await db.query<{ negocio: string | null; hasta: string }>(
      `select negocio_id as negocio, to_char(visto_hasta at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as hasta
         from empleo.novedades_vistas where cuenta_id = $1 order by negocio_id nulls first`,
      [cuenta],
    )
  ).rows;

describe("RF-TAL-63: hasta qué novedad vio", () => {
  it("RF-TAL-63: guarda la fecha exacta, no retrocede y repetirla no cambia nada", async () => {
    const cuenta = await cuentaDePrueba(db);
    const ver = (h: string) => enPersona(db, cuenta, () => marcar(h));
    await ver("2026-12-01 10:00:00.123456+00");
    const una = [{ negocio: null, hasta: "2026-12-01 10:00:00.123456" }];
    assert.deepEqual(await guardado(cuenta), una);
    await ver("2026-11-01 10:00:00+00");
    await ver("2026-12-01 10:00:00.123456+00");
    assert.deepEqual(await guardado(cuenta), una);
    const version = await db.query<{ v: number }>(
      "select version as v from empleo.novedades_vistas where cuenta_id = $1",
      [cuenta],
    );
    assert.strictEqual(version.rows[0]?.v, 1, "lo que no cambia no se escribe otra vez");
  });

  it("RF-TAL-63: nunca pasa de la hora de la base, y vacía se rechaza", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enPersona(db, cuenta, () => marcar("2999-01-01 00:00:00+00"));
    const r = await db.query<{ ok: boolean }>(
      "select visto_hasta <= now() as ok from empleo.novedades_vistas where cuenta_id = $1",
      [cuenta],
    );
    assert.deepEqual(r.rows, [{ ok: true }]);
    assert.strictEqual(
      await enPersona(db, cuenta, () =>
        codigoDeError(db, "select empleo.marcar_novedades_vistas(null)"),
      ),
      "22004",
    );
  });

  it("RF-TAL-59: cada lado y cada negocio guardan lo suyo, y cada cuenta lo suyo", async () => {
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, () => marcar("2026-12-01 00:00:00+00"));
    await enNegocio(db, g, () => marcar("2026-12-05 00:00:00+00"));
    assert.deepEqual(await guardado(g.cuenta), [
      { negocio: null, hasta: "2026-12-01 00:00:00.000000" },
      { negocio: g.negocio, hasta: "2026-12-05 00:00:00.000000" },
    ]);
    const otra = await cuentaDePrueba(db);
    assert.deepEqual(await guardado(otra), []);
  });

  it("RF-TAL-63: sin una cuenta abierta se rechaza", async () => {
    assert.strictEqual(
      await enTransaccion(db, () =>
        codigoDeError(db, "select empleo.marcar_novedades_vistas(now())"),
      ),
      "CV058",
    );
  });
});

describe("RF-TAL-16: olvidar borra cuándo vio sus novedades", () => {
  it("RF-TAL-16: no queda la cuenta, la fecha ni el negocio, en ninguno de los dos lados", async () => {
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, () => marcar("2026-12-01 00:00:00+00"));
    await enNegocio(db, g, () => marcar("2026-12-02 00:00:00+00"));
    const ids = (
      await db.query<{ id: string }>(
        "select id from empleo.novedades_vistas where cuenta_id = $1",
        [g.cuenta],
      )
    ).rows.map((f) => f.id);
    assert.lengthOf(ids, 2);
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    const r = await db.query(
      `select cuenta_id, negocio_id, visto_hasta, estado, olvidado_en is not null as olvidado
         from empleo.novedades_vistas where id = any ($1::uuid[])`,
      [ids],
    );
    const vacia = {
      cuenta_id: null,
      negocio_id: null,
      visto_hasta: null,
      estado: "eliminado",
      olvidado: true,
    };
    assert.deepEqual(r.rows, [vacia, vacia]);
    // Sigue en su negocio: puede volver a mirar, y empieza de nuevo.
    await enNegocio(db, g, () => marcar("2026-12-03 00:00:00+00"));
    assert.lengthOf(await guardado(g.cuenta), 1);
  });

  it("RF-TAL-16: un pedido de olvido repetido no borra lo que vio después", async () => {
    const g = await negocioNuevo(db);
    const opId = crypto.randomUUID();
    const olvidar = "select empleo.olvidar_persona($1)";
    await enPersona(db, g.cuenta, () => db.query(olvidar, [opId]));
    await enPersona(db, g.cuenta, () => marcar("2026-12-03 00:00:00+00"));
    assert.strictEqual(
      await enPersona(db, g.cuenta, () => codigoDeError(db, olvidar, [opId])),
      "CV051",
    );
    assert.lengthOf(await guardado(g.cuenta), 1);
  });
});
